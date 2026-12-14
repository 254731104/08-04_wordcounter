/* localStorage wrapper with in-memory fallback + shared toast/copy helpers. */
(function () {
  'use strict';
  var PREFIX = 'wordcounter-';
  var memory = {};

  function get(key, fallback) {
    try {
      var v = localStorage.getItem(PREFIX + key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) {
      return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : fallback;
    }
  }

  function set(key, value) {
    memory[key] = value;
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }

  function remove(key) {
    delete memory[key];
    try { localStorage.removeItem(PREFIX + key); } catch (e) {}
  }

  window.WordStore = { get: get, set: set, remove: remove, prefix: PREFIX };

  window.WordToast = (function () {
    var el;
    return function (msg) {
      if (!el) {
        el = document.querySelector('.toast');
        if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
      }
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(el._t);
      el._t = setTimeout(function () { el.classList.remove('show'); }, 1500);
    };
  })();

  window.copyText = function (text, label) {
    function done() { window.WordToast((label || 'Copied') + ' to clipboard'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { window.WordToast('Copy is unavailable in this browser'); }
      document.body.removeChild(ta);
    }
  };
})();
