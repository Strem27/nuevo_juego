/**
 * Motor de simulación de la estación espacial Nexus-7.
 * Gestiona la grilla, física del robot R-09, nodos, cristales, celdas de energía y validación de estrellas.
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};

  // Direcciones: 0=Este (+x), 1=Sur (+y), 2=Oeste (-x), 3=Norte (-y)
  const DIR_DELTAS = [
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: -1 }
  ];

  function parseScenario(scenario) {
    const rows = scenario.mapa.length;
    const cols = scenario.mapa[0].length;
    const grid = [];
    const nodes = [];
    const crystals = [];
    let robot = scenario.robot ? { ...scenario.robot } : { x: 1, y: 1, dir: 0 };
    let meta = null;

    for (let y = 0; y < rows; y++) {
      const rowStr = scenario.mapa[y];
      const rowArr = [];
      for (let x = 0; x < cols; x++) {
        const ch = rowStr[x] || '#';
        if (ch === '#' || ch === 'X') {
          rowArr.push(ch);
        } else {
          rowArr.push('.');
          if (ch === 'R' && !scenario.robot) {
            robot = { x, y, dir: scenario.dirInicial !== undefined ? scenario.dirInicial : 0 };
          } else if (ch === 'N') {
            nodes.push({ x, y, active: false });
          } else if (ch === 'C') {
            crystals.push({ x, y, collected: false });
          } else if (ch === 'M') {
            meta = { x, y };
          }
        }
      }
      grid.push(rowArr);
    }

    if (scenario.meta) meta = { ...scenario.meta };

    return {
      etiqueta: scenario.etiqueta || 'Escenario principal',
      rows,
      cols,
      grid,
      robot: {
        x: robot.x,
        y: robot.y,
        dir: ((robot.dir % 4) + 4) % 4
      },
      meta,
      nodes,
      crystals,
      marks: [],
      celdas: Array.isArray(scenario.celdas) ? [...scenario.celdas] : null,
      logs: []
    };
  }

  class Simulation {
    constructor(level, scenarioIndex) {
      this.level = level;
      this.scenarioIndex = scenarioIndex || 0;
      const scenario = level.escenarios[this.scenarioIndex] || level.escenarios[0];
      this.state = parseScenario(scenario);
    }

    isBlocked(x, y) {
      const { rows, cols, grid } = this.state;
      if (x < 0 || y < 0 || x >= cols || y >= rows) return true;
      const cell = grid[y][x];
      return cell === '#' || cell === 'X';
    }

    isAheadBlocked(offsetDir) {
      const d = ((this.state.robot.dir + (offsetDir || 0)) % 4 + 4) % 4;
      const delta = DIR_DELTAS[d];
      return this.isBlocked(this.state.robot.x + delta.dx, this.state.robot.y + delta.dy);
    }

    findNodeAt(x, y) {
      return this.state.nodes.find((n) => n.x === x && n.y === y);
    }

    findCrystalAt(x, y) {
      return this.state.crystals.find((c) => c.x === x && c.y === y);
    }

    hasMarkAt(x, y) {
      return this.state.marks.some((m) => m.x === x && m.y === y);
    }

    areCellsSorted() {
      if (!this.state.celdas) return true;
      for (let i = 1; i < this.state.celdas.length; i++) {
        if (this.state.celdas[i - 1] > this.state.celdas[i]) return false;
      }
      return true;
    }

    createBuiltins() {
      const { NexusCodeError } = CN.Errors;
      const sim = this;

      function expectZeroArgs(name, args, line, customHint) {
        if (args.length > 0) {
          throw new NexusCodeError(
            `Línea ${line}: ${name}() no recibe argumentos.`,
            line,
            customHint || `Llama a ${name}() sin nada dentro de los paréntesis.`,
            'args'
          );
        }
      }

      return {
        avanzar(args, line) {
          expectZeroArgs(
            'avanzar',
            args,
            line,
            'Para avanzar varias casillas, usa avanzar() varias veces o dentro de un bucle "for".'
          );
          const d = DIR_DELTAS[sim.state.robot.dir];
          const nx = sim.state.robot.x + d.dx;
          const ny = sim.state.robot.y + d.dy;
          if (sim.isBlocked(nx, ny)) {
            throw new NexusCodeError(
              `Línea ${line}: ¡Colisión! El robot chocó contra un obstáculo o muro al intentar avanzar.`,
              line,
              'Revisa tus giros o usa hayObstaculo() con "if / else" antes de avanzar.',
              'collision'
            );
          }
          const from = { x: sim.state.robot.x, y: sim.state.robot.y };
          sim.state.robot.x = nx;
          sim.state.robot.y = ny;
          return {
            __yieldEvent: { type: 'action', action: 'move', from, to: { x: nx, y: ny }, line },
            returnValue: undefined
          };
        },

        girarDerecha(args, line) {
          expectZeroArgs('girarDerecha', args, line);
          const fromDir = sim.state.robot.dir;
          sim.state.robot.dir = (fromDir + 1) % 4;
          return {
            __yieldEvent: { type: 'action', action: 'turn', fromDir, toDir: sim.state.robot.dir, line },
            returnValue: undefined
          };
        },

        girarIzquierda(args, line) {
          expectZeroArgs('girarIzquierda', args, line);
          const fromDir = sim.state.robot.dir;
          sim.state.robot.dir = (fromDir + 3) % 4;
          return {
            __yieldEvent: { type: 'action', action: 'turn', fromDir, toDir: sim.state.robot.dir, line },
            returnValue: undefined
          };
        },

        recoger(args, line) {
          expectZeroArgs('recoger', args, line);
          const { x, y } = sim.state.robot;
          const crystal = sim.findCrystalAt(x, y);
          if (!crystal || crystal.collected) {
            throw new NexusCodeError(
              `Línea ${line}: No hay ningún cristal de energía en esta casilla para recoger.`,
              line,
              'Asegúrate de llevar el robot sobre el cristal azul antes de llamar a recoger(), o usa hayCristal().',
              'action'
            );
          }
          crystal.collected = true;
          return {
            __yieldEvent: { type: 'action', action: 'pickup', x, y, line },
            returnValue: true
          };
        },

        activar(args, line) {
          expectZeroArgs('activar', args, line);
          const { x, y } = sim.state.robot;
          const node = sim.findNodeAt(x, y);
          if (!node) {
            throw new NexusCodeError(
              `Línea ${line}: No hay ningún nodo de energía para activar en esta casilla.`,
              line,
              'Coloca el robot justo encima del nodo naranja antes de llamar a activar().',
              'action'
            );
          }
          node.active = true;
          return {
            __yieldEvent: { type: 'action', action: 'activate', x, y, line },
            returnValue: true
          };
        },

        hayObstaculo(args, line) {
          expectZeroArgs('hayObstaculo', args, line);
          return sim.isAheadBlocked(0);
        },

        hayObstaculoDerecha(args, line) {
          expectZeroArgs('hayObstaculoDerecha', args, line);
          return sim.isAheadBlocked(1);
        },

        hayObstaculoIzquierda(args, line) {
          expectZeroArgs('hayObstaculoIzquierda', args, line);
          return sim.isAheadBlocked(3);
        },

        enMeta(args, line) {
          expectZeroArgs('enMeta', args, line);
          if (!sim.state.meta) return false;
          return sim.state.robot.x === sim.state.meta.x && sim.state.robot.y === sim.state.meta.y;
        },

        hayNodo(args, line) {
          expectZeroArgs('hayNodo', args, line);
          const n = sim.findNodeAt(sim.state.robot.x, sim.state.robot.y);
          return !!(n && !n.active);
        },

        hayCristal(args, line) {
          expectZeroArgs('hayCristal', args, line);
          const c = sim.findCrystalAt(sim.state.robot.x, sim.state.robot.y);
          return !!(c && !c.collected);
        },

        marcar(args, line) {
          expectZeroArgs('marcar', args, line);
          const { x, y } = sim.state.robot;
          if (!sim.hasMarkAt(x, y)) {
            sim.state.marks.push({ x, y });
          }
          return {
            __yieldEvent: { type: 'action', action: 'mark', x, y, line },
            returnValue: undefined
          };
        },

        hayMarca(args, line) {
          expectZeroArgs('hayMarca', args, line);
          return sim.hasMarkAt(sim.state.robot.x, sim.state.robot.y);
        },

        leerCeldas(args, line) {
          expectZeroArgs('leerCeldas', args, line);
          if (!sim.state.celdas) {
            throw new NexusCodeError(
              `Línea ${line}: Este sector no tiene un banco de celdas de energía.`,
              line,
              'leerCeldas() se utiliza en los niveles de datos del Sector 5.',
              'action'
            );
          }
          return [...sim.state.celdas];
        },

        cantidadCeldas(args, line) {
          expectZeroArgs('cantidadCeldas', args, line);
          return sim.state.celdas ? sim.state.celdas.length : 0;
        },

        intercambiar(args, line) {
          if (!sim.state.celdas) {
            throw new NexusCodeError(
              `Línea ${line}: Este sector no tiene celdas de energía para intercambiar.`,
              line,
              'intercambiar(i, j) se utiliza en el Sector 5.',
              'action'
            );
          }
          if (args.length !== 2) {
            throw new NexusCodeError(
              `Línea ${line}: intercambiar(i, j) necesita exactamente 2 índices.`,
              line,
              'Ejemplo: intercambiar(0, 1);',
              'args'
            );
          }
          const i = args[0];
          const j = args[1];
          if (!Number.isInteger(i) || !Number.isInteger(j) || i < 0 || j < 0 || i >= sim.state.celdas.length || j >= sim.state.celdas.length) {
            throw new NexusCodeError(
              `Línea ${line}: Índices fuera de rango en intercambiar(${i}, ${j}).`,
              line,
              `Usa índices entre 0 y ${sim.state.celdas.length - 1}.`,
              'args'
            );
          }
          const tmp = sim.state.celdas[i];
          sim.state.celdas[i] = sim.state.celdas[j];
          sim.state.celdas[j] = tmp;
          return {
            __yieldEvent: { type: 'action', action: 'swap', i, j, celdas: [...sim.state.celdas], line },
            returnValue: undefined
          };
        },

        registrar(args) {
          const text = args.map((a) => (Array.isArray(a) ? JSON.stringify(a) : String(a))).join(' ');
          sim.state.logs.push(text);
          return undefined;
        }
      };
    }

    evaluateCompletion() {
      const onMeta = this.state.meta
        ? (this.state.robot.x === this.state.meta.x && this.state.robot.y === this.state.meta.y)
        : true;
      const allNodesActive = this.state.nodes.every((n) => n.active);
      const cellsSorted = this.areCellsSorted();
      const totalCrystals = this.state.crystals.length;
      const collectedCrystals = this.state.crystals.filter((c) => c.collected).length;
      const allCrystalsCollected = totalCrystals === 0 ? true : collectedCrystals === totalCrystals;

      const reasons = [];
      if (!allNodesActive) {
        const pending = this.state.nodes.filter((n) => !n.active).length;
        reasons.push(`Falta activar ${pending} nodo(s) de energía con activar().`);
      }
      if (!cellsSorted) {
        reasons.push(`Las celdas de energía [${this.state.celdas.join(', ')}] aún no están ordenadas de menor a mayor.`);
      }
      if (!onMeta) {
        reasons.push('El robot debe terminar en la casilla Meta (plataforma verde).');
      }

      return {
        passed: onMeta && allNodesActive && cellsSorted,
        onMeta,
        allNodesActive,
        cellsSorted,
        collectedExtra: allCrystalsCollected && totalCrystals > 0,
        hasExtraCrystal: totalCrystals > 0,
        reasons
      };
    }
  }

  /**
   * Ejecuta sincrónicamente un código en TODOS los escenarios de un nivel (para validación y tests).
   */
  function evaluateCodeOnLevel(level, code) {
    const ast = CN.Parser.parse(code);
    const effectiveLines = ast.effectiveLineCount;

    if (level.limiteLineas && effectiveLines > level.limiteLineas) {
      throw new CN.Errors.NexusCodeError(
        `Usaste ${effectiveLines} líneas de código, pero este nivel permite como máximo ${level.limiteLineas}.`,
        1,
        'Usa un bucle (for o while) o una función para evitar repetir instrucciones.',
        'limit'
      );
    }

    let allExtra = true;
    let hasAnyCrystal = false;
    const scenarioResults = [];

    for (let sIdx = 0; sIdx < level.escenarios.length; sIdx++) {
      const sim = new Simulation(level, sIdx);
      const gen = CN.Interpreter.createExecution(ast, sim.createBuiltins(), CN.MAX_INTERPRETER_STEPS);
      let step = gen.next();
      while (!step.done) {
        step = gen.next();
      }
      const outcome = sim.evaluateCompletion();
      if (outcome.hasExtraCrystal) {
        hasAnyCrystal = true;
        if (!outcome.collectedExtra) allExtra = false;
      }
      scenarioResults.push({
        scenarioIndex: sIdx,
        etiqueta: sim.state.etiqueta,
        outcome,
        logs: sim.state.logs
      });
      if (!outcome.passed) {
        return {
          passed: false,
          stars: 0,
          effectiveLines,
          failedScenario: sIdx,
          reasons: outcome.reasons,
          scenarioResults
        };
      }
    }

    let stars = 1;
    const withinOptimal = !level.lineasOptimas || effectiveLines <= level.lineasOptimas;
    if (withinOptimal) stars++;
    if (hasAnyCrystal && allExtra) stars++;
    // Si un nivel no tiene cristal extra, las 3 estrellas requieren cumplir óptimo (o 2/3 -> garantizamos que todos los niveles tengan cristal para 3 estrellas claras).
    if (!hasAnyCrystal && withinOptimal) stars = 3;

    return {
      passed: true,
      stars,
      effectiveLines,
      withinOptimal,
      collectedExtra: hasAnyCrystal && allExtra,
      scenarioResults
    };
  }

  CN.Simulation = {
    DIR_DELTAS,
    Simulation,
    parseScenario,
    evaluateCodeOnLevel
  };
})(typeof window !== 'undefined' ? window : globalThis);
