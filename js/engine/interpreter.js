/**
 * Intérprete aislado de JavaScript basado en generadores (paso a paso).
 * Sin acceso a window, document, DOM, red ni eval. Protegido contra bucles infinitos.
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};

  const BLOCKED_PROPS = new Set(['__proto__', 'constructor', 'prototype']);

  class ReturnSignal {
    constructor(value) { this.value = value; }
  }
  class BreakSignal {}
  class ContinueSignal {}

  class Environment {
    constructor(parent, isFunctionScope) {
      this.parent = parent || null;
      this.isFunctionScope = !!isFunctionScope;
      this.vars = Object.create(null);
    }

    define(name, value, kind) {
      this.vars[name] = { value, kind: kind || 'let' };
    }

    defineVar(name, value) {
      let target = this;
      while (target.parent && !target.isFunctionScope) {
        target = target.parent;
      }
      if (Object.prototype.hasOwnProperty.call(target.vars, name)) {
        target.vars[name].value = value;
      } else {
        target.vars[name] = { value, kind: 'var' };
      }
    }

    hasOwn(name) {
      return Object.prototype.hasOwnProperty.call(this.vars, name);
    }

    resolve(name) {
      let env = this;
      while (env) {
        if (env.hasOwn(name)) return env;
        env = env.parent;
      }
      return null;
    }

    get(name, line) {
      const { NexusCodeError, suggestIdentifier } = CN.Errors;
      const env = this.resolve(name);
      if (!env) {
        const suggestionCmd = suggestIdentifier(name);
        const suggestion = suggestionCmd
          ? `¿Quisiste escribir "${suggestionCmd}"? También puedes declararla antes con "let ${name} = ...".`
          : `Declara la variable antes de usarla con "let ${name} = ..." o revisa si la escribiste bien.`;
        throw new NexusCodeError(
          `Línea ${line}: "${name}" no está definido.`,
          line,
          suggestion,
          'reference'
        );
      }
      return env.vars[name].value;
    }

    set(name, value, line) {
      const { NexusCodeError } = CN.Errors;
      const env = this.resolve(name);
      if (!env) {
        throw new NexusCodeError(
          `Línea ${line}: Intentas cambiar "${name}", pero no ha sido declarada.`,
          line,
          `Declárala primero usando "let ${name} = ...".`,
          'reference'
        );
      }
      if (env.vars[name].kind === 'const') {
        throw new NexusCodeError(
          `Línea ${line}: No puedes reasignar "${name}" porque se declaró con "const".`,
          line,
          `Si necesitas cambiar su valor, cámbiala de "const ${name}" a "let ${name}".`,
          'type'
        );
      }
      env.vars[name].value = value;
      return value;
    }
  }

  function createSafeMath() {
    return {
      min: (...args) => Math.min(...args),
      max: (...args) => Math.max(...args),
      abs: (x) => Math.abs(x),
      floor: (x) => Math.floor(x),
      ceil: (x) => Math.ceil(x),
      round: (x) => Math.round(x)
    };
  }

  function createExecution(ast, builtins, maxSteps) {
    const { NexusCodeError } = CN.Errors;
    const limit = maxSteps || CN.MAX_INTERPRETER_STEPS || 1800;
    let steps = 0;

    const globalEnv = new Environment(null, true);
    const builtinNames = new Set(Object.keys(builtins || {}));
    for (const key of builtinNames) {
      globalEnv.define(key, { __builtin: true, name: key, fn: builtins[key] }, 'const');
    }
    globalEnv.define('Math', createSafeMath(), 'const');
    globalEnv.define('console', {
      log: (...args) => {
        if (builtins && typeof builtins.registrar === 'function') {
          return builtins.registrar(...args);
        }
        return undefined;
      }
    }, 'const');

    function tick(line) {
      steps++;
      if (steps > limit) {
        throw new NexusCodeError(
          `Línea ${line}: Se superó el límite de ${limit} pasos de ejecución.`,
          line,
          'Es probable que tengas un bucle infinito (por ejemplo un "while" cuya condición nunca se vuelve falsa). Revisa la condición del bucle.',
          'infinite_loop'
        );
      }
    }

    function hoistFunctions(statements, env) {
      for (const stmt of statements) {
        if (stmt.type === 'FunctionDeclaration') {
          env.define(stmt.name, {
            __userFn: true,
            name: stmt.name,
            params: stmt.params,
            body: stmt.body,
            closure: env,
            line: stmt.line
          }, 'let');
        }
      }
    }

    function* evalProgram() {
      hoistFunctions(ast.body, globalEnv);
      for (const stmt of ast.body) {
        const sig = yield* evalStatement(stmt, globalEnv);
        if (sig instanceof ReturnSignal) {
          throw new NexusCodeError(
            `Línea ${stmt.line}: "return" solo se puede usar dentro de una función.`,
            stmt.line,
            'Coloca el "return" dentro de un bloque "function nombre() { ... }".',
            'syntax'
          );
        }
        if (sig instanceof BreakSignal || sig instanceof ContinueSignal) {
          throw new NexusCodeError(
            `Línea ${stmt.line}: "${sig instanceof BreakSignal ? 'break' : 'continue'}" solo puede usarse dentro de un bucle "for" o "while".`,
            stmt.line,
            'Mueve esta instrucción dentro del cuerpo de un bucle.',
            'syntax'
          );
        }
      }
    }

    function* evalStatement(node, env) {
      tick(node.line);
      switch (node.type) {
        case 'BlockStatement': {
          const blockEnv = new Environment(env, false);
          hoistFunctions(node.body, blockEnv);
          for (const s of node.body) {
            const sig = yield* evalStatement(s, blockEnv);
            if (sig) return sig;
          }
          return null;
        }
        case 'VariableDeclaration': {
          const val = node.init ? (yield* evalExpr(node.init, env)) : undefined;
          if (node.kind === 'var') {
            env.defineVar(node.name, val);
          } else {
            if (env.hasOwn(node.name)) {
              throw new NexusCodeError(
                `Línea ${node.line}: La variable "${node.name}" ya fue declarada en este bloque.`,
                node.line,
                `Si quieres cambiar su valor, escribe "${node.name} = ..." sin volver a poner "${node.kind}".`,
                'syntax'
              );
            }
            env.define(node.name, val, node.kind);
          }
          return null;
        }
        case 'FunctionDeclaration': {
          // Ya elevada por hoistFunctions en el ámbito actual
          return null;
        }
        case 'ExpressionStatement': {
          if (node.expression.type === 'Identifier' && builtinNames.has(node.expression.name)) {
            const name = node.expression.name;
            throw new NexusCodeError(
              `Línea ${node.line}: "${name}" es una función y debe llevar paréntesis.`,
              node.line,
              `Cámbialo por: ${name}();`,
              'syntax'
            );
          }
          yield* evalExpr(node.expression, env);
          return null;
        }
        case 'IfStatement': {
          yield { type: 'trace', line: node.line };
          const cond = yield* evalExpr(node.test, env);
          if (cond) {
            return yield* evalStatement(node.consequent, env);
          } else if (node.alternate) {
            return yield* evalStatement(node.alternate, env);
          }
          return null;
        }
        case 'WhileStatement': {
          while (true) {
            tick(node.line);
            yield { type: 'trace', line: node.line };
            const cond = yield* evalExpr(node.test, env);
            if (!cond) break;
            const sig = yield* evalStatement(node.body, env);
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ReturnSignal) return sig;
          }
          return null;
        }
        case 'ForStatement': {
          const loopEnv = new Environment(env, false);
          if (node.init) {
            if (node.init.type === 'VariableDeclaration') {
              yield* evalStatement(node.init, loopEnv);
            } else {
              yield* evalExpr(node.init, loopEnv);
            }
          }
          while (true) {
            tick(node.line);
            yield { type: 'trace', line: node.line };
            if (node.test) {
              const ok = yield* evalExpr(node.test, loopEnv);
              if (!ok) break;
            }
            const sig = yield* evalStatement(node.body, loopEnv);
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ReturnSignal) return sig;
            if (node.update) {
              yield* evalExpr(node.update, loopEnv);
            }
          }
          return null;
        }
        case 'ForOfStatement': {
          const iterable = yield* evalExpr(node.iterable, env);
          if (!Array.isArray(iterable)) {
            throw new NexusCodeError(
              `Línea ${node.line}: El bucle "for...of" esperaba un arreglo para recorrer.`,
              node.line,
              'Asegúrate de usar un arreglo, por ejemplo: for (const valor of leerCeldas()) { ... }',
              'type'
            );
          }
          for (const item of iterable) {
            tick(node.line);
            yield { type: 'trace', line: node.line };
            const iterEnv = new Environment(env, false);
            iterEnv.define(node.varName, item, node.varKind);
            const sig = yield* evalStatement(node.body, iterEnv);
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ReturnSignal) return sig;
          }
          return null;
        }
        case 'ReturnStatement': {
          const value = node.argument ? (yield* evalExpr(node.argument, env)) : undefined;
          return new ReturnSignal(value);
        }
        case 'BreakStatement':
          return new BreakSignal();
        case 'ContinueStatement':
          return new ContinueSignal();
        default:
          throw new NexusCodeError(
            `Línea ${node.line}: Instrucción no soportada (${node.type}).`,
            node.line,
            'Usa instrucciones estándar como let, for, while, if/else y function.',
            'syntax'
          );
      }
    }

    function applyOperator(op, a, b, line) {
      switch (op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/':
          if (b === 0) {
            throw new NexusCodeError(
              `Línea ${line}: División por cero.`,
              line,
              'Verifica que el divisor no sea 0 antes de dividir.',
              'runtime'
            );
          }
          return a / b;
        case '%':
          if (b === 0) {
            throw new NexusCodeError(
              `Línea ${line}: Módulo (%) por cero.`,
              line,
              'El divisor del operador % no puede ser 0.',
              'runtime'
            );
          }
          return a % b;
        case '===': return a === b;
        case '!==': return a !== b;
        case '==': return a == b; // eslint-disable-line eqeqeq
        case '!=': return a != b; // eslint-disable-line eqeqeq
        case '<': return a < b;
        case '<=': return a <= b;
        case '>': return a > b;
        case '>=': return a >= b;
        default: return undefined;
      }
    }

    function getMember(obj, prop, line) {
      if (obj === null || obj === undefined) {
        throw new NexusCodeError(
          `Línea ${line}: No se puede leer "${String(prop)}" de un valor vacío (null/undefined).`,
          line,
          'Comprueba que el arreglo o variable tenga un valor asignado.',
          'type'
        );
      }
      if (typeof prop === 'string' && BLOCKED_PROPS.has(prop)) {
        throw new NexusCodeError(
          `Línea ${line}: Acceso restringido a la propiedad "${prop}".`,
          line,
          'Usa únicamente propiedades estándar como .length o índices numéricos.',
          'security'
        );
      }
      if (Array.isArray(obj)) {
        if (prop === 'length') return obj.length;
        if (prop === 'push') return (...a) => obj.push(...a);
        if (prop === 'pop') return () => obj.pop();
        if (prop === 'shift') return () => obj.shift();
        if (prop === 'unshift') return (...a) => obj.unshift(...a);
        if (prop === 'slice') return (s, e) => obj.slice(s, e);
        if (prop === 'includes') return (v) => obj.includes(v);
        if (prop === 'indexOf') return (v) => obj.indexOf(v);
        if (prop === 'join') return (sep) => obj.join(sep);
        if (typeof prop === 'number' || /^\d+$/.test(String(prop))) {
          return obj[Number(prop)];
        }
        return undefined;
      }
      if (typeof obj === 'string') {
        if (prop === 'length') return obj.length;
        if (typeof prop === 'number' || /^\d+$/.test(String(prop))) {
          return obj[Number(prop)];
        }
        return undefined;
      }
      if (typeof obj === 'object' && Object.prototype.hasOwnProperty.call(obj, prop)) {
        return obj[prop];
      }
      return undefined;
    }

    function setMember(obj, prop, val, line) {
      if (!Array.isArray(obj)) {
        throw new NexusCodeError(
          `Línea ${line}: Solo puedes asignar elementos por índice en arreglos.`,
          line,
          'Asegúrate de que la variable sea un arreglo como [10, 20, 30].',
          'type'
        );
      }
      const idx = Number(prop);
      if (!Number.isInteger(idx) || idx < 0) {
        throw new NexusCodeError(
          `Línea ${line}: Índice de arreglo inválido "${prop}".`,
          line,
          'Usa índices enteros desde 0 en adelante.',
          'type'
        );
      }
      obj[idx] = val;
      return val;
    }

    function* evalExpr(node, env) {
      tick(node.line);
      switch (node.type) {
        case 'Literal':
          return node.value;
        case 'Identifier':
          return env.get(node.name, node.line);
        case 'ArrayExpression': {
          const arr = [];
          for (const el of node.elements) {
            arr.push(yield* evalExpr(el, env));
          }
          return arr;
        }
        case 'MemberExpression': {
          const obj = yield* evalExpr(node.object, env);
          const prop = node.computed
            ? (yield* evalExpr(node.property, env))
            : node.property.name;
          return getMember(obj, prop, node.line);
        }
        case 'UnaryExpression': {
          const val = yield* evalExpr(node.argument, env);
          if (node.operator === '!') return !val;
          if (node.operator === '-') return -val;
          if (node.operator === '+') return +val;
          return val;
        }
        case 'BinaryExpression': {
          const left = yield* evalExpr(node.left, env);
          const right = yield* evalExpr(node.right, env);
          return applyOperator(node.operator, left, right, node.line);
        }
        case 'LogicalExpression': {
          const left = yield* evalExpr(node.left, env);
          if (node.operator === '&&') {
            return left ? (yield* evalExpr(node.right, env)) : left;
          }
          if (node.operator === '||') {
            return left ? left : (yield* evalExpr(node.right, env));
          }
          return false;
        }
        case 'AssignmentExpression': {
          const rval = yield* evalExpr(node.right, env);
          if (node.left.type === 'Identifier') {
            const cur = node.operator === '=' ? 0 : env.get(node.left.name, node.line);
            let next = rval;
            if (node.operator === '+=') next = cur + rval;
            else if (node.operator === '-=') next = cur - rval;
            else if (node.operator === '*=') next = cur * rval;
            else if (node.operator === '/=') next = applyOperator('/', cur, rval, node.line);
            return env.set(node.left.name, next, node.line);
          }
          if (node.left.type === 'MemberExpression') {
            const obj = yield* evalExpr(node.left.object, env);
            const prop = node.left.computed
              ? (yield* evalExpr(node.left.property, env))
              : node.left.property.name;
            const cur = node.operator === '=' ? 0 : getMember(obj, prop, node.line);
            let next = rval;
            if (node.operator === '+=') next = cur + rval;
            else if (node.operator === '-=') next = cur - rval;
            else if (node.operator === '*=') next = cur * rval;
            else if (node.operator === '/=') next = applyOperator('/', cur, rval, node.line);
            return setMember(obj, prop, next, node.line);
          }
          return rval;
        }
        case 'UpdateExpression': {
          const delta = node.operator === '++' ? 1 : -1;
          if (node.argument.type === 'Identifier') {
            const cur = Number(env.get(node.argument.name, node.line));
            const next = cur + delta;
            env.set(node.argument.name, next, node.line);
            return node.prefix ? next : cur;
          }
          if (node.argument.type === 'MemberExpression') {
            const obj = yield* evalExpr(node.argument.object, env);
            const prop = node.argument.computed
              ? (yield* evalExpr(node.argument.property, env))
              : node.argument.property.name;
            const cur = Number(getMember(obj, prop, node.line));
            const next = cur + delta;
            setMember(obj, prop, next, node.line);
            return node.prefix ? next : cur;
          }
          throw new NexusCodeError(
            `Línea ${node.line}: El operador ${node.operator} solo funciona con variables o elementos de un arreglo.`,
            node.line,
            'Ejemplo válido: i++ o contador--.',
            'syntax'
          );
        }
        case 'CallExpression': {
          let calleeVal;
          let fnName = 'función';
          if (node.callee.type === 'Identifier') {
            fnName = node.callee.name;
            calleeVal = env.get(fnName, node.line);
          } else {
            if (node.callee.type === 'MemberExpression' && !node.callee.computed) {
              fnName = node.callee.property.name;
            }
            calleeVal = yield* evalExpr(node.callee, env);
          }

          const args = [];
          for (const a of node.args) {
            args.push(yield* evalExpr(a, env));
          }

          if (calleeVal && calleeVal.__builtin) {
            const result = calleeVal.fn(args, node.line);
            if (result && result.__yieldEvent) {
              yield result.__yieldEvent;
              return result.returnValue;
            }
            return result;
          }

          if (calleeVal && calleeVal.__userFn) {
            const fnEnv = new Environment(calleeVal.closure, true);
            for (let idx = 0; idx < calleeVal.params.length; idx++) {
              fnEnv.define(calleeVal.params[idx], args[idx], 'let');
            }
            hoistFunctions(calleeVal.body.body, fnEnv);
            yield { type: 'trace', line: node.line };
            for (const stmt of calleeVal.body.body) {
              const sig = yield* evalStatement(stmt, fnEnv);
              if (sig instanceof ReturnSignal) {
                return sig.value;
              }
              if (sig instanceof BreakSignal || sig instanceof ContinueSignal) {
                throw new NexusCodeError(
                  `Línea ${stmt.line}: "${sig instanceof BreakSignal ? 'break' : 'continue'}" no puede salir de una función sin bucle.`,
                  stmt.line,
                  'Coloca esta instrucción dentro de un bucle for o while.',
                  'syntax'
                );
              }
            }
            return undefined;
          }

          if (typeof calleeVal === 'function') {
            return calleeVal(...args);
          }

          throw new NexusCodeError(
            `Línea ${node.line}: "${fnName}" no es una función que se pueda llamar.`,
            node.line,
            'Verifica que el nombre sea correcto y que lleve paréntesis solo si es una función.',
            'type'
          );
        }
        default:
          throw new NexusCodeError(
            `Línea ${node.line}: Expresión no soportada (${node.type}).`,
            node.line,
            'Revisa la sintaxis de esta línea.',
            'syntax'
          );
      }
    }

    return evalProgram();
  }

  CN.Interpreter = {
    createExecution
  };
})(typeof window !== 'undefined' ? window : globalThis);
