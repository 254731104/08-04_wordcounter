/* Textarea selection mirror: highlights the selected range behind the editor. */
(function () {
  'use strict';

  function create(opts) {
    var ta = opts.textarea;
    var mirror = opts.mirror;
    var bar = opts.bar;
    var wrapper = opts.wrapper;
    var barWords = opts.barWords;
    var barChars = opts.barChars;
    var barSentences = opts.barSentences;
    var lastStart = -1;
    var lastEnd = -1;
    var enabled = true;

    function range() { return { start: ta.selectionStart, end: ta.selectionEnd }; }

    function paint(start, end) {
      var text = ta.value;
      mirror.textContent = '';
      if (!text || start >= end) {
        mirror.scrollTop = ta.scrollTop;
        if (bar) bar.hidden = true;
        mirror.appendChild(document.createTextNode(text || ''));
        return null;
      }
      start = Math.max(0, Math.min(start, text.length));
      end = Math.max(start, Math.min(end, text.length));
      if (start > 0) mirror.appendChild(document.createTextNode(text.slice(0, start)));
      var mark = document.createElement('mark');
      mark.textContent = text.slice(start, end);
      mark.setAttribute('data-selection-mark', 'true');
      mirror.appendChild(mark);
      mirror.appendChild(document.createTextNode(text.slice(end)));
      mirror.scrollTop = ta.scrollTop;
      var picked = text.slice(start, end);
      if (bar && window.WordCounter) {
        var s = window.WordCounter.selectionStats(picked);
        barWords.textContent = s.words;
        barChars.textContent = window.WordCounter.formatNumber(s.chars);
        barSentences.textContent = s.sentences;
        bar.hidden = !enabled || s.words === 0 && s.chars === 0;
        position(mark);
      }
      return mark;
    }

    function position(mark) {
      if (!bar || !wrapper || !mark || !mark.getClientRects().length) return;
      var markRect = mark.getBoundingClientRect();
      var wrapRect = wrapper.getBoundingClientRect();
      var left = markRect.left - wrapRect.left + wrapper.scrollLeft;
      var top = markRect.top - wrapRect.top - 46;
      bar.style.left = Math.max(8, Math.min(left, wrapRect.width - bar.offsetWidth - 8)) + 'px';
      bar.style.top = Math.max(8, top) + 'px';
    }

    function refresh(force) {
      var r = range();
      if (!force && r.start === lastStart && r.end === lastEnd) return;
      lastStart = r.start;
      lastEnd = r.end;
      paint(r.start, r.end);
    }

    function highlightWord(word) {
      if (!word) return clear();
      var text = ta.value.toLowerCase();
      var needle = String(word).toLowerCase();
      var at = text.indexOf(needle);
      if (at < 0) return clear();
      ta.focus();
      ta.setSelectionRange(at, at + needle.length);
      refresh(true);
      var taLine = ta.value.slice(0, at).split('\n').length - 1;
      ta.scrollTop = Math.max(0, taLine * parseFloat(getComputedStyle(ta).lineHeight || '24') - ta.clientHeight / 2);
      mirror.scrollTop = ta.scrollTop;
    }

    function clear() {
      ta.setSelectionRange(ta.selectionStart, ta.selectionStart);
      lastStart = -1;
      lastEnd = -1;
      paint(0, 0);
    }

    ['mouseup', 'keyup', 'touchend', 'select', 'focus', 'input', 'click'].forEach(function (evt) {
      ta.addEventListener(evt, function () { setTimeout(function () { refresh(); }, 0); });
    });
    ta.addEventListener('scroll', function () { mirror.scrollTop = ta.scrollTop; });
    document.addEventListener('selectionchange', function () {
      if (document.activeElement === ta) refresh();
    });
    if (opts.copyBtn) opts.copyBtn.addEventListener('click', function () {
      var r = range();
      var picked = ta.value.slice(r.start, r.end);
      if (picked && window.copyText) window.copyText(picked, 'Copied selection');
    });
    if (opts.clearBtn) opts.clearBtn.addEventListener('click', clear);
    if (bar) bar.hidden = true;

    return {
      refresh: refresh,
      clear: clear,
      paint: paint,
      highlightWord: highlightWord,
      range: range,
      setEnabled: function (value) { enabled = !!value; refresh(true); }
    };
  }

  window.WordSelection = { create: create };
})();
