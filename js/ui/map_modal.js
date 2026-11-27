/**
 * Modal interactivo del mapa de sectores y niveles desbloqueados.
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};

  class MapModal {
    constructor(modalEl, containerEl, closeBtn, onSelectLevel) {
      this.modal = modalEl;
      this.container = containerEl;
      this.closeBtn = closeBtn;
      this.onSelectLevel = onSelectLevel;

      this.closeBtn.addEventListener('click', () => this.close());
      this.modal.addEventListener('click', (e) => {
        if (e.target === this.modal) this.close();
      });
    }

    open(saveState, currentLevelId) {
      this.render(saveState, currentLevelId);
      this.modal.hidden = false;
      this.closeBtn.focus();
    }

    close() {
      this.modal.hidden = true;
    }

    render(saveState, currentLevelId) {
      const unlocked = new Set(saveState.unlockedLevelIds || ['1-1']);
      const starsMap = saveState.starsByLevel || {};
      this.container.innerHTML = '';

      for (const sector of CN.SECTORS) {
        const sectorLevels = CN.LEVELS.filter((l) => l.sector === sector.id);
        const card = document.createElement('div');
        card.className = 'sector-card';

        const head = document.createElement('div');
        head.className = 'sector-card-head';
        head.innerHTML = `<h3>Sector ${sector.id}: ${sector.nombre}</h3><span class="sector-theme">${sector.tema}</span>`;
        card.appendChild(head);

        const row = document.createElement('div');
        row.className = 'levels-row';

        if (sectorLevels.length === 0) {
          const empty = document.createElement('span');
          empty.style.color = 'var(--text-muted)';
          empty.style.fontSize = '0.82rem';
          empty.textContent = 'Próximamente en la secuencia de construcción.';
          row.appendChild(empty);
        }

        for (const lvl of sectorLevels) {
          const isUnlocked = unlocked.has(lvl.id);
          const stars = starsMap[lvl.id] || 0;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'level-tile' + (lvl.id === currentLevelId ? ' is-current' : '');
          btn.disabled = !isUnlocked;

          const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
          btn.innerHTML = `
            <span style="font-size:0.76rem;color:var(--neon-blue);font-weight:700;">Nivel ${lvl.id} ${isUnlocked ? '' : '🔒'}</span>
            <span style="font-size:0.86rem;font-weight:600;">${lvl.titulo}</span>
            <span class="level-tile-stars">${starStr}</span>
          `;
          btn.addEventListener('click', () => {
            this.close();
            this.onSelectLevel(lvl.id);
          });
          row.appendChild(btn);
        }

        card.appendChild(row);
        this.container.appendChild(card);
      }
    }
  }

  CN.MapModal = MapModal;
})(typeof window !== 'undefined' ? window : globalThis);
