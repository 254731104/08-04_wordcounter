/* Keyword density Top 10 renderer. Uses WordCounter.keywords as its data source. */
(function () {
  'use strict';

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function render(container, list, onToggle) {
    if (!container) return;
    container.textContent = '';
    if (!list || !list.length) {
      container.appendChild(el('p', 'panel-empty', 'Start typing to see your most frequent words here.'));
      return;
    }
    var max = list[0].density || 1;
    list.forEach(function (item) {
      var row = el('button', 'kw-row');
      row.type = 'button';
      row.setAttribute('aria-label', 'Highlight ' + item.word + ', ' + item.count + ' times, ' + item.density + ' percent density');
      var head = el('span', 'kw-head');
      head.appendChild(el('span', 'kw-word', item.word));
      head.appendChild(el('span', 'kw-meta', item.count + '× · ' + item.density.toFixed(1) + '%'));
      var track = el('span', 'kw-track');
      var bar = el('span', 'kw-bar');
      bar.style.width = Math.max(3, (item.density / max) * 100) + '%';
      track.appendChild(bar);
      row.appendChild(head);
      row.appendChild(track);
      row.addEventListener('click', function () {
        var active = row.classList.toggle('active');
        if (onToggle) onToggle(item.word, active);
      });
      container.appendChild(row);
    });
  }

  window.WordKeywords = { render: render, clearActive: function (container) {
    if (container) Array.prototype.forEach.call(container.querySelectorAll('.kw-row.active'), function (n) { n.classList.remove('active'); });
  } };
})();
