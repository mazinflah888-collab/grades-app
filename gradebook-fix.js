(function() {
  if (window._gbFix) return;
  window._gbFix = true;

  var style = document.createElement('style');
  style.id = '_gb_print_style';
  style.innerHTML = '@media print{*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;color-adjust:exact!important;forced-color-adjust:none!important}html,body{margin:0!important;padding:0!important;background:#fff!important}header,nav,aside,button,.no-print,[role="tablist"]{display:none!important}._gb_last_sheet{page-break-after:auto!important;break-after:auto!important;margin-bottom:0!important}}';
  document.head.appendChild(style);

  function getExactOrientation() {
    var headers = document.querySelectorAll('div, span, p, h1, h2, h3');
    for (var i = 0; i < headers.length; i++) {
      if (headers[i].children.length === 0) {
        var t = headers[i].textContent || '';
        if (t.indexOf('A4 أفقي') !== -1 || t.indexOf('أفقي ·') !== -1) return 'landscape';
        if (t.indexOf('A4 عمودي') !== -1 || t.indexOf('عمودي ·') !== -1) return 'portrait';
      }
    }
    var tables = document.querySelectorAll('table');
    for (var j = 0; j < tables.length; j++) {
      if (tables[j].offsetWidth > 850) return 'landscape';
    }
    return 'portrait';
  }

  function applyPageSetup(orient) {
    var dyn = document.getElementById('_gb_dyn_page');
    if (!dyn) {
      dyn = document.createElement('style');
      dyn.id = '_gb_dyn_page';
      document.head.appendChild(dyn);
    }
    var w = orient === 'landscape' ? '297mm' : '210mm';
    var h = orient === 'landscape' ? '210mm' : '297mm';
    var maxH = orient === 'landscape' ? '208mm' : '295mm';
    dyn.innerHTML = '@media print{@page{size:' + w + ' ' + h + ';margin:0mm!important}html,body{width:' + w + '!important;min-width:' + w + '!important;height:auto!important}._gb_sheet_box{height:' + maxH + '!important;max-height:' + maxH + '!important;overflow:hidden!important}}';

    document.querySelectorAll('._gb_last_sheet').forEach(function(e) { e.classList.remove('_gb_last_sheet'); });
    document.querySelectorAll('._gb_sheet_box').forEach(function(e) { e.classList.remove('_gb_sheet_box'); });

    var allDivs = document.querySelectorAll('div'), sheets = [];
    for (var i = 0; i < allDivs.length; i++) {
      var el = allDivs[i];
      if (el.offsetWidth > 650 && el.offsetHeight > 450) {
        var txt = el.textContent || '';
        if (txt.indexOf('كشف') !== -1 || txt.indexOf('جمهورية العراق') !== -1) {
          if (!sheets.some(function(s) { return s.contains(el); })) sheets.push(el);
        }
      }
    }
    if (sheets.length > 0) {
      sheets.forEach(function(s) { s.classList.add('_gb_sheet_box'); });
      sheets[sheets.length - 1].classList.add('_gb_last_sheet');
    }
  }

  function smartKeyboard(el) {
    if (!el || el.tagName !== 'INPUT') return;
    if (el.type === 'file') { el.setAttribute('accept', '*/*'); return; }
    if (['checkbox', 'radio', 'date', 'time', 'search'].indexOf(el.type) !== -1) return;

    var val = (el.value || '').trim();
    var ph = (el.placeholder || '').trim();
    var aria = (el.getAttribute('aria-label') || el.name || '').toLowerCase();

    var hasArabicOrLetters = /[a-zA-Z\u0600-\u06FF]/.test(val) || /[a-zA-Z\u0600-\u06FF]/.test(ph);
    var isScheduleOrText = hasArabicOrLetters ||
      aria.indexOf('name') !== -1 || aria.indexOf('note') !== -1 ||
      aria.indexOf('subject') !== -1 || aria.indexOf('class') !== -1 ||
      el.closest('[class*="schedule"], [class*="Schedule"]') !== null;

    if (isScheduleOrText) {
      el.removeAttribute('inputmode');
      el.removeAttribute('dir');
      return;
    }

    var isGradeCell = el.type === 'number' ||
      el.getAttribute('inputmode') === 'decimal' ||
      el.getAttribute('inputmode') === 'numeric' ||
      (val !== '' && /^[0-9٠-٩\.]+$/.test(val)) ||
      (ph !== '' && /^[0-9٠-٩\-\.\/]+$/.test(ph));

    if (isGradeCell) {
      el.setAttribute('inputmode', 'decimal');
      el.setAttribute('dir', 'ltr');
    } else {
      el.removeAttribute('inputmode');
    }
  }

  document.addEventListener('touchstart', function(e) {
    if (e.target && e.target.tagName === 'INPUT') smartKeyboard(e.target);
  }, { capture: true, passive: true });

  document.addEventListener('focusin', function(e) {
    if (e.target && e.target.tagName === 'INPUT') smartKeyboard(e.target);
  }, true);

  function hookCapacitorOnce() {
    if (!window.Capacitor) return;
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
  setTimeout(hookCapacitorOnce, 800);
  setTimeout(hookCapacitorOnce, 2500);

  var lock = false;
  window._doPrint = function() {
    if (lock) return;
    lock = true;
    setTimeout(function() { lock = false; }, 1500);
    var orient = getExactOrientation();
    applyPageSetup(orient);
    setTimeout(function() {
      if (window.AndroidPro && window.AndroidPro.printWithOrientation) {
        window.AndroidPro.printWithOrientation(orient);
      } else if (window.AndroidPro && window.AndroidPro.printExact) {
        window.AndroidPro.printExact();
      }
    }, 80);
  };

  try { window.print = window._doPrint; } catch (e) {}

  document.addEventListener('click', function(e) {
    if (e.target && e.target.tagName === 'INPUT' && e.target.type === 'file') {
      e.target.setAttribute('accept', '*/*');
    }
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
      var ext = '';
      if (t.indexOf('spreadsheet') !== -1 || t.indexOf('excel') !== -1) ext = '.xlsx';
      else if (t.indexOf('csv') !== -1) ext = '.csv';
      else if (t.indexOf('json') !== -1) ext = '.json';
      else if (t.indexOf('pdf') !== -1) ext = '.pdf';
      if (ext !== '') {
        var fr = new FileReader();
        fr.onloadend = function() {
          window.AndroidPro.saveFile(fr.result, 'GradeBook_' + Date.now() + ext);
        };
        fr.readAsDataURL(blob);
      }
    }
    return origCreate.apply(this, arguments);
  };

  var origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() {
    if (this.href && (this.href.startsWith('blob:') || this.href.startsWith('data:')) && window.AndroidPro) {
      var fn = this.download || '';
      if (/\.(xlsx|xls|csv|json|pdf)$/i.test(fn)) {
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
