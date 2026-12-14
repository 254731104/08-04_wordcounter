/* Local-only writing suggestions. No network requests, no external NLP. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.WordGrammar = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  function push(list, code, message, index, length) {
    if (list.length >= 120) return;
    list.push({ code: code, message: message, index: index, length: Math.max(1, length) });
  }

  function check(text) {
    var str = text == null ? '' : String(text);
    var list = [];
    var re, m;

    re = / {2,}/g;
    while ((m = re.exec(str)) !== null) push(list, 'G1', 'Multiple spaces found. Consider a single space.', m.index, m[0].length);

    re = /\.{2,}|[！？。]{2,}/g;
    while ((m = re.exec(str)) !== null) push(list, 'G2', 'Repeated punctuation. One mark is usually enough.', m.index, m[0].length);

    re = /\.([A-Z])/g;
    while ((m = re.exec(str)) !== null) push(list, 'G3', 'Add a space after the period before the next sentence.', m.index, m[0].length);

    re = /\b([A-Za-z]+)(\s+)(?=\1\b)/gi;
    while ((m = re.exec(str)) !== null) {
      push(list, 'G4', 'Repeated word detected: "' + m[1] + '".', m.index, m[0].length);
      if (re.lastIndex <= m.index) re.lastIndex = m.index + 1;
    }

    re = /\bi\b/g;
    while ((m = re.exec(str)) !== null) push(list, 'G5', 'Capitalize the first-person pronoun "I".', m.index, m[0].length);

    var sentenceRe = /[^.!?。！？]+[.!?。！？]?/g;
    while ((m = sentenceRe.exec(str)) !== null) {
      var sentence = m[0];
      var enCount = (sentence.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
      var zhCount = (sentence.match(/[一-龥]/g) || []).length;
      if (enCount > 40 || zhCount > 80) {
        push(list, 'G6', 'Long sentence detected. Consider splitting it into two.', m.index, sentence.length);
      }
    }

    re = /[一-龥][A-Za-z]|[A-Za-z][一-龥]/g;
    while ((m = re.exec(str)) !== null) push(list, 'G7', 'Add a space between Chinese characters and English letters.', m.index, m[0].length);

    list.sort(function (a, b) { return a.index - b.index || a.code.localeCompare(b.code); });
    return list;
  }

  function badge(count) { return count > 99 ? '99+' : String(count); }

  return { check: check, badge: badge };
});
