(function() {
  const arNums = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  const toEn = s => (s !== null && s !== undefined) ? String(s).replace(/[٠-٩]/g, d => arNums.indexOf(d)) : '';

  const coreCSS = `
    html, body, *, *::before, *::after {
      font-variant-numeric: lining-nums tabular-nums !important;
      font-feature-settings: "locl" 0 !important;
    }
    input[type="number"], input[inputmode="decimal"], .grade-cell {
      direction: ltr !important;
      unicode-bidi: isolate !important;
    }
    @media print {
      @page { margin: 0mm !important; }
      html, body {
        width: 100% !important;
        height: auto !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        overflow: visible !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      body * { visibility: hidden !important; }
      .official-print-sheet, .official-print-sheet *,
      [class*="print-sheet"], [class*="print-sheet"] *,
      [class*="PrintSheet"], [class*="PrintSheet"] * {
        visibility: visible !important;
      }
      div:has(> .official-print-sheet),
      div:has(> [class*="print-sheet"]),
      div:has(> [class*="PrintSheet"]),
      div:has(> div > .official-print-sheet) {
        transform: none !important;
        zoom: 1 !important;
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: visible !important;
      }
      .official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"] {
        position: relative !important;
        left: 0 !important;
        top: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        min-width: 100% !important;
        margin: 0 !important;
        padding: 2.5mm !important;
        box-sizing: border-box !important;
        box-shadow: none !important;
        border: none !important;
        transform: none !important;
        zoom: 1 !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: space-between !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        page-break-after: always !important;
        break-after: page !important;
      }
      .official-print-sheet table, [class*="print-sheet"] table, [class*="PrintSheet"] table {
        width: 100% !important;
        flex: 1 1 auto !important;
      }
      .official-print-sheet:last-of-type, [class*="print-sheet"]:last-of-type, [class*="PrintSheet"]:last-of-type {
        page-break-after: auto !important;
        break-after: auto !important;
      }
    }
  `;

  const style = document.createElement('style');
  style.innerHTML = coreCSS;
  document.head.appendChild(style);

  if (typeof window !== 'undefined') {
    const NativeNotification = function(title, options) {
      const body = (options && options.body) ? options.body : '';
      if (window.AndroidPro && typeof window.AndroidPro.sendNotification === 'function') {
        window.AndroidPro.sendNotification(String(title || 'Grade Book'), String(body));
      }
      this.title = title;
      this.body = body;
      this.close = function() {};
    };
    NativeNotification.permission = 'granted';
    NativeNotification.requestPermission = function(cb) {
      if (typeof cb === 'function') cb('granted');
      return Promise.resolve('granted');
    };
    window.Notification = NativeNotification;
  }

  function cleanTextNodes(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      if (root.nodeValue && /[٠-٩]/.test(root.nodeValue)) root.nodeValue = toEn(root.nodeValue);
      return;
    }
    if (root.nodeType === 1 && root.tagName !== 'INPUT' && root.tagName !== 'TEXTAREA' && root.tagName !== 'SCRIPT' && root.tagName !== 'STYLE') {
      root.childNodes.forEach(cleanTextNodes);
    }
  }
  new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'characterData') cleanTextNodes(m.target);
      else if (m.type === 'childList') {
        m.addedNodes.forEach(node => {
          cleanTextNodes(node);
          if (node.tagName === 'IFRAME') {
            node.addEventListener('load', () => {
              try {
                if (node.contentWindow) {
                  node.contentWindow.print = function() {
                    triggerAndroidPrint();
                  };
                }
              } catch (e) {}
            });
          }
        });
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });

  function detectAccurateOrientation() {
    const hasLandscapeStyle = Array.from(document.querySelectorAll('style')).some(s =>
      /@page[^}]*size:\s*(?:A4\s+)?landscape/i.test(s.innerHTML)
    );
    if (hasLandscapeStyle) return true;

    const hasPortraitStyle = Array.from(document.querySelectorAll('style')).some(s =>
      /@page[^}]*size:\s*(?:A4\s+)?portrait/i.test(s.innerHTML)
    );
    if (hasPortraitStyle) return false;

    const sheets = Array.from(document.querySelectorAll('.official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"]'));
    const activeSheet = sheets.find(s => s.offsetParent !== null) || sheets[0];
    if (activeSheet) {
      if (/portrait/i.test(activeSheet.className)) return false;
      if (/landscape/i.test(activeSheet.className)) return true;
      const ow = activeSheet.offsetWidth || activeSheet.scrollWidth;
      const oh = activeSheet.offsetHeight || activeSheet.scrollHeight;
      if (ow > 0 && oh > 0) return ow > oh;
    }

    const buttons = Array.from(document.querySelectorAll('button'));
    const activePortraitBtn = buttons.find(b =>
      b.innerText && b.innerText.includes('عمودي') &&
      (b.getAttribute('aria-pressed') === 'true' || /bg-(?:indigo|blue|emerald|slate-900|primary)|active|selected/i.test(b.className))
    );
    if (activePortraitBtn) return false;

    const activeLandscapeBtn = buttons.find(b =>
      b.innerText && b.innerText.includes('أفقي') &&
      (b.getAttribute('aria-pressed') === 'true' || /bg-(?:indigo|blue|emerald|slate-900|primary)|active|selected/i.test(b.className))
    );
    if (activeLandscapeBtn) return true;

    return false;
  }

  let isPrintingNow = false;
  function triggerAndroidPrint() {
    if (isPrintingNow) return true;
    cleanTextNodes(document.body);

    if (window.AndroidPro && typeof window.AndroidPro.printPage === 'function') {
      isPrintingNow = true;
      setTimeout(() => { isPrintingNow = false; }, 1200);

      const isLandscape = detectAccurateOrientation();
      let dynamicPageStyle = document.getElementById('_gb_dynamic_page');
      if (!dynamicPageStyle) {
        dynamicPageStyle = document.createElement('style');
        dynamicPageStyle.id = '_gb_dynamic_page';
        document.head.appendChild(dynamicPageStyle);
      }

      dynamicPageStyle.innerHTML = isLandscape
        ? `@media print { @page { size: A4 landscape; margin: 0mm; } .official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"] { width: 297mm !important; min-height: 208mm !important; padding: 3mm !important; } }`
        : `@media print { @page { size: A4 portrait; margin: 0mm; } .official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"] { width: 210mm !important; min-height: 295mm !important; padding: 3mm !important; } }`;

      requestAnimationFrame(() => {
        window.AndroidPro.printPage(isLandscape);
      });
      return true;
    }
    return false;
  }

  const origPrint = window.print.bind(window);
  window.print = function() {
    if (!triggerAndroidPrint()) origPrint();
  };

  document.addEventListener('click', function(e) {
    const btn = e.target.closest ? e.target.closest('button') : null;
    if (btn && !isPrintingNow) {
      const txt = (btn.innerText || btn.getAttribute('aria-label') || '').trim();
      if (txt === 'طباعة' || txt === 'طباعة السجل' || txt === 'طباعة الورقة' || txt === 'طباعة الكشف') {
        setTimeout(() => {
          triggerAndroidPrint();
        }, 250);
      }
    }
  }, true);

  const blobRegistry = new Map();
  let saveLock = false;

  function sendToAndroidSave(dataUrl, fileName) {
    if (saveLock || !window.AndroidPro || typeof window.AndroidPro.saveFile !== 'function') return;
    saveLock = true;
    setTimeout(() => { saveLock = false; }, 1500);
    window.AndroidPro.saveFile(dataUrl, fileName);
  }

  const origCreateURL = URL.createObjectURL;
  URL.createObjectURL = function(blob) {
    const url = origCreateURL.apply(this, arguments);
    if (blob instanceof Blob && blob.size > 0) blobRegistry.set(url, blob);
    return url;
  };

  const origAnchorClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() {
    if (this.href && (this.href.startsWith('blob:') || this.href.startsWith('data:')) && window.AndroidPro) {
      const fileName = this.download || ('GradeBook_' + Date.now() + '.xlsx');
      if (this.href.startsWith('data:')) { sendToAndroidSave(this.href, fileName); return; }
      const blob = blobRegistry.get(this.href);
      if (blob) {
        const reader = new FileReader();
        reader.onloadend = () => sendToAndroidSave(reader.result, fileName);
        reader.readAsDataURL(blob);
        return;
      }
      fetch(this.href).then(r => r.blob()).then(b => {
        const reader = new FileReader();
        reader.onloadend = () => sendToAndroidSave(reader.result, fileName);
        reader.readAsDataURL(b);
      });
      return;
    }
    return origAnchorClick.apply(this, arguments);
  };
})();
