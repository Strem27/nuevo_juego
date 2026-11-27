/**
 * Tokenizador (Lexer) de JavaScript con seguimiento exacto de línea y columna.
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};

  const KEYWORDS = new Set([
    'let', 'const', 'var', 'if', 'else', 'for', 'while',
    'function', 'return', 'break', 'continue', 'true', 'false',
    'null', 'undefined', 'of'
  ]);

  const MULTI_OPS = ['===', '!==', '==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/='];
  const SINGLE_PUNCTS = new Set(['(', ')', '{', '}', '[', ']', ',', ';', '.', ':', '+', '-', '*', '/', '%', '=', '<', '>', '!']);

  function tokenize(source) {
    const { NexusCodeError } = CN.Errors;
    const tokens = [];
    const codeLinesWithTokens = new Set();
    let i = 0;
    let line = 1;
    let col = 1;
    const len = source.length;

    function advance(count) {
      for (let k = 0; k < (count || 1); k++) {
        if (source[i] === '\n') {
          line++;
          col = 1;
        } else {
          col++;
        }
        i++;
      }
    }

    while (i < len) {
      const ch = source[i];

      // Espacios y saltos de línea
      if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
        advance(1);
        continue;
      }

      // Comentarios de línea //
      if (ch === '/' && source[i + 1] === '/') {
        while (i < len && source[i] !== '\n') {
          advance(1);
        }
        continue;
      }

      // Comentarios de bloque /* ... */
      if (ch === '/' && source[i + 1] === '*') {
        const startLine = line;
        advance(2);
        let closed = false;
        while (i < len) {
          if (source[i] === '*' && source[i + 1] === '/') {
            advance(2);
            closed = true;
            break;
          }
          advance(1);
        }
        if (!closed) {
          throw new NexusCodeError(
            `Línea ${startLine}: Hay un comentario /* que nunca se cerró con */.`,
            startLine,
            'Agrega */ al final del comentario.',
            'syntax'
          );
        }
        continue;
      }

      const tokLine = line;
      const tokCol = col;

      // Cadenas de texto
      if (ch === '"' || ch === "'") {
        const quote = ch;
        advance(1);
        let str = '';
        let closed = false;
        while (i < len) {
          const c = source[i];
          if (c === '\n') break;
          if (c === '\\') {
            advance(1);
            if (i < len) {
              const esc = source[i];
              if (esc === 'n') str += '\n';
              else if (esc === 't') str += '\t';
              else str += esc;
              advance(1);
            }
            continue;
          }
          if (c === quote) {
            advance(1);
            closed = true;
            break;
          }
          str += c;
          advance(1);
        }
        if (!closed) {
          throw new NexusCodeError(
            `Línea ${tokLine}: Falta cerrar las comillas (${quote}) en el texto.`,
            tokLine,
            `Añade ${quote} al final de la cadena de texto.`,
            'syntax'
          );
        }
        tokens.push({ type: 'STRING', value: str, line: tokLine, col: tokCol });
        codeLinesWithTokens.add(tokLine);
        continue;
      }

      // Números
      if ((ch >= '0' && ch <= '9')) {
        let numStr = '';
        let hasDot = false;
        while (i < len) {
          const c = source[i];
          if (c >= '0' && c <= '9') {
            numStr += c;
            advance(1);
          } else if (c === '.' && !hasDot && source[i + 1] >= '0' && source[i + 1] <= '9') {
            hasDot = true;
            numStr += c;
            advance(1);
          } else {
            break;
          }
        }
        tokens.push({ type: 'NUMBER', value: Number(numStr), line: tokLine, col: tokCol });
        codeLinesWithTokens.add(tokLine);
        continue;
      }

      // Identificadores y palabras clave
      if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_' || ch === '$') {
        let ident = '';
        while (i < len) {
          const c = source[i];
          if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c === '_' || c === '$') {
            ident += c;
            advance(1);
          } else {
            break;
          }
        }
        const type = KEYWORDS.has(ident) ? 'KEYWORD' : 'IDENT';
        tokens.push({ type, value: ident, line: tokLine, col: tokCol });
        codeLinesWithTokens.add(tokLine);
        continue;
      }

      // Operadores multicarácter
      let matchedMulti = null;
      for (const op of MULTI_OPS) {
        if (source.startsWith(op, i)) {
          matchedMulti = op;
          break;
        }
      }
      if (matchedMulti) {
        tokens.push({ type: 'PUNCT', value: matchedMulti, line: tokLine, col: tokCol });
        codeLinesWithTokens.add(tokLine);
        advance(matchedMulti.length);
        continue;
      }

      // Puntuación / operadores simples
      if (SINGLE_PUNCTS.has(ch)) {
        tokens.push({ type: 'PUNCT', value: ch, line: tokLine, col: tokCol });
        codeLinesWithTokens.add(tokLine);
        advance(1);
        continue;
      }

      throw new NexusCodeError(
        `Línea ${tokLine}: Símbolo no reconocido "${ch}".`,
        tokLine,
        'Elimina ese carácter especial o verifica que no sea una coma, comilla o acento fuera de un texto.',
        'syntax'
      );
    }

    tokens.push({ type: 'EOF', value: '', line, col });
    return {
      tokens,
      effectiveLineCount: codeLinesWithTokens.size
    };
  }

  function countEffectiveLines(source) {
    try {
      return tokenize(source).effectiveLineCount;
    } catch (_e) {
      // Fallback por si el usuario aún escribe código incompleto
      return source
        .split(/\r?\n/)
        .filter((l) => {
          const t = l.trim();
          return t.length > 0 && !t.startsWith('//');
        }).length;
    }
  }

  CN.Lexer = {
    tokenize,
    countEffectiveLines
  };
})(typeof window !== 'undefined' ? window : globalThis);
