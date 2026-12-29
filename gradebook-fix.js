(function() {
  const arNums = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  const toEn = s => (s !== null && s !== undefined) ? String(s).replace(/[٠-٩]/g, d => arNums.indexOf(d)) : '';

  const pageOrientationStyle = document.createElement('style');
  pageOrientationStyle.id = '_gb_page_orientation';
  pageOrientationStyle.innerHTML = `@media print { @page { size: A4 portrait; margin: 4mm; } }`;
  document.head.insertBefore(pageOrientationStyle, document.head.firstChild);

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
      body.printing-modal-active * {
        visibility: hidden !important;
      }
      body.printing-modal-active .gb-active-print-target,
      body.printing-modal-active .gb-active-print-target * {
        visibility: visible !important;
      }
      body.printing-modal-active .gb-active-print-target {
        position: absolute !important;
        left: 0 !important;
        top: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
        padding: 4mm !important;
        background: #ffffff !important;
        box-shadow: none !important;
        border: none !important;
        transform: none !important;
        zoom: 1 !important;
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
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 auto !important;
        box-shadow: none !important;
        border: none !important;
        transform: none !important;
        zoom: 1 !important;
        page-break-after: always !important;
        break-after: page !important;
      }
      .official-print-sheet:last-of-type, [class*="print-sheet"]:last-of-type, [class*="PrintSheet"]:last-of-type {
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
      else if (m.type === 'childList') m.addedNodes.forEach(cleanTextNodes);
    }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });

  function prepareModalTargetIfOpen() {
    document.querySelectorAll('.gb-active-print-target').forEach(el => el.classList.remove('gb-active-print-target'));
    document.body.classList.remove('printing-modal-active');

    const dialogs = Array.from(document.querySelectorAll('[role="dialog"], .fixed.inset-0'));
    const topDialog = dialogs.reverse().find(d => d.offsetParent !== null && (d.innerText || '').length > 40);
    if (topDialog) {
      const printableArea = topDialog.querySelector('.official-print-sheet, [class*="print"], [id*="report"], [class*="report"]') || topDialog;
      printableArea.classList.add('gb-active-print-target');
      document.body.classList.add('printing-modal-active');
      return true;
    }
    return false;
  }

  // لا نلغي وضع طباعة تقرير الطالب إلا بعد عودتك للتطبيق ولمس الشاشة
  window.addEventListener('afterprint', () => {
    document.body.classList.remove('printing-modal-active');
  });

  document.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest ? e.target.closest('button') : null;
    const txt = btn ? (btn.innerText || '').trim() : '';
    if (txt !== 'طباعة' && txt !== 'طباعة التقرير' && txt !== 'طباعة الكشف') {
      document.body.classList.remove('printing-modal-active');
    }
  }, true);

  function isCurrentSheetLandscape() {
    if (document.body.classList.contains('printing-modal-active')) {
      return false;
    }
    const activeSheet = document.querySelector('.official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"]');
    if (!activeSheet) return false;
    const cls = activeSheet.className || '';
    const st = activeSheet.getAttribute('style') || '';
    if (/landscape|297mm/i.test(cls + ' ' + st)) return true;
    if (/portrait|210mm/i.test(cls + ' ' + st)) return false;
    if ((activeSheet.textContent || '').includes('سجل الدرجات الشامل')) return true;
    return (activeSheet.offsetWidth || 0) > (activeSheet.offsetHeight || 0);
  }

  let printBusy = false;
  window.triggerSmartAndroidPrint = function(forceOrientation) {
    if (printBusy) return;
    if (!window.AndroidPro || typeof window.AndroidPro.printPage !== 'function') {
      origPrint();
      return;
    }
    printBusy = true;
    setTimeout(() => { printBusy = false; }, 1200);

    const isModal = prepareModalTargetIfOpen();
    const isLandscape = forceOrientation === 'landscape' ? true
      : forceOrientation === 'portrait' ? false
      : (isModal ? false : isCurrentSheetLandscape());

    pageOrientationStyle.innerHTML = isLandscape
      ? `@media print { @page { size: A4 landscape; margin: 4mm; } }`
      : `@media print { @page { size: A4 portrait; margin: 4mm; } }`;

    window.AndroidPro.printPage(isLandscape);
  };

  const origPrint = window.print.bind(window);
  window.print = function() {
    if (window.AndroidPro && typeof window.AndroidPro.printPage === 'function') {
      window.triggerSmartAndroidPrint();
    } else {
      origPrint();
    }
  };

  document.addEventListener('click', function(e) {
    const btn = e.target.closest ? e.target.closest('button') : null;
    if (!btn) return;
    const txt = (btn.innerText || '').trim();
    if (txt === 'طباعة' || txt === 'طباعة السجل' || txt === 'طباعة الورقة' || txt === 'طباعة الكشف' || txt === 'طباعة التقرير') {
      e.stopImmediatePropagation();
      e.preventDefault();
      window.triggerSmartAndroidPrint();
    }
  }, true);

  const blobRegistry = new Map();
  let saveLock = false;

  function sendToAndroidSave(dataUrl, fileName) {
    if (saveLock || !window.AndroidPro || typeof window.AndroidPro.saveFile !== 'function') return;
    saveLock = true;
    setTimeout(() => { saveLock = false; }, 1000);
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
