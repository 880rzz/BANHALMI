import { test, expect } from '@playwright/test';

const pages = [
  '/', '/hu/', '/de-at/',
  '/requestaquote/', '/hu/ajanlatkeres/', '/de-at/anfrage/',
  '/monthly-photography/', '/hu/havi-ceges-fotokeret/', '/de-at/fotografie-monatskontingent/',
  '/portrait/', '/hu/portre/', '/de-at/portrait/',
  '/lifestyle/', '/hu/brand/', '/de-at/brand/',
  '/event-photography/', '/hu/rendezvenyfotozas/', '/de-at/eventfotografie/'
];

const consolidatedHomes = [
  { path: '/', former: '/fine-art/', portrait: '/portrait/' },
  { path: '/hu/', former: '/hu/muveszi-fotografia/', portrait: '/hu/portre/' },
  { path: '/de-at/', former: '/de-at/fine-art/', portrait: '/de-at/portrait/' }
];

for (const home of consolidatedHomes) {
  test(`three services are visible and the former artist route leaves the homepage: ${home.path}`, async ({ page }) => {
    await page.goto(home.path);
    await expect(page.locator('[data-persona-path]')).toHaveCount(0);
    await expect(page.locator('#services .cards > a.card')).toHaveCount(3);
    await expect(page.locator(`#services a[href="${home.former}"]`)).toHaveCount(0);
    const portrait=page.locator(`#services a.card[href="${home.portrait}"]`);
    await expect(portrait).toBeVisible();
    await portrait.click();
    await expect(page).toHaveURL(new RegExp(home.portrait+'$'));
    await expect(page.locator('h1')).toBeVisible();
  });
}

for (const path of pages) {
  for (const width of [390, 1440]) {
    test(`native disclosure indicators and activation: ${path} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(path);
      const summaries = page.locator('details > summary');
      const count = await summaries.count();
      let checked = 0;
      for (let index = 0; index < count; index += 1) {
        const summary = summaries.nth(index);
        if (!(await summary.isVisible())) continue;
        const details = summary.locator('xpath=..');
        const isFooterDisclosure = await details.evaluate(node => node.matches('.site-footer .footer-accordion'));
        checked += 1;
        if (isFooterDisclosure) {
          // Desktop keeps footer groups open as columns (no mobile +/− affordance).
          // Compact screens use the gold trailing +/− contract in site.css.
          const marker = await summary.evaluate(node => getComputedStyle(node, '::after').content);
          if (width >= 721) {
            expect(['none', 'normal', '""']).toContain(marker);
            await expect(details).toHaveJSProperty('open', true);
            await expect(summary).toHaveAttribute('aria-expanded', 'true');
            await expect(summary).toHaveAttribute('tabindex', '-1');
            await expect(details.locator('a').first()).toBeVisible();
          } else {
            expect(marker).toBe('"+"');
            await expect(details).toHaveJSProperty('open', false);
            await expect(summary).not.toHaveCSS('pointer-events', 'none');
            await expect(summary).toHaveAttribute('aria-expanded', 'false');
            await summary.click();
            await expect(details).toHaveJSProperty('open', true);
            await expect(summary).toHaveAttribute('aria-expanded', 'true');
            const openMarker = await summary.evaluate(node => getComputedStyle(node, '::after').content);
            expect(openMarker).toBe('"−"');
            await summary.focus();
            await page.keyboard.press('Space');
            await expect(details).toHaveJSProperty('open', false);
          }
          continue;
        }
        const isQuoteDisclosure = await details.evaluate(node => node.matches(
          'details.quote-calculator-disclosure, details.pricing-logic-card, details.quote-deep-details, .monthly-quote-workbench details.plan-details'
        ));
        const assertMarker = async open => {
          const state = await summary.evaluate(node => {
            const { content: pseudo, transform, borderRightWidth, backgroundSize } = getComputedStyle(node, '::after');
            const explicit = [...node.querySelectorAll('[aria-hidden="true"]')]
              .filter(child => ['+', '−', '–'].includes(child.textContent.trim())).length;
            return { pseudo, explicit, transform, borderRightWidth, backgroundSize };
          });
          if (isQuoteDisclosure) {
            expect(state.pseudo).toBe('""');
            expect(state.borderRightWidth).toBe('1px');
            expect(state.transform).toMatch(open ? /^matrix\(-0\.707/ : /^matrix\(0\.707/);
          } else if (await details.getAttribute('data-service-decision') !== null) {
            expect(state.backgroundSize).toBe(open ? '100% 1.5px, 0px 0px' : '100% 1.5px, 1.5px 100%');
          } else {
            expect(state.pseudo).toBe(open ? '"−"' : '"+"');
          }
          expect(state.explicit).toBe(0);
          const expanded = await summary.getAttribute('aria-expanded');
          if (expanded !== null) expect(expanded).toBe(open ? 'true' : 'false');
        };
        const initiallyOpen = await details.evaluate(node => node.open);
        await assertMarker(initiallyOpen);
        if (index % 2 === 0) {
          await summary.click();
        } else {
          await summary.focus();
          await page.keyboard.press('Space');
        }
        await expect(details).toHaveJSProperty('open', !initiallyOpen);
        await assertMarker(!initiallyOpen);
      }
      expect(checked, `${path}: expected visible interactive disclosures`).toBeGreaterThan(0);
    });
  }
}

for (const [path, referencePath] of [['/event-photography/', '/event-references/'], ['/hu/rendezvenyfotozas/', '/hu/rendezvenyreferenciak/'], ['/de-at/eventfotografie/', '/de-at/eventreferenzen/']]) {
  test(`event reading sections stay closed and preserve native navigation: ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(path);
    const folds = page.locator('details[data-service-decision]');
    await expect(folds).toHaveCount(5);
    await expect(page.locator('details[data-service-decision][open]')).toHaveCount(0);
    for (const selector of ['main h1', '[data-service-approach]', '#selected-work', '#next-step']) await expect(page.locator(selector)).toBeVisible();
    await expect(page.locator('[data-event-hero] #event-film')).toBeVisible();
    await expect(page.locator('#selected-work #event-film')).toHaveCount(0);
    await expect(page.locator('.service-archive-link a')).toHaveAttribute('href',referencePath);
    await expect(page.locator('.event-publication-timeline,[data-service-project-link]')).toHaveCount(0);
    const work=folds.nth(2);
    await work.locator('summary').click();
    await expect(work).toHaveJSProperty('open',true);
    const pricing=folds.nth(4);
    await pricing.locator('summary').press('Enter');
    await expect(work).toHaveJSProperty('open',false);
    await expect(pricing.locator('.service-price-examples')).toBeVisible();
    await expect(page.locator('#selected-work .service-photo-sources a')).toHaveCount(2);
    await expect(page.locator('[data-event-hero] #event-film video[data-event-native-player]')).toHaveCount(1);
    await page.goto(`${path}#budapest-institutional-references`);
    await page.waitForURL(`**${referencePath}#budapest-institutional-references`);
    const oldAnchor=page.locator('#budapest-institutional-references');
    await expect(oldAnchor).toHaveCount(1);
    await expect(oldAnchor.locator('xpath=ancestor::article[@data-reference-card]')).toBeVisible();
    await page.goto(`${referencePath}#linkedin-amcham-austria-retail-battleground-20261127`);
    const exactPhotoCredit=page.locator('#linkedin-amcham-austria-retail-battleground-20261127');
    await expect(exactPhotoCredit).toHaveCount(1);
    await expect(exactPhotoCredit.locator('xpath=ancestor::article[@data-reference-card]')).toBeVisible();
  });
}

