/**
 * Editor de código con numeración de líneas, resaltado de línea activa/error y atajos de teclado.
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};

  class CodeEditor {
    constructor(textareaEl, gutterEl, linesBgEl, counterEl, onChange) {
      this.textarea = textareaEl;
      this.gutter = gutterEl;
      this.linesBg = linesBgEl;
      this.counter = counterEl;
      this.onChange = onChange || (() => {});

      this.activeLine = null;
      this.errorLine = null;
      this.maxLines = null;
      this.optimalLines = null;

      this.bindEvents();
      this.refreshVisuals();
    }

    bindEvents() {
      this.textarea.addEventListener('input', () => {
        this.errorLine = null;
        this.refreshVisuals();
        this.onChange(this.getValue());
      });

      this.textarea.addEventListener('scroll', () => {
        this.gutter.scrollTop = this.textarea.scrollTop;
        this.linesBg.scrollTop = this.textarea.scrollTop;
      });

      this.textarea.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
          e.preventDefault();
          this.insertAtCursor('  ');
        }
      });
    }

    getValue() {
      return this.textarea.value;
    }

    setValue(code) {
      this.textarea.value = code || '';
      this.activeLine = null;
      this.errorLine = null;
      this.refreshVisuals();
    }

    setLineLimits(optimalLines, maxLines) {
      this.optimalLines = optimalLines || null;
      this.maxLines = maxLines || null;
      this.updateCounter();
    }

    setHighlight(activeLine, errorLine) {
      this.activeLine = activeLine || null;
      this.errorLine = errorLine || null;
      this.refreshVisuals();
      if (this.activeLine) {
        this.scrollToLine(this.activeLine);
      } else if (this.errorLine) {
        this.scrollToLine(this.errorLine);
      }
    }

    scrollToLine(line) {
      const targetTop = Math.max(0, (line - 2) * 24);
      const viewTop = this.textarea.scrollTop;
      const viewBottom = viewTop + this.textarea.clientHeight - 24;
      if (targetTop < viewTop || targetTop > viewBottom) {
        this.textarea.scrollTop = targetTop;
        this.gutter.scrollTop = targetTop;
        this.linesBg.scrollTop = targetTop;
      }
    }

    insertAtCursor(text) {
      const start = this.textarea.selectionStart;
      const end = this.textarea.selectionEnd;
      const val = this.textarea.value;
      this.textarea.value = val.slice(0, start) + text + val.slice(end);
      const nextPos = start + text.length;
      this.textarea.selectionStart = nextPos;
      this.textarea.selectionEnd = nextPos;
      this.textarea.focus();
      this.errorLine = null;
      this.refreshVisuals();
      this.onChange(this.getValue());
    }

    updateCounter() {
      const effective = CN.Lexer.countEffectiveLines(this.textarea.value);
      let label = `Líneas: ${effective}`;
      if (this.maxLines) {
        label += ` / máx ${this.maxLines}`;
      } else if (this.optimalLines) {
        label += ` (objetivo ★: ≤ ${this.optimalLines})`;
      }
      this.counter.textContent = label;
      const overMax = this.maxLines && effective > this.maxLines;
      this.counter.classList.toggle('over-limit', !!overMax);
    }

    refreshVisuals() {
      const lineCount = Math.max(1, this.textarea.value.split('\n').length);
      let gutterHtml = '';
      let bgHtml = '';
      for (let i = 1; i <= lineCount; i++) {
        const cls = i === this.errorLine ? 'is-error' : (i === this.activeLine ? 'is-active' : '');
        gutterHtml += `<div class="editor-gutter-line ${cls}">${i}</div>`;
        bgHtml += `<div class="editor-bg-line ${cls}"></div>`;
      }
      this.gutter.innerHTML = gutterHtml;
      this.linesBg.innerHTML = bgHtml;
      this.updateCounter();
    }
  }

  CN.CodeEditor = CodeEditor;
})(typeof window !== 'undefined' ? window : globalThis);
