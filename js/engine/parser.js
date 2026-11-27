/**
 * Parser AST descendente recursivo para un subconjunto seguro de JavaScript.
 * Genera mensajes de error didácticos en español con número de línea.
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};

  function parse(source) {
    const { NexusCodeError } = CN.Errors;
    const { tokens, effectiveLineCount } = CN.Lexer.tokenize(source);
    let pos = 0;

    function peek(offset) {
      return tokens[Math.min(pos + (offset || 0), tokens.length - 1)];
    }

    function prev() {
      return tokens[Math.max(0, pos - 1)];
    }

    function isAtEnd() {
      return peek().type === 'EOF';
    }

    function check(type, value) {
      const t = peek();
      if (t.type !== type) return false;
      if (value !== undefined && t.value !== value) return false;
      return true;
    }

    function match(type, value) {
      if (check(type, value)) {
        pos++;
        return prev();
      }
      return null;
    }

    function consume(type, value, errMsg, suggestion) {
      if (check(type, value)) {
        pos++;
        return prev();
      }
      const t = peek();
      const line = t.type === 'EOF' ? prev().line : t.line;
      throw new NexusCodeError(
        `Línea ${line}: ${errMsg}`,
        line,
        suggestion || 'Revisa los paréntesis, llaves o palabras clave de esa línea.',
        'syntax'
      );
    }

    function consumeOptionalSemicolon() {
      while (match('PUNCT', ';')) {
        // Permite punto y coma opcional o múltiple
      }
    }

    function parseProgram() {
      const body = [];
      while (!isAtEnd()) {
        if (match('PUNCT', ';')) continue;
        body.push(parseStatement());
      }
      return { type: 'Program', body, effectiveLineCount };
    }

    function parseStatement() {
      const t = peek();
      if (t.type === 'KEYWORD') {
        if (t.value === 'let' || t.value === 'const' || t.value === 'var') {
          return parseVarDecl(true);
        }
        if (t.value === 'if') return parseIf();
        if (t.value === 'while') return parseWhile();
        if (t.value === 'for') return parseFor();
        if (t.value === 'function') return parseFunctionDecl();
        if (t.value === 'return') return parseReturn();
        if (t.value === 'break') {
          pos++;
          consumeOptionalSemicolon();
          return { type: 'BreakStatement', line: t.line };
        }
        if (t.value === 'continue') {
          pos++;
          consumeOptionalSemicolon();
          return { type: 'ContinueStatement', line: t.line };
        }
      }
      if (check('PUNCT', '{')) {
        return parseBlock();
      }
      return parseExprStatement(true);
    }

    function parseBlock() {
      const open = consume('PUNCT', '{', 'Se esperaba "{" para abrir el bloque.', 'Agrega "{" al inicio del bloque.');
      const body = [];
      while (!isAtEnd() && !check('PUNCT', '}')) {
        if (match('PUNCT', ';')) continue;
        body.push(parseStatement());
      }
      consume(
        'PUNCT',
        '}',
        `Falta cerrar una llave "}" (bloque abierto en la línea ${open.line}).`,
        `Agrega "}" para cerrar el bloque que abriste en la línea ${open.line}.`
      );
      return { type: 'BlockStatement', body, line: open.line };
    }

    function parseVarDecl(eatSemi) {
      const kw = peek();
      pos++;
      const idTok = consume(
        'IDENT',
        undefined,
        `Se esperaba un nombre de variable después de "${kw.value}".`,
        `Ejemplo válido: ${kw.value} pasos = 0;`
      );
      let init = null;
      if (match('PUNCT', '=')) {
        init = parseExpression();
      } else if (kw.value === 'const') {
        throw new NexusCodeError(
          `Línea ${kw.line}: Una constante "const ${idTok.value}" debe recibir un valor inicial.`,
          kw.line,
          `Escribe: const ${idTok.value} = valor;`,
          'syntax'
        );
      }
      if (eatSemi) consumeOptionalSemicolon();
      return {
        type: 'VariableDeclaration',
        kind: kw.value,
        name: idTok.value,
        init,
        line: kw.line
      };
    }

    function parseIf() {
      const kw = peek();
      pos++;
      consume('PUNCT', '(', 'Falta "(" después de "if".', 'Escribe la condición entre paréntesis: if (hayObstaculo()) { ... }');
      const test = parseExpression();
      if (test.type === 'AssignmentExpression' && test.operator === '=') {
        throw new NexusCodeError(
          `Línea ${test.line}: Usaste "=" (asignar) dentro de un "if" en lugar de "===" (comparar).`,
          test.line,
          'Cambia "=" por "===" para comparar dos valores.',
          'syntax'
        );
      }
      consume('PUNCT', ')', 'Falta ")" para cerrar la condición del "if".', 'Cierra el paréntesis de la condición antes de "{".');
      const consequent = check('PUNCT', '{') ? parseBlock() : parseStatement();
      let alternate = null;
      if (match('KEYWORD', 'else')) {
        if (check('KEYWORD', 'if')) {
          alternate = parseIf();
        } else {
          alternate = check('PUNCT', '{') ? parseBlock() : parseStatement();
        }
      }
      return { type: 'IfStatement', test, consequent, alternate, line: kw.line };
    }

    function parseWhile() {
      const kw = peek();
      pos++;
      consume('PUNCT', '(', 'Falta "(" después de "while".', 'Ejemplo: while (!enMeta()) { avanzar(); }');
      const test = parseExpression();
      consume('PUNCT', ')', 'Falta ")" para cerrar la condición del "while".', 'Cierra el paréntesis antes de "{".');
      const body = check('PUNCT', '{') ? parseBlock() : parseStatement();
      return { type: 'WhileStatement', test, body, line: kw.line };
    }

    function parseFor() {
      const kw = peek();
      pos++;
      consume('PUNCT', '(', 'Falta "(" después de "for".', 'Ejemplo: for (let i = 0; i < 4; i++) { avanzar(); }');

      // Detectar for (let x of arreglo)
      if ((check('KEYWORD', 'let') || check('KEYWORD', 'const') || check('KEYWORD', 'var')) &&
          peek(1).type === 'IDENT' &&
          peek(2).type === 'KEYWORD' && peek(2).value === 'of') {
        const varKind = peek().value;
        pos++;
        const varName = peek().value;
        pos++;
        pos++; // 'of'
        const iterable = parseExpression();
        consume('PUNCT', ')', 'Falta ")" al final del bucle "for...of".', 'Cierra el paréntesis antes de "{".');
        const body = check('PUNCT', '{') ? parseBlock() : parseStatement();
        return { type: 'ForOfStatement', varKind, varName, iterable, body, line: kw.line };
      }

      let init = null;
      if (!check('PUNCT', ';')) {
        if (check('KEYWORD', 'let') || check('KEYWORD', 'const') || check('KEYWORD', 'var')) {
          init = parseVarDecl(false);
        } else {
          init = parseExpression();
        }
      }
      consume('PUNCT', ';', 'Falta el primer ";" dentro del bucle "for".', 'Un bucle for lleva 3 partes separadas por ";": for (let i = 0; i < 4; i++)');

      let test = null;
      if (!check('PUNCT', ';')) {
        test = parseExpression();
      }
      consume('PUNCT', ';', 'Falta el segundo ";" dentro del bucle "for".', 'Ejemplo: for (let i = 0; i < 4; i++)');

      let update = null;
      if (!check('PUNCT', ')')) {
        update = parseExpression();
      }
      consume('PUNCT', ')', 'Falta ")" para cerrar el encabezado del "for".', 'Cierra el paréntesis antes de "{".');
      const body = check('PUNCT', '{') ? parseBlock() : parseStatement();
      return { type: 'ForStatement', init, test, update, body, line: kw.line };
    }

    function parseFunctionDecl() {
      const kw = peek();
      pos++;
      const nameTok = consume(
        'IDENT',
        undefined,
        'Falta el nombre de la función después de "function".',
        'Ejemplo: function repararModulo() { ... }'
      );
      consume('PUNCT', '(', `Falta "(" después del nombre "${nameTok.value}".`, `Escribe: function ${nameTok.value}() { ... }`);
      const params = [];
      if (!check('PUNCT', ')')) {
        do {
          const p = consume('IDENT', undefined, 'Se esperaba un nombre de parámetro dentro de los paréntesis.', 'Usa nombres válidos como (pasos) o (a, b).');
          params.push(p.value);
        } while (match('PUNCT', ','));
      }
      consume('PUNCT', ')', `Falta ")" en la definición de "${nameTok.value}".`, 'Cierra los parámetros con ")".');
      const body = parseBlock();
      return { type: 'FunctionDeclaration', name: nameTok.value, params, body, line: kw.line };
    }

    function parseReturn() {
      const kw = peek();
      pos++;
      let argument = null;
      if (!check('PUNCT', ';') && !check('PUNCT', '}') && !isAtEnd() && peek().line === kw.line) {
        argument = parseExpression();
      }
      consumeOptionalSemicolon();
      return { type: 'ReturnStatement', argument, line: kw.line };
    }

    function parseExprStatement(eatSemi) {
      const expr = parseExpression();
      if (eatSemi) consumeOptionalSemicolon();
      return { type: 'ExpressionStatement', expression: expr, line: expr.line };
    }

    function parseExpression() {
      return parseAssignment();
    }

    function parseAssignment() {
      const left = parseOr();
      const assignOps = ['=', '+=', '-=', '*=', '/='];
      const t = peek();
      if (t.type === 'PUNCT' && assignOps.includes(t.value)) {
        pos++;
        const right = parseAssignment();
        if (left.type !== 'Identifier' && left.type !== 'MemberExpression') {
          throw new NexusCodeError(
            `Línea ${t.line}: No puedes asignar un valor a esa expresión.`,
            t.line,
            'A la izquierda del "=" debe ir una variable o un elemento de un arreglo (ej: x = 5 o arr[0] = 2).',
            'syntax'
          );
        }
        return {
          type: 'AssignmentExpression',
          operator: t.value,
          left,
          right,
          line: left.line
        };
      }
      return left;
    }

    function parseOr() {
      let expr = parseAnd();
      while (match('PUNCT', '||')) {
        const right = parseAnd();
        expr = { type: 'LogicalExpression', operator: '||', left: expr, right, line: expr.line };
      }
      return expr;
    }

    function parseAnd() {
      let expr = parseEquality();
      while (match('PUNCT', '&&')) {
        const right = parseEquality();
        expr = { type: 'LogicalExpression', operator: '&&', left: expr, right, line: expr.line };
      }
      return expr;
    }

    function parseEquality() {
      let expr = parseComparison();
      while (check('PUNCT', '===') || check('PUNCT', '!==') || check('PUNCT', '==') || check('PUNCT', '!=')) {
        const op = peek().value;
        pos++;
        const right = parseComparison();
        expr = { type: 'BinaryExpression', operator: op, left: expr, right, line: expr.line };
      }
      return expr;
    }

    function parseComparison() {
      let expr = parseAdditive();
      while (check('PUNCT', '<') || check('PUNCT', '<=') || check('PUNCT', '>') || check('PUNCT', '>=')) {
        const op = peek().value;
        pos++;
        const right = parseAdditive();
        expr = { type: 'BinaryExpression', operator: op, left: expr, right, line: expr.line };
      }
      return expr;
    }

    function parseAdditive() {
      let expr = parseMultiplicative();
      while (check('PUNCT', '+') || check('PUNCT', '-')) {
        const op = peek().value;
        pos++;
        const right = parseMultiplicative();
        expr = { type: 'BinaryExpression', operator: op, left: expr, right, line: expr.line };
      }
      return expr;
    }

    function parseMultiplicative() {
      let expr = parseUnary();
      while (check('PUNCT', '*') || check('PUNCT', '/') || check('PUNCT', '%')) {
        const op = peek().value;
        pos++;
        const right = parseUnary();
        expr = { type: 'BinaryExpression', operator: op, left: expr, right, line: expr.line };
      }
      return expr;
    }

    function parseUnary() {
      if (check('PUNCT', '!') || check('PUNCT', '-') || check('PUNCT', '+')) {
        const opTok = peek();
        pos++;
        const argument = parseUnary();
        return { type: 'UnaryExpression', operator: opTok.value, argument, line: opTok.line };
      }
      if (check('PUNCT', '++') || check('PUNCT', '--')) {
        const opTok = peek();
        pos++;
        const argument = parsePostfix();
        return { type: 'UpdateExpression', operator: opTok.value, argument, prefix: true, line: opTok.line };
      }
      return parsePostfix();
    }

    function parsePostfix() {
      let expr = parsePrimary();
      while (true) {
        if (match('PUNCT', '(')) {
          const args = [];
          if (!check('PUNCT', ')')) {
            do {
              args.push(parseExpression());
            } while (match('PUNCT', ','));
          }
          consume('PUNCT', ')', `Falta ")" al cerrar la llamada en la línea ${expr.line}.`, 'Asegúrate de cerrar los paréntesis de la función.');
          expr = { type: 'CallExpression', callee: expr, args, line: expr.line };
        } else if (match('PUNCT', '.')) {
          const prop = consume('IDENT', undefined, 'Se esperaba un nombre de propiedad o método después del punto ".".', 'Ejemplo: celdas.length o celdas.push(10).');
          expr = {
            type: 'MemberExpression',
            object: expr,
            property: { type: 'Identifier', name: prop.value, line: prop.line },
            computed: false,
            line: expr.line
          };
        } else if (match('PUNCT', '[')) {
          const indexExpr = parseExpression();
          consume('PUNCT', ']', 'Falta "]" para cerrar el índice del arreglo.', 'Ejemplo: celdas[0]');
          expr = {
            type: 'MemberExpression',
            object: expr,
            property: indexExpr,
            computed: true,
            line: expr.line
          };
        } else if (check('PUNCT', '++') || check('PUNCT', '--')) {
          const opTok = peek();
          pos++;
          expr = { type: 'UpdateExpression', operator: opTok.value, argument: expr, prefix: false, line: expr.line };
        } else {
          break;
        }
      }
      return expr;
    }

    function parsePrimary() {
      const t = peek();
      if (t.type === 'NUMBER') {
        pos++;
        return { type: 'Literal', value: t.value, line: t.line };
      }
      if (t.type === 'STRING') {
        pos++;
        return { type: 'Literal', value: t.value, line: t.line };
      }
      if (t.type === 'KEYWORD') {
        if (t.value === 'true') { pos++; return { type: 'Literal', value: true, line: t.line }; }
        if (t.value === 'false') { pos++; return { type: 'Literal', value: false, line: t.line }; }
        if (t.value === 'null') { pos++; return { type: 'Literal', value: null, line: t.line }; }
        if (t.value === 'undefined') { pos++; return { type: 'Literal', value: undefined, line: t.line }; }
      }
      if (t.type === 'IDENT') {
        pos++;
        return { type: 'Identifier', name: t.value, line: t.line };
      }
      if (match('PUNCT', '(')) {
        const expr = parseExpression();
        consume('PUNCT', ')', 'Falta ")" para cerrar la expresión entre paréntesis.', 'Revisa los paréntesis de esta línea.');
        return expr;
      }
      if (match('PUNCT', '[')) {
        const elements = [];
        if (!check('PUNCT', ']')) {
          do {
            if (check('PUNCT', ']')) break;
            elements.push(parseExpression());
          } while (match('PUNCT', ','));
        }
        consume('PUNCT', ']', 'Falta "]" para cerrar el arreglo.', 'Ejemplo: let datos = [10, 20, 30];');
        return { type: 'ArrayExpression', elements, line: t.line };
      }

      const line = t.type === 'EOF' ? prev().line : t.line;
      throw new NexusCodeError(
        `Línea ${line}: No se esperaba "${t.value || 'fin del archivo'}" aquí.`,
        line,
        'Verifica si falta una instrucción, un paréntesis o si sobra algún símbolo en esta línea.',
        'syntax'
      );
    }

    return parseProgram();
  }

  CN.Parser = {
    parse
  };
})(typeof window !== 'undefined' ? window : globalThis);