for (const path of ['/event-photography/','/hu/rendezvenyfotozas/','/de-at/eventfotografie/']) {
  test(`event reel is a local native player, with a fullscreen option and no popup: ${path}`, async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    const mediaRequests=[];
    const provider=/(?:\.|\/)(?:youtube(?:-nocookie)?\.com|ytimg\.com|flickr\.com)(?:\/|:)/;
    let popupCount=0;
    page.on('popup',()=>popupCount++);
    await page.route('**/*',route=>{
      const url=route.request().url();
      if(provider.test(url)){mediaRequests.push(url);return route.abort();}
      return route.request().method()==='GET'?route.continue():route.abort();
    });
    const assetRequests=[];
    page.on('request',request=>{
      if(new URL(request.url()).pathname==='/assets/video/banhalmi-event-showreel.mp4')assetRequests.push(request.url());
    });
    await page.goto(path+'#event-film');
    const hero=page.locator('[data-event-hero]');
    const film=hero.locator('#event-film');
    const video=film.locator('video[data-event-native-player]');
    const album=hero.locator('.service-hero-copy:has(> [data-service-pain] + [data-service-hero-links]) + [data-event-album-action] a.btn-primary');
    const mp4='/assets/video/banhalmi-event-showreel.mp4';
    const posterPath='/assets/img/video/banhalmi-event-showreel-poster.webp';
    await expect(film).toHaveCount(1);
    await expect(video).toBeInViewport();
    await expect(video).toHaveAttribute('controls','');
    await expect(video).toHaveAttribute('playsinline','');
    await expect(video).toHaveAttribute('preload','none');
    await expect(video).toHaveAttribute('poster',posterPath);
    await expect(video).toHaveAttribute('aria-labelledby','event-film-title');
    await expect(film.locator('#event-film-title')).not.toBeEmpty();
    await expect(video.locator('source')).toHaveAttribute('src',mp4);
    await expect(video.locator('source')).toHaveAttribute('type','video/mp4');
    await expect(video.locator('a')).toHaveAttribute('href',mp4);
    await expect(album).toHaveAttribute('href','https://www.flickr.com/photos/vipach/albums');
    const poster=await video.evaluate(async element=>{
      const image=new Image();
      image.src=element.poster;
      await image.decode();
      return [image.naturalWidth,image.naturalHeight];
    });
    expect(poster).toEqual([1280,720]);
    expect(assetRequests).toEqual([]);
    await expect(video).toHaveJSProperty('paused',true);

    const sent=page.waitForRequest(request=>new URL(request.url()).pathname===mp4);
    await video.evaluate(el=>{ el.muted=true; el.play().catch(()=>{}); });
    await sent;
    await expect.poll(()=>video.evaluate(el=>el.currentTime)).toBeGreaterThan(0);
    await video.evaluate(el=>el.pause());

    // Request fullscreen on the video from a real click, preserving native browser controls.
    await video.evaluate(el=>{
      const trigger=document.createElement('button');
      trigger.textContent='Fullscreen probe';
      trigger.id='fullscreen-test-probe';
      trigger.addEventListener('click',()=>el.requestFullscreen());
      el.before(trigger);
    });
    await page.locator('#fullscreen-test-probe').click();
    await expect.poll(()=>video.evaluate(el=>document.fullscreenElement===el)).toBe(true);
    await page.evaluate(()=>document.exitFullscreen());
    await expect.poll(()=>video.evaluate(()=>document.fullscreenElement===null)).toBe(true);
    await page.locator('#fullscreen-test-probe').evaluate(el=>el.remove());
    await expect(page.locator('#event-showreel-dialog, iframe[src*="youtube"], dialog[open]')).toHaveCount(0);
    await expect(album).toBeVisible();
    expect(popupCount).toBe(0);
    expect(mediaRequests).toEqual([]);
  });
}

