(function() {
  if (window._proFix) return;
  window._proFix = true;

  // 1. إجبار لوحة مفاتيح سامسونج على فتح لوحة الأرقام الكبيرة في الإدخال السريع
  function forceNumpad(el) {
    if (!el || el.tagName !== 'INPUT') return;
    if (el.type === 'checkbox' || el.type === 'radio' || el.type === 'file' || el.type === 'search') return;
    
    const inTable = el.closest('td, th, [role="gridcell"]');
    const isScoreAttr = el.type === 'number' || /grade|score|mark|deg|درجة|رقم|شهري|سعي|نهائي|تقييم/i.test(
      (el.name || '') + ' ' + (el.placeholder || '') + ' ' + (el.id || '') + ' ' + (el.className || '')
    );

    if (inTable || isScoreAttr) {
      el.setAttribute('inputmode', 'decimal');
      el.setAttribute('pattern', '[0-9.]*');
      if (el.type === 'text' || el.type === 'number') {
        try { el.type = 'tel'; } catch (e) {}
      }
    }
  }

  function scanInputs() {
    document.querySelectorAll('input').forEach(forceNumpad);
  }
  scanInputs();
  new MutationObserver(scanInputs).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('touchstart', e => forceNumpad(e.target), { capture: true, passive: true });
  document.addEventListener('focusin', e => forceNumpad(e.target), true);

  // 2. إصلاح اللصق من حافظة سامسونج وتحديث واجهة React فوراً
  document.addEventListener('paste', function(e) {
    const target = e.target;
    if (!target || (target.tagName !== 'TEXTAREA' && target.tagName !== 'INPUT')) return;
    const text = (e.clipboardData || window.clipboardData)?.getData('text');
    if (!text) return;

    e.preventDefault();
    const start = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? target.value.length;
    const updated = target.value.slice(0, start) + text + target.value.slice(end);

    const proto = target.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) setter.call(target, updated);
    else target.value = updated;

    target.dispatchEvent(new Event('input', { bubbles: true }));
    target.dispatchEvent(new Event('change', { bubbles: true }));
  }, true);

  // 3. اعتراض تصدير PDF و Excel و JSON وفتح نافذة الحفظ/المشاركة الرسمية في أندرويد
  async function saveOrShareBlob(blob, fileName) {
    const name = fileName || ('GradePro_' + Date.now() + '.pdf');
    const fixedBlob = new Blob([blob], { type: blob.type || 'application/pdf' });
    const file = new File([fixedBlob], name, { type: fixedBlob.type });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: name });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const a = document.createElement('a');
      a.href = reader.result;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
    };
    reader.readAsDataURL(fixedBlob);
  }

  const origCreateObjectURL = URL.createObjectURL;
  URL.createObjectURL = function(obj) {
    if (obj instanceof Blob && obj.size > 0) {
      const t = (obj.type || '').toLowerCase();
      if (t.includes('pdf') || t.includes('sheet') || t.includes('excel') || t.includes('json') || t.includes('csv') || t.includes('octet-stream')) {
        const ext = t.includes('sheet') || t.includes('excel') ? '.xlsx' : t.includes('json') ? '.json' : t.includes('csv') ? '.csv' : '.pdf';
        setTimeout(() => saveOrShareBlob(obj, 'GradePro_' + Date.now() + ext), 100);
      }
    }
    return origCreateObjectURL.apply(this, arguments);
  };

  document.addEventListener('click', e => {
    if (e.target.closest('button, a, [role="button"]') && navigator.vibrate) {
      navigator.vibrate(15);
    }
    const a = e.target.closest('a[download]');
    if (a && a.href && a.href.startsWith('blob:')) {
      e.preventDefault();
      fetch(a.href).then(r => r.blob()).then(b => saveOrShareBlob(b, a.download));
    }
  }, true);
})();
