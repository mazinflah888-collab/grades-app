(function() {
  const arNums = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  const toEn = s => s ? String(s).replace(/[٠-٩]/g, d => arNums.indexOf(d)) : '';

  const style = document.createElement('style');
  style.innerHTML = `
    @font-face {
      font-family: 'LatinDigits';
      src: local('Roboto'), local('Arial');
      unicode-range: U+0030-0039, U+0660-0669;
    }
    body, input, td, th, span, div, p, button {
      font-family: 'LatinDigits', 'IBM Plex Sans Arabic', sans-serif !important;
      font-variant-numeric: lining-nums !important;
      font-feature-settings: "locl" 0 !important;
    }
    input[type="number"], input[inputmode="decimal"], td, .grade-cell {
      direction: ltr !important;
      unicode-bidi: isolate !important;
    }
    @media print {
      @page {
        size: A4;
        margin: 8mm !important;
      }
      html, body {
        width: 100% !important;
        height: auto !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      body * {
        visibility: hidden !important;
      }
      .official-print-sheet, .official-print-sheet *,
      [class*="print-sheet"], [class*="print-sheet"] *,
      [class*="PrintSheet"], [class*="PrintSheet"] * {
        visibility: visible !important;
      }
      .official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"] {
        position: absolute !important;
        top: 0 !important;
        left: 0 !important;
        right: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 auto !important;
        padding: 0 !important;
        box-sizing: border-box !important;
        box-shadow: none !important;
        border: none !important;
        transform: none !important;
      }
    }
  `;
  document.head.appendChild(style);

  document.addEventListener('input', function(e) {
    const el = e.target;
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && el.type !== 'password') {
      const clean = toEn(el.value);
      if (el.value !== clean) {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
        if (setter) setter.call(el, clean); else el.value = clean;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  }, true);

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
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
        if (setter) setter.call(inp, clean); else inp.value = clean;
      }
    });
  }

  new MutationObserver(enforceEnglish).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(enforceEnglish, 350);

  function triggerPrint() {
    const txt = document.body.innerText || '';
    const isLandscape = txt.includes('A4 أفقي') || txt.includes('أفقي');
    
    let dynPrint = document.getElementById('_gb_exact_print');
    if (!dynPrint) {
      dynPrint = document.createElement('style');
      dynPrint.id = '_gb_exact_print';
      document.head.appendChild(dynPrint);
    }
    
    dynPrint.innerHTML = isLandscape 
      ? `@media print { @page { size: A4 landscape; margin: 8mm !important; } }`
      : `@media print { @page { size: A4 portrait; margin: 8mm !important; } }`;

    if (window.AndroidPro && typeof window.AndroidPro.printPage === 'function') {
      window.AndroidPro.printPage(isLandscape);
    } else {
      window.print();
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
    if (this.href && (this.href.startsWith('blob:') || this.href.startsWith('data:'))) {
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
