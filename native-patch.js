(function() {
  if (window._proFix) return;
  window._proFix = true;

  // 1. ربط زر اللصق من الحافظة بحافظة الأندرويد الأصلية
  if (navigator.clipboard) {
    navigator.clipboard.readText = function() {
      return new Promise((resolve) => {
        if (window.AndroidNative && window.AndroidNative.getClip) {
          resolve(window.AndroidNative.getClip());
        } else {
          resolve('');
        }
      });
    };
  }

  // 2. إجبار حقول الدرجات على فتح لوحة الأرقام
  function fixInputs() {
    document.querySelectorAll('input').forEach(i => {
      if (i.type === 'number' || /grade|score|mark|درجة|رقم/i.test(i.name + i.placeholder + i.id)) {
        i.setAttribute('inputmode', 'decimal');
      }
    });
  }
  fixInputs();
  new MutationObserver(fixInputs).observe(document.body, { childList: true, subtree: true });

  // 3. التقاط تنزيل ملفات PDF و Excel و JSON
  function sendBlobToAndroid(blobUrl, fileName) {
    fetch(blobUrl).then(r => r.blob()).then(b => {
      const fr = new FileReader();
      fr.onloadend = () => {
        if (window.AndroidNative && window.AndroidNative.saveFile) {
          window.AndroidNative.saveFile(fr.result, fileName || 'GradePro_' + Date.now() + '.pdf');
        }
      };
      fr.readAsDataURL(b);
    });
  }

  document.addEventListener('click', e => {
    if (e.target.closest('button, a, [role="button"]') && navigator.vibrate) {
      navigator.vibrate(15);
    }
    const a = e.target.closest('a[download]');
    if (a && a.href && a.href.startsWith('blob:')) {
      e.preventDefault();
      sendBlobToAndroid(a.href, a.download);
    }
  }, true);

  const origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() {
    if (this.href && this.href.startsWith('blob:')) {
      sendBlobToAndroid(this.href, this.download);
      return;
    }
    return origClick.apply(this, arguments);
  };

  window.print = function() {
    if (window.AndroidNative && window.AndroidNative.printPage) {
      window.AndroidNative.printPage();
    }
  };
})();
