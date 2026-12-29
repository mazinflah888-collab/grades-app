(function() {
  const arNums = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  const toEn = s => (s !== null && s !== undefined) ? String(s).replace(/[٠-٩]/g, d => arNums.indexOf(d)) : '';

  const style = document.createElement('style');
  style.innerHTML = `
    html, body, *, *::before, *::after {
      font-variant-numeric: lining-nums tabular-nums !important;
      font-feature-settings: "locl" 0 !important;
    }
    input[type="number"], input[inputmode="decimal"], .grade-cell {
      direction: ltr !important;
      unicode-bidi: isolate !important;
    }
    @media print {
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
      body * {
        visibility: hidden !important;
      }
      .official-print-sheet,
      .official-print-sheet *,
      [class*="print-sheet"],
      [class*="print-sheet"] *,
      [class*="PrintSheet"],
      [class*="PrintSheet"] * {
        visibility: visible !important;
      }
      .official-print-sheet,
      [class*="print-sheet"],
      [class*="PrintSheet"] {
        position: relative !important;
        left: 0 !important;
        top: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        min-width: 100% !important;
        margin: 0 !important;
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
      .official-print-sheet table,
      [class*="print-sheet"] table,
      [class*="PrintSheet"] table {
        width: 100% !important;
        height: 100% !important;
        flex: 1 1 auto !important;
      }
      .official-print-sheet:last-of-type,
      [class*="print-sheet"]:last-of-type,
      [class*="PrintSheet"]:last-of-type {
        page-break-after: auto !important;
        break-after: auto !important;
      }
    }
  `;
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

    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready.then(reg => {
        if (reg && reg.showNotification) {
          reg.showNotification = function(title, options) {
            const body = (options && options.body) ? options.body : '';
            if (window.AndroidPro && typeof window.AndroidPro.sendNotification === 'function') {
              window.AndroidPro.sendNotification(String(title || 'Grade Book'), String(body));
            }
            return Promise.resolve();
          };
        }
      }).catch(() => {});
    }
  }

  function cleanTextNodes(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      if (root.nodeValue && /[٠-٩]/.test(root.nodeValue)) {
        root.nodeValue = toEn(root.nodeValue);
      }
      return;
    }
    if (root.nodeType === 1 && root.tagName !== 'INPUT' && root.tagName !== 'TEXTAREA' && root.tagName !== 'SCRIPT' && root.tagName !== 'STYLE') {
      root.childNodes.forEach(cleanTextNodes);
    }
  }

  new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'characterData') cleanTextNodes(m.target);
      else if (m.type === 'childList') m.addedNodes.forEach(cleanTextNodes);
    }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });

  let printLock = false;
  function triggerAndroidPrint() {
    if (printLock) return true;
    cleanTextNodes(document.body);
    if (window.AndroidPro && typeof window.AndroidPro.printPage === 'function') {
      printLock = true;
      setTimeout(() => { printLock = false; }, 2500);
      const hasLandscape = Array.from(document.querySelectorAll('style')).some(s =>
        s.innerHTML.includes('A4 landscape') || s.innerHTML.includes('size: landscape')
      );
      const txt = document.body.innerText || '';
      const isLandscape = hasLandscape || txt.includes('A4 أفقي') || txt.includes('أفقي');

      let dynamicPageStyle = document.getElementById('_gb_dynamic_page');
      if (!dynamicPageStyle) {
        dynamicPageStyle = document.createElement('style');
        dynamicPageStyle.id = '_gb_dynamic_page';
        document.head.appendChild(dynamicPageStyle);
      }
      // إجبار كل ورقة على ملء 100% من ارتفاع وعرض صفحة A4 في محرك الطباعة بدون أي فراغ سفلي
      dynamicPageStyle.innerHTML = isLandscape
        ? `@media print { @page { size: A4 landscape; margin: 2mm; } .official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"] { height: 205mm !important; min-height: 205mm !important; max-height: 205mm !important; padding: 3mm !important; box-sizing: border-box !important; } }`
        : `@media print { @page { size: A4 portrait; margin: 2mm; } .official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"] { height: 292mm !important; min-height: 292mm !important; max-height: 292mm !important; padding: 3mm !important; box-sizing: border-box !important; } }`;

      const sheets = document.querySelectorAll('.official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"]');
      const savedStyles = [];
      sheets.forEach(s => {
        savedStyles.push({ el: s, zoom: s.style.zoom, transform: s.style.transform, width: s.style.width });
        s.style.zoom = '1';
        s.style.transform = 'none';
        s.style.width = '100%';
      });

      // مهلة 150ms لضمان تطبيق أبعاد الصفحة الجديدة قبل التقاطها للطباعة
      setTimeout(() => {
        window.AndroidPro.printPage(isLandscape);
      }, 150);

      setTimeout(() => {
        savedStyles.forEach(item => {
          item.el.style.zoom = item.zoom;
          item.el.style.transform = item.transform;
          item.el.style.width = item.width;
        });
      }, 1800);
      return true;
    }
    return false;
  }

  const origPrint = window.print.bind(window);
  window.print = function() {
    if (!triggerAndroidPrint()) {
      origPrint();
    }
  };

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
    if (blob instanceof Blob && blob.size > 0) {
      blobRegistry.set(url, blob);
    }
    return url;
  };

  const origAnchorClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() {
    if (this.href && (this.href.startsWith('blob:') || this.href.startsWith('data:')) && window.AndroidPro) {
      const fileName = this.download || ('GradeBook_' + Date.now() + '.xlsx');
      if (this.href.startsWith('data:')) {
        sendToAndroidSave(this.href, fileName);
        return;
      }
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
