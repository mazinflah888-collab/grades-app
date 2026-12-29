(function() {
  const arNums = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  const toEn = s => (s !== null && s !== undefined) ? String(s).replace(/[٠-٩]/g, d => arNums.indexOf(d)) : '';

  const style = document.createElement('style');
  style.innerHTML = `
    html, body {
      overscroll-behavior-y: none !important;
      overscroll-behavior-x: none !important;
      -webkit-tap-highlight-color: transparent !important;
      -webkit-touch-callout: none !important;
      scroll-behavior: smooth !important;
      user-select: none !important;
    }
    input, textarea {
      user-select: text !important;
      -webkit-user-select: text !important;
    }
    html, body, *, *::before, *::after {
      font-variant-numeric: lining-nums tabular-nums !important;
      font-feature-settings: "locl" 0 !important;
    }
    /* حركات الاستجابة اللمسية للأزرار وعناصر التنقل مثل التطبيقات الأصلية */
    button, a, [role="button"], nav button {
      transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.14s ease, background-color 0.18s ease !important;
      will-change: transform;
    }
    button:active, [role="button"]:active, nav button:active {
      transform: scale(0.96) !important;
      opacity: 0.88 !important;
    }
    /* حركة ظهور ناعمة للنوافذ المنبثقة والقوائم */
    [role="dialog"], [class*="modal"], [class*="Modal"], [class*="drawer"], [class*="Drawer"] {
      animation: nativeModalEnter 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;
    }
    @keyframes nativeModalEnter {
      from {
        opacity: 0;
        transform: translateY(14px) scale(0.98);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }
    input[type="number"], input[inputmode="decimal"], .grade-cell {
      direction: ltr !important;
      unicode-bidi: isolate !important;
    }
    @media print {
      @page {
        margin: 0mm !important;
      }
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
        min-height: 98vh !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: space-between !important;
        margin: 0 !important;
        padding: 5mm !important;
        box-sizing: border-box !important;
        box-shadow: none !important;
        border: none !important;
        transform: none !important;
        zoom: 1 !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        page-break-after: always !important;
        break-after: page !important;
      }
      .official-print-sheet table,
      [class*="print-sheet"] table,
      [class*="PrintSheet"] table {
        width: 100% !important;
        flex-grow: 1 !important;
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

  // اهتزاز لمسي خفيف (Haptic Feedback) عند النقر على الأزرار مثل التطبيقات الأصلية
  document.addEventListener('pointerdown', function(e) {
    const target = e.target.closest ? e.target.closest('button, [role="button"], nav a') : null;
    if (target && !target.disabled && navigator.vibrate) {
      try { navigator.vibrate(10); } catch (err) {}
    }
  }, { passive: true });

  // ربط الإشعارات الذكية مع نظام الأندرويد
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

      const sheets = document.querySelectorAll('.official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"]');
      const savedStyles = [];
      sheets.forEach(s => {
        savedStyles.push({ el: s, zoom: s.style.zoom, transform: s.style.transform, width: s.style.width });
        s.style.zoom = '1';
        s.style.transform = 'none';
        s.style.width = '100%';
      });

      window.AndroidPro.printPage(isLandscape);

      setTimeout(() => {
        savedStyles.forEach(item => {
          item.el.style.zoom = item.zoom;
          item.el.style.transform = item.transform;
          item.el.style.width = item.width;
        });
      }, 1500);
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
