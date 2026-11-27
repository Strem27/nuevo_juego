/**
 * Traductor de errores de sintaxis y ejecución a español claro,
 * con número de línea, sugerencia de corrección y detección de errores tipográficos.
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};

  const KNOWN_COMMANDS = [
    'avanzar',
    'girarDerecha',
    'girarIzquierda',
    'recoger',
    'activar',
    'hayObstaculo',
    'hayObstaculoDerecha',
    'hayObstaculoIzquierda',
    'enMeta',
    'hayNodo',
    'hayCristal',
    'marcar',
    'hayMarca',
    'leerCeldas',
    'intercambiar',
    'cantidadCeldas',
    'registrar'
  ];

  function levenshtein(a, b) {
    const la = a.length;
    const lb = b.length;
    const dp = Array.from({ length: la + 1 }, () => new Array(lb + 1).fill(0));
    for (let i = 0; i <= la; i++) dp[i][0] = i;
    for (let j = 0; j <= lb; j++) dp[0][j] = j;
    for (let i = 1; i <= la; i++) {
      for (let j = 1; j <= lb; j++) {
        const cost = a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 0 : 1;
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + cost
        );
      }
    }
    return dp[la][lb];
  }

  function suggestIdentifier(name) {
    if (!name || typeof name !== 'string') return null;
    let best = null;
    let bestDist = Infinity;
    for (const cmd of KNOWN_COMMANDS) {
      const dist = levenshtein(name, cmd);
      if (dist <= 3 && dist < bestDist) {
        bestDist = dist;
        best = cmd;
      }
    }
    return best;
  }

  class NexusCodeError extends Error {
    constructor(message, line, suggestion, kind) {
      super(message);
      this.name = 'NexusCodeError';
      this.line = line || 1;
      this.suggestion = suggestion || '';
      this.kind = kind || 'runtime';
    }
  }

  function formatError(err) {
    if (err instanceof NexusCodeError) {
      return {
        line: err.line,
        message: err.message,
        suggestion: err.suggestion,
        kind: err.kind
      };
    }
    return {
      line: err && err.line ? err.line : 1,
      message: (err && err.message) ? err.message : 'Ocurrió un error inesperado al ejecutar el código.',
      suggestion: 'Revisa la sintaxis de esa línea y vuelve a intentarlo.',
      kind: 'runtime'
    };
  }

  CN.Errors = {
    NexusCodeError,
    KNOWN_COMMANDS,
    suggestIdentifier,
    formatError
  };
})(typeof window !== 'undefined' ? window : globalThis);
