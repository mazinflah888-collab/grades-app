(function() {
  if (window._gbFinalFix) return;
  window._gbFinalFix = true;

  var fStyle = document.createElement('style');
  fStyle.innerHTML = 'html,body,*,*::before,*::after{font-family:"Cairo"!important}.official-print-sheet,.official-print-sheet *,[class*="print-sheet"],[class*="print-sheet"] *,._gb_ibm_sheet,._gb_ibm_sheet *{font-family:"IBM Plex Sans Arabic"!important}@media print{@page{margin:0mm!important}html,body{margin:0!important;padding:0!important;width:100%!important;background:#fff!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}html,body,*{font-family:"IBM Plex Sans Arabic"!important}header,nav,aside,button,.no-print,[role="tablist"]{display:none!important}.official-print-sheet,[class*="print-sheet"],._gb_ibm_sheet{width:100%!important;max-width:100%!important;margin:0!important;transform:none!important;zoom:1!important;box-shadow:none!important;page-break-after:always!important;break-after:page!important}.official-print-sheet:last-of-type,[class*="print-sheet"]:last-of-type,._gb_ibm_sheet:last-of-type{page-break-after:auto!important;break-after:auto!important}}';
  document.head.appendChild(fStyle);

  function markPreviewSheets() {
    var divs = document.querySelectorAll('div');
    for (var i = 0; i < divs.length; i++) {
      var el = divs[i];
      if (!el.classList.contains('_gb_ibm_sheet') && el.offsetWidth > 450 && el.offsetHeight > 450) {
        var t = el.textContent || '';
        if (/صفحة\s*[0-9]+\s*من\s*[0-9]+/.test(t) && (t.indexOf('سجل الدرجات') !== -1 || t.indexOf('كشف') !== -1 || t.indexOf('تقرير') !== -1 || t.indexOf('تقدير') !== -1 || t.indexOf('درجات') !== -1)) {
          if (!el.querySelector('._gb_ibm_sheet')) el.classList.add('_gb_ibm_sheet');
        }
      }
    }
  }

  function forceNumPad() {
    var inps = document.querySelectorAll('input');
    for (var i = 0; i < inps.length; i++) {
      var el = inps[i];
      if (['file', 'checkbox', 'radio', 'date', 'time', 'search', 'password', 'email'].indexOf(el.type) !== -1) continue;
      var v = (el.value || '').trim(), ph = (el.placeholder || '').trim();
      var meta = (ph + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.name || '')).toLowerCase();
      if (/[a-zA-Z\u0600-\u06FF]/.test(v) || /بحث|search|اسم|name|طالب|شعبة|مادة|درس|حصة|ملاحظ|عنوان|مدرسة|معلم|عام/.test(meta)) continue;
      if (el.closest && el.closest('[class*="schedule"], [class*="Schedule"], [class*="timetable"]')) continue;
      if (el.type !== 'tel') el.setAttribute('type', 'tel');
      el.setAttribute('inputmode', 'decimal');
      el.setAttribute('dir', 'ltr');
    }
  }

  setInterval(function() {
    forceNumPad();
    markPreviewSheets();
  }, 500);
  document.addEventListener('pointerdown', forceNumPad, true);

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
    markPreviewSheets();
    var o = getOrient();
    var dyn = document.getElementById('_gb_page_orient');
    if (!dyn) { dyn = document.createElement('style'); dyn.id = '_gb_page_orient'; document.head.appendChild(dyn); }
    dyn.innerHTML = o === 'landscape'
      ? '@media print{@page{size:297mm 210mm;margin:0!important}}'
      : '@media print{@page{size:210mm 297mm;margin:0!important}}';
    if (window.AndroidPro && window.AndroidPro.printWithOrientation) {
      window.AndroidPro.printWithOrientation(o);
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
