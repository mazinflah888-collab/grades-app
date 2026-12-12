(function() {
  if (window._gbFix) return;
  window._gbFix = true;

  var style = document.createElement('style');
  style.innerHTML = '@media print{@page{size:A4;margin:8mm}*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}header,nav,aside,button,.no-print{display:none!important}body{background:#fff!important;zoom:0.85}}';
  document.head.appendChild(style);

  function unlockFileInputs() {
    var inputs = document.querySelectorAll('input[type="file"]');
    for (var i = 0; i < inputs.length; i++) {
      if (inputs[i].getAttribute('accept') !== '*/*') {
        inputs[i].setAttribute('accept', '*/*');
      }
    }
  }
  setInterval(unlockFileInputs, 300);

  document.addEventListener('click', function(e) {
    var inp = e.target.closest('input[type="file"]');
    if (inp) inp.setAttribute('accept', '*/*');
  }, true);

  var lock = false;
  window._doPrint = function() {
    if (lock) return;
    lock = true;
    setTimeout(function() { lock = false; }, 1500);
    if (window.AndroidPro) window.AndroidPro.printExact();
  };

  try { window.print = window._doPrint; } catch (e) {}

  setInterval(function() {
    if (window.Capacitor) {
      try { window.Capacitor.isNativePlatform = function() { return false; }; } catch (e) {}
      if (window.Capacitor.Plugins) {
        if (window.Capacitor.Plugins.Filesystem && !window._fsHooked) {
          window._fsHooked = true;
          var origWrite = window.Capacitor.Plugins.Filesystem.writeFile;
          window.Capacitor.Plugins.Filesystem.writeFile = async function(opts) {
            if (opts && opts.data && opts.path && window.AndroidPro) {
              var fn = opts.path.split('/').pop();
              if (/\.(xlsx|xls|csv|json|pdf|txt)$/i.test(fn)) {
                var payload = opts.encoding === 'utf8' ? opts.data : ('data:application/octet-stream;base64,' + opts.data);
                window.AndroidPro.saveFile(payload, fn);
                return { uri: 'saved://' + fn };
              }
            }
            return origWrite.apply(this, arguments);
          };
        }
        if (window.Capacitor.Plugins.Share && !window._shHooked) {
          window._shHooked = true;
          window.Capacitor.Plugins.Share.share = async function() { return { activityType: 'saved' }; };
        }
      }
    }
  }, 200);

  document.addEventListener('click', function(e) {
    var btn = e.target.closest('button, a, [role="button"]');
    if (!btn) return;
    if (window.AndroidPro) window.AndroidPro.haptic();
    var txt = (btn.innerText || btn.title || btn.getAttribute('aria-label') || '').toLowerCase();
    if (txt.indexOf('طباعة') !== -1 || txt.indexOf('اطبع') !== -1 || txt.indexOf('print') !== -1) {
      setTimeout(window._doPrint, 200);
    }
  }, true);

  var origCreate = URL.createObjectURL;
  URL.createObjectURL = function(blob) {
    if (blob instanceof Blob && blob.size > 0 && window.AndroidPro) {
      var t = (blob.type || '').toLowerCase();
      var ext = '.xlsx';
      if (t.indexOf('csv') !== -1) ext = '.csv';
      else if (t.indexOf('json') !== -1) ext = '.json';
      else if (t.indexOf('pdf') !== -1) ext = '.pdf';
      var fr = new FileReader();
      fr.onloadend = function() {
        window.AndroidPro.saveFile(fr.result, 'GradeBook_' + Date.now() + ext);
      };
      fr.readAsDataURL(blob);
    }
    return origCreate.apply(this, arguments);
  };

  var origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() {
    if (this.href && (this.href.startsWith('blob:') || this.href.startsWith('data:')) && window.AndroidPro) {
      var fn = this.download || ('GradeBook_' + Date.now() + '.xlsx');
      if (this.href.startsWith('data:')) {
        window.AndroidPro.saveFile(this.href, fn);
        return;
      }
      fetch(this.href).then(function(r) { return r.blob(); }).then(function(b) {
        var fr = new FileReader();
        fr.onloadend = function() { window.AndroidPro.saveFile(fr.result, fn); };
        fr.readAsDataURL(b);
      });
      return;
    }
    return origClick.apply(this, arguments);
  };

  try {
    Object.defineProperty(navigator, 'canShare', { value: function() { return true; }, configurable: true });
    Object.defineProperty(navigator, 'share', {
      value: async function(d) {
        if (d && d.files && d.files[0] && window.AndroidPro) {
          var r = new FileReader();
          r.onloadend = function() { window.AndroidPro.saveFile(r.result, d.files[0].name || 'GradeBook.xlsx'); };
          r.readAsDataURL(d.files[0]);
        }
      },
      configurable: true
    });
  } catch (e) {}
})();
