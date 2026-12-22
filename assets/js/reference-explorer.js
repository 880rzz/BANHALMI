/* Native year disclosures remain usable without JavaScript. */
(() => {
  const root = document.getElementById('public-reference-catalog');
  if (!root) return;
  const years = [...root.querySelectorAll('details[name="reference-year"]')];
  const yearSelect = root.querySelector('[data-reference-year-select]');
  function syncYear() {
    if (yearSelect) yearSelect.value = years.find(y => y.open)?.id.replace('public-reference-', '') || '';
  }
  function showYear(year) {
    for (const y of years) y.open = y === year;
    syncYear();
  }
  function handleFragment() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    if (!id) return;
    const target = id === 'event-references' ? root : document.getElementById(id);
    if (target && (id === 'reference-menu' || id === 'wikipedia-uses')) {
      requestAnimationFrame(() => {
        target.focus({preventScroll:true});
        target.scrollIntoView({block:'start'});
      });
      return;
    }
    if (!target || (!root.contains(target) && !target.closest('.reference-supplement'))) return;
    const group = target.closest('details[name="reference-year"]');
    if (group) showYear(group);
    if (id === 'peter-magyar-portrait-sources' || target.matches('[data-legacy-anchor],[data-reference-legacy]')) {
      const sources = target.closest('[data-reference-card]')?.querySelector(':scope > [data-reference-slot=sources] > details');
      if (sources) sources.open = true;
    }
    for (let details = target.parentElement?.closest('details'); details; details = details.parentElement?.closest('details')) details.open = true;
    syncYear();
    requestAnimationFrame(() => {
      const legacy=target.matches('[data-legacy-anchor],[data-reference-legacy]');
      const focusTarget=legacy?(target.closest('[data-reference-card]')||root.querySelector('#public-reference-title')):target;
      // An independently listed portrait is a destination, not a tab stop.
      if (legacy || target.matches('.wiki-timeline-entry') || target.closest('.grouped-reference-project')) {
        focusTarget.tabIndex = -1;
        focusTarget.focus({preventScroll:true});
      }
      focusTarget.scrollIntoView({block:'start'});
    });
  }
  for (const year of years) {
    year.addEventListener('toggle', () => {
      if (year.open) showYear(year);
      else syncYear();
    });
  }
  addEventListener('hashchange', handleFragment);
  if (yearSelect) {
    yearSelect.closest('label').hidden = false;
    yearSelect.addEventListener('change', () => {
      const match = years.find(y => y.id === 'public-reference-' + yearSelect.value);
      if (match) showYear(match);
    });
  }
  syncYear();
  handleFragment();
})();
