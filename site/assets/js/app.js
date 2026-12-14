/* Page controller: connects the editor, statistics, keywords, grammar and prefs. */
(function () {
  'use strict';

  var WC = window.WordCounter;
  if (!WC) return;
  var editor = document.getElementById('editor');
  if (!editor) return;

  var prefs = WC.normalizePrefs(window.WordStore.get('prefs', WC.DEFAULTS));
  var selection = null;
  var rafId = 0;
  var saveTimer = 0;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var lastToken = '';

  function id(name) { return document.getElementById(name); }
  function statNode(key) { return document.querySelector('[data-stat="' + key + '"] .stat-value'); }

  function savePrefs() {
    window.WordStore.set('prefs', prefs);
  }

  function syncPrefUI() {
    if (id('pref-reading')) id('pref-reading').value = prefs.readingWpm;
    if (id('pref-speaking')) id('pref-speaking').value = prefs.speakingWpm;
    if (id('pref-reading-out')) id('pref-reading-out').textContent = prefs.readingWpm + ' WPM';
    if (id('pref-speaking-out')) id('pref-speaking-out').textContent = prefs.speakingWpm + ' WPM';
    if (id('pref-cjk')) id('pref-cjk').checked = prefs.countCJKAsWords;
    if (id('pref-selection')) id('pref-selection').checked = prefs.showSelectedBar;
    if (id('pref-grammar')) id('pref-grammar').checked = prefs.enableGrammar;
  }

  function setValue(key, value) {
    var node = statNode(key);
    if (!node) return;
    if (node.textContent === value) return;
    if (reduceMotion) { node.textContent = value; return; }
    node.textContent = value;
    node.classList.remove('pop');
    void node.offsetWidth;
    node.classList.add('pop');
  }

  function updateStats() {
    var text = editor.value;
    var stats = WC.count(text, prefs);
    setValue('words', WC.formatNumber(stats.words));
    setValue('chars', WC.formatNumber(stats.chars));
    setValue('charsNoSpace', WC.formatNumber(stats.charsNoSpace));
    setValue('sentences', WC.formatNumber(stats.sentences));
    setValue('paragraphs', WC.formatNumber(stats.paragraphs));
    setValue('effectiveWords', WC.formatNumber(stats.effectiveWords));
    setValue('readingMinutes', stats.readingMinutes + ' min');
    setValue('speakingMinutes', stats.speakingMinutes + ' min');
    if (id('sticky-words')) id('sticky-words').textContent = WC.formatNumber(stats.words) + ' words';
    if (id('sticky-chars')) id('sticky-chars').textContent = WC.formatNumber(stats.chars) + ' chars';
    if (id('sticky-reading')) id('sticky-reading').textContent = stats.readingMinutes + ' min read';
    var meter = id('limit-meter');
    if (meter) meter.textContent = WC.formatNumber(stats.chars) + ' / 200,000 characters';
    var status = id('draft-status');
    if (status) status.textContent = text ? 'Draft saved on this device' : 'Start typing to begin';

    var token = text.slice(0, 20000);
    if (token !== lastToken) {
      lastToken = token;
      var list = WC.keywords(text, prefs);
      window.WordKeywords.render(id('keywords-list'), list, function (word, active) {
        if (!selection) return;
        if (active) selection.highlightWord(word); else selection.clear();
      });
    }

    var grammarBox = id('grammar-list');
    if (grammarBox) {
      var warnings = prefs.enableGrammar ? window.WordGrammar.check(text) : [];
      grammarBox.textContent = '';
      if (id('grammar-badge')) id('grammar-badge').textContent = window.WordGrammar.badge(warnings.length);
      if (!warnings.length) {
        var empty = document.createElement('p');
        empty.className = 'panel-empty';
        empty.textContent = prefs.enableGrammar ? 'No writing suggestions for this text.' : 'Writing suggestions are turned off.';
        grammarBox.appendChild(empty);
      } else {
        warnings.slice(0, 40).forEach(function (w) {
          var row = document.createElement('button');
          row.type = 'button';
          row.className = 'grammar-row';
          var code = document.createElement('span');
          code.className = 'grammar-code';
          code.textContent = w.code;
          var msg = document.createElement('span');
          msg.textContent = w.message;
          row.appendChild(code);
          row.appendChild(msg);
          row.addEventListener('click', function () {
            editor.focus();
            editor.setSelectionRange(w.index, Math.min(editor.value.length, w.index + w.length));
            editor.scrollTop = Math.max(0, w.index / Math.max(1, editor.value.length) * editor.scrollHeight - editor.clientHeight / 2);
            if (selection) selection.refresh(true);
          });
          grammarBox.appendChild(row);
        });
      }
    }
  }

  function scheduleUpdate() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(function () { rafId = 0; updateStats(); });
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      window.WordStore.set('draft', { text: editor.value, updatedAt: Date.now(), caret: editor.selectionStart });
    }, 800);
  }

  function restoreDraft() {
    var draft = window.WordStore.get('draft', null);
    if (draft && typeof draft.text === 'string' && draft.text.length) {
      editor.value = draft.text.slice(0, 200000);
      var caret = Math.min(editor.value.length, Number(draft.caret) || 0);
      try { editor.setSelectionRange(caret, caret); } catch (e) {}
    }
  }

  syncPrefUI();
  restoreDraft();
  updateStats();

  selection = window.WordSelection.create({
    textarea: editor,
    mirror: id('mirror'),
    bar: id('sel-bar'),
    wrapper: id('editor-wrap'),
    barWords: id('sel-words'),
    barChars: id('sel-chars'),
    barSentences: id('sel-sentences'),
    copyBtn: id('sel-copy'),
    clearBtn: id('sel-clear')
  });
  selection.setEnabled(prefs.showSelectedBar);

  ['input', 'paste', 'cut', 'change'].forEach(function (evt) {
    editor.addEventListener(evt, function () {
      if (editor.value.length > 50000 && id('busy')) id('busy').hidden = false;
      scheduleUpdate();
      if (id('busy')) setTimeout(function () { id('busy').hidden = true; }, 120);
    });
  });

  document.querySelectorAll('[data-stat]').forEach(function (card) {
    card.addEventListener('click', function () {
      var node = card.querySelector('.stat-value');
      if (node && node.textContent) window.copyText(node.textContent.replace(/,/g, ''), 'Copied value');
    });
  });

  if (id('btn-copy')) id('btn-copy').addEventListener('click', function () { window.WordExport.copyAll(editor.value); });
  if (id('btn-download')) id('btn-download').addEventListener('click', function () { window.WordExport.download(editor.value); });
  if (id('btn-clear')) id('btn-clear').addEventListener('click', function () {
    if (!editor.value || window.confirm('Clear the editor and remove your local draft?')) {
      editor.value = '';
      window.WordStore.remove('draft');
      lastToken = '';
      selection.clear();
      updateStats();
      editor.focus();
      window.WordToast('Editor cleared');
    }
  });
  if (id('btn-sample')) id('btn-sample').addEventListener('click', function () {
    var sample = editor.getAttribute('data-sample') || '';
    editor.value = sample;
    scheduleUpdate();
    window.WordToast('Sample text loaded');
  });

  if (id('pref-reading')) id('pref-reading').addEventListener('input', function (e) {
    prefs.readingWpm = parseInt(e.target.value, 10); syncPrefUI(); savePrefs(); updateStats();
  });
  if (id('pref-speaking')) id('pref-speaking').addEventListener('input', function (e) {
    prefs.speakingWpm = parseInt(e.target.value, 10); syncPrefUI(); savePrefs(); updateStats();
  });
  [['pref-cjk', 'countCJKAsWords'], ['pref-selection', 'showSelectedBar'], ['pref-grammar', 'enableGrammar']].forEach(function (pair) {
    var node = id(pair[0]);
    if (!node) return;
    node.addEventListener('change', function (e) {
      prefs[pair[1]] = !!e.target.checked;
      savePrefs();
      syncPrefUI();
      if (selection) selection.setEnabled(prefs.showSelectedBar);
      updateStats();
    });
  });
  if (id('btn-reset-prefs')) id('btn-reset-prefs').addEventListener('click', function () {
    prefs = WC.normalizePrefs(WC.DEFAULTS);
    savePrefs(); syncPrefUI();
    if (selection) selection.setEnabled(prefs.showSelectedBar);
    updateStats();
    window.WordToast('Preferences reset');
  });

  document.addEventListener('keydown', function (e) {
    var mod = e.ctrlKey || e.metaKey;
    if (mod && e.key === 'Enter') { e.preventDefault(); editor.focus(); }
    if (mod && e.shiftKey && (e.key === 'C' || e.key === 'c')) { e.preventDefault(); window.WordExport.copyAll(editor.value); }
    if (e.key === 'Escape' && selection) { selection.clear(); window.WordKeywords.clearActive(id('keywords-list')); }
  });
})();
