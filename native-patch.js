(function() {
  if (window._proFix) return;
  window._proFix = true;

  // 1. فتح لوحة مفاتيح الأرقام تلقائياً في حقول الدرجات
  function fixInputs() {
    document.querySelectorAll('input').forEach(i => {
      if (i.type === 'number' || /grade|score|mark|درجة|رقم/i.test(i.name + i.placeholder + i.id)) {
        i.setAttribute('inputmode', 'decimal');
      }
    });
  }
  fixInputs();
  new MutationObserver(fixInputs).observe(document.body, { childList: true, subtree: true });

  // 2. حفظ ملفات PDF و Excel و JSON عبر مشاركة/حفظ النظام الرسمي
  async function exportBlobNative(blobUrl, fileName) {
    try {
      const res = await fetch(blobUrl);
      const blob = await res.blob();
      const name = fileName || ('GradePro_' + Date.now() + '.pdf');
      const file = new File([blob], name, { type: blob.type || 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: name });
      } else {
        const reader = new FileReader();
        reader.onloadend = () => {
          const a = document.createElement('a');
          a.href = reader.result;
          a.download = name;
          document.body.appendChild(a);
          a.click();
          a.remove();
        };
        reader.readAsDataURL(blob);
      }
    } catch (e) { console.error(e); }
  }

  document.addEventListener('click', e => {
    if (e.target.closest('button, a, [role="button"]') && navigator.vibrate) {
      navigator.vibrate(15);
    }
    const a = e.target.closest('a[download]');
    if (a && a.href && a.href.startsWith('blob:')) {
      e.preventDefault();
      exportBlobNative(a.href, a.download);
    }
  }, true);

  const origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() {
    if (this.href && this.href.startsWith('blob:')) {
      exportBlobNative(this.href, this.download);
      return;
    }
    return origClick.apply(this, arguments);
  };
})();
