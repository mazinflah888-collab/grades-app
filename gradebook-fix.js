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
    @media screen {
      .gb-preview-wrapper {
        width: 100% !important;
        overflow-x: auto !important;
        display: flex !important;
        justify-content: center !important;
      }
    }
    @media print {
      html, body {
        width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"] {
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 auto !important;
        box-shadow: none !important;
        transform: none !important;
        zoom: 1 !important;
      }
    }
  `;
  document.head.appendChild(style);

  // ضبط معاينة الطباعة داخل شاشة الهاتف لتطابق معاينة AI Studio بالكامل
  function fitPrintPreview() {
    const sheets = document.querySelectorAll('.official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"]');
    sheets.forEach(sheet => {
      if (sheet.offsetParent === null) return;
      const parent = sheet.parentElement;
      if (!parent) return;
      const availWidth = parent.clientWidth || window.innerWidth;
      const isLandscape = sheet.className.includes('landscape') || (sheet.innerText && sheet.innerText.includes('A4 أفقي'));
      const targetPx = isLandscape ? 1122 : 794; // مقاس A4 القياسي بالبكسل (96 DPI)
      if (availWidth > 0 && availWidth < targetPx) {
        const scale = Math.max(0.32, (availWidth - 16) / targetPx);
        sheet.style.width = targetPx + 'px';
        sheet.style.minWidth = targetPx + 'px';
        sheet.style.maxWidth = targetPx + 'px';
        sheet.style.zoom = scale;
        sheet.style.margin = '0 auto';
      } else {
        sheet.style.zoom = '1';
      }
    });
  }

  function convertNode(node) {
    if (node.nodeType === 3) {
      if (node.nodeValue && /[٠-٩]/.test(node.nodeValue)) {
        node.nodeValue = toEn(node.nodeValue);
      }
    } else if (node.nodeType === 1) {
      if (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA') {
        if (node.type !== 'password' && node.value && /[٠-٩]/.test(node.value)) {
          const clean = toEn(node.value);
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
          if (setter) setter.call(node, clean); else node.value = clean;
        }
      }
      node.childNodes.forEach(convertNode);
    }
  }

  const observer = new MutationObserver((mutations) => {
    let needsFit = false;
    for (const m of mutations) {
      if (m.type === 'characterData') {
        convertNode(m.target);
      } else if (m.type === 'childList') {
        m.addedNodes.forEach(n => {
          convertNode(n);
          needsFit = true;
        });
      }
    }
    if (needsFit) requestAnimationFrame(fitPrintPreview);
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true
  });

  window.addEventListener('resize', fitPrintPreview);
  setInterval(fitPrintPreview, 500);

  document.addEventListener('click', () => {
    requestAnimationFrame(() => {
      convertNode(document.body);
      fitPrintPreview();
    });
  }, true);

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

  const origPrint = window.print.bind(window);
  window.print = function() {
    document.querySelectorAll('.official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"]').forEach(s => {
      s.style.zoom = '1';
      s.style.width = '100%';
      s.style.minWidth = '100%';
      s.style.maxWidth = '100%';
    });

    if (window.AndroidPro && typeof window.AndroidPro.printPage === 'function') {
      const hasLandscape = Array.from(document.querySelectorAll('style')).some(s => 
        s.innerHTML.includes('A4 landscape') || s.innerHTML.includes('size: landscape')
      );
      const txt = document.body.innerText || '';
      const isLandscape = hasLandscape || txt.includes('A4 أفقي') || txt.includes('أفقي');
      
      setTimeout(() => {
        window.AndroidPro.printPage(isLandscape);
        setTimeout(fitPrintPreview, 1000);
      }, 200);
    } else {
      origPrint();
      setTimeout(fitPrintPreview, 1000);
    }
  };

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
      else if (t.includes('pdf')) ext = '.pdf';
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
