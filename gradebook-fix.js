(function() {
  const arNums = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  const toEn = s => s ? String(s).replace(/[٠-٩]/g, d => arNums.indexOf(d)) : '';

  const style = document.createElement('style');
  style.innerHTML = `
    @font-face {
      font-family: 'StrictEnglishDigits';
      src: local('Roboto'), local('Helvetica Neue'), local('Arial'), local('sans-serif');
      unicode-range: U+0030-0039, U+0660-0669, U+002E, U+002D;
    }
    html, body, *, *::before, *::after {
      font-family: 'StrictEnglishDigits', 'IBM Plex Sans Arabic', 'Roboto', sans-serif !important;
      font-variant-numeric: lining-nums tabular-nums !important;
      font-feature-settings: "locl" 0, "numr" 0 !important;
    }
    input, textarea, td, th, .grade-cell, [class*="grade"], [class*="score"], [class*="num"] {
      font-family: 'Roboto', 'Arial', sans-serif !important;
      direction: ltr !important;
      unicode-bidi: isolate !important;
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
    }
  `;
  document.head.appendChild(style);

  function forceLatinEverywhere(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      if (root.nodeValue && /[٠-٩]/.test(root.nodeValue)) {
        root.nodeValue = toEn(root.nodeValue);
      }
      return;
    }
    if (root.nodeType === 1) {
      if (root.tagName === 'INPUT' || root.tagName === 'TEXTAREA') {
        if (root.getAttribute('lang') !== 'en') root.setAttribute('lang', 'en');
        if (root.type !== 'password' && root.value && /[٠-٩]/.test(root.value)) {
          const clean = toEn(root.value);
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
          if (setter) setter.call(root, clean); else root.value = clean;
        }
      }
      root.childNodes.forEach(forceLatinEverywhere);
    }
  }

  const origSetVal = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
  if (origSetVal) {
    Object.defineProperty(window.HTMLInputElement.prototype, 'value', {
      set: function(val) {
        if (this.type !== 'password' && val !== null && val !== undefined) {
          this.setAttribute('lang', 'en');
          val = toEn(val);
        }
        return origSetVal.call(this, val);
      },
      get: Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').get
    });
  }

  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'characterData') forceLatinEverywhere(m.target);
      else if (m.type === 'childList') m.addedNodes.forEach(forceLatinEverywhere);
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });

  document.addEventListener('click', () => {
    requestAnimationFrame(() => forceLatinEverywhere(document.body));
  }, true);

  document.addEventListener('input', function(e) {
    const el = e.target;
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && el.type !== 'password') {
      el.setAttribute('lang', 'en');
      const clean = toEn(el.value);
      if (el.value !== clean && origSetVal) {
        origSetVal.call(el, clean);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  }, true);

  setInterval(() => forceLatinEverywhere(document.body), 400);

  const origPrint = window.print.bind(window);
  window.print = function() {
    if (window.AndroidPro && typeof window.AndroidPro.printPage === 'function') {
      const hasLandscape = Array.from(document.querySelectorAll('style')).some(s =>
        s.innerHTML.includes('A4 landscape') || s.innerHTML.includes('size: landscape')
      );
      const txt = document.body.innerText || '';
      const isLandscape = hasLandscape || txt.includes('A4 أفقي') || txt.includes('أفقي');
      setTimeout(() => {
        window.AndroidPro.printPage(isLandscape);
      }, 200);
    } else {
      origPrint();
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
