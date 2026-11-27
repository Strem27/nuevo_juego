/**
 * Sistema de partículas para efectos visuales al mover, recoger, activar y ganar.
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};

  class ParticleSystem {
    constructor() {
      this.particles = [];
    }

    emit(x, y, color, count, speed) {
      const n = count || 12;
      const spd = speed || 2.4;
      for (let i = 0; i < n; i++) {
        const angle = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.5;
        const mag = spd * (0.45 + Math.random() * 0.75);
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag - 0.8,
          life: 1,
          decay: 0.02 + Math.random() * 0.02,
          size: 2.2 + Math.random() * 2.8,
          color: color || '#00f5d4'
        });
      }
    }

    updateAndDraw(ctx) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        p.life -= p.decay;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    clear() {
      this.particles = [];
    }
  }

  CN.Particles = ParticleSystem;
})(typeof window !== 'undefined' ? window : globalThis);
