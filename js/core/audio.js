/**
 * Sintetizador de efectos de sonido sutiles mediante Web Audio API (sin archivos externos).
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    setMuted(flag) {
      this.muted = !!flag;
    }

    ensureContext() {
      if (this.muted) return null;
      if (typeof window === 'undefined') return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        try {
          this.ctx = new AudioCtx();
        } catch (_e) {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, duration, type, volume, endFreq) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume || 0.06, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playStep() {
      this.tone(280, 0.08, 'triangle', 0.045, 340);
    }

    playTurn() {
      this.tone(360, 0.07, 'sine', 0.035, 290);
    }

    playPickup() {
      this.tone(587, 0.11, 'sine', 0.06, 880);
      setTimeout(() => this.tone(880, 0.14, 'triangle', 0.05, 1174), 70);
    }

    playActivate() {
      this.tone(440, 0.12, 'triangle', 0.06, 660);
      setTimeout(() => this.tone(660, 0.18, 'sine', 0.055, 880), 80);
    }

    playSwap() {
      this.tone(420, 0.09, 'sine', 0.05, 560);
    }

    playError() {
      this.tone(190, 0.18, 'sawtooth', 0.05, 115);
    }

    playWin() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        setTimeout(() => this.tone(n, 0.22, 'triangle', 0.065), idx * 95);
      });
    }
  }

  CN.Audio = new SoundEngine();
})(typeof window !== 'undefined' ? window : globalThis);
