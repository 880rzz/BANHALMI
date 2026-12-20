import { test, expect } from '@playwright/test';

const pages = [
  ['/event-references/', 'All references'],
  ['/de-at/eventreferenzen/', 'Alle Referenzen'],
  ['/hu/rendezvenyreferenciak/', 'Összes referencia'],
];

for (const [route, all] of pages) {
  test(`reference filters and chronological disclosure: ${route}`, async ({page}) => {
    await page.setViewportSize({width: 390, height: 900});
    await page.goto(route);
    const catalog = page.locator('#public-reference-catalog');
    const opened = catalog.locator('details[open]');
    const rows = opened.locator('[data-reference-category]:not([hidden])');
    const byYear = year => catalog.locator('#public-reference-'+year);
    const filter = category => catalog.locator(`[data-reference-filter="${category}"]`);
    await expect(filter('all')).toHaveText(all);
    await expect(opened).toHaveAttribute('id','public-reference-2026');
    await expect(byYear(2026).locator('#published-golin-ketchum-christmas-2026 img')).toHaveCount(1);
    expect(await byYear(2026).locator('.public-reference-row').count()).toBeGreaterThan(70);
    expect(await catalog.locator('[data-reference-category]').evaluateAll(cards =>
      cards.every(card => card.dataset.referenceCategory && card.querySelector('.reference-category-labels')?.textContent.trim())
    )).toBe(true);
    for (const category of ['events','portraits-brand','press','wikipedia','art','archive']) {
      await filter(category).click();
      await expect(filter(category)).toHaveAttribute('aria-pressed','true');
      await expect(opened).toHaveAttribute('id','public-reference-2026');
      expect(await rows.evaluateAll((elements,key) =>
        elements.every(card => card.dataset.referenceCategory.split(' ').includes(key)),category)).toBe(true);
    }
    await filter('all').click();
    await catalog.locator('select').selectOption('2025');
    await expect(opened).toHaveAttribute('id','public-reference-2025');
    await filter('wikipedia').click();
    await expect(byYear(2025).locator('.reference-empty')).toBeVisible();
    await expect(opened).toHaveAttribute('id','public-reference-2025');
    await filter('all').click();
    await byYear(2024).locator('summary').press('Enter');
    await expect(opened).toHaveAttribute('id','public-reference-2024');
    await page.goto(route+'#wikipedia-uses');
    await expect(filter('wikipedia')).toHaveAttribute('aria-pressed','true');
    await expect(opened).toHaveAttribute('id','public-reference-2026');
    await expect(catalog.locator('#wikipedia-uses figure').first()).toBeVisible();
    await page.goto(route+'#published-amcham-future-of-trust-2025');
    await expect(opened).toHaveAttribute('id','public-reference-2025');
    await expect(opened.locator('#published-amcham-future-of-trust-2025')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
}

test('the archive is readable without JavaScript', async ({browser}) => {
  const page = await browser.newPage({javaScriptEnabled:false});
  try {
    await page.goto('/event-references/');
    const catalog = page.locator('#public-reference-catalog');
    await expect(catalog.locator('.reference-filters')).toBeHidden();
    await expect(catalog.locator('#public-reference-2026')).toHaveAttribute('open','');
    await catalog.locator('#public-reference-2025 summary').click();
    await expect(catalog.locator('details[open]')).toHaveAttribute('id','public-reference-2025');
  } finally { await page.close(); }
});

const eventPages = [
  ['/event-photography/', '/event-references/', 'Event photography references'],
  ['/de-at/eventfotografie/', '/de-at/eventreferenzen/', 'Referenzen zur Eventfotografie'],
  ['/hu/rendezvenyfotozas/', '/hu/rendezvenyreferenciak/', 'Rendezvényfotózási referenciák'],
];
for (const [service, archive, label] of eventPages) {
  for (const width of [390, 1440]) {
    test(`event service links directly to the event reference category: ${service} at ${width}px`, async ({page}) => {
      await page.setViewportSize({width, height: 900});
      await page.goto(service);
      await page.getByRole('link',{name:label,exact:true}).click();
      await expect(page).toHaveURL(url => url.pathname === archive && url.hash === '#event-references');
      const catalog = page.locator('#public-reference-catalog');
      const selectedYear = catalog.locator('details[open]');
      const rows = selectedYear.locator('[data-reference-category]:not([hidden])');
      await expect(catalog.locator('[data-reference-filter="events"]')).toHaveAttribute('aria-pressed','true');
      await expect(selectedYear).toHaveAttribute('id','public-reference-2026');
      expect(await rows.count()).toBeGreaterThan(0);
      expect(await rows.evaluateAll(items => items.every(card => card.dataset.referenceCategory.split(' ').includes('events')))).toBe(true);
      await catalog.locator('[data-reference-filter="all"]').click();
      await expect(catalog.locator('[data-reference-filter="all"]')).toHaveAttribute('aria-pressed','true');
      expect(await rows.evaluateAll(items => items.some(card => !card.dataset.referenceCategory.split(' ').includes('events')))).toBe(true);
    });
  }
}
