(function() {
  if (window._gbOfflinePro) return;
  window._gbOfflinePro = true;

  var pStyle = document.createElement('style');
  pStyle.innerHTML = '@media print{@page{margin:0!important}html,body{margin:0!important;padding:0!important;background:#fff!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}header,nav,aside,button,.no-print,[role="tablist"],._gb_hide{display:none!important}._gb_reset{width:100%!important;max-width:100%!important;min-width:0!important;height:auto!important;margin:0!important;padding:0!important;transform:none!important;zoom:1!important;display:block!important;overflow:visible!important;position:static!important;gap:0!important}._gb_ibm_sheet,.official-print-sheet,[class*="print-sheet"]{margin:0 auto!important;transform:none!important;zoom:1!important;box-shadow:none!important;border:none!important;page-break-after:always!important;break-after:page!important;page-break-inside:avoid!important;break-inside:avoid!important;box-sizing:border-box!important}._gb_last_sheet,.official-print-sheet:last-of-type,[class*="print-sheet"]:last-of-type{page-break-after:auto!important;break-after:auto!important;margin-bottom:0!important}}';
  document.head.appendChild(pStyle);

  function scanUI() {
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
  setInterval(scanUI, 700);

  function getOrient() {
    var txt = document.body.innerText || '';
    if (txt.indexOf('أفقي') !== -1) return 'landscape';
    return 'portrait';
  }

  window.print = function() {
    scanUI();
    document.querySelectorAll('._gb_last_sheet,._gb_reset,._gb_hide').forEach(function(e) {
      e.classList.remove('_gb_last_sheet', '_gb_reset', '_gb_hide');
    });
    var sheets = Array.from(document.querySelectorAll('._gb_ibm_sheet, .official-print-sheet, [class*="print-sheet"]'));
    sheets = sheets.filter(function(el) { return !sheets.some(function(other) { return other !== el && el.contains(other); }); });

    if (sheets.length > 0) {
      sheets.forEach(function(s) {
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

    var o = getOrient();
    var dyn = document.getElementById('_gb_page_orient');
    if (!dyn) { dyn = document.createElement('style'); dyn.id = '_gb_page_orient'; document.head.appendChild(dyn); }
    dyn.innerHTML = o === 'landscape'
      ? '@media print{@page{size:A4 landscape;margin:0!important}._gb_ibm_sheet,.official-print-sheet{width:100%!important;height:198mm!important;max-height:198mm!important;zoom:0.92!important;overflow:hidden!important}}'
      : '@media print{@page{size:A4 portrait;margin:0!important}._gb_ibm_sheet,.official-print-sheet{width:100%!important;height:282mm!important;max-height:282mm!important;zoom:0.92!important;overflow:hidden!important}}';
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
      if (ext) {
        var r = new FileReader();
        r.onloadend = function() { window.AndroidPro.saveFile(r.result, 'GradeBook_' + Date.now() + ext); };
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
        if (this.href.startsWith('data:')) { window.AndroidPro.saveFile(this.href, fn); return; }
        fetch(this.href).then(function(r) { return r.blob(); }).then(function(b) {
          var r = new FileReader();
          r.onloadend = function() { window.AndroidPro.saveFile(r.result, fn); };
          r.readAsDataURL(b);
        });
        return;
      }
    }
    return ok.apply(this, arguments);
  };
})();
