import { test, expect } from '@playwright/test';

const pages = [
  ['/event-references/', '/event-photography/', 'Event photography references'],
  ['/de-at/eventreferenzen/', '/de-at/eventfotografie/', 'Referenzen zur Eventfotografie'],
  ['/hu/rendezvenyreferenciak/', '/hu/rendezvenyfotozas/', 'Rendezvényfotózási referenciák'],
];

for (const [route, service, eventLink] of pages) {
  for (const width of [390, 768, 1440]) {
    test(`one chronological reference list, navy selection and distinct sources: ${route} @ ${width}`, async ({page}) => {
      await page.setViewportSize({width,height:900});
      await page.goto(route);
      const catalog=page.locator('#public-reference-catalog');
      const opened=catalog.locator('details[name="reference-year"][open]');
      const year=n=>catalog.locator('#public-reference-'+n);
      await expect(catalog.locator('[data-reference-filter],.reference-category-labels')).toHaveCount(0);
      await expect(opened).toHaveAttribute('id','public-reference-2026');
      const bg=locator=>locator.evaluate(el=>getComputedStyle(el).backgroundColor);
      await expect.poll(()=>bg(year(2026))).toBe('rgb(20, 39, 64)');
      await expect.poll(()=>bg(year(2025))).toBe('rgb(237, 240, 244)');
      expect(await year(2026).locator('.reference-work-list > li').count()).toBeGreaterThan(45);
      const dates=await year(2026).locator('.reference-work-list > li').evaluateAll(rows=>rows.map(r=>r.dataset.referenceDate||r.dataset.timelineDate||''));
      expect(dates).toEqual([...dates].sort().reverse());
      await expect(year(2026).locator('.wiki-timeline-row')).toHaveCount(6);
      await expect(year(2026).locator('.wiki-reference-capture')).toHaveCount(6);
      await expect(year(2026).locator('#wikipedia-gauder time')).toHaveAttribute('datetime','2026-12-08');
      const portrait=year(2026).locator('#wikipedia-magyar');
      await expect(portrait.locator('.reference-primary-publication a')).toHaveAttribute('href',/facebook\.com\/peter\.magyar\.102\/posts\//);
      await expect(portrait.locator('.reference-primary-publication')).toContainText('12');
      const related=portrait.locator('.reference-publication-links');
      await expect(related).not.toHaveAttribute('open','');
      await related.locator('summary').click();
      expect(await related.locator('a[href*="wikipedia.org"]').count()).toBeGreaterThanOrEqual(5);
      const aligned = await related.evaluate(el => [...el.querySelectorAll(':scope > h4')].every(h => {
        let list=h.nextElementSibling;
        if(!list?.matches('ul'))return false;
        return Math.abs(h.getBoundingClientRect().left-list.querySelector('a').getBoundingClientRect().left)<1;
      }));
      expect(aligned).toBe(true);
      const nemanja=year(2026).locator('#nemanja-lazendic-references');
      await expect(nemanja.locator('img')).toHaveAttribute('src','/assets/img/references/media/nemanja-forbes-portrait.webp');
      await expect(nemanja.locator('.reference-primary-publication a[href*="forbes.n1info.rs"]')).toBeVisible();
      await expect(nemanja.locator('.reference-primary-publication a[href*="7523679333165629441"]')).toBeVisible();
      await nemanja.locator('summary').click();
      await expect(nemanja.locator('details a[href*="danas.rs"]')).toHaveCount(2);
      await expect(nemanja.locator('details a[href*="therecursive.com"]')).toBeVisible();
      const belvedere=year(2026).locator('.public-reference-row').filter({has:page.locator('a[href*="advent-a-belvederenel"]')});
      await expect(belvedere).toHaveCount(1);
      await belvedere.locator('.reference-related-links summary').click();
      await expect(belvedere.locator('.reference-related-links a[href*="72177720337063390"]')).toBeVisible();
      await expect(belvedere.locator('.reference-related-links a[href*="kiskegyed.hu"]')).toBeVisible();
      await catalog.locator('select').selectOption('2025');
      await expect(opened).toHaveAttribute('id','public-reference-2025');
      await expect.poll(()=>bg(year(2025))).toBe('rgb(20, 39, 64)');
      await year(2024).locator(':scope > summary').press('Enter');
      await expect(opened).toHaveAttribute('id','public-reference-2024');
      await expect.poll(()=>bg(year(2024))).toBe('rgb(20, 39, 64)');
      for(const [video,date] of [['cGXUqKWcRFY','2024-05-15'],['c-C5g2l_gLE','2024-02-14']]){
        const film=year(2024).locator('[data-archive-film="'+video+'"]');
        await expect(film).toHaveAttribute('data-timeline-date',date);
        await expect(film.locator('time')).toHaveAttribute('datetime',date);
        await expect(film).toContainText('2026-10-28');
        await expect(year(2026).locator('[data-archive-film="'+video+'"]')).toHaveCount(0);
      }
      const supplement=page.locator('.reference-supplement');
      await supplement.locator(':scope > summary').click();
      await expect.poll(()=>bg(supplement)).toBe('rgb(20, 39, 64)');
      await page.locator('.event-reference-site-hero a[href="#wikipedia-uses"]').click();
      const portraits=page.locator('#wikipedia-uses');
      await expect(portraits).toBeVisible();
      await expect(catalog).toBeHidden();
      await expect(portraits.locator('li')).toHaveCount(5);
      await expect(portraits.locator('img[src*="wiki-magyar"]')).toHaveCount(1);
      await expect(portraits.locator('img[src*="frontpage-2026_April_13.webp"]')).toBeVisible();
      await expect(portraits.locator('img[src*="azahriah"]')).toHaveCount(0);
      await portraits.locator('a[href="#wikipedia-magyar"]').click();
      await expect(catalog).toBeVisible();
      await expect(opened).toHaveAttribute('id','public-reference-2026');
      await expect(portrait).toBeVisible();
      await page.goto(route+'#published-amcham-future-of-trust-2025');
      await expect(opened).toHaveAttribute('id','public-reference-2025');
      await expect(opened.locator('#published-amcham-future-of-trust-2025')).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    });
  }
  test(`event service links to the unified archive: ${service}`,async({page})=>{
    await page.goto(service);
    await page.getByRole('link',{name:eventLink,exact:true}).click();
    await expect(page).toHaveURL(url=>url.pathname===route&&url.hash==='#event-references');
    await expect(page.locator('#public-reference-2026')).toHaveAttribute('open','');
  });
}
test('native year controls work without JavaScript',async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false});
  try {
    await page.goto('/event-references/');
    const catalog=page.locator('#public-reference-catalog');
    await expect(catalog.locator('.reference-year-picker')).toBeHidden();
    await catalog.locator('#public-reference-2025 > summary').click();
    await expect(catalog.locator('details[name="reference-year"][open]')).toHaveAttribute('id','public-reference-2025');
  } finally {await page.close();}
});
