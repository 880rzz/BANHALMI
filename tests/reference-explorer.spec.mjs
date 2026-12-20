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
      await expect(portraits.locator('li')).toHaveCount(6);
      await expect(portraits.locator('img[src*="wiki-magyar"]')).toHaveCount(1);
      await expect(portraits.locator('img[src*="frontpage-2026_April_13.webp"]')).toBeVisible();
      await expect(portraits.locator('img[src*="wiki-azahriah"]')).toHaveCount(1);
      const wikiReturn=portraits.locator('a[href="#reference-menu"]');
      await expect(wikiReturn).toHaveCount(2);
      await wikiReturn.last().click();
      await expect(page).toHaveURL(url=>url.hash==='#reference-menu');
      await expect(catalog).toBeVisible();
      await page.locator('#reference-menu a[href="#wikipedia-uses"]').click();
      await expect(portraits).toBeVisible();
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
  for (const width of [390,1440]) {
    test(`paper reference cards preserve contrast and media alignment: ${route} @ ${width}`,async ({page})=>{
      await page.setViewportSize({width,height:900});
      await page.goto(route);
      const bbox=async locator=>(await locator.boundingBox());
      const hero=page.locator('.event-reference-site-hero');
      await expect(hero.locator('.reference-topic-copy strong')).toHaveCount(6);
      const heroGeometry=await hero.evaluate(el=>{
        const title=el.querySelector('h1'), lead=el.querySelector('.lead');
        return [title.getBoundingClientRect().left,lead.getBoundingClientRect().left,
          Number.parseFloat(getComputedStyle(title,'::before').insetInlineStart),
          Number.parseFloat(getComputedStyle(lead,'::before').insetInlineStart),
          Number.parseFloat(getComputedStyle(title).paddingInlineStart)];
      });
      expect(Math.abs(heroGeometry[0]-heroGeometry[1])).toBeLessThan(1);
      expect(heroGeometry[2]).toBeLessThan(0);
      expect(heroGeometry.slice(3)).toEqual([0,0]);
      const row=page.locator('.reference-work-list > li').filter({has:page.locator('img[src$="/culture-gallery-baka.webp"]')});
      await expect(row).toHaveCount(1);
      const palette=await row.evaluate(el=>{
        const color=s=>getComputedStyle(el.querySelector(s)).color.match(/\d+/g).map(Number);
        const luminance=rgb=>rgb.map(x=>x/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
        const bg=luminance([240,243,246]); // Darkest end of the actual paper gradient.
        const title=el.querySelector('.reference-card-title'), meta=el.querySelector('.event-reference-meta');
        return {ratios:['.event-reference-story','.event-reference-meta','figcaption','.reference-card-title a'].map(sel=>(bg+.05)/(luminance(color(sel))+.05)),
          rail:title.getBoundingClientRect().left+Number.parseFloat(getComputedStyle(title,'::before').insetInlineStart),
          text:meta.getBoundingClientRect().left};
      });
      expect(Math.min(...palette.ratios)).toBeGreaterThan(4.5);
      expect(Math.abs(palette.rail-palette.text)).toBeLessThan(1);
      await expect(row.locator('.event-reference-story strong')).toHaveCount(2);
      await page.locator('#public-reference-catalog select').selectOption('2017');
      const videos=page.locator('#public-reference-2017 .reference-work-list').locator('img[src*="/film-archive/"],img[src*="/media/youtube-"]');
      expect(await videos.count()).toBeGreaterThan(1);
      const first=await bbox(videos.nth(0)), second=await bbox(videos.nth(1));
      expect(Math.abs(first.width-second.width)).toBeLessThan(1);
      const geometry=await videos.evaluateAll(imgs=>imgs.slice(0,6).map(img=>({
        rendered:img.getBoundingClientRect().width/img.getBoundingClientRect().height,
        source:Number(img.getAttribute('width'))/Number(img.getAttribute('height')),
        fit:getComputedStyle(img).objectFit
      })));
      expect(geometry.every(x=>Math.abs(x.rendered-x.source)<.02&&x.fit==='contain')).toBe(true);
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
