(function() {
  const arNums = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  const toEn = s => (s !== null && s !== undefined) ? String(s).replace(/[٠-٩]/g, d => arNums.indexOf(d)) : '';

  document.documentElement.setAttribute('lang', 'en');

  const origToLocaleString = Number.prototype.toLocaleString;
  Number.prototype.toLocaleString = function(locales, options) {
    return toEn(origToLocaleString.call(this, 'en-US', options));
  };

  const origIntlFormat = Intl.NumberFormat.prototype.format;
  Intl.NumberFormat.prototype.format = function(num) {
    return toEn(origIntlFormat.call(this, num));
  };

  const coreCSS = `
    html, body, *, *::before, *::after {
      font-family: 'ForceLatinDigits', 'IBM Plex Sans Arabic', 'Roboto', 'Arial', sans-serif !important;
      font-variant-numeric: lining-nums tabular-nums !important;
      font-feature-settings: "locl" 0 !important;
    }
    input, textarea, td, th, .grade-cell, [class*="grade"], [class*="score"] {
      font-family: 'ForceLatinDigits', 'Roboto', 'Arial', sans-serif !important;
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

  function injectIntoDoc(doc) {
    if (!doc || !doc.head) return;
    doc.documentElement.setAttribute('lang', 'en');
    if (!doc.getElementById('_gb_latin_style')) {
      const s = doc.createElement('style');
      s.id = '_gb_latin_style';
      s.innerHTML = coreCSS;
      doc.head.appendChild(s);
    }
    const fontLink = document.querySelector('link[href*="exact-fonts"]');
    if (fontLink && !doc.querySelector('link[href*="exact-fonts"]')) {
      const l = doc.createElement('link');
      l.rel = 'stylesheet';
      l.href = fontLink.href;
      doc.head.appendChild(l);
    }
  }

  injectIntoDoc(document);

  const valDesc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
  if (valDesc && valDesc.set) {
    Object.defineProperty(window.HTMLInputElement.prototype, 'value', {
      set: function(val) {
        if (this.type !== 'password' && val !== null && val !== undefined) {
          this.setAttribute('lang', 'en');
          val = toEn(val);
        }
        return valDesc.set.call(this, val);
      },
      get: valDesc.get
    });
  }

  function cleanAll(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      if (root.nodeValue && /[٠-٩]/.test(root.nodeValue)) {
        root.nodeValue = toEn(root.nodeValue);
      }
      return;
    }
    if (root.nodeType === 1) {
      if (root.getAttribute('lang') === 'ar') root.setAttribute('lang', 'en');
      if (root.tagName === 'IFRAME') {
        try {
          if (root.contentDocument) {
            injectIntoDoc(root.contentDocument);
            cleanAll(root.contentDocument.body);
          }
        } catch (e) {}
      }
      if (root.tagName === 'INPUT' || root.tagName === 'TEXTAREA') {
        if (root.getAttribute('lang') !== 'en') root.setAttribute('lang', 'en');
        if (root.type !== 'password' && root.value && /[٠-٩]/.test(root.value)) {
          valDesc.set.call(root, toEn(root.value));
        }
      }
      root.childNodes.forEach(cleanAll);
    }
  }

  new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'characterData') cleanAll(m.target);
      else if (m.type === 'childList') m.addedNodes.forEach(cleanAll);
    }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });

  document.addEventListener('click', () => requestAnimationFrame(() => cleanAll(document.body)), true);
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && el.type !== 'password') {
      el.setAttribute('lang', 'en');
      const clean = toEn(el.value);
      if (el.value !== clean && valDesc && valDesc.set) {
        valDesc.set.call(el, clean);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  }, true);

  setInterval(() => cleanAll(document.body), 250);

  function executeAndroidPrint() {
    cleanAll(document.body);
    if (window.AndroidPro && typeof window.AndroidPro.printPage === 'function') {
      const hasLandscape = Array.from(document.querySelectorAll('style')).some(s =>
        s.innerHTML.includes('A4 landscape') || s.innerHTML.includes('size: landscape')
      );
      const txt = document.body.innerText || '';
      const isLandscape = hasLandscape || txt.includes('A4 أفقي') || txt.includes('أفقي');
      window.AndroidPro.printPage(isLandscape);
      return true;
    }
    return false;
  }

  const origPrint = window.print.bind(window);
  window.print = function() {
    if (!executeAndroidPrint()) origPrint();
  };

  const origOpen = window.open;
  window.open = function(url, name, specs) {
    const win = origOpen ? origOpen.apply(this, arguments) : null;
    if (win) {
      setTimeout(() => {
        try {
          if (win.document) {
            injectIntoDoc(win.document);
            cleanAll(win.document.body);
          }
          win.print = function() {
            if (!executeAndroidPrint()) origPrint();
          };
        } catch (e) {}
      }, 150);
    }
    return win;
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
