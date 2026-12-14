/* Copy and download helpers for the editor draft. */
(function () {
  'use strict';

  function stamp() {
    var d = new Date();
    function pad(n) { return String(n).padStart(2, '0'); }
    return String(d.getFullYear()) + pad(d.getMonth() + 1) + pad(d.getDate());
  }

  function download(text) {
    if (!text) { window.WordToast('Nothing to download yet'); return; }
    try {
      var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'wordcounter-draft-' + stamp() + '.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      window.WordToast('Text file downloaded');
    } catch (e) {
      window.WordToast('Download is unavailable in this browser');
    }
  }

  window.WordExport = {
    copyAll: function (text) {
      if (!text) { window.WordToast('Nothing to copy yet'); return; }
      window.copyText(text, 'Copied all text');
    },
    download: download,
    stamp: stamp
  };
})();
