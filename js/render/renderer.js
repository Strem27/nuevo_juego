/**
 * Renderizador principal del escenario isométrico con interpolación de movimiento y banco de celdas.
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};

  class StageRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.particles = new CN.Particles();
      this.simState = null;

      this.visualRobot = { x: 0, y: 0, dir: 0 };
      this.targetRobot = { x: 0, y: 0, dir: 0 };
      this.highlightSwap = null;
      this.rafId = null;
      this.lastMetrics = null;
    }

    setState(simState, instant) {
      this.simState = simState;
      this.targetRobot = { ...simState.robot };
      if (instant) {
        this.visualRobot = { ...simState.robot };
      }
    }

    triggerEffect(event) {
      if (!this.lastMetrics || !event) return;
      const iso = CN.Isometric.gridToIso(
        event.x !== undefined ? event.x : this.targetRobot.x,
        event.y !== undefined ? event.y : this.targetRobot.y,
        this.lastMetrics
      );
      if (event.action === 'pickup') {
        this.particles.emit(iso.x, iso.y - 14, '#38bdf8', 18, 2.8);
      } else if (event.action === 'activate') {
        this.particles.emit(iso.x, iso.y - 16, '#00f5d4', 22, 3.1);
      } else if (event.action === 'mark') {
        this.particles.emit(iso.x, iso.y, '#f472b6', 10, 1.8);
      } else if (event.action === 'swap') {
        this.highlightSwap = { i: event.i, j: event.j, until: performance.now() + 500 };
      } else if (event.action === 'win') {
        this.particles.emit(iso.x, iso.y - 20, '#10b981', 30, 3.8);
        this.particles.emit(iso.x, iso.y - 24, '#00f5d4', 24, 3.2);
      } else if (event.action === 'error') {
        this.particles.emit(iso.x, iso.y - 12, '#f43f5e', 20, 2.8);
      }
    }

    start() {
      if (this.rafId) return;
      const loop = (time) => {
        this.draw(time);
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    stop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    resizeIfNeeded() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(220, rect.width);
      const cssH = Math.max(180, rect.height);
      const targetW = Math.floor(cssW * dpr);
      const targetH = Math.floor(cssH * dpr);
      if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
      }
      return { width: cssW, height: cssH, dpr };
    }

    drawCellsBar(ctx, width, height, celdas, time) {
      if (!celdas || celdas.length === 0) return;
      const compact = width < 440;
      const barH = compact ? 48 : 58;
      const y0 = height - barH - 8;
      const gap = compact ? 6 : 8;
      const boxW = Math.max(32, Math.min(54, Math.floor((width - 36) / celdas.length) - gap));
      const totalW = celdas.length * (boxW + gap) - gap;
      const x0 = (width - totalW) * 0.5;

      ctx.save();
      ctx.fillStyle = 'rgba(10, 16, 32, 0.85)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x0 - 12, y0 - 18, totalW + 24, barH + 22, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = `600 ${compact ? 10 : 11}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(compact ? 'Celdas (menor a mayor)' : 'Celdas de Energía (ordenar de menor a mayor)', width * 0.5, y0 - 5);

      const swapping = this.highlightSwap && time < this.highlightSwap.until;
      const boxH = compact ? 34 : 40;
      for (let i = 0; i < celdas.length; i++) {
        const bx = x0 + i * (boxW + gap);
        const isSwap = swapping && (i === this.highlightSwap.i || i === this.highlightSwap.j);
        ctx.fillStyle = isSwap ? 'rgba(0, 245, 212, 0.24)' : 'rgba(30, 41, 59, 0.9)';
        ctx.strokeStyle = isSwap ? '#00f5d4' : 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = isSwap ? 2 : 1;
        ctx.beginPath();
        ctx.roundRect(bx, y0 + 2, boxW, boxH, 7);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = `700 ${compact ? 13 : 15}px Consolas, monospace`;
        ctx.fillText(String(celdas[i]), bx + boxW * 0.5, y0 + (compact ? 20 : 24));

        ctx.fillStyle = '#64748b';
        ctx.font = '600 10px Consolas, monospace';
        ctx.fillText(`[${i}]`, bx + boxW * 0.5, y0 + (compact ? 32 : 38));
      }
      ctx.restore();
    }

    draw(time) {
      const { width, height, dpr } = this.resizeIfNeeded();
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(dpr, dpr);

      // Fondo espacial sutil
      const grad = ctx.createRadialGradient(width * 0.5, height * 0.45, 20, width * 0.5, height * 0.5, Math.max(width, height) * 0.75);
      grad.addColorStop(0, '#0f1c36');
      grad.addColorStop(1, '#060a14');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      if (!this.simState) {
        ctx.restore();
        return;
      }

      // Interpolación suave del robot
      this.visualRobot.x += (this.targetRobot.x - this.visualRobot.x) * 0.28;
      this.visualRobot.y += (this.targetRobot.y - this.visualRobot.y) * 0.28;
      this.visualRobot.dir = this.targetRobot.dir;

      const { rows, cols, grid, meta, nodes, crystals, marks, celdas } = this.simState;
      const metrics = CN.Isometric.computeMetrics(width, height, cols, rows, !!(celdas && celdas.length));
      this.lastMetrics = metrics;

      // Pasada 1: Todas las baldosas del suelo, meta y marcas (nunca tapadas por muros)
      const maxDiag = rows + cols - 2;
      for (let d = 0; d <= maxDiag; d++) {
        for (let y = 0; y < rows; y++) {
          const x = d - y;
          if (x < 0 || x >= cols) continue;
          const cell = grid[y][x];
          if (cell === '#') continue;

          const iso = CN.Isometric.gridToIso(x, y, metrics);
          CN.Isometric.drawFloorTile(ctx, iso.x, iso.y, metrics.tileW, metrics.tileH, (x + y) % 2 === 0);

          if (meta && meta.x === x && meta.y === y) {
            CN.Isometric.drawMetaPad(ctx, iso.x, iso.y, metrics.tileW, metrics.tileH, time);
          }

          if (marks.some((m) => m.x === x && m.y === y)) {
            CN.Isometric.drawMark(ctx, iso.x, iso.y, metrics.tileW, metrics.tileH);
          }
        }
      }

      // Pasada 2: Elementos 3D ordenados por profundidad (muros, obstáculos, nodos, cristales y robot)
      const drawables = [];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const cell = grid[y][x];
          const iso = CN.Isometric.gridToIso(x, y, metrics);
          const baseDepth = x + y;

          if (cell === '#') {
            drawables.push({
              depth: baseDepth,
              draw: () => CN.Isometric.drawWall(ctx, iso.x, iso.y, metrics.tileW, metrics.tileH)
            });
            continue;
          }

          if (cell === 'X') {
            drawables.push({
              depth: baseDepth + 0.01,
              draw: () => CN.Isometric.drawObstacle(ctx, iso.x, iso.y, metrics.tileW, metrics.tileH, time)
            });
          }

          const node = nodes.find((n) => n.x === x && n.y === y);
          if (node) {
            drawables.push({
              depth: baseDepth + 0.01,
              draw: () => CN.Isometric.drawNode(ctx, iso.x, iso.y, metrics.tileW, metrics.tileH, node.active, time)
            });
          }

          const crystal = crystals.find((c) => c.x === x && c.y === y && !c.collected);
          if (crystal) {
            drawables.push({
              depth: baseDepth + 0.01,
              draw: () => CN.Isometric.drawCrystal(ctx, iso.x, iso.y, metrics.tileW, metrics.tileH, time)
            });
          }
        }
      }

      const robIso = CN.Isometric.gridToIso(this.visualRobot.x, this.visualRobot.y, metrics);
      drawables.push({
        depth: this.visualRobot.x + this.visualRobot.y + 0.05,
        draw: () => CN.Isometric.drawRobot(ctx, robIso.x, robIso.y, metrics.tileW, metrics.tileH, this.visualRobot.dir, time)
      });

      drawables.sort((a, b) => a.depth - b.depth);
      for (const item of drawables) {
        item.draw();
      }

      // Partículas
      this.particles.updateAndDraw(ctx);

      // Celdas de energía (Sector 5)
      if (celdas && celdas.length) {
        this.drawCellsBar(ctx, width, height, celdas, time);
      }

      ctx.restore();
    }
  }

  CN.Renderer = StageRenderer;
})(typeof window !== 'undefined' ? window : globalThis);