for (const path of ['/about/', '/hu/eletmu/', '/de-at/werk/']) {
  test(`biography YouTube uses the original local poster before playback: ${path}`, async ({page}) => {
    const requests=[];
    await page.route(/https:\/\/[^/]*(?:youtube(?:-nocookie)?\.com|ytimg\.com)\//, route => {
      requests.push(route.request().url());
      return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Local mocked player</title>'});
    });
    await page.goto(path);
    const poster=page.locator('figure[data-youtube-id="npJ6YeYxQ64"]');
    const play=poster.getByRole('button');
    const image=poster.locator('img');
    const caption=page.locator('#about-film-caption');
    await expect(caption).toContainText('Ébredés');
    await expect(caption.locator('a')).toHaveAttribute('href','https://www.youtube.com/watch?v=npJ6YeYxQ64');
    await expect(play).toHaveAttribute('aria-describedby','about-film-caption');
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveAttribute('src','/assets/img/video/youtube-npJ6YeYxQ64-maxres.jpg');
    await expect(image).toHaveJSProperty('naturalWidth',1280);
    await expect(image).toHaveJSProperty('naturalHeight',720);
    await expect(poster.locator('iframe')).toHaveCount(0);
    expect(requests).toEqual([]);
    await play.focus();
    await page.keyboard.press('Enter');
    await expect(poster.locator('iframe')).toHaveAttribute('src',/^https:\/\/www\.youtube-nocookie\.com\/embed\/npJ6YeYxQ64\?/);
    await expect(poster.locator('iframe')).toHaveAttribute('title',/Ébredés/);
    await expect(caption).toBeVisible();
    await expect.poll(()=>requests.length).toBe(1);
  });
}

for(const route of ['/','/hu/','/de-at/'])for(const width of [320,390,720,721,1440]){
  test(`even footer disclosure rows, keyboard and desktop preservation: ${route} at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.goto(route,{waitUntil:'domcontentloaded'});
    const disclosures=page.locator('.site-footer .footer-grid > details.footer-accordion');
    await expect(disclosures).toHaveCount(5);
    const summaries=disclosures.locator('summary');
    await expect(summaries.first()).toHaveAttribute('aria-expanded',width<=720?'false':'true');
    const rows=await disclosures.evaluateAll(list=>list.map(el=>{
      const s=el.querySelector('summary'),box=el.getBoundingClientRect(),h=s.getBoundingClientRect(),marker=getComputedStyle(s,'::after');
      return {y:box.y,block:box.height,heading:h.height,left:h.left,right:h.right,marker:marker.content,open:el.open};
    }));
    if(width<=720){
      for(const [i,row] of rows.entries()){
        expect(row).toMatchObject({heading:48,block:49,marker:'"+"',open:false});
        expect(Math.abs(row.left-rows[0].left)).toBeLessThan(.25);
        expect(Math.abs(row.right-rows[0].right)).toBeLessThan(.25);
        if(i)expect(Math.abs(row.y-rows[i-1].y-49)).toBeLessThan(.25);
      }
      const last=summaries.last();
      await last.focus();
      await page.keyboard.press('Enter');
      await expect(disclosures.last()).toHaveJSProperty('open',true);
      await expect(last).toHaveAttribute('aria-expanded','true');
      await expect(disclosures.last().locator('ul a').first()).toBeVisible();
      await page.keyboard.press('Enter');
      await expect(disclosures.last()).toHaveJSProperty('open',false);
      await expect(last).toHaveAttribute('aria-expanded','false');
    }else{
      expect(rows.every(row=>row.heading===44&&row.open&&['none','normal','""'].includes(row.marker))).toBe(true);
    }
    await expect(page.locator('.site-footer .footer-contact-list')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  });
}
