/* Progressive enhancement: links, evidence and native year disclosures remain in the HTML. */
(() => {
  const root = document.getElementById('public-reference-catalog');
  const controls = root?.querySelector('.reference-filters');
  if (!controls) return;
  const buttons = [...controls.querySelectorAll('[data-reference-filter]')];
  const years = [...root.querySelectorAll('details[name="reference-year"]')];
  const status = root.querySelector('.reference-results');
  const emptyText = root.querySelector('.reference-empty-template')?.content.textContent || '';
  const yearSelect = root.querySelector('[data-reference-year-select]');
  let category = 'all';
  const results = years.map(year => ({
    year,
    summary: year.querySelector('summary > span'),
    count: year.querySelector('.public-reference-count'),
    empty: year.querySelector('.reference-empty'),
    cards: [...year.querySelectorAll('[data-reference-category]')],
    filmGroups: [...year.querySelectorAll('.historical-film-playlist')]
  }));
  function render(announce = false) {
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.referenceFilter === category));
    const selected = results.find(item => item.year.open);
    if (yearSelect) yearSelect.value = selected?.year.id.replace('public-reference-', '') || '';
    let total = 0;
    for (const {year, count, empty, cards, filmGroups} of results) {
      let visible = 0;
      for (const card of cards) {
        card.hidden = category !== 'all' && !card.dataset.referenceCategory.split(' ').includes(category);
        if (!card.hidden) visible += 1;
      }
      for (const film of filmGroups) film.hidden = !film.querySelector('[data-reference-category]:not([hidden])');
      year.hidden = !visible && selected?.year !== year;
      empty.hidden = visible !== 0;
      if (!visible) empty.textContent = emptyText;
      count.textContent = String(visible);
      total += visible;
    }
    if (announce) {
      const label = buttons.find(b => b.dataset.referenceFilter === category)?.textContent;
      status.textContent = label + ' · ' + total;
      status.classList.add('reference-results-ready');
    }
  }
  function showYear(year) {
    for (const y of years) y.open = y === year;
  }
  function handleFragment() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    if (!id) return;
    const target = id === 'event-references' ? root :
      document.getElementById(id);
    if (!target || (!root.contains(target) && !target.closest('.reference-supplement'))) return;
    if (id === 'event-references') category = 'events';
    const group = target.closest('details[name="reference-year"]');
    const card = target.closest('[data-reference-category]');
    if (group) {
      showYear(group);
      if (card?.dataset.referenceCategory === 'wikipedia') category = 'wikipedia';
      else if (category !== 'all' && card && !card.dataset.referenceCategory.split(' ').includes(category)) category = 'all';
      else if (category !== 'all' && !card && !group.querySelector('[data-reference-category~="'+category+'"]')) category = 'all';
    }
    for (let details = target.parentElement?.closest('details'); details; details = details.parentElement?.closest('details')) details.open = true;
    render();
    requestAnimationFrame(() => target.scrollIntoView({block:'start'}));
  }
  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-reference-filter]');
    if (!button) return;
    category = button.dataset.referenceFilter;
    render(true);
  });
  for (const year of years) {
    year.addEventListener('toggle', () => {
      if (year.open) for (const other of years) if (other !== year && other.open) other.open = false;
      render();
    });
  }
  addEventListener('hashchange', handleFragment);
  if (yearSelect) {
    yearSelect.closest('label').hidden = false;
    yearSelect.addEventListener('change', () => {
      const match = years.find(y => y.id === 'public-reference-' + yearSelect.value);
      if (!match) return;
      showYear(match);
      render(true);
    });
  }
  controls.hidden = false;
  render();
  handleFragment();
})();
