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

  // البحث عن تقرير الدرجات الفردي (سواء كان ظاهراً أو مخفياً للطباعة داخل ملف الطالب)
  function findIndividualStudentReport() {
    const candidates = Array.from(document.querySelectorAll('div, section, article'));
    for (let i = candidates.length - 1; i >= 0; i--) {
      const el = candidates[i];
      const txt = el.textContent || '';
      if (txt.includes('تقرير الدرجات الفردي') && txt.includes('أولاً: البيانات الأساسية') && el.innerHTML.length < 150000) {
        return el;
      }
    }
    return null;
  }

  function printElementInIsolatedWebView(targetEl) {
    if (!window.AndroidPro || typeof window.AndroidPro.printHtml !== 'function') return false;
    let allStyles = '';
    document.querySelectorAll('style, link[rel="stylesheet"]').forEach(el => {
      allStyles += el.outerHTML + '\n';
    });

    const clone = targetEl.cloneNode(true);
    clone.querySelectorAll('button, .no-print').forEach(b => b.remove());
    clone.style.display = 'block';
    clone.style.visibility = 'visible';
    clone.style.opacity = '1';
    clone.style.position = 'static';
    clone.style.transform = 'none';
    clone.style.zoom = '1';
    clone.style.width = '100%';
    clone.style.maxWidth = '100%';
    clone.style.margin = '0';

    const docHtml = `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
<meta charset="UTF-8">
${allStyles}
<style>
  @page { size: A4 portrait; margin: 5mm; }
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
    width: 100% !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  * { visibility: visible !important; }
</style>
</head>
<body>${clone.outerHTML}</body>
</html>`;

    window.AndroidPro.printHtml(docHtml, false);
    return true;
  }

  function isCurrentSheetLandscape() {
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
    if (!window.AndroidPro) {
      origPrint();
      return;
    }

    // إذا كنا داخل ملف الطالب الأكاديمي، اطبع تقرير الدرجات الفردي في صفحة معزولة لا تختفي أبداً عند الحفظ
    const studentReport = findIndividualStudentReport();
    if (studentReport && printElementInIsolatedWebView(studentReport)) {
      printBusy = true;
      setTimeout(() => { printBusy = false; }, 1200);
      return;
    }

    if (typeof window.AndroidPro.printPage !== 'function') {
      origPrint();
      return;
    }
    printBusy = true;
    setTimeout(() => { printBusy = false; }, 1200);

    const isLandscape = forceOrientation === 'landscape' ? true
      : forceOrientation === 'portrait' ? false
      : isCurrentSheetLandscape();

    pageOrientationStyle.innerHTML = isLandscape
      ? `@media print { @page { size: A4 landscape; margin: 4mm; } }`
      : `@media print { @page { size: A4 portrait; margin: 4mm; } }`;

    window.AndroidPro.printPage(isLandscape);
  };

  const origPrint = window.print.bind(window);
  window.print = function() {
    if (window.AndroidPro) {
      window.triggerSmartAndroidPrint();
    } else {
      origPrint();
    }
  };

  // التقاط زر الطباعة في الشيت فوراً
  document.addEventListener('click', function(e) {
    const btn = e.target.closest ? e.target.closest('button') : null;
    if (!btn) return;
    const txt = (btn.innerText || '').replace(/\s+/g, ' ').trim();
    const modal = btn.closest('[role="dialog"], .fixed.inset-0');

    if (!modal && txt === 'طباعة') {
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
