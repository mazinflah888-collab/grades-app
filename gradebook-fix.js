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

  // 1. تفعيل زر الطباعة وربطه بنظام الأندرويد مباشرة
  function triggerAndroidPrint() {
    cleanTextNodes(document.body);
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
    if (!triggerAndroidPrint()) {
      origPrint();
    }
  };

  // التقاط النقر المباشر على أزرار الطباعة في حال استخدم التطبيق استدعاءً داخلياً
  document.addEventListener('click', function(e) {
    const btn = e.target.closest ? e.target.closest('button') : null;
    if (btn) {
      const label = (btn.innerText || btn.getAttribute('aria-label') || '').trim();
      if (label === 'طباعة' || label === 'طباعة السجل' || label === 'طباعة الورقة' || label === 'Print') {
        setTimeout(() => {
          triggerAndroidPrint();
        }, 350);
      }
    }
  }, true);

  // 2. تفعيل نافذة الحفظ الرسمية للإكسل والملفات بدلاً من المشاركة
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
