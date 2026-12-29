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
  function isCurrentSheetLandscape() {
    const sheets = Array.from(document.querySelectorAll('.official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"]'));
    const activeSheet = sheets.find(s => s.offsetParent !== null) || sheets[0];
    const sheetText = activeSheet ? (activeSheet.textContent || '') : '';
    const pageText = document.body.textContent || '';

    if (sheetText.includes('سجل الدرجات الشامل') || pageText.includes('سجل الدرجات الشامل')) {
      return true;
    }
    if (activeSheet) {
      const cls = activeSheet.className || '';
      const st = activeSheet.getAttribute('style') || '';
      if (/landscape|297mm/i.test(cls + ' ' + st)) return true;
      if (/portrait|210mm/i.test(cls + ' ' + st)) return false;
      const ow = activeSheet.scrollWidth || activeSheet.offsetWidth;
      const oh = activeSheet.scrollHeight || activeSheet.offsetHeight;
      if (ow > 0 && oh > 0) return ow > oh;
    }
    return false;
  }

  let printBusy = false;
  window.triggerSmartAndroidPrint = function(forceOrientation) {
    if (printBusy) return;
    cleanTextNodes(document.body);
    if (!window.AndroidPro) {
      origPrint();
      return;
    }

    const sheets = Array.from(document.querySelectorAll('.official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"]'))
      .filter(s => s.offsetParent !== null || s.innerHTML.trim().length > 50);

    const isLandscape = forceOrientation === 'landscape' ? true
      : forceOrientation === 'portrait' ? false
      : isCurrentSheetLandscape();

    if (sheets.length > 0 && typeof window.AndroidPro.printHtml === 'function') {
      printBusy = true;
      setTimeout(() => { printBusy = false; }, 1500);

      let allStyles = '';
      document.querySelectorAll('style, link[rel="stylesheet"]').forEach(el => {
        allStyles += el.outerHTML + '\n';
      });

      let sheetsHtml = '';
      sheets.forEach(s => {
        const clone = s.cloneNode(true);
        clone.style.transform = 'none';
        clone.style.zoom = '1';
        clone.style.width = '100%';
        clone.style.maxWidth = '100%';
        clone.style.margin = '0';
        clone.style.boxShadow = 'none';
        sheetsHtml += '<div class="print-page-wrapper">' + clone.outerHTML + '</div>\n';
      });

      const fullDoc = `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
<meta charset="UTF-8">
${allStyles}
<style>
  @page { size: ${isLandscape ? 'A4 landscape' : 'A4 portrait'}; margin: 4mm; }
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .print-page-wrapper {
    width: 100% !important;
    page-break-after: always !important;
    break-after: page !important;
  }
  .print-page-wrapper:last-child {
    page-break-after: auto !important;
    break-after: auto !important;
  }
  .official-print-sheet, [class*="print-sheet"], [class*="PrintSheet"] {
    width: 100% !important;
    max-width: 100% !important;
    margin: 0 !important;
    box-shadow: none !important;
    transform: none !important;
    zoom: 1 !important;
  }
</style>
</head>
<body>${sheetsHtml}</body>
</html>`;

      window.AndroidPro.printHtml(fullDoc, isLandscape);
      return;
    }

    if (typeof window.AndroidPro.printPage === 'function') {
      printBusy = true;
      setTimeout(() => { printBusy = false; }, 1500);
      window.AndroidPro.printPage(isLandscape);
    }
  };

  const origPrint = window.print.bind(window);
  window.print = function() {
    if (window.AndroidPro) {
      window.triggerSmartAndroidPrint();
    } else {
      origPrint();
    }
  };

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
