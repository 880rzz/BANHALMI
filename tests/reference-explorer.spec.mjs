import { test, expect } from '@playwright/test';
import {referenceLinkKey} from '../tools/reference-link-identity.mjs';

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
      await year(2026).locator('#project-euforia .project-appearances > summary').click();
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
        const film=year(2024).locator('#project-touch [data-archive-film="'+video+'"]');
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
      const scope=hero.locator('.reference-topic-copy');
      await expect(scope.locator('strong')).toHaveCount(3);
      await expect(scope).toContainText(/Wikipedia|Wikipédián/);
      await expect(scope).toContainText(/portrait session|Porträtieren|portréfotózáson/);
      await expect(scope).toContainText(/professional archives|Facharchiven|szakmai archívumokban/);
      await expect(scope).not.toContainText('·');
      const heroGeometry=await hero.evaluate(el=>{
        const title=el.querySelector('h1'), lead=el.querySelector('.lead');
        return [title.getBoundingClientRect().left,lead.getBoundingClientRect().left,
          Number.parseFloat(getComputedStyle(title,'::before').insetInlineStart),
          Number.parseFloat(getComputedStyle(lead,'::before').insetInlineStart),
          Number.parseFloat(getComputedStyle(title).paddingInlineStart)];
      });
      expect(Math.abs(heroGeometry[0]+heroGeometry[2]-heroGeometry[1])).toBeLessThan(1);
      expect(heroGeometry[0]).toBeGreaterThan(heroGeometry[1]);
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
      const inspectRail=async row=>row.evaluate(el=>{
        const title=el.querySelector('h3');
        const text=el.querySelector('.event-reference-meta')||title.nextElementSibling;
        const rule=getComputedStyle(title,'::before');
        return {rail:title.getBoundingClientRect().left+parseFloat(rule.insetInlineStart),text:text.getBoundingClientRect().left,
          indent:parseFloat(getComputedStyle(title).paddingInlineStart), width:parseFloat(rule.width)};
      });
      const project=page.locator('#project-ebredes > .reference-media-row');
      await expect(project).toBeVisible();
      await page.locator('#project-ebredes .project-appearances > summary').click();
      const projectSource=page.locator('#project-ebredes .project-appearance-list > li').filter({has:page.locator('a[href*="she.life.hu/"]')}).first();
      const navyFilm=page.locator('#project-ebredes .project-appearance-list > li.historical-film-card').first();
      for(const row of [project,projectSource,navyFilm]){
        await expect(row).toBeVisible();
        const actual=await inspectRail(row);
        expect(Math.abs(actual.rail-actual.text)).toBeLessThan(1);
        expect(actual.indent).toBeGreaterThan(actual.width);
      }
      const videos=page.locator('#project-ebredes .project-appearance-list').locator('img[src*="/film-archive/"],img[src*="/media/youtube-"]');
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
  test(`projects appear once while their dates and deep links remain: ${route}`,async({page})=>{
    await page.setViewportSize({width:390,height:900});
    await page.goto(route);
    const catalog=page.locator('#public-reference-catalog');
    for(const [id,count] of [['ebredes',10],['touch',2],['euforia',2]]) {
      const project=catalog.locator(`[data-reference-project="${id}"]`);
      await expect(project).toHaveCount(1);
      await expect(project.locator('.project-cover img')).toHaveCount(1);
      await expect(project.locator('.project-story p:first-of-type')).not.toBeEmpty();
      await expect(project.locator('.project-appearance-list > li')).toHaveCount(count);
    }
    await catalog.locator('select').selectOption('2022');
    const later=catalog.locator('#public-reference-2022 .reference-year-project-links a[href="#appearance-ebredes-reflection"]');
    await later.click();
    await expect(catalog.locator('details[name="reference-year"][open]')).toHaveAttribute('id','public-reference-2017');
    await expect(catalog.locator('#project-ebredes .project-appearances')).toHaveAttribute('open','');
    await expect(catalog.locator('#appearance-ebredes-reflection')).toBeFocused();
    await expect(catalog.locator('#appearance-ebredes-reflection time')).toHaveAttribute('datetime','2022-06-02');
    await expect(catalog.locator('#project-ebredes .project-appearance-list a[href*="she.life.hu/"]')).toHaveCount(4);
    await expect(catalog.locator('#project-ebredes .project-appearance-list a[href*="banhalmi-norbert-profi-fotos-interju"]')).toHaveCount(0);
    await expect(catalog.locator('#project-ebredes > .reference-media-row a[href$="/exhibitions/ebredes.html"]')).toBeVisible();
    await page.goto(route+'#appearance-touch-vienna-opening');
    await expect(catalog.locator('details[name="reference-year"][open]')).toHaveAttribute('id','public-reference-2024');
    const opening=catalog.locator('#appearance-touch-vienna-opening');
    await expect(opening).toBeFocused();
    await expect(opening.locator('time[datetime="2024-02-14"]')).toBeVisible();
    await expect(opening).toContainText('2026-10-28');
    await page.goto(route+'#wikipedia-azahriah');
    await expect(catalog.locator('#wikipedia-azahriah')).toBeFocused();
    await expect(catalog.locator('#project-euforia .project-appearances')).toHaveAttribute('open','');
    await expect(catalog.locator('#wikipedia-azahriah time[datetime="2026-04-10"]')).toBeVisible();
    await expect(catalog.locator('#wikipedia-magyar > div > .event-reference-meta time[datetime="2026-03-15"]')).toBeVisible();
    const vienna=catalog.locator('#public-reference-2026 .reference-work-list > li').filter({has:page.locator('a[href*="becsi-magyar-latogatas-a-protokollon-tul"]')});
    await expect(vienna).toHaveCount(1);
    const wreath=catalog.locator('article#published-vienna-1956-wreath-laying');
    await expect(wreath.locator('time[datetime="2026-11-09"]')).toBeVisible();
    await expect(wreath.locator('strong').filter({hasText:'Michael Ludwig'})).toBeVisible();
    await expect(wreath.locator('strong').filter({hasText:'Karácsony'})).toBeVisible();
    const october=catalog.locator('#public-reference-2026 .reference-work-list > li').filter({has:page.locator('a[href*="pfbid0HsjDoV8ASs1oUX1"]')});
    await expect(october.locator('time[datetime="2026-10-20"]')).toBeVisible();
    await expect(october.locator('#published-vienna-1956-wreath-laying')).toHaveCount(0);
    await expect(catalog.locator('[data-project-story]')).toHaveCount(9);
    await vienna.locator('.reference-project-story > summary').click();
    await expect(vienna.locator('.reference-project-story p')).toContainText('Christian Stocker');
    await expect(vienna.locator('.reference-project-story a[href*="bundeskanzleramt.gv.at"]').first()).toBeVisible();
    await vienna.locator('.reference-related-links > summary').click();
    const anita=vienna.locator('.reference-related-links li').filter({has:page.locator('a[href*="magyarek-nekifutnak-a-vilagnak"]')});
    await expect(anita.locator('img')).toHaveAttribute('src','/assets/img/events/reference-covers/becsi-naplo-anita-orban-vienna-20260521.webp');
    await expect(anita.locator('time[datetime="2026-06-16"]')).toBeVisible();
    await expect(anita.locator('time[datetime="2026-05-21"]')).toBeVisible();
    await expect(anita.locator('a[rel="license"]')).toHaveAttribute('href','https://creativecommons.org/licenses/by-sa/4.0/');
    await page.goto(route+'#wikipedia-uses');
    await expect(page.locator('#wikipedia-uses li')).toHaveCount(6);
    await expect(catalog).toBeHidden();
  });
  test(`source index and original portrait evidence stay distinct: ${route}`,async({page})=>{
    await page.setViewportSize({width:390,height:900});
    await page.goto(route,{waitUntil:'domcontentloaded'});
    const nar=page.locator('#reference-source-archive');
    await expect(nar.locator('details')).toHaveCount(0);
    await nar.locator(':scope > summary').click();
    await expect(nar.locator('nav a')).toHaveCount(6);
    await expect(nar.locator('[data-service-evidence="event-registry"]')).toBeHidden();
    await nar.locator('a[href="#curated-event-albums"]').click();
    await expect(nar.locator('#curated-event-albums')).toBeVisible();
    await expect(nar.locator('#historical-film-archive')).toBeHidden();
    await page.goto(route,{waitUntil:'domcontentloaded'});
    await page.locator('#public-reference-catalog select').selectOption('2025');
    const origin=page.locator('.reference-origin-copy a');
    await expect(origin).toHaveAttribute('href','#peter-magyar-portrait-sources');
    await expect(origin).not.toContainText(/Magyar/);
    await origin.click();
    await expect(page.locator('#public-reference-2026')).toHaveAttribute('open','');
    await expect(page.locator('#peter-magyar-portrait-sources')).toBeFocused();
    const note=page.locator('#peter-magyar-portrait-sources');
    await expect(note.locator('img[src*="peter-magyar-commons-reference"]')).toBeVisible();
    await note.locator('details.reference-publication-links > summary').click();
    const derivative=note.locator('#reference-magyar-jelen-20260829');
    await expect(derivative.locator('time[datetime="2026-08-29"]')).toBeVisible();
    await expect(derivative.locator('time[datetime="2026-03-15"]')).toBeVisible();
    await expect(derivative.locator('img')).toHaveAttribute('src','/assets/img/references/media/magyar-jelen-portrait-20260829.webp');
    await expect(derivative.locator('a[rel="license"]')).toHaveAttribute('href','https://creativecommons.org/licenses/by-sa/4.0/');
    await expect(page.locator('#public-reference-2026 .reference-work-list > li > article > .reference-media-text > h3 a[href*="magyarjelen.hu"]')).toHaveCount(0);
    await expect(note.locator('a[href="https://smartmigrate.eu/sources"]')).toBeVisible();
    await expect(page.locator('#public-reference-undated .reference-work-list .public-reference-name[href="https://smartmigrate.eu/sources"]')).toHaveCount(0);
    const visit=page.locator('li.public-reference-row').filter({has:page.locator('#story-peter-magyar-official-vienna-visit-2026')});
    await visit.locator('.reference-related-links > summary').click();
    const anita=visit.locator('.reference-related-links li').filter({has:page.locator('a[href*="magyarek-nekifutnak-a-vilagnak"]')});
    await expect(anita.locator('img')).toHaveAttribute('src','/assets/img/events/reference-covers/becsi-naplo-anita-orban-vienna-20260521.webp');
    await expect(anita.locator('a[href="#peter-magyar-portrait-sources"]')).toHaveCount(0);
    const sports=page.locator('.reference-work-list > li').filter({has:page.locator('#story-military-sports-awards-2026')});
    await sports.locator('.reference-project-story > summary').click();
    await expect(sports.locator('.reference-project-story')).toContainText('Guzi');
    await expect(sports.locator('a[href*="a-katonasport-legjobbjait-dijaztak"]')).toBeVisible();
    await expect(sports.locator('img')).toHaveCount(0);
    await page.locator('#public-reference-catalog select').selectOption('2025');
    const montage=page.locator('#public-reference-2025 li').filter({has:page.locator('article > div > h3 a[href*="rolunk.at/kultura/egyeves-a-bmi-fotoklub"]')});
    await expect(montage.locator('img')).toHaveAttribute('src','/assets/img/references/media/rolunk-as-i-like-it-exhibition-montage.webp');
    await expect(montage.locator('figcaption a[href*="85f6dfecbf2c492aa7703d7ad16b88e9"]')).toBeVisible();
    await page.locator('#public-reference-catalog select').selectOption('2026');
    const membership=page.locator('[data-member-profile-screenshot]');
    await expect(membership.locator('img')).toHaveAttribute('width','1302');
    await expect(membership.locator('a[href="https://mfvsz.com/hu/tagsag/uj-tagok/825"]')).toHaveCount(1);
    await page.goto(route+'#wikipedia-uses',{waitUntil:'domcontentloaded'});
    for(const width of [375,390,1440]){
      await page.setViewportSize({width,height:900});
      const geometry=await page.locator('#wikipedia-uses').evaluate(el=>{
        const nav=el.querySelector('nav'), first=el.querySelector('li'), last=el.querySelector('li:last-child'), repeat=el.querySelector('nav:last-child');
        return [first.getBoundingClientRect().top-nav.getBoundingClientRect().bottom,repeat.getBoundingClientRect().top-last.getBoundingClientRect().bottom,document.documentElement.scrollWidth];
      });
      expect(geometry[0]).toBeGreaterThanOrEqual(16);
      expect(geometry[1]).toBeGreaterThanOrEqual(16);
      expect(geometry[2]).toBe(width);
    }
    await page.goto(route,{waitUntil:'domcontentloaded'});
    for(const width of [375,390,430,768,1024,1280,1440]){
      await page.setViewportSize({width,height:900});
      const geometry=await page.locator('#public-reference-2026').evaluate(el=>{
        const card=el.querySelector('.reference-work-list > li');
        return [el.getBoundingClientRect().left,parseFloat(getComputedStyle(card).paddingInlineStart),document.documentElement.scrollWidth];
      });
      if(width<=430)expect(geometry[0]).toBeLessThanOrEqual(15);
      const rail=await page.locator('.event-reference-site-hero').evaluate(el=>{
        const title=el.querySelector('h1'), lead=el.querySelector('.lead'), eyebrow=el.querySelector('.eyebrow');
        const css=getComputedStyle(title), marker=getComputedStyle(title,'::before');
        return [title.getBoundingClientRect().left+parseFloat(marker.insetInlineStart)-lead.getBoundingClientRect().left,
          eyebrow.getBoundingClientRect().left-lead.getBoundingClientRect().left,marker.position,
          parseFloat(css.paddingInlineStart)+parseFloat(css.borderInlineStartWidth),parseFloat(marker.insetInlineStart)];
      });
      expect(rail.slice(0,4)).toEqual([0,0,'absolute',0]);
      expect(rail[4]).toBeLessThan(0);
      expect(geometry[1]).toBeGreaterThanOrEqual(14);
      expect(geometry[2]).toBe(width);
    }
  });
  test(`each rendered project has one link per actual source: ${route}`,async({page})=>{
    await page.goto(route,{waitUntil:'domcontentloaded'});
    const catalog=page.locator('#public-reference-catalog');
    const cards=catalog.locator('.reference-work-list > li');
    const projects=await cards.evaluateAll(rows=>rows.map(row=>({
      name:row.querySelector('h3')?.textContent.trim(),
      links:[...row.querySelectorAll('a[href]:not([rel~="license"])')].map(a=>a.href)
    })));
    expect(projects.length).toBeGreaterThan(290);
    const duplicates=projects.flatMap(p=>{
      const seen=new Set(), dup=[];
      for(const url of p.links){const key=referenceLinkKey(url);if(!key)continue;
        if(seen.has(key))dup.push([p.name,url]);seen.add(key);}
      return dup;
    });
    expect(duplicates).toEqual([]);
    const golin=cards.filter({has:page.locator('#published-golin-ketchum-christmas-2026')});
    await expect(golin).toHaveCount(1);
    await expect(golin.locator('a[href*="7539696963684896768"]')).toHaveCount(1);
    await expect(golin.locator('a[href*="72177720337426265"]')).toHaveCount(1);
    await expect(golin.locator('a[href*="55715853713"]')).toHaveCount(1);
    await expect(golin.locator('a')).toHaveCount(3);
    await expect(golin.locator('a[href*="newsroom.ketchum.at"]')).toHaveCount(0);
    await expect(golin.locator('.event-reference-people')).toContainText('Saskia Wallner');
    await expect(catalog.locator('a[href*="www.wko.at/employee/19183"],a[href*="webster.ac.at/blog/2026/lecture-series-media-cultural-governance"]')).toHaveCount(0);
    const selectUSA=cards.filter({has:page.locator('#published-selectusa-investors-luncheon')});
    await expect(selectUSA.locator('a[href*="amcham.at/amcham-team/"]')).toHaveCount(0);
    const botond=catalog.locator('.public-reference-name[href="https://amcham.at/amcham-team/"]');
    await expect(botond).toHaveCount(1);
    await expect(botond).toContainText('Botond');
    await expect(catalog.locator('#peter-magyar-portrait-sources a[href="#story-peter-magyar-official-vienna-visit-2026"]')).toHaveCount(0);
    await expect(catalog.locator('#nemanja-lazendic-references a[href="#published-amcham-empowerus-launch"]')).toHaveCount(0);
    await expect(catalog.locator('#project-euforia a[href*="oldid=1378062236"]')).toHaveCount(1);
    await expect(catalog.locator('#reference-magyar-jelen-20260829 a[href*="magyarjelen.hu/velemeny/33151"]')).toHaveCount(1);
  });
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
