(function() {
  // 1. إجبار كيبورد الأرقام القياسي في كافة حقول الدرجات
  function fixInputs() {
    document.querySelectorAll('input').forEach(inp => {
      const type = inp.getAttribute('type');
      const name = (inp.name || inp.placeholder || inp.id || '').toLowerCase();
      // استثناء حقول البحث والأسماء
      if (type === 'search' || name.includes('بحث') || name.includes('اسم') || name.includes('name')) {
        return;
      }
      if (type !== 'checkbox' && type !== 'radio' && type !== 'file' && type !== 'date') {
        inp.setAttribute('type', 'number');
        inp.setAttribute('inputmode', 'decimal');
        inp.setAttribute('pattern', '[0-9]*');
        inp.setAttribute('lang', 'en');
        inp.style.direction = 'ltr';
      }
    });
  }

  // مراقبة الصفحة باستمرار لتحديث الحقول الجديدة فوراً
  const observer = new MutationObserver(fixInputs);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('DOMContentLoaded', fixInputs);
  setInterval(fixInputs, 1000);

  // 2. توجيه الطباعة إلى نظام أندرويد بالاتجاه الصحيح (أفقي أو عمودي)
  const originalPrint = window.print;
  window.print = function() {
    // التحقق مما إذا كانت المعاينة أفقية
    const bodyText = document.body.innerText || '';
    const isLandscape = bodyText.includes('أفقي') || bodyText.includes('سجل الدرجات الشامل');

    if (window.AndroidPro && typeof window.AndroidPro.printPage === 'function') {
      window.AndroidPro.printPage(isLandscape);
    } else {
      originalPrint.call(window);
    }
  };
})();
