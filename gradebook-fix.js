(function() {
  const arNums = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  const toEn = s => s ? String(s).replace(/[٠-٩]/g, d => arNums.indexOf(d)) : s;

  function enforceEnglish() {
    if (!document.body) return;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && /[٠-٩]/.test(node.nodeValue)) {
        node.nodeValue = toEn(node.nodeValue);
      }
    }
    document.querySelectorAll('input').forEach(inp => {
      if (inp.value && /[٠-٩]/.test(inp.value)) {
        const clean = toEn(inp.value);
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        if (setter) setter.call(inp, clean); else inp.value = clean;
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
  }

  new MutationObserver(enforceEnglish).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  setInterval(enforceEnglish, 400);

  function triggerPrint() {
    const txt = document.body.innerText || '';
    const isLandscape = txt.includes('A4 أفقي') || txt.includes('أفقي ·') || txt.includes('سجل الدرجات الشامل');
    if (window.AndroidPro && typeof window.AndroidPro.printPage === 'function') {
      window.AndroidPro.printPage(isLandscape);
    }
  }
  window.print = triggerPrint;

  let saveLock = false;
  function safeSave(dataUrl, fileName) {
    if (saveLock || !window.AndroidPro || !window.AndroidPro.saveFile) return;
    saveLock = true;
    setTimeout(() => { saveLock = false; }, 2000);
    window.AndroidPro.saveFile(dataUrl, fileName);
  }

  const origCreateURL = URL.createObjectURL;
  URL.createObjectURL = function(blob) {
    if (blob instanceof Blob && blob.size > 0 && window.AndroidPro) {
      const t = (blob.type || '').toLowerCase();
      let ext = '';
      if (t.includes('spreadsheet') || t.includes('excel')) ext = '.xlsx';
      else if (t.includes('json')) ext = '.json';
      else if (t.includes('csv')) ext = '.csv';
      if (ext && !saveLock) {
        const r = new FileReader();
        r.onloadend = () => safeSave(r.result, 'GradeBook_' + Date.now() + ext);
        r.readAsDataURL(blob);
      }
    }
    return origCreateURL.apply(this, arguments);
  };

  const origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() {
    if (this.href && (this.href.startsWith('blob:') || this.href.startsWith('data:')) && window.AndroidPro) {
      const fn = this.download || '';
      if (/\.(xlsx|xls|csv|json|pdf|png|jpg)$/i.test(fn)) {
        if (this.href.startsWith('data:')) { safeSave(this.href, fn); return; }
        fetch(this.href).then(r => r.blob()).then(b => {
          const r = new FileReader();
          r.onloadend = () => safeSave(r.result, fn);
          r.readAsDataURL(b);
        });
        return;
      }
    }
    return origClick.apply(this, arguments);
  };
})();
