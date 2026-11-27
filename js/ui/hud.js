/**
 * Gestión del HUD: comandos rápidos, pistas progresivas (3), consola de errores y tutoriales.
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};

  const COMMAND_SNIPPETS = {
    avanzar: 'avanzar();\n',
    girarDerecha: 'girarDerecha();\n',
    girarIzquierda: 'girarIzquierda();\n',
    recoger: 'recoger();\n',
    activar: 'activar();\n',
    hayObstaculo: 'hayObstaculo()',
    hayObstaculoDerecha: 'hayObstaculoDerecha()',
    hayObstaculoIzquierda: 'hayObstaculoIzquierda()',
    enMeta: 'enMeta()',
    hayNodo: 'hayNodo()',
    hayCristal: 'hayCristal()',
    marcar: 'marcar();\n',
    hayMarca: 'hayMarca()',
    leerCeldas: 'leerCeldas()',
    intercambiar: 'intercambiar(0, 1);\n'
  };

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  class HUD {
    constructor(els) {
      this.els = els;
      this.revealedHints = 0;
      this.currentLevel = null;
    }

    renderCommands(level, onInsert) {
      this.els.commandsBar.innerHTML = '<span class="commands-label">Comandos:</span>';
      const cmds = level.comandosPermitidos || ['avanzar', 'girarDerecha', 'girarIzquierda', 'recoger', 'activar'];
      for (const cmd of cmds) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'cmd-chip';
        chip.textContent = `${cmd}()`;
        chip.title = `Insertar ${cmd}() en el editor`;
        chip.addEventListener('click', () => {
          onInsert(COMMAND_SNIPPETS[cmd] || `${cmd}();\n`);
        });
        this.els.commandsBar.appendChild(chip);
      }

      // Plantillas táctiles de estructuras JS según el sector desbloqueado
      const syntaxHelpers = [];
      if (level.sector >= 2) {
        syntaxHelpers.push({ label: 'for {...}', code: 'for (let i = 0; i < 3; i++) {\n  \n}\n' });
        syntaxHelpers.push({ label: 'while {...}', code: 'while (!enMeta()) {\n  \n}\n' });
      }
      if (level.sector >= 3) {
        syntaxHelpers.push({ label: 'if / else', code: 'if (hayObstaculo()) {\n  \n} else {\n  \n}\n' });
      }
      if (level.sector >= 4) {
        syntaxHelpers.push({ label: 'function', code: 'function tarea() {\n  \n}\n' });
      }
      for (const syn of syntaxHelpers) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'cmd-chip is-syntax';
        chip.textContent = syn.label;
        chip.title = `Insertar plantilla ${syn.label}`;
        chip.addEventListener('click', () => onInsert(syn.code));
        this.els.commandsBar.appendChild(chip);
      }
    }

    resetForLevel(level, onInsert) {
      this.currentLevel = level;
      this.revealedHints = 0;
      this.els.hintBtn.textContent = `💡 Pista (0/${level.pistas.length})`;
      this.els.hintBtn.disabled = false;
      this.renderCommands(level, onInsert);
      this.showInfo(
        'Sistema listo',
        'Escribe tu programa en el editor y pulsa Ejecutar (Ctrl+Enter) o Paso a paso (F10).'
      );
    }

    revealNextHint() {
      if (!this.currentLevel) return;
      const total = this.currentLevel.pistas.length;
      if (this.revealedHints < total) {
        this.revealedHints++;
      }
      this.els.hintBtn.textContent = `💡 Pista (${this.revealedHints}/${total})`;
      if (this.revealedHints >= total) {
        this.els.hintBtn.disabled = true;
      }

      const items = this.currentLevel.pistas
        .slice(0, this.revealedHints)
        .map((p) => `<li>${escapeHtml(p)}</li>`)
        .join('');

      this.els.feedbackPanel.innerHTML = `
        <div class="feedback-card">
          <div class="feedback-title" style="color:var(--neon-amber);">
            <span>💡 Pistas (${this.revealedHints} de ${total})</span>
          </div>
          <ol class="hints-list">${items}</ol>
        </div>
      `;
    }

    showInfo(title, message, logs) {
      const logsHtml = logs && logs.length
        ? `<div class="logs-output"><strong>Registro:</strong><br>${logs.map(escapeHtml).join('<br>')}</div>`
        : '';
      this.els.feedbackPanel.innerHTML = `
        <div class="feedback-card">
          <div class="feedback-title" style="color:var(--neon-blue);">${escapeHtml(title)}</div>
          <div>${escapeHtml(message)}</div>
          ${logsHtml}
        </div>
      `;
    }

    showError(errObj, logs) {
      const logsHtml = logs && logs.length
        ? `<div class="logs-output"><strong>Registro previo:</strong><br>${logs.map(escapeHtml).join('<br>')}</div>`
        : '';
      this.els.feedbackPanel.innerHTML = `
        <div class="feedback-card is-error">
          <div class="feedback-title" style="color:var(--neon-rose);">
            <span>⚠ Error en línea ${errObj.line || 1}</span>
          </div>
          <div>${escapeHtml(errObj.message)}</div>
          ${errObj.suggestion ? `<div class="feedback-suggestion"><strong>Cómo corregirlo:</strong> ${escapeHtml(errObj.suggestion)}</div>` : ''}
          ${logsHtml}
        </div>
      `;
    }

    showSuccess(summary, result) {
      const criteria = [
        `<span class="criterion-ok">★ Objetivo completado</span>`,
        result.withinOptimal
          ? `<span class="criterion-ok">★ Líneas óptimas (${result.effectiveLines})</span>`
          : `<span>☆ Líneas (${result.effectiveLines}${this.currentLevel.lineasOptimas ? ` / ≤${this.currentLevel.lineasOptimas}` : ''})</span>`,
        result.collectedExtra
          ? `<span class="criterion-ok">★ Cristal recogido</span>`
          : `<span>☆ Cristal extra</span>`
      ].join('');

      this.els.feedbackPanel.innerHTML = `
        <div class="feedback-card is-success">
          <div class="feedback-title" style="color:var(--neon-emerald);">
            <span>✓ ¡Nivel completado! (${'★'.repeat(result.stars)}${'☆'.repeat(3 - result.stars)})</span>
          </div>
          <div>${escapeHtml(summary)}</div>
          <div class="star-criteria">${criteria}</div>
        </div>
      `;
    }
  }

  CN.HUD = HUD;
})(typeof window !== 'undefined' ? window : globalThis);
