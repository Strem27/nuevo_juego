/**
 * Controlador principal de Código Nexus.
 * Orquesta niveles, simulación, intérprete paso a paso, renderizador, audio y progreso.
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};

  const DIR_NAMES = ['Este →', 'Sur ↓', 'Oeste ←', 'Norte ↑'];

  function boot() {
    const els = {
      headerLevelBadge: document.getElementById('header-level-badge'),
      totalStarsPill: document.getElementById('total-stars-pill'),
      btnMap: document.getElementById('btn-map'),
      btnTutorial: document.getElementById('btn-tutorial'),
      btnSpeed: document.getElementById('btn-speed'),
      btnMute: document.getElementById('btn-mute'),
      workspace: document.getElementById('workspace'),
      mobileTabs: Array.from(document.querySelectorAll('#mobile-view-tabs .mobile-tab')),
      stageHeader: document.querySelector('.stage-header'),
      btnToggleStory: document.getElementById('btn-toggle-story'),
      missionTitle: document.getElementById('mission-title'),
      missionStory: document.getElementById('mission-story'),
      missionObjective: document.getElementById('mission-objective'),
      scenarioBar: document.getElementById('scenario-bar'),
      canvas: document.getElementById('stage-canvas'),
      victoryOverlay: document.getElementById('victory-overlay'),
      victoryStars: document.getElementById('victory-stars'),
      victorySummary: document.getElementById('victory-summary'),
      victoryCriteria: document.getElementById('victory-criteria'),
      btnReplayLevel: document.getElementById('btn-replay-level'),
      btnNextLevel: document.getElementById('btn-next-level'),
      robotStatus: document.getElementById('robot-status'),
      commandsBar: document.getElementById('commands-bar'),
      lineCounter: document.getElementById('line-counter'),
      editorGutter: document.getElementById('editor-gutter'),
      editorLinesBg: document.getElementById('editor-lines-bg'),
      codeInput: document.getElementById('code-input'),
      btnRun: document.getElementById('btn-run'),
      btnStep: document.getElementById('btn-step'),
      btnStop: document.getElementById('btn-stop'),
      btnReset: document.getElementById('btn-reset'),
      btnHint: document.getElementById('btn-hint'),
      feedbackPanel: document.getElementById('feedback-panel'),
      mapModal: document.getElementById('map-modal'),
      mapSectorsContainer: document.getElementById('map-sectors-container'),
      btnCloseMap: document.getElementById('btn-close-map'),
      tutorialModal: document.getElementById('tutorial-modal'),
      tutorialTitle: document.getElementById('tutorial-title'),
      tutorialSubtitle: document.getElementById('tutorial-subtitle'),
      tutorialBody: document.getElementById('tutorial-body'),
      tutorialExample: document.getElementById('tutorial-example'),
      btnCloseTutorial: document.getElementById('btn-close-tutorial')
    };

    const saveState = CN.Storage.load();
    CN.Audio.setMuted(!!saveState.muted);

    const renderer = new CN.Renderer(els.canvas);
    renderer.start();

    const hud = new CN.HUD({
      commandsBar: els.commandsBar,
      hintBtn: els.btnHint,
      feedbackPanel: els.feedbackPanel
    });

    const editor = new CN.CodeEditor(
      els.codeInput,
      els.editorGutter,
      els.editorLinesBg,
      els.lineCounter,
      (code) => {
        if (currentLevel) {
          saveState.codeByLevel[currentLevel.id] = code;
          CN.Storage.save(saveState);
        }
      }
    );

    const mapModal = new CN.MapModal(
      els.mapModal,
      els.mapSectorsContainer,
      els.btnCloseMap,
      (levelId) => loadLevel(levelId)
    );

    let currentLevel = null;
    let activeScenarioIdx = 0;
    let sim = null;
    let runState = null; // { mode: 'auto'|'step', gen, ast, scenarioIdx, timerId }

    function updateHeaderMeta() {
      const totalEarned = Object.values(saveState.starsByLevel || {}).reduce((a, b) => a + b, 0);
      const maxStars = CN.LEVELS.length * 3;
      els.totalStarsPill.textContent = `★ ${totalEarned} / ${maxStars}`;
      els.btnMute.textContent = saveState.muted ? 'Sonido: Off' : 'Sonido: On';
      els.btnMute.setAttribute('aria-pressed', String(!!saveState.muted));
      els.btnSpeed.textContent = `Velocidad: ${saveState.speed === 2 ? '2x' : '1x'}`;
    }

    function updateRobotStatus(extra) {
      if (!sim) return;
      const r = sim.state.robot;
      const nodesDone = sim.state.nodes.filter((n) => n.active).length;
      const nodesTotal = sim.state.nodes.length;
      const nodeText = nodesTotal > 0 ? ` · Nodos: ${nodesDone}/${nodesTotal}` : '';
      const prefix = extra ? `${extra} · ` : '';
      els.robotStatus.textContent = `${prefix}Pos (${r.x},${r.y}) · Mirando ${DIR_NAMES[r.dir]}${nodeText}`;
    }

    function renderScenarioTabs() {
      els.scenarioBar.innerHTML = '';
      if (!currentLevel || currentLevel.escenarios.length <= 1) return;
      currentLevel.escenarios.forEach((sc, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'scenario-btn' + (idx === activeScenarioIdx ? ' is-active' : '');
        btn.textContent = `${idx + 1}. ${sc.etiqueta || 'Caso ' + (idx + 1)}`;
        btn.addEventListener('click', () => {
          if (runState && runState.mode === 'auto') return;
          stopExecution(true);
          activeScenarioIdx = idx;
          resetSimulation(true);
          renderScenarioTabs();
        });
        els.scenarioBar.appendChild(btn);
      });
    }

    function openTutorial(conceptKey, markSeen) {
      const tut = CN.TUTORIALS[conceptKey];
      if (!tut) return;
      els.tutorialTitle.textContent = tut.titulo;
      els.tutorialSubtitle.textContent = tut.subtitulo;
      els.tutorialBody.textContent = tut.cuerpo;
      els.tutorialExample.textContent = tut.ejemplo;
      els.tutorialModal.hidden = false;
      els.btnCloseTutorial.focus();
      if (markSeen) {
        saveState.seenTutorials[conceptKey] = true;
        CN.Storage.save(saveState);
      }
    }

    function closeTutorial() {
      els.tutorialModal.hidden = true;
      els.codeInput.focus();
    }

    function setControlsRunning(isAutoRunning, isStepping) {
      els.btnRun.disabled = isAutoRunning;
      els.btnStep.disabled = isAutoRunning;
      els.btnStop.disabled = !isAutoRunning && !isStepping;
    }

    function stopExecution(silent) {
      if (runState && runState.timerId) {
        clearTimeout(runState.timerId);
      }
      runState = null;
      editor.setHighlight(null, null);
      setControlsRunning(false, false);
      if (!silent) {
        hud.showInfo('Ejecución detenida', 'Puedes editar tu código o pulsar Reiniciar para volver al inicio.');
        updateRobotStatus('Detenido');
      }
    }

    function resetSimulation(instant) {
      stopExecution(true);
      els.victoryOverlay.hidden = true;
      sim = new CN.Simulation.Simulation(currentLevel, activeScenarioIdx);
      renderer.particles.clear();
      renderer.setState(sim.state, instant !== false);
      updateRobotStatus('Listo');
    }

    function handleActionEffects(ev) {
      if (!ev || ev.type !== 'action') return;
      if (ev.action === 'move') CN.Audio.playStep();
      else if (ev.action === 'turn') CN.Audio.playTurn();
      else if (ev.action === 'pickup') CN.Audio.playPickup();
      else if (ev.action === 'activate') CN.Audio.playActivate();
      else if (ev.action === 'swap') CN.Audio.playSwap();
      renderer.triggerEffect(ev);
    }

    function handleRuntimeError(err) {
      const errObj = CN.Errors.formatError(err);
      CN.Audio.playError();
      renderer.triggerEffect({ action: 'error' });
      editor.setHighlight(null, errObj.line);
      hud.showError(errObj, sim ? sim.state.logs : []);
      stopExecutionButKeepHighlight(errObj.line);
      updateRobotStatus('Error en línea ' + errObj.line);
    }

    function stopExecutionButKeepHighlight(errorLine) {
      if (runState && runState.timerId) {
        clearTimeout(runState.timerId);
      }
      runState = null;
      setControlsRunning(false, false);
      editor.setHighlight(null, errorLine);
    }

    function finishLevelSuccess(result) {
      stopExecution(true);
      CN.Audio.playWin();
      renderer.triggerEffect({ action: 'win', x: sim.state.robot.x, y: sim.state.robot.y });

      const prevStars = saveState.starsByLevel[currentLevel.id] || 0;
      if (result.stars > prevStars) {
        saveState.starsByLevel[currentLevel.id] = result.stars;
      }

      const idx = CN.LEVELS.findIndex((l) => l.id === currentLevel.id);
      const nextLvl = idx >= 0 && idx + 1 < CN.LEVELS.length ? CN.LEVELS[idx + 1] : null;
      if (nextLvl && !saveState.unlockedLevelIds.includes(nextLvl.id)) {
        saveState.unlockedLevelIds.push(nextLvl.id);
      }
      CN.Storage.save(saveState);
      updateHeaderMeta();

      const summary = currentLevel.escenarios.length > 1
        ? `¡Superaste los ${currentLevel.escenarios.length} escenarios usando ${result.effectiveLines} líneas!`
        : `¡Nivel completado con ${result.effectiveLines} líneas de código!`;

      hud.showSuccess(summary, result);

      els.victoryStars.textContent = '★'.repeat(result.stars) + '☆'.repeat(3 - result.stars);
      els.victorySummary.textContent = summary;
      els.victoryCriteria.innerHTML = `
        <span class="criterion-ok">★ Meta y nodos</span>
        <span class="${result.withinOptimal ? 'criterion-ok' : ''}">${result.withinOptimal ? '★' : '☆'} Pocas líneas (${result.effectiveLines}${currentLevel.lineasOptimas ? '/' + currentLevel.lineasOptimas : ''})</span>
        <span class="${result.collectedExtra ? 'criterion-ok' : ''}">${result.collectedExtra ? '★' : '☆'} Cristal extra</span>
      `;
      els.btnNextLevel.hidden = !nextLvl;
      els.victoryOverlay.hidden = false;
      updateRobotStatus('¡Completado!');
    }

    function validateAllAndComplete() {
      try {
        const res = CN.Simulation.evaluateCodeOnLevel(currentLevel, editor.getValue());
        if (res.passed) {
          finishLevelSuccess(res);
        } else {
          // Si falló otro escenario, cambiamos la vista a ese escenario para mostrar exactamente qué ocurrió
          if (res.failedScenario !== activeScenarioIdx) {
            activeScenarioIdx = res.failedScenario;
            renderScenarioTabs();
            sim = new CN.Simulation.Simulation(currentLevel, activeScenarioIdx);
            renderer.setState(sim.state, true);
          }
          CN.Audio.playError();
          const msg = res.reasons.join(' ');
          const extra = currentLevel.escenarios.length > 1
            ? `Fallo en escenario ${res.failedScenario + 1} (${currentLevel.escenarios[res.failedScenario].etiqueta}). `
            : '';
          hud.showError({
            line: 1,
            message: extra + msg,
            suggestion: currentLevel.escenarios.length > 1
              ? 'Tu programa debe adaptarse a todos los escenarios usando sensores como hayObstaculo() o arreglos dinámicos.'
              : 'Revisa los objetivos pendientes (nodos naranja, celdas por ordenar o casilla Meta).'
          }, sim.state.logs);
          stopExecution(true);
          updateRobotStatus('Objetivo incompleto');
        }
      } catch (err) {
        handleRuntimeError(err);
      }
    }

    function prepareRun(mode) {
      const code = editor.getValue();
      let ast;
      try {
        ast = CN.Parser.parse(code);
      } catch (err) {
        handleRuntimeError(err);
        return null;
      }

      if (currentLevel.limiteLineas && ast.effectiveLineCount > currentLevel.limiteLineas) {
        handleRuntimeError(new CN.Errors.NexusCodeError(
          `Usaste ${ast.effectiveLineCount} líneas de código y el límite de este nivel es ${currentLevel.limiteLineas}.`,
          1,
          'Usa un bucle (for / while) o una función para reducir líneas.',
          'limit'
        ));
        return null;
      }

      activeScenarioIdx = 0;
      renderScenarioTabs();
      resetSimulation(true);

      const gen = CN.Interpreter.createExecution(ast, sim.createBuiltins(), CN.MAX_INTERPRETER_STEPS);
      runState = { mode, gen, ast, scenarioIdx: 0, timerId: null };
      setControlsRunning(mode === 'auto', mode === 'step');
      return runState;
    }

    function advanceSingleStep(autoContinue) {
      if (!runState) return;
      const delay = saveState.speed === 2 ? 175 : 390;

      let stepRes;
      try {
        // Avanzamos hasta la próxima acción o traza observable
        while (true) {
          stepRes = runState.gen.next();
          if (stepRes.done) break;
          const ev = stepRes.value;
          if (ev && (ev.type === 'action' || ev.type === 'trace')) {
            if (ev.line) editor.setHighlight(ev.line, null);
            if (ev.type === 'action') {
              handleActionEffects(ev);
              renderer.setState(sim.state, false);
              updateRobotStatus(autoContinue ? 'Ejecutando' : `Paso línea ${ev.line}`);
              break;
            }
            // En modo paso a paso, detenerse también en trazas de control (if/for/while) da feedback claro
            if (!autoContinue && ev.type === 'trace') {
              updateRobotStatus(`Evaluando línea ${ev.line}`);
              break;
            }
          }
        }
      } catch (err) {
        handleRuntimeError(err);
        return;
      }

      if (stepRes.done) {
        const outcome = sim.evaluateCompletion();
        if (!outcome.passed) {
          CN.Audio.playError();
          const scLabel = currentLevel.escenarios.length > 1
            ? `Escenario ${runState.scenarioIdx + 1} (${sim.state.etiqueta}): `
            : '';
          hud.showError({
            line: 1,
            message: scLabel + outcome.reasons.join(' '),
            suggestion: 'Ajusta tu código y vuelve a probar.'
          }, sim.state.logs);
          stopExecution(true);
          updateRobotStatus('Objetivo incompleto');
          return;
        }

        // Si hay más escenarios por validar, pasamos visualmente al siguiente en modo auto, o validamos todos
        if (autoContinue && runState.scenarioIdx + 1 < currentLevel.escenarios.length) {
          const nextSc = runState.scenarioIdx + 1;
          activeScenarioIdx = nextSc;
          renderScenarioTabs();
          sim = new CN.Simulation.Simulation(currentLevel, nextSc);
          renderer.setState(sim.state, true);
          runState.scenarioIdx = nextSc;
          runState.gen = CN.Interpreter.createExecution(runState.ast, sim.createBuiltins(), CN.MAX_INTERPRETER_STEPS);
          hud.showInfo('Escenario superado', `Validando escenario ${nextSc + 1} de ${currentLevel.escenarios.length}...`, sim.state.logs);
          runState.timerId = setTimeout(() => advanceSingleStep(true), delay);
          return;
        }

        validateAllAndComplete();
        return;
      }

      if (autoContinue && runState) {
        runState.timerId = setTimeout(() => advanceSingleStep(true), delay);
      }
    }

    function setMobileView(view) {
      if (!els.workspace) return;
      els.workspace.setAttribute('data-mobile-view', view);
      els.mobileTabs.forEach((tab) => {
        const active = tab.getAttribute('data-view') === view;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
      });
    }

    function ensureStageVisibleOnMobile() {
      if (window.innerWidth <= 768 && els.workspace && els.workspace.getAttribute('data-mobile-view') === 'editor') {
        setMobileView('split');
      }
    }

    function runAll() {
      stopExecution(true);
      ensureStageVisibleOnMobile();
      const st = prepareRun('auto');
      if (!st) return;
      hud.showInfo('Ejecutando programa', 'Observa al robot R-09 y el resaltado de línea en tiempo real.');
      advanceSingleStep(true);
    }

    function stepOnce() {
      ensureStageVisibleOnMobile();
      if (!runState || runState.mode !== 'step') {
        stopExecution(true);
        const st = prepareRun('step');
        if (!st) return;
        hud.showInfo('Modo paso a paso', 'Pulsa "Paso a paso" o F10 para avanzar una instrucción cada vez.');
      }
      advanceSingleStep(false);
    }

    function loadLevel(levelId) {
      const found = CN.LEVELS.find((l) => l.id === levelId) || CN.LEVELS[0];
      currentLevel = found;
      activeScenarioIdx = 0;

      saveState.lastLevelId = found.id;
      CN.Storage.save(saveState);

      const sector = CN.SECTORS.find((s) => s.id === found.sector);
      els.headerLevelBadge.textContent = `Sector ${found.sector}: ${sector ? sector.nombre : ''} · Nivel ${found.id}`;
      els.missionTitle.textContent = `${found.id} · ${found.titulo}`;
      els.missionStory.textContent = found.historia;
      els.missionObjective.textContent = `Objetivo: ${found.objetivo}`;

      const savedCode = saveState.codeByLevel[found.id];
      editor.setValue(savedCode !== undefined ? savedCode : found.codigoInicial);
      editor.setLineLimits(found.lineasOptimas, found.limiteLineas);

      hud.resetForLevel(found, (snippet) => editor.insertAtCursor(snippet));
      renderScenarioTabs();
      resetSimulation(true);
      updateHeaderMeta();

      if (found.concepto && !saveState.seenTutorials[found.concepto]) {
        openTutorial(found.concepto, true);
      }
    }

    // Eventos de botones y atajos globales
    els.btnRun.addEventListener('click', runAll);
    els.btnStep.addEventListener('click', stepOnce);
    els.btnStop.addEventListener('click', () => stopExecution(false));
    els.btnReset.addEventListener('click', () => {
      resetSimulation(true);
      hud.showInfo('Simulación reiniciada', 'El robot R-09 volvió a su punto de partida.');
    });
    els.btnHint.addEventListener('click', () => hud.revealNextHint());

    els.btnMap.addEventListener('click', () => mapModal.open(saveState, currentLevel ? currentLevel.id : '1-1'));
    els.btnTutorial.addEventListener('click', () => {
      if (currentLevel) openTutorial(currentLevel.concepto, false);
    });
    els.btnCloseTutorial.addEventListener('click', closeTutorial);
    els.tutorialModal.addEventListener('click', (e) => {
      if (e.target === els.tutorialModal) closeTutorial();
    });

    els.btnMute.addEventListener('click', () => {
      saveState.muted = !saveState.muted;
      CN.Audio.setMuted(saveState.muted);
      CN.Storage.save(saveState);
      updateHeaderMeta();
    });

    els.btnSpeed.addEventListener('click', () => {
      saveState.speed = saveState.speed === 2 ? 1 : 2;
      CN.Storage.save(saveState);
      updateHeaderMeta();
    });

    els.btnReplayLevel.addEventListener('click', () => resetSimulation(true));
    els.btnNextLevel.addEventListener('click', () => {
      const idx = CN.LEVELS.findIndex((l) => l.id === currentLevel.id);
      if (idx >= 0 && idx + 1 < CN.LEVELS.length) {
        loadLevel(CN.LEVELS[idx + 1].id);
      }
    });

    els.mobileTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        setMobileView(tab.getAttribute('data-view') || 'split');
      });
    });

    if (els.btnToggleStory && els.stageHeader) {
      els.btnToggleStory.addEventListener('click', () => {
        const collapsed = els.stageHeader.classList.toggle('is-collapsed');
        els.btnToggleStory.textContent = collapsed ? 'Ver info' : 'Ocultar info';
        els.btnToggleStory.setAttribute('aria-expanded', String(!collapsed));
      });
    }

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runAll();
      } else if (e.key === 'F10') {
        e.preventDefault();
        stepOnce();
      } else if (e.key === 'Escape') {
        if (!els.mapModal.hidden) mapModal.close();
        if (!els.tutorialModal.hidden) closeTutorial();
      }
    });

    const initialId = CN.LEVELS.some((l) => l.id === saveState.lastLevelId) ? saveState.lastLevelId : CN.LEVELS[0].id;
    loadLevel(initialId);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
