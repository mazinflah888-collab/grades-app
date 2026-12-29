(function() {
  const arNums = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  const toEn = s => (s !== null && s !== undefined) ? String(s).replace(/[٠-٩]/g, d => arNums.indexOf(d)) : '';

  const style = document.createElement('style');
  style.innerHTML = `
    html, body, *, *::before, *::after {
      font-variant-numeric: lining-nums tabular-nums !important;
      font-feature-settings: "locl" 0 !important;
    }
    input, td, th, .grade-cell {
      direction: ltr !important;
      unicode-bidi: isolate !important;
    }
    @media print {
      body {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
    }
  `;
  document.head.appendChild(style);

  // تحويل الأرقام العربية إلى إنجليزية في النصوص فقط دون كسر حقول React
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

  // ربط الطباعة مع نظام الأندرويد بعد تجهيز الورقة
  const origPrint = window.print.bind(window);
  window.print = function() {
    cleanTextNodes(document.body);
    if (window.AndroidPro && typeof window.AndroidPro.printPage === 'function') {
      const hasLandscape = Array.from(document.querySelectorAll('style')).some(s =>
        s.innerHTML.includes('A4 landscape') || s.innerHTML.includes('size: landscape')
      );
      const txt = document.body.innerText || '';
      const isLandscape = hasLandscape || txt.includes('A4 أفقي') || txt.includes('أفقي');
      setTimeout(() => {
        window.AndroidPro.printPage(isLandscape);
      }, 300);
    } else {
      origPrint();
    }
  };

  // تمرير ملفات Excel و PDF للأندرويد عند تحميلها
  let lastSavedUrl = '';
  const origCreateURL = URL.createObjectURL;
  URL.createObjectURL = function(blob) {
    const url = origCreateURL.apply(this, arguments);
    if (blob instanceof Blob && blob.size > 0 && window.AndroidPro && typeof window.AndroidPro.saveFile === 'function') {
      const t = (blob.type || '').toLowerCase();
      let ext = '';
      if (t.includes('spreadsheet') || t.includes('excel') || t.includes('openxml')) ext = '.xlsx';
      else if (t.includes('pdf')) ext = '.pdf';
      else if (t.includes('json')) ext = '.json';
      else if (t.includes('csv')) ext = '.csv';
      
      if (ext && lastSavedUrl !== url) {
        lastSavedUrl = url;
        const r = new FileReader();
        r.onloadend = () => {
          window.AndroidPro.saveFile(r.result, 'GradeBook_' + Date.now() + ext);
        };
        r.readAsDataURL(blob);
      }
    }
    return url;
  };
})();
