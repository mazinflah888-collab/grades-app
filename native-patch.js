(function() {
  if (window._proFix) return;
  window._proFix = true;

  function fixInputs() {
    document.querySelectorAll('input').forEach(i => {
      if (i.type === 'number' || /grade|score|mark|درجة|رقم/i.test(i.name + i.placeholder + i.id)) {
        i.setAttribute('inputmode', 'decimal');
      }
    });
  }
  fixInputs();
  new MutationObserver(fixInputs).observe(document.body, { childList: true, subtree: true });

  document.addEventListener('click', e => {
    if (e.target.closest('button, a, [role="button"]') && navigator.vibrate) {
      navigator.vibrate(15);
    }
    const a = e.target.closest('a[download]');
    if (a && a.href && a.href.startsWith('blob:')) {
      e.preventDefault();
      fetch(a.href).then(r => r.blob()).then(b => {
        const fr = new FileReader();
        fr.onloadend = () => {
          if (window.AndroidPdf) window.AndroidPdf.save(fr.result, a.download || 'GradePro.pdf');
        };
        fr.readAsDataURL(b);
      });
    }
  }, true);

  const origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() {
    if (this.href && this.href.startsWith('blob:')) {
      const name = this.download || 'GradePro_' + Date.now() + '.pdf';
      fetch(this.href).then(r => r.blob()).then(b => {
        const fr = new FileReader();
        fr.onloadend = () => {
          if (window.AndroidPdf) window.AndroidPdf.save(fr.result, name);
        };
        fr.readAsDataURL(b);
      });
      return;
    }
    return origClick.apply(this, arguments);
  };
})();
