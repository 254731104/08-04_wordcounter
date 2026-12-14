/* Word counting engine. Pure functions, usable in browsers and Node.js. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.WordCounter = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var TOKEN_RE = /[一-龥]|[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g;
  var SENTENCE_SPLIT_RE = /[.!?。！？]+/;
  var HAS_SENTENCE_END_RE = /[.!?。！？]/;
  var CJK_RE = /[一-龥]/;

  var STOP_EN = ('the a an and or but of to in on for with is are was were be been it this that ' +
    'i you he she we they them his her its our your my me at by from as into about over under ' +
    'not no so if then than too very can will just don now').split(/\s+/);
  var STOP_ZH = ('的 了 和 是 在 我 你 他 这 那 有 就 不 也 与 及 一个 我们 你们 他们').split(/\s+/);
  var STOP_SET = {};
  STOP_EN.concat(STOP_ZH).forEach(function (w) { STOP_SET[w] = true; });

  var DEFAULTS = {
    readingWpm: 200,
    speakingWpm: 130,
    countCJKAsWords: true,
    showSelectedBar: true,
    enableGrammar: true
  };

  function clampNumber(value, min, max, fallback) {
    var n = Number(value);
    if (!isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function normalizePrefs(prefs) {
    var p = prefs || {};
    return {
      readingWpm: clampNumber(p.readingWpm, 100, 400, DEFAULTS.readingWpm),
      speakingWpm: clampNumber(p.speakingWpm, 80, 220, DEFAULTS.speakingWpm),
      countCJKAsWords: p.countCJKAsWords !== false,
      showSelectedBar: p.showSelectedBar !== false,
      enableGrammar: p.enableGrammar !== false
    };
  }

  // 每个中文字符算一词；英文/数字按词，撇号与连字符不拆词。
  function tokenize(text) {
    if (!text) return [];
    var raw = String(text).match(TOKEN_RE) || [];
    return raw.map(function (word) {
      return { word: word, lower: word.toLowerCase(), cjk: CJK_RE.test(word), index: 0 };
    });
  }

  function countSentences(text) {
    if (!text || !String(text).trim()) return 0;
    var parts = String(text).split(SENTENCE_SPLIT_RE).filter(function (s) { return !!s.trim(); });
    if (parts.length) return parts.length;
    return HAS_SENTENCE_END_RE.test(text) ? 0 : 1;
  }

  function countParagraphs(text) {
    if (!text || !String(text).trim()) return 0;
    var parts = String(text).split(/\n\s*\n/).filter(function (s) { return !!s.trim(); });
    return parts.length || 1;
  }

  function count(text, prefs) {
    var p = normalizePrefs(prefs);
    var str = text == null ? '' : String(text);
    var allTokens = tokenize(str);
    var tokens = p.countCJKAsWords ? allTokens : allTokens.filter(function (t) { return !t.cjk; });
    var zhChars = allTokens.filter(function (t) { return t.cjk; }).length;
    var enWords = tokens.filter(function (t) { return !t.cjk; }).length;
    var words = tokens.length;
    var chars = Array.from(str).length;
    var charsNoSpace = Array.from(str.replace(/\s/g, '')).length;
    var kept = tokens.filter(function (t) { return !STOP_SET[t.lower]; });
    var readingMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(enWords / p.readingWpm + zhChars / 300));
    var speakingMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(enWords / p.speakingWpm + zhChars / 180));
    return {
      words: words,
      chars: chars,
      charsNoSpace: charsNoSpace,
      sentences: countSentences(str),
      paragraphs: countParagraphs(str),
      readingMinutes: readingMinutes,
      speakingMinutes: speakingMinutes,
      effectiveWords: kept.length,
      enWords: enWords,
      zhChars: zhChars,
      tokens: tokens
    };
  }

  // 停用词过滤后的 Top 10 关键词密度。
  function keywords(text, prefs) {
    var p = normalizePrefs(prefs);
    var tokens = count(text, p).tokens.filter(function (t) {
      if (STOP_SET[t.lower]) return false;
      return t.cjk || t.word.length >= 2;
    });
    var freq = {};
    tokens.forEach(function (t) { freq[t.lower] = (freq[t.lower] || 0) + 1; });
    var total = tokens.length;
    var list = Object.keys(freq).map(function (word) {
      var hits = freq[word];
      return { word: word, count: hits, density: total ? Math.round((hits / total) * 1000) / 10 : 0 };
    });
    list.sort(function (a, b) {
      if (b.count !== a.count) return b.count - a.count;
      return a.word.localeCompare(b.word);
    });
    return list.slice(0, 10);
  }

  function selectionStats(text) {
    return count(text, normalizePrefs(null));
  }

  function formatNumber(value) {
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  return {
    DEFAULTS: DEFAULTS,
    STOP_EN: STOP_EN,
    STOP_ZH: STOP_ZH,
    normalizePrefs: normalizePrefs,
    tokenize: tokenize,
    count: count,
    keywords: keywords,
    selectionStats: selectionStats,
    formatNumber: formatNumber,
    countSentences: countSentences,
    countParagraphs: countParagraphs,
    isStopWord: function (word) { return !!STOP_SET[String(word || '').toLowerCase()]; }
  };
});
