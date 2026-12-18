(() => {
  const panel = document.querySelector('details#quote-calculator');
  if (!panel) return;
  const open = () => { if (location.hash === '#quote-calculator') panel.open = true; };
  document.querySelector('.plan-picker a[href="#quote-calculator"]')?.addEventListener('click', () => { panel.open = true; });
  window.addEventListener('hashchange', open);
  open();
})();
