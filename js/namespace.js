/**
 * Espacio de nombres global compatible con navegador (file://) y Node.js (tests).
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};
  CN.VERSION = '1.0.0';
  CN.MAX_INTERPRETER_STEPS = 1800;
})(typeof window !== 'undefined' ? window : globalThis);
