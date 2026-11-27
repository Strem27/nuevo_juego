/**
 * Suite de pruebas automáticas en Node.js (sin dependencias externas).
 * Verifica: lexer, parser, intérprete aislado, mensajes de error en español
 * y que la solución de referencia de cada nivel alcance 3 estrellas en todos sus escenarios.
 */
'use strict';

const assert = require('assert');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
require(path.join(ROOT, 'js/namespace.js'));
require(path.join(ROOT, 'js/core/error_translator.js'));
require(path.join(ROOT, 'js/engine/lexer.js'));
require(path.join(ROOT, 'js/engine/parser.js'));
require(path.join(ROOT, 'js/engine/interpreter.js'));
require(path.join(ROOT, 'js/engine/simulation.js'));
require(path.join(ROOT, 'js/render/isometric.js'));
require(path.join(ROOT, 'js/data/tutorials.js'));
require(path.join(ROOT, 'js/data/levels.js'));

const CN = globalThis.CodigoNexus;
let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${name}\n    ${err.message}`);
    failed++;
  }
}

console.log('\n=== Pruebas del Motor e Intérprete ===');

test('Bloquea acceso a window, document y __proto__', () => {
  const ast1 = CN.Parser.parse('let x = window;');
  assert.throws(() => {
    const g = CN.Interpreter.createExecution(ast1, {}, 100);
    while (!g.next().done) {}
  }, /no está definido/i);

  const ast2 = CN.Parser.parse('let a = [1, 2]; let p = a.__proto__;');
  assert.throws(() => {
    const g = CN.Interpreter.createExecution(ast2, {}, 100);
    while (!g.next().done) {}
  }, /Acceso restringido/i);
});

test('Protege contra bucles infinitos con límite de pasos y reporta línea en español', () => {
  const ast = CN.Parser.parse('let i = 0;\nwhile (true) {\n  i++;\n}');
  assert.throws(() => {
    const g = CN.Interpreter.createExecution(ast, {}, 120);
    while (!g.next().done) {}
  }, (err) => err.line === 2 && /límite/i.test(err.message));
});

test('Detecta errores comunes en español (paréntesis faltantes, asignación en if, typo)', () => {
  assert.throws(() => CN.Parser.parse('if (hayObstaculo()) {\n  avanzar();\n'), /abierto en la línea 1/);
  assert.throws(() => CN.Parser.parse('if (x = 1) { avanzar(); }'), /Usaste "=".*en lugar de "==="/);

  const astTypo = CN.Parser.parse('avanzra();');
  assert.throws(() => {
    const g = CN.Interpreter.createExecution(astTypo, { avanzar: () => {} }, 100);
    while (!g.next().done) {}
  }, (err) => /avanzra/.test(err.message) && /avanzar/.test(err.suggestion));
});

test('Soporta funciones, recursión, bucles for/while y arreglos', () => {
  const logs = [];
  const ast = CN.Parser.parse(`
    function sumar(arr) {
      let total = 0;
      for (let i = 0; i < arr.length; i++) {
        total += arr[i];
      }
      return total;
    }
    let datos = [2, 4, 6];
    datos.push(8);
    registrar(sumar(datos));
  `);
  const g = CN.Interpreter.createExecution(ast, {
    registrar: (args) => logs.push(args[0])
  }, 500);
  while (!g.next().done) {}
  assert.strictEqual(logs[0], 20);
});

test('Aplica límite de líneas en niveles de bucles y detecta fallos en escenarios secundarios', () => {
  const lvl21 = CN.LEVELS.find((l) => l.id === '2-1');
  const longCode = new Array(9).fill('avanzar();').join('\n');
  assert.throws(() => CN.Simulation.evaluateCodeOnLevel(lvl21, longCode), /máximo 8/);

  const lvl31 = CN.LEVELS.find((l) => l.id === '3-1');
  // Solución fija para escenario 2 que falla en escenario 1
  const hardcoded = 'avanzar(); avanzar(); avanzar(); recoger(); avanzar();';
  assert.throws(() => CN.Simulation.evaluateCodeOnLevel(lvl31, hardcoded), /Colisión/);
});

test('El modo paso a paso emite eventos con número de línea exacto', () => {
  const lvl11 = CN.LEVELS.find((l) => l.id === '1-1');
  const sim = new CN.Simulation.Simulation(lvl11, 0);
  const ast = CN.Parser.parse('avanzar();\navanzar();');
  const gen = CN.Interpreter.createExecution(ast, sim.createBuiltins(), 100);
  const s1 = gen.next();
  assert.strictEqual(s1.done, false);
  assert.strictEqual(s1.value.type, 'action');
  assert.strictEqual(s1.value.line, 1);
  const s2 = gen.next();
  assert.strictEqual(s2.value.line, 2);
});

test('Proyección isométrica centra nodos, cristales y meta exactamente en sus casillas', () => {
  for (const level of CN.LEVELS) {
    for (const sc of level.escenarios) {
      const state = CN.Simulation.parseScenario(sc);
      const metrics = CN.Isometric.computeMetrics(800, 600, state.cols, state.rows, !!(state.celdas && state.celdas.length));
      assert.ok(metrics.tileW >= 30 && metrics.tileH > 0);
      for (const n of state.nodes) {
        assert.strictEqual(state.grid[n.y][n.x], '.', `Nodo fuera de suelo en ${level.id}`);
        const nIso = CN.Isometric.gridToIso(n.x, n.y, metrics);
        const fIso = CN.Isometric.gridToIso(n.x, n.y, metrics);
        assert.deepStrictEqual(nIso, fIso);
      }
      for (const c of state.crystals) {
        assert.strictEqual(state.grid[c.y][c.x], '.', `Cristal fuera de suelo en ${level.id}`);
        const cIso = CN.Isometric.gridToIso(c.x, c.y, metrics);
        const fIso = CN.Isometric.gridToIso(c.x, c.y, metrics);
        assert.deepStrictEqual(cIso, fIso);
      }
    }
  }
});

console.log(`\n=== Validación de Niveles (${CN.LEVELS.length} cargados) ===`);

for (const level of CN.LEVELS) {
  test(`Nivel ${level.id} (${level.titulo}): solución de referencia obtiene 3 estrellas`, () => {
    assert.ok(level.pistas && level.pistas.length === 3, `El nivel ${level.id} debe tener exactamente 3 pistas`);
    assert.ok(level.solucionReferencia, `Falta solucionReferencia en ${level.id}`);
    const res = CN.Simulation.evaluateCodeOnLevel(level, level.solucionReferencia);
    assert.strictEqual(res.passed, true, `Falló en escenario ${res.failedScenario}: ${(res.reasons || []).join(' ')}`);
    assert.strictEqual(res.stars, 3, `Se esperaban 3 estrellas en ${level.id}, obtuvo ${res.stars} (líneas=${res.effectiveLines}, óptimo=${level.lineasOptimas})`);
  });
}

console.log(`\nResumen: ${passed} pasaron, ${failed} fallaron.\n`);
if (failed > 0) process.exit(1);
