(function() {
  if (window._gbCleanBridge) return;
  window._gbCleanBridge = true;

  var _saveLock = false;
  function singleSave(dataUrl, fileName) {
    if (_saveLock || !window.AndroidPro || !window.AndroidPro.saveFile) return;
    _saveLock = true;
    setTimeout(function() { _saveLock = false; }, 2500);
    window.AndroidPro.saveFile(dataUrl, fileName);
  }

  function getOrient() {
    var txt = document.body.innerText || '';
    if (txt.indexOf('A4 أفقي') !== -1 || txt.indexOf('أفقي ·') !== -1) return 'landscape';
    return 'portrait';
  }

  window.print = function() {
    if (window.AndroidPro && window.AndroidPro.printWithOrientation) {
      window.AndroidPro.printWithOrientation(getOrient());
    }
  };

  document.addEventListener('click', function(e) {
    if (e.target && e.target.tagName === 'INPUT' && e.target.type === 'file') {
      e.target.setAttribute('accept', '*/*');
    }
    var b = e.target.closest('button, a, [role="button"]');
    if (b && window.AndroidPro && window.AndroidPro.haptic) window.AndroidPro.haptic();
  }, true);

  var oc = URL.createObjectURL;
  URL.createObjectURL = function(b) {
    if (b instanceof Blob && b.size > 0 && window.AndroidPro) {
      var t = (b.type || '').toLowerCase(), ext = '';
      if (t.indexOf('spreadsheet') !== -1 || t.indexOf('excel') !== -1) ext = '.xlsx';
      else if (t.indexOf('csv') !== -1) ext = '.csv';
      else if (t.indexOf('json') !== -1) ext = '.json';
      else if (t.indexOf('pdf') !== -1) ext = '.pdf';
      else if (t.indexOf('png') !== -1) ext = '.png';
      if (ext && !_saveLock) {
        var r = new FileReader();
        r.onloadend = function() { singleSave(r.result, 'GradeBook_' + Date.now() + ext); };
        r.readAsDataURL(b);
      }
    }
    return oc.apply(this, arguments);
  };

  var ok = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() {
    if (this.href && (this.href.startsWith('blob:') || this.href.startsWith('data:')) && window.AndroidPro) {
      var fn = this.download || '';
      if (/\.(xlsx|xls|csv|json|pdf|png|jpg)$/i.test(fn)) {
        if (this.href.startsWith('data:')) { singleSave(this.href, fn); return; }
        fetch(this.href).then(function(r) { return r.blob(); }).then(function(b) {
          var r = new FileReader();
          r.onloadend = function() { singleSave(r.result, fn); };
          r.readAsDataURL(b);
        });
        return;
      }
    }
    return ok.apply(this, arguments);
  };
})();
