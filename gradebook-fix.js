(function() {
  if (window._gbFix) return;
  window._gbFix = true;

  var ibmFontStyle = document.createElement('style');
  ibmFontStyle.id = '_gb_ibm_font';
  ibmFontStyle.innerHTML = "@font-face{font-family:'IBM Plex Sans Arabic';src:url('/fonts/IBMPlexSansArabic-Regular.ttf') format('truetype');font-weight:400;font-style:normal;font-display:swap}@font-face{font-family:'IBM Plex Sans Arabic';src:url('/fonts/IBMPlexSansArabic-Medium.ttf') format('truetype');font-weight:500;font-style:normal;font-display:swap}@font-face{font-family:'IBM Plex Sans Arabic';src:url('/fonts/IBMPlexSansArabic-SemiBold.ttf') format('truetype');font-weight:600;font-style:normal;font-display:swap}@font-face{font-family:'IBM Plex Sans Arabic';src:url('/fonts/IBMPlexSansArabic-Bold.ttf') format('truetype');font-weight:700;font-style:normal;font-display:swap}html,body,div,span,p,table,th,td,input,button,select,textarea,h1,h2,h3,h4,h5,h6{font-family:'IBM Plex Sans Arabic',sans-serif!important}@media print{*{font-family:'IBM Plex Sans Arabic',sans-serif!important}}";
  document.head.appendChild(ibmFontStyle);

  var style = document.createElement('style');
  style.id = '_gb_print_style';
  style.innerHTML = '@media print{*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;color-adjust:exact!important;forced-color-adjust:none!important}html,body{margin:0!important;padding:0!important;background:#fff!important;zoom:1!important}header,nav,aside,button,.no-print,[role="tablist"],._gb_hide{display:none!important}._gb_reset{width:100%!important;max-width:100%!important;min-width:100%!important;height:auto!important;margin:0!important;padding:0!important;transform:none!important;zoom:1!important;display:block!important;overflow:visible!important;position:static!important}._gb_sheet_box{width:100%!important;max-width:100%!important;min-width:100%!important;margin:0!important;transform:none!important;zoom:1!important;box-shadow:none!important;border-radius:0!important;page-break-after:always!important;break-after:page!important;box-sizing:border-box!important}._gb_last_sheet{page-break-after:auto!important;break-after:auto!important;margin-bottom:0!important}}';
  document.head.appendChild(style);

  var _saveLock = false;
  function triggerSingleSave(dataUrl, fileName) {
    if (_saveLock || !window.AndroidPro || !window.AndroidPro.saveFile) return;
    _saveLock = true;
    setTimeout(function() { _saveLock = false; }, 2500);
    window.AndroidPro.saveFile(dataUrl, fileName);
  }

  window._onNativeFileSaved = function() {
    setTimeout(function() {
      var dlg = document.querySelector('[role="dialog"]');
      if (dlg) {
        var btns = dlg.querySelectorAll('button');
        for (var i = 0; i < btns.length; i++) {
          var t = (btns[i].textContent || '').trim();
          if (t === 'إغلاق' || t === 'إلغاء' || t === 'رجوع' || t === '✕' || t === '×' || btns[i].querySelector('svg.lucide-x')) {
            btns[i].click();
            return;
          }
        }
      }
    }, 250);
  };

  function isTextField(el) {
    if (!el || el.tagName !== 'INPUT') return true;
    if (['file', 'checkbox', 'radio', 'date', 'time', 'search', 'password', 'email', 'url'].indexOf(el.type) !== -1) return true;
    var v = (el.value || '').trim();
    var ph = (el.placeholder || '').trim();
    var meta = (ph + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.name || '') + ' ' + (el.id || '')).toLowerCase();
    if (/[a-zA-Z\u0600-\u06FF]/.test(v)) return true;
    var textWords = ['بحث', 'search', 'اسم', 'name', 'طالب', 'student', 'شعبة', 'section', 'مادة', 'subject', 'درس', 'حصة', 'ملاحظ', 'note', 'عنوان', 'title', 'مدرسة', 'school', 'معلم', 'teacher', 'عام', 'year'];
    for (var i = 0; i < textWords.length; i++) {
      if (meta.indexOf(textWords[i]) !== -1) return true;
    }
    if (el.closest && el.closest('[class*="schedule"], [class*="Schedule"], [class*="timetable"], [class*="Timetable"]')) return true;
    return false;
  }

  function applyNumPad(el) {
    if (!el || el.tagName !== 'INPUT') return;
    if (el.type === 'file') { el.setAttribute('accept', '*/*'); return; }
    if (isTextField(el)) return;
    try { if (el.type !== 'number') el.type = 'number'; } catch (e) { el.setAttribute('type', 'number'); }
    el.setAttribute('step', 'any');
    el.setAttribute('inputmode', 'decimal');
    el.setAttribute('dir', 'ltr');
  }

  document.addEventListener('pointerdown', function(e) {
    var inp = e.target && e.target.closest ? e.target.closest('input') : e.target;
    if (inp && inp.tagName === 'INPUT') applyNumPad(inp);
  }, true);

  document.addEventListener('focusin', function(e) {
    var inp = e.target && e.target.closest ? e.target.closest('input') : e.target;
    if (inp && inp.tagName === 'INPUT') applyNumPad(inp);
  }, true);
  function getOrient() {
    var h = document.querySelectorAll('div, span, p, h1, h2, h3');
    for (var i = 0; i < h.length; i++) {
      if (h[i].children.length === 0) {
        var t = h[i].textContent || '';
        if (t.indexOf('A4 أفقي') !== -1 || t.indexOf('أفقي ·') !== -1 || t.indexOf('وضع أفقي') !== -1) return 'landscape';
        if (t.indexOf('A4 عمودي') !== -1 || t.indexOf('عمودي ·') !== -1 || t.indexOf('وضع عمودي') !== -1) return 'portrait';
      }
    }
    return 'portrait';
  }

  function setPage(o) {
    var d = document.getElementById('_gb_dyn_page');
    if (!d) { d = document.createElement('style'); d.id = '_gb_dyn_page'; document.head.appendChild(d); }
    var h = o === 'landscape' ? '209mm' : '296mm';
    d.innerHTML = '@media print{@page{size:A4 ' + o + ';margin:0mm!important}._gb_sheet_box{height:' + h + '!important;min-height:' + h + '!important;max-height:' + h + '!important;overflow:hidden!important}}';

    document.querySelectorAll('._gb_last_sheet,._gb_sheet_box,._gb_reset,._gb_hide').forEach(function(e) {
      e.classList.remove('_gb_last_sheet', '_gb_sheet_box', '_gb_reset', '_gb_hide');
    });

    var divs = document.querySelectorAll('div'), sheets = [];
    for (var i = 0; i < divs.length; i++) {
      var el = divs[i];
      if (el.offsetWidth > 400 && el.offsetHeight > 300) {
        var txt = el.textContent || '';
        if ((txt.indexOf('سجل الدرجات') !== -1 || txt.indexOf('كشف') !== -1 || txt.indexOf('جمهورية العراق') !== -1 || txt.indexOf('تقرير') !== -1 || txt.indexOf('تقدير') !== -1) && !sheets.some(function(s) { return s.contains(el); })) {
          sheets.push(el);
        }
      }
    }

    if (sheets.length > 0) {
      sheets.forEach(function(s) {
        s.classList.add('_gb_sheet_box');
        var p = s.parentElement;
        while (p && p !== document.body) {
          p.classList.add('_gb_reset');
          Array.from(p.children).forEach(function(sib) {
            if (!sheets.some(function(x) { return sib === x || sib.contains(x); })) sib.classList.add('_gb_hide');
          });
          p = p.parentElement;
        }
      });
      sheets[sheets.length - 1].classList.add('_gb_last_sheet');
    }
  }

  function hookCap() {
    if (!window.Capacitor) return;
    try { window.Capacitor.isNativePlatform = function() { return false; }; } catch (e) {}
    if (window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem && !window._fsH) {
      window._fsH = true;
      var ow = window.Capacitor.Plugins.Filesystem.writeFile;
      window.Capacitor.Plugins.Filesystem.writeFile = async function(o) {
        if (o && o.data && o.path && window.AndroidPro) {
          var fn = o.path.split('/').pop();
          if (/\.(xlsx|xls|csv|json|pdf|png|jpg|jpeg)$/i.test(fn)) {
            triggerSingleSave(o.encoding === 'utf8' ? o.data : ('data:application/octet-stream;base64,' + o.data), fn);
            return { uri: 'saved://' + fn };
          }
        }
        return ow.apply(this, arguments);
      };
    }
  }
  setTimeout(hookCap, 1000);

  var lock = false;
  window._doPrint = function() {
    if (lock) return; lock = true; setTimeout(function() { lock = false; }, 1500);
    var o = getOrient(); setPage(o);
    setTimeout(function() { if (window.AndroidPro) window.AndroidPro.printWithOrientation(o); }, 100);
  };
  try { window.print = window._doPrint; } catch (e) {}

  document.addEventListener('click', function(e) {
    if (e.target && e.target.tagName === 'INPUT' && e.target.type === 'file') e.target.setAttribute('accept', '*/*');
    var b = e.target.closest('button, a, [role="button"]'); if (!b) return;
    if (window.AndroidPro) window.AndroidPro.haptic();
    var t = (b.innerText || b.title || b.getAttribute('aria-label') || '').toLowerCase();
    if (t.indexOf('طباعة') !== -1 || t.indexOf('اطبع') !== -1 || t.indexOf('print') !== -1) setTimeout(window._doPrint, 200);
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
      else if (t.indexOf('jpeg') !== -1 || t.indexOf('jpg') !== -1) ext = '.jpg';
      if (ext && !_saveLock) {
        var r = new FileReader();
        r.onloadend = function() { triggerSingleSave(r.result, 'GradeBook_' + Date.now() + ext); };
        r.readAsDataURL(b);
      }
    }
    return oc.apply(this, arguments);
  };

  var ok = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() {
    if (this.href && (this.href.startsWith('blob:') || this.href.startsWith('data:')) && window.AndroidPro) {
      var fn = this.download || '';
      if (!fn && this.href.startsWith('data:image/png')) fn = 'GradeBook_Chart_' + Date.now() + '.png';
      if (/\.(xlsx|xls|csv|json|pdf|png|jpg|jpeg)$/i.test(fn)) {
        if (this.href.startsWith('data:')) { triggerSingleSave(this.href, fn); return; }
        fetch(this.href).then(function(r) { return r.blob(); }).then(function(b) { var r = new FileReader(); r.onloadend = function() { triggerSingleSave(r.result, fn); }; r.readAsDataURL(b); });
        return;
      }
    }
    return ok.apply(this, arguments);
  };
})();
