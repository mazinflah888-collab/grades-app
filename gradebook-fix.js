(function() {
  const arNums = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  const toEn = s => s ? String(s).replace(/[٠-٩]/g, d => arNums.indexOf(d)) : s;

  // تحويل الأرقام العربية إلى إنجليزية تلقائياً في النصوص والحقول
  function cleanDomNumbers() {
    if (!document.body) return;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && /[٠-٩]/.test(node.nodeValue)) {
        node.nodeValue = toEn(node.nodeValue);
      }
    }
  }

  function fixInputs() {
    document.querySelectorAll('input').forEach(inp => {
      if (inp.value && /[٠-٩]/.test(inp.value)) inp.value = toEn(inp.value);
      const type = (inp.getAttribute('type') || '').toLowerCase();
      const meta = (inp.name + ' ' + inp.placeholder + ' ' + inp.id + ' ' + (inp.getAttribute('aria-label') || '')).toLowerCase();
      if (type === 'search' || /بحث|search|اسم|name|طالب|ملاحظ|note|عنوان|مدرسة|معلم/.test(meta)) return;
      if (['checkbox', 'radio', 'file', 'date', 'time', 'password', 'email'].includes(type)) return;

      if (inp.type !== 'number') inp.type = 'number';
      inp.setAttribute('inputmode', 'decimal');
      inp.setAttribute('step', 'any');
      inp.setAttribute('lang', 'en');
      inp.style.direction = 'ltr';
    });
  }

  new MutationObserver(() => { cleanDomNumbers(); fixInputs(); })
    .observe(document.documentElement, { childList: true, subtree: true });
  setInterval(() => { cleanDomNumbers(); fixInputs(); }, 600);
  document.addEventListener('touchstart', fixInputs, { capture: true, passive: true });

  // ضبط الطباعة الأفقية والعمودية بدقة
  function triggerNativePrint() {
    const txt = document.body.innerText || '';
    const isLandscape = txt.includes('A4 أفقي') || txt.includes('أفقي ·') || txt.includes('سجل الدرجات الشامل');
    if (window.AndroidPro && typeof window.AndroidPro.printPage === 'function') {
      window.AndroidPro.printPage(isLandscape);
    }
  }

  window.print = triggerNativePrint;

  document.addEventListener('click', function(e) {
    const btn = e.target.closest('button, [role="button"]');
    if (!btn) return;
    const label = (btn.innerText || btn.title || btn.getAttribute('aria-label') || '').trim();
    if (label.includes('طباعة') || label.includes('اطبع') || label.toLowerCase().includes('print')) {
      setTimeout(triggerNativePrint, 150);
    }
  }, true);
})();

