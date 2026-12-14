/* Theme controller: auto / light / dark, persisted under wordcounter-theme. */
(function () {
  'use strict';
  var KEY = 'wordcounter-theme';

  function systemDark() {
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function apply(mode) {
    var resolved = mode === 'auto' ? (systemDark() ? 'dark' : 'light') : mode;
    document.documentElement.setAttribute('data-theme', resolved);
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    Array.prototype.forEach.call(metas, function (meta) {
      if (meta.getAttribute('media') && meta.getAttribute('media').indexOf('prefers-color-scheme') >= 0) return;
      meta.setAttribute('content', resolved === 'dark' ? '#0e0e12' : '#ffffff');
    });
    var btn = document.querySelector('[data-theme-toggle]');
    if (btn) btn.setAttribute('aria-label', 'Current theme: ' + mode + '. Click to switch.');
  }

  function stored() {
    var value = null;
    try { value = localStorage.getItem(KEY); } catch (e) {}
    return value === 'auto' || value === 'dark' || value === 'light' ? value : 'auto';
  }

  apply(stored());

  window.WordTheme = {
    get: stored,
    set: function (mode) {
      if (['auto', 'light', 'dark'].indexOf(mode) < 0) return;
      try { localStorage.setItem(KEY, mode); } catch (e) {}
      apply(mode);
      if (window.WordToast) window.WordToast('Theme: ' + mode);
    },
    cycle: function () {
      var order = ['auto', 'light', 'dark'];
      var next = order[(order.indexOf(stored()) + 1) % order.length];
      window.WordTheme.set(next);
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-theme-toggle]').forEach(function (button) {
      button.addEventListener('click', window.WordTheme.cycle);
    });
  });
})();
