/**
 * Persistencia local en localStorage para progreso, estrellas, código guardado y ajustes.
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};
  const STORAGE_KEY = 'codigo_nexus_save_v1';

  function defaultState() {
    return {
      unlockedLevelIds: ['1-1'],
      starsByLevel: {},
      codeByLevel: {},
      seenTutorials: {},
      muted: false,
      speed: 1,
      lastLevelId: '1-1'
    };
  }

  function load() {
    try {
      if (typeof localStorage === 'undefined') return defaultState();
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed || {});
    } catch (_e) {
      return defaultState();
    }
  }

  function save(state) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_e) {
      // Ignora errores de cuota o modo privado sin romper el juego
    }
  }

  function resetAll() {
    const fresh = defaultState();
    save(fresh);
    return fresh;
  }

  CN.Storage = {
    load,
    save,
    resetAll
  };
})(typeof window !== 'undefined' ? window : globalThis);
