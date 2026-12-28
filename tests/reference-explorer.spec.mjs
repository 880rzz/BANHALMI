import { test, expect } from '@playwright/test';
import {referenceLinkKey} from '../tools/reference-link-identity.mjs';

// These checks exercise served page controls and links, not third-party analytics/scripts.
test.beforeEach(async({page,baseURL})=>{
  if(!baseURL)return;
  const origin=new URL(baseURL).origin;
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
});

const pages = [
  ['/references/', '/event-photography/'],
  ['/de-at/referenzen/', '/de-at/eventfotografie/'],
  ['/hu/referenciak/', '/hu/rendezvenyfotozas/'],
];

for (const [route, service] of pages) {
  for (const width of [390, 768, 1440]) {
    test(`one chronological reference list, frameless years and separate sources: ${route} @ ${width}`, async ({page}) => {
      await page.setViewportSize({width,height:900});
      await page.goto(route,{waitUntil:'domcontentloaded'});
      const guest=page.locator('.event-reference-site-hero aside#reference-entry-29a64634706cb382bdde');
      await expect(guest.getByRole('heading')).toBeVisible();
      await expect(guest).toContainText(/as guests|als Gäste|vendégként/);
      await expect(page.locator('#public-reference-catalog #reference-entry-29a64634706cb382bdde')).toHaveCount(0);
      const more=guest.getByRole('link');
      await expect(more).toHaveAttribute('href', /^https:\/\/www\.linkedin\.com\/posts\/vikospeier_.*7539208761354256385-iJFY\/$/);
      await expect(more).toHaveAttribute('target','_blank');
      await expect(page.locator('a[href*="7539208761354256385"]')).toHaveCount(1);
      await expect(page.locator('.reference-hero-preview-link')).toHaveCount(0);
      expect(await guest.evaluate(el=>el.getBoundingClientRect().right<=innerWidth+.5)).toBe(true);
      const catalog=page.locator('#public-reference-catalog');
      const opened=catalog.locator('details[name="reference-year"][open]');
      const year=n=>catalog.locator('#public-reference-'+n);
      await expect(catalog.locator('[data-reference-filter],.reference-category-labels')).toHaveCount(0);
      await expect(opened).toHaveAttribute('id','public-reference-2026');
      for(const entry of [year(2026),year(2025)]){
        const surface=await entry.evaluate(el=>{
          const style=getComputedStyle(el);
          return [style.backgroundColor,style.backgroundImage,style.borderInlineStartWidth,style.paddingInlineStart];
        });
        expect(surface).toEqual(['rgba(0, 0, 0, 0)','none','0px','0px']);
      }
      const sizing=await year(2026).evaluate(el=>{
        const frame=el.getBoundingClientRect();
        const card=el.querySelector('.reference-work-list > li').getBoundingClientRect();
        return [card.left-frame.left,card.right-frame.right];
      });
      expect(sizing).toEqual([0,0]);
      expect(await year(2026).locator('.reference-work-list > li').count()).toBeGreaterThan(45);
      const dates=await year(2026).locator('.reference-work-list > li').evaluateAll(rows=>rows.map(r=>r.dataset.referenceDate||r.dataset.timelineDate||''));
      expect(dates).toEqual([...dates].sort().reverse());
      await expect(year(2026).locator('.wiki-timeline-row')).toHaveCount(7);
      await expect(year(2026).locator('.wiki-reference-capture')).toHaveCount(6);
      const azahriah=year(2026).locator('#wikipedia-azahriah');
      await expect(azahriah).toHaveAttribute('data-reference-card','wiki');
      await expect(catalog.locator('#project-euforia #wikipedia-azahriah')).toHaveCount(0);
      await expect(azahriah.locator('img[src*="wiki-original-azahriah"]')).toHaveCount(1);
      // The photograph date and later documented publication date are separate facts.
      await expect(year(2026).locator('#wikipedia-gauder time[datetime="2026-05-11"]')).toBeVisible();
      await expect(year(2026).locator('#wikipedia-gauder time[datetime="2026-12-08"]')).toBeVisible();
      const portrait=year(2026).locator('#wikipedia-magyar');
      await year(2026).locator('#project-euforia .project-appearances > summary').click();
      await expect(portrait.locator('[data-reference-slot="sources"] a[href*="facebook.com/peter.magyar.102/posts/"]')).toBeVisible();
      await expect(portrait.locator('[data-reference-slot="sources"] a[href*="facebook.com/peter.magyar.102/posts/"]')).toContainText('12');
      const related=portrait.locator('.portrait-source-guide');
      await expect(related).toBeVisible();
      await expect(related.locator('details')).toHaveCount(0);
      expect(await portrait.locator('a[href*="wikipedia.org"]').count()).toBeGreaterThanOrEqual(5);
      const aligned = await related.evaluate(el => [...el.querySelectorAll('h4')].every(h => {
        let list=h.nextElementSibling;
        if(!list?.matches('ul'))return false;
        return Math.abs(h.getBoundingClientRect().left-list.querySelector('a').getBoundingClientRect().left)<1;
      }));
      expect(aligned).toBe(true);
      const nemanja=year(2026).locator('#nemanja-lazendic-references');
      await expect(nemanja.locator('img')).toHaveAttribute('src','/assets/img/references/media/nemanja-forbes-portrait.webp');
      await nemanja.locator(':scope > [data-reference-slot="sources"] > details.reference-publication-links > summary').click();
      await expect(nemanja.locator('[data-reference-slot="sources"] a[href*="forbes.n1info.rs/novac/"]')).toBeVisible();
      await expect(nemanja.locator('[data-reference-slot="sources"] a[href*="7523679333165629441"]')).toBeVisible();
      await expect(nemanja.locator('details a[href*="danas.rs"]')).toHaveCount(2);
      await expect(nemanja.locator('details a[href*="therecursive.com"]')).toBeVisible();
      const anchors=await nemanja.locator('.reference-source-disclosure a[data-reference-source-name]').evaluateAll(links=>links.map(a=>{
        const r=a.getBoundingClientRect(), style=getComputedStyle(a);
        return {top:r.top,bottom:r.bottom,wordBreak:style.wordBreak,wrap:style.overflowWrap,hyphens:style.hyphens};
      }));
      expect(anchors.length).toBeGreaterThan(3);
      expect(anchors.every((a,i)=>a.wordBreak==='normal' && a.wrap==='normal' && a.hyphens==='none' && (i===0||a.top>=anchors[i-1].bottom-.5))).toBe(true);
      const belvedere=year(2026).locator('.public-reference-row').filter({has:page.locator('a[href*="advent-a-belvederenel"]')});
      await expect(belvedere).toHaveCount(1);
      const belvederePeople=belvedere.locator('[data-reference-slot="summary"] strong > a[data-reference-person]');
      await expect(belvederePeople).toHaveCount(2);
      await expect(belvederePeople.first()).toHaveAttribute('href','https://karlvonhabsburg.at/leben/aemter-funktionen/');
      await expect(belvederePeople.last()).toHaveAttribute('href','https://rolunk.at/aktualis/a-feladatom-egy-folyoso-kialakitasa-a-ket-orszag-kozott/');

      await belvedere.locator('.reference-source-disclosure > summary').click();
      await expect(belvedere.locator('[data-reference-slot="sources"] a[href*="72177720337063390"]')).toHaveCount(1);
      await expect(belvedere.locator('.reference-source-disclosure a[href*="kiskegyed.hu"]')).toBeVisible();
      await catalog.locator('select').selectOption('2025');
      await expect(opened).toHaveAttribute('id','public-reference-2025');
      await year(2024).locator(':scope > summary').press('Enter');
      await expect(opened).toHaveAttribute('id','public-reference-2024');
      await year(2024).locator('#project-touch .project-appearances > summary').press('Enter');
      for(const [video,date] of [['cGXUqKWcRFY','2024-05-15'],['c-C5g2l_gLE','2024-02-14']]){
        const film=year(2024).locator('#project-touch [data-archive-film="'+video+'"]');
        await expect(film).toHaveAttribute('data-timeline-date',date);
        await expect(film.locator('time[datetime="'+date+'"]')).toBeVisible();
        await expect(film).toContainText('2026-10-28');
        await expect(year(2026).locator('[data-archive-film="'+video+'"]')).toHaveCount(0);
      }
      await expect(page.locator('.reference-supplement')).toHaveCount(0);
      await page.goto(route+'#historical-film-archive',{waitUntil:'domcontentloaded'});
      const filmArchive=catalog.locator('article').filter({has:page.locator('#historical-film-archive')});
      await expect(filmArchive).toBeFocused();
      await expect(filmArchive.locator('a[href*="playlist?list="]')).toBeVisible();
      await page.locator('.event-reference-site-hero a[href="#wikipedia-uses"]').click();
      const portraits=page.locator('#wikipedia-uses');
      await expect(portraits).toBeVisible();
      await expect(catalog).toBeHidden();
      await expect(portraits.locator('.wrap > ul > li')).toHaveCount(7);
      await expect(portraits.locator('img[src*="wiki-original-magyar"]')).toHaveCount(1);
      await expect(portraits.locator('img[src*="wiki-original-magyar.webp"]')).toBeVisible();
      await expect(portraits.locator('img[src*="wiki-original-azahriah"]')).toHaveCount(1);
      await expect(portraits.locator('h3 a[data-reference-person][href="https://novekedes.hu/interju/egyedulallo-koncert-zongoraval-sutemennyel"]')).toBeVisible();
      const fellegi=year(2026).locator('#wikipedia-fellegi');
      await expect(fellegi.locator('[data-reference-slot="sources"] a[href="https://volksgruppen.orf.at/magyarok/stories/3372658/"]')).toHaveCount(1);
      await expect(fellegi.locator('a[href*="1000797133690"]')).toHaveCount(0);
      const wikiReturn=portraits.locator('a[href="#reference-menu"]');
      await expect(wikiReturn).toHaveCount(2);
      await wikiReturn.last().click();
      await expect(page).toHaveURL(url=>url.hash==='#reference-menu');
      await expect(catalog).toBeVisible();
      await page.locator('#reference-menu a[href="#wikipedia-uses"]').click();
      await expect(portraits).toBeVisible();
      const ownPortrait=portraits.locator('[data-reference-card]').filter({has:page.locator('a[href="#wikipedia-magyar"]')});
      await ownPortrait.locator('.reference-source-disclosure > summary').click();
      await ownPortrait.locator('a[href="#wikipedia-magyar"]').click();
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
      await page.goto(route,{waitUntil:'domcontentloaded'});
          const hero=page.locator('.event-reference-site-hero');
      const scope=hero.locator('.reference-topic-copy');
      await expect(scope.locator('strong')).toHaveCount(3);
      await expect(scope).toContainText(/Wikipedia|Wikipédián/);
      await expect(scope).toContainText(/portrait session|Porträtieren|portréfotózáson/);
      await expect(scope).toContainText(/professional archives|Facharchiven|szakmai archívumokban/);
      await expect(scope).not.toContainText('·');
      const heroGeometry=await hero.evaluate(el=>{
        const title=el.querySelector('h1'), lead=el.querySelector('.lead');
        const rule=getComputedStyle(title,'::before'), style=getComputedStyle(title);
        const titleX=title.getBoundingClientRect().left+parseFloat(style.paddingLeft)+parseFloat(style.borderLeftWidth);
        return {titleX,leadX:lead.getBoundingClientRect().left,ruleX:titleX+parseFloat(rule.marginLeft),
          height:parseFloat(rule.blockSize),position:rule.position,display:rule.display};
      });
      expect(Math.abs(heroGeometry.titleX-heroGeometry.leadX)).toBeLessThan(1);
      expect(Math.abs(heroGeometry.ruleX-heroGeometry.leadX)).toBeLessThan(1);
      expect(heroGeometry).toMatchObject({height:1,position:'static',display:'block'});
      const row=page.locator('.reference-work-list > li').filter({has:page.locator('img[src$="/culture-gallery-baka.webp"]')});
      await expect(row).toHaveCount(1);
      const palette=await row.evaluate(el=>{
        const color=s=>getComputedStyle(el.querySelector(s)).color.match(/\d+/g).map(Number);
        const luminance=rgb=>rgb.map(x=>x/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
        const painted=getComputedStyle(el);
        const stops=[...painted.backgroundImage.matchAll(/rgb\((\d+), (\d+), (\d+)\)/g)].map(m=>m.slice(1).map(Number));
        const bgStops=stops.length?stops:[painted.backgroundColor.match(/\d+/g).slice(0,3).map(Number)];
        const title=el.querySelector('.reference-card-title'), meta=el.querySelector('.event-reference-meta');
        return {ratios:['.event-reference-story','.event-reference-meta','.reference-image-credit','.reference-card-title'].map(sel=>{const fg=luminance(color(sel));return Math.min(...bgStops.map(rgb=>{const bg=luminance(rgb);return (Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05)}))}),
          rail:title.getBoundingClientRect().left+parseFloat(getComputedStyle(title).paddingLeft)+parseFloat(getComputedStyle(title).borderLeftWidth)+parseFloat(getComputedStyle(title,'::before').marginLeft),
          text:meta.getBoundingClientRect().left};
      });
      expect(Math.min(...palette.ratios)).toBeGreaterThan(4.5);
      expect(Math.abs(palette.rail-palette.text)).toBeLessThan(1);
      await expect(row.locator('.event-reference-story strong').first()).toBeVisible();
      await page.locator('#public-reference-catalog select').selectOption('2017');
      const inspectRail=async row=>row.evaluate(el=>{
        const card=el.matches('.reference-card')?el:el.querySelector(':scope > .reference-card');
        const content=card.querySelector(':scope > .reference-card-content');
        const title=content.querySelector(':scope > :is(h3,h4)');
        const text=content.querySelector(':scope > [data-reference-slot="meta"] .event-reference-meta')||
          content.querySelector(':scope > [data-reference-slot="summary"]')||content;
        const rule=getComputedStyle(title,'::before');
        const css=getComputedStyle(title);
        const titleX=title.getBoundingClientRect().left+parseFloat(css.paddingLeft)+parseFloat(css.borderLeftWidth);
        return {rail:titleX+parseFloat(rule.marginLeft),titleX,text:text.getBoundingClientRect().left,
          height:parseFloat(rule.blockSize),width:parseFloat(rule.inlineSize),position:rule.position};
      });
      const project=page.locator('#project-ebredes');
      await expect(project).toBeVisible();
      await page.locator('#project-ebredes .project-appearances > summary').click();
      const projectSource=page.locator('#project-ebredes .project-appearance-list > li').filter({has:page.locator('a[href*="she.life.hu/"]')}).first();
      const navyFilm=page.locator('#project-ebredes .project-appearance-list > li.historical-film-card').first();
      for(const row of [project,projectSource,navyFilm]){
        await expect(row).toBeVisible();
        const actual=await inspectRail(row);
        expect(Math.abs(actual.rail-actual.text)).toBeLessThan(1);
        expect(Math.abs(actual.titleX-actual.text)).toBeLessThan(1);
        expect(actual).toMatchObject({height:1,position:'static'});
        expect(actual.width).toBeGreaterThan(1);
      }
      const extras=project.locator('.project-appearance-list');
      await expect(extras.locator('img')).toHaveCount(0);
      expect(await extras.locator('a[href*="youtube.com/watch"]').count()).toBeGreaterThan(1);
      const cover=project.locator(':scope > .reference-card-media img');
      const [rendered,native,fit]=await cover.evaluate(img=>[img.width/img.height,Number(img.getAttribute('width'))/Number(img.getAttribute('height')),getComputedStyle(img).objectFit]);
      expect(Math.abs(rendered-native)).toBeLessThan(.02);
      expect(fit).toBe('contain');
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    });
  }
  test(`projects appear once while their dates and deep links remain: ${route}`,async({page})=>{
    await page.setViewportSize({width:390,height:900});
    await page.goto(route,{waitUntil:'domcontentloaded'});
    const catalog=page.locator('#public-reference-catalog');
    for(const [id,count] of [['ebredes',10],['touch',2],['euforia',1]]) {
      const project=catalog.locator(`[data-reference-project="${id}"]`);
      await expect(project).toHaveCount(1);
      await expect(project.locator('.project-cover img')).toHaveCount(1);
      await expect(project.locator('.project-story p:first-of-type').first()).not.toBeEmpty();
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
    await expect(catalog.locator('#project-ebredes > .reference-card-sources a[href$="/exhibitions/ebredes.html"]')).toBeVisible();
    await page.goto(route+'#appearance-touch-vienna-opening');
    await expect(catalog.locator('details[name="reference-year"][open]')).toHaveAttribute('id','public-reference-2024');
    const opening=catalog.locator('#appearance-touch-vienna-opening');
    await expect(opening).toBeFocused();
    await expect(opening.locator('time[datetime="2024-02-14"]')).toBeVisible();
    await expect(opening).toContainText('2026-10-28');
    await page.goto(route+'#wikipedia-azahriah');
    await expect(catalog.locator('#wikipedia-azahriah')).toBeFocused();
    await expect(catalog.locator('#project-euforia #wikipedia-azahriah')).toHaveCount(0);
    await expect(catalog.locator('.reference-work-list > li > #wikipedia-azahriah time[datetime="2026-04-10"]')).toBeVisible();
    await catalog.locator('#project-euforia .project-appearances > summary').click();
    await expect(catalog.locator('#wikipedia-magyar > .reference-card-content > [data-reference-slot="meta"] time[datetime="2026-03-15"]')).toBeVisible();
    const vienna=catalog.locator('#public-reference-2026 .reference-work-list > li').filter({has:page.locator('a[href*="becsi-magyar-latogatas-a-protokollon-tul"]')});
    await expect(vienna).toHaveCount(1);
    const wreath=catalog.locator('article#published-vienna-1956-wreath-laying');
    await expect(wreath.locator('time[datetime="2026-11-09"]')).toBeVisible();
    await expect(wreath.locator('strong').filter({hasText:'Michael Ludwig'})).toBeVisible();
    await expect(wreath.locator('strong').filter({hasText:'Karácsony'})).toBeVisible();
    const october=catalog.locator('#published-freiheit-ungarn-1956');
    await expect(october.locator('time[datetime="2026-10-20"]')).toBeVisible();
    await expect(october.locator('a[href*="pfbid02Me9xLb"]')).toHaveCount(1);
    await expect(catalog.locator('a[href*="pfbid0HsjDoV8ASs1oUX1"]')).toHaveCount(0);
    await expect(wreath.locator('a[href*="pfbid02Me9xLb"]')).toHaveCount(0);
    await expect(catalog.locator('[data-project-story]')).toHaveCount(9);
    await expect(vienna.locator('.reference-project-story')).toBeVisible();
    await vienna.locator('.reference-source-disclosure > summary').click();
    await expect(vienna.locator('.reference-project-story')).toContainText('Christian Stocker');
    await expect(vienna.locator('[data-reference-slot="sources"] a[href*="bundeskanzleramt.gv.at"]').first()).toBeVisible();
    const anita=vienna.locator('.reference-related-links li').filter({has:page.locator('a[href*="magyarek-nekifutnak-a-vilagnak"]')});
    await expect(anita.locator('a[href="/assets/img/events/reference-covers/becsi-naplo-anita-orban-vienna-20260521.webp"]')).toBeVisible();
    await expect(anita.locator('time[datetime="2026-06-16"]')).toBeVisible();
    await expect(anita.locator('time[datetime="2026-05-21"]')).toBeVisible();
    await expect(anita.locator('a[rel="license"]')).toHaveAttribute('href','https://creativecommons.org/licenses/by-sa/4.0/');
    await page.goto(route+'#wikipedia-uses');
    await expect(page.locator('#wikipedia-uses .wrap > ul > li')).toHaveCount(7);
    await expect(catalog).toBeHidden();
  });
  test(`source index and original portrait evidence stay distinct: ${route}`,async({page})=>{
    await page.setViewportSize({width:390,height:900});
    await page.goto(route,{waitUntil:'domcontentloaded'});
    const catalog=page.locator('#public-reference-catalog');
    await expect(page.locator('.reference-supplement,.reference-source-index')).toHaveCount(0);
    await page.goto(route+'#reference-source-archive',{waitUntil:'domcontentloaded'});
    await expect(catalog.locator('#public-reference-title')).toBeFocused();
    await page.goto(route+'#reference-album-72177720333284169',{waitUntil:'domcontentloaded'});
    const balassi=catalog.locator('article').filter({has:page.locator('#reference-album-72177720333284169')});
    await expect(balassi).toBeFocused();
    await expect(catalog.locator('#public-reference-2025')).toHaveAttribute('open','');
    await expect(balassi.locator('a[href*="55225912788"]')).toBeVisible();
    await page.goto(route,{waitUntil:'domcontentloaded'});
    await page.locator('#public-reference-catalog select').selectOption('2025');
    const origin=page.locator('.reference-origin-copy a');
    await expect(origin).toHaveAttribute('href','#peter-magyar-portrait-sources');
    await expect(origin).not.toContainText(/Magyar/);
    await origin.click();
    await expect(page.locator('#public-reference-2026')).toHaveAttribute('open','');
    await expect(page.locator('#peter-magyar-portrait-sources')).toBeFocused();
    const note=page.locator('#wikipedia-magyar');
    await expect(page.locator('#peter-magyar-portrait-sources img[src*="peter-magyar-commons-reference"]')).toBeVisible();
    await expect(page.locator('#project-euforia .reference-source-disclosure')).toHaveAttribute('open','');
    const derivative=note.locator('#reference-magyar-jelen-20260829');
    await expect(derivative.locator('time[datetime="2026-08-29"]')).toBeVisible();
    await expect(derivative.locator('time[datetime="2026-03-15"]')).toBeVisible();
    await expect(derivative.locator('a[href="/assets/img/references/media/magyar-jelen-portrait-20260829.webp"]')).toBeVisible();
    await expect(derivative.locator('a[rel="license"]')).toHaveAttribute('href','https://creativecommons.org/licenses/by-sa/4.0/');
    await expect(page.locator('#public-reference-2026 .reference-work-list > li > article > .reference-card-sources > .reference-card-source-links > a[href*="magyarjelen.hu"]')).toHaveCount(0);
    await expect(note.locator('a[href="https://smartmigrate.eu/sources"]')).toBeVisible();
    await expect(page.locator('#public-reference-undated .reference-work-list > li > article > .reference-card-sources > .reference-card-source-links > a[href="https://smartmigrate.eu/sources"]')).toHaveCount(0);
    const visit=page.locator('li.public-reference-row').filter({has:page.locator('#story-peter-magyar-official-vienna-visit-2026')});
    await visit.locator('.reference-source-disclosure > summary').click();
    const anita=visit.locator('.reference-related-links li').filter({has:page.locator('a[href*="magyarek-nekifutnak-a-vilagnak"]')});
    await expect(anita.locator('a[href="/assets/img/events/reference-covers/becsi-naplo-anita-orban-vienna-20260521.webp"]')).toBeVisible();
    await expect(anita.locator('a[href="#peter-magyar-portrait-sources"]')).toHaveCount(0);
    const sports=page.locator('.reference-work-list > li').filter({has:page.locator('#story-military-sports-awards-2026')});
    await sports.locator('.reference-source-disclosure > summary').click();
    await expect(sports.locator('.reference-project-story')).toContainText('Guzi');
    await expect(sports.locator('[data-reference-slot="sources"] a[href*="a-katonasport-legjobbjait-dijaztak"]')).toBeVisible();
    await expect(sports.locator('[data-reference-slot="media"] img')).toHaveAttribute('src','/assets/img/events/reference-covers/owner-selected-military-sports-awards-budapest-2026.webp');
    await expect(sports.locator('.reference-image-credit')).toContainText('Halász-Kovács Kevin');
    await page.locator('#public-reference-catalog select').selectOption('2025');
    const montage=page.locator('#public-reference-2025 li').filter({has:page.locator('img[src="/assets/img/references/media/rolunk-as-i-like-it-exhibition-montage.webp"]')});
    await expect(montage.locator('img')).toHaveAttribute('src','/assets/img/references/media/rolunk-as-i-like-it-exhibition-montage.webp');
    await montage.locator('.reference-source-disclosure > summary').click();
    await expect(montage.locator('[data-reference-slot="sources"] a[href*="85f6dfecbf2c492aa7703d7ad16b88e9"]')).toBeVisible();
    await page.locator('#public-reference-catalog select').selectOption('2026');
    const membership=page.locator('article[data-reference-card][data-member-profile-screenshot]');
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
        return [title.getBoundingClientRect().left+parseFloat(css.paddingLeft)+parseFloat(css.borderLeftWidth)+parseFloat(marker.marginLeft)-lead.getBoundingClientRect().left,
          eyebrow.getBoundingClientRect().left-lead.getBoundingClientRect().left,marker.position,
          parseFloat(css.paddingInlineStart)+parseFloat(css.borderInlineStartWidth),parseFloat(marker.blockSize)];
      });
      expect(Math.abs(rail[0])).toBeLessThan(1);
      expect(Math.abs(rail[1])).toBeLessThan(1);
      expect(rail.slice(2)).toEqual(['static',0,1]);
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
      links:[...row.querySelectorAll('a[href]:not([rel~="license"]):not([data-reference-play-preview])')].map(a=>a.href)
    })));
    const chronology=await catalog.evaluate(el=>[...el.querySelectorAll('details[name="reference-year"]')].reduce((n,year)=>n+Number(year.querySelector('summary .public-reference-count').textContent),0));
    // Current owner-reviewed chronology excludes the retired unrelated profile.
    expect(chronology).toBeGreaterThanOrEqual(280);
    expect(projects.length).toBe(chronology);
    const duplicates=projects.flatMap(p=>{
      const seen=new Set(), dup=[];
      for(const url of p.links){const key=referenceLinkKey(url);if(!key)continue;
        if(seen.has(key))dup.push([p.name,url]);seen.add(key);}
      return dup;
    });
    expect(duplicates).toEqual([]);
    // Explicit owner instruction: the jury video may also be opened from its
    // image. This is one source entry plus one labelled media control, not two sources.
    const juryPreview=catalog.locator('a[data-reference-play-preview]');
    const juryUrl='https://www.instagram.com/reel/DX3nrW0iNoM/';
    await expect(juryPreview).toHaveCount(1);
    await expect(juryPreview).toHaveAttribute('href',juryUrl);
    await expect(juryPreview).toHaveAttribute('aria-label',/Instagram/);
    await expect(catalog.locator('[data-reference-slot="sources"] a[href="'+juryUrl+'"]')).toHaveCount(1);
    const golin=cards.filter({has:page.locator('#published-golin-ketchum-christmas-2026')});
    await expect(golin).toHaveCount(1);
    await expect(golin.locator('a[href*="7539696963684896768"]')).toHaveCount(1);
    await expect(golin.locator('a[href*="72177720337426265"]')).toHaveCount(1);
    await expect(golin.locator('a[href*="55715853713"]')).toHaveCount(1);
    await expect(golin.locator('a:not([data-reference-person])')).toHaveCount(4);
    await expect(golin.locator('a[href*="7539722447365808128"]')).toHaveCount(1);
    await expect(golin.locator('a[href*="newsroom.ketchum.at"]')).toHaveCount(0);
    await expect(golin.locator('.event-reference-people')).toContainText('Saskia Wallner');
    await expect(catalog.locator('a[href*="www.wko.at/employee/19183"]:not([data-reference-person]),a[href*="webster.ac.at/blog/2026/lecture-series-media-cultural-governance"]:not([data-reference-person])')).toHaveCount(0);
    const selectUSA=cards.filter({has:page.locator('#published-selectusa-investors-luncheon')});
    await expect(selectUSA.locator('a[href*="amcham.at/amcham-team/"]:not([data-reference-person])')).toHaveCount(0);
    const botond=cards.filter({has:page.locator('a[href="https://amcham.at/amcham-team/"]:not([data-reference-person])')});
    await expect(botond).toHaveCount(1);
    await expect(botond).toContainText('Botond');
    await expect(catalog.locator('#peter-magyar-portrait-sources a[href="#story-peter-magyar-official-vienna-visit-2026"]')).toHaveCount(0);
    await expect(catalog.locator('#nemanja-lazendic-references a[href="#published-amcham-empowerus-launch"]')).toHaveCount(0);
    await expect(catalog.locator('#project-euforia a[href*="oldid=1378062236"]')).toHaveCount(0);
    await expect(catalog.locator('#wikipedia-azahriah a[href*="oldid=1378062236"]')).toHaveCount(1);
    await expect(catalog.locator('#reference-magyar-jelen-20260829 a[href*="magyarjelen.hu/velemeny/33151"]')).toHaveCount(1);
  });
  test(`uniform reference content, alternating peer surfaces and remaining menu actions: ${route}`,async({page})=>{
    await page.setViewportSize({width:390,height:900});
    await page.goto(route,{waitUntil:'domcontentloaded'});
    const catalog=page.locator('#public-reference-catalog');
    const order=['media','title','meta','summary','details','publication','sources'];
    const audit=async scope=>scope.locator('[data-reference-card]').evaluateAll(cards=>cards.map(card=>({
      id:card.id,
      variant:card.dataset.referenceCard,
      order:[...card.querySelectorAll(':scope > [data-reference-slot], :scope > .reference-card-content > [data-reference-slot]')].map(e=>e.dataset.referenceSlot),
      empty:[...card.querySelectorAll(':scope > [data-reference-slot], :scope > .reference-card-content > [data-reference-slot]')].map(n=>n.textContent.trim()||n.querySelector('img')?'':n.dataset.referenceSlot).filter(Boolean),
      folded:card.querySelectorAll('details').length,
      images:[...card.querySelectorAll('img')].filter(n=>n.closest('[data-reference-card]')===card).length,
      afterPhoto:!!card.querySelector('figure figcaption'),
      unlabelled:card.querySelectorAll('.reference-source-disclosure a:not([data-reference-source-name]):not([data-reference-person])').length,
      appearance:card.hasAttribute('data-reference-appearance'),
      title:card.querySelector(':scope > .reference-card-content > :is(h3,h4)')?.textContent,
      escapedLinks:[...card.querySelectorAll('a[href]:not([rel~="license"]):not([data-reference-person]):not([data-reference-play-preview])')].filter(a=>a.closest('[data-reference-card]')===card&&!a.closest('[data-reference-slot="sources"]')).map(a=>a.getAttribute('href'))
    })));
    const assertCard=card=>{
      expect(card.order).toEqual(order.filter(x=>card.order.includes(x)));
      expect(card.order.filter(x=>x==='sources')).toHaveLength(1);
      expect(card.title).toBeTruthy();
      expect(card.empty).toEqual([]);
      expect(card.folded).toBe(card.appearance?0:1);
      expect(card.images).toBe(1);
      expect(card.afterPhoto).toBe(false);
      expect(card.unlabelled).toBe(0);
      expect(card.escapedLinks).toEqual([]);
    };
    const cards=await audit(catalog);
    const topLevelCards=await catalog.locator('.reference-work-list > li > article[data-reference-card]').count();
    expect(cards.filter(c=>!c.appearance)).toHaveLength(topLevelCards);
    expect(cards.filter(c=>c.appearance).length).toBeGreaterThan(0);
    expect(new Set(cards.map(v=>v.variant))).toEqual(new Set(['featured','film','portrait','project','wiki','illustrated']));
    for(const card of cards)assertCard(card);
    expect(cards.filter(c=>c.order.includes('media')).length).toBeGreaterThan(200);
    const linkOnly=cards.filter(c=>!c.appearance&&!c.order.includes('media'));
    expect(linkOnly).toHaveLength(0);
    // The second former link-only project now has a verified publication-spread image.
    await expect(catalog.locator('#reference-entry-f93e4b8800f85c1580c4 [data-reference-source-capture="publication-spread"] img')).toHaveCount(1);
    expect(linkOnly.every(c=>c.images===0&&c.order.includes('sources'))).toBe(true);
    await expect(catalog.locator('.reference-work-list > li > article > [data-reference-slot="media"] img[src*="owner-selected-"]')).toHaveCount(12);
    const lackner=catalog.locator('#reference-entry-dbc31cd8ce85b38c8421');
    await expect(lackner.locator('[data-reference-slot="media"] img')).toHaveAttribute('src','/assets/img/events/reference-covers/owner-selected-michael-lackner-empowerus-keynote-2026.webp');
    await expect(lackner.locator('a[href*="7521589938379829251"]')).toHaveCount(1);
    await expect(lackner.locator('[data-legacy-anchor][id="reference-entry-4fee89631067acc5a444"]')).toHaveCount(1);
    await expect(catalog.locator('#reference-entry-4bac3e33dcd702aba320 [data-reference-announcement]')).toHaveCount(1);
    const colors=async rows=>rows.evaluateAll(els=>els.slice(0,8).map(el=>{
      const css=getComputedStyle(el), title=getComputedStyle(el.querySelector('h3')).color;
      const link=el.querySelector('[data-reference-slot="sources"] a');
      const channels=x=>x.match(/\d+/g).slice(0,3).map(Number);
      const light=channels(css.backgroundColor)[0]>120;
      const l=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
      const stops=[...css.backgroundImage.matchAll(/rgb\((\d+), (\d+), (\d+)\)/g)].map(m=>m.slice(1).map(Number));
      const backgrounds=light?(stops.length?stops:[channels(css.backgroundColor)]):[...stops,[20,146,140]].map(rgb=>rgb.map((v,i)=>Math.min(255,Math.round(v*.46+[20,58,53][i]*.54)+5)));
      if(!light && !css.backgroundImage.includes('rgba(20, 58, 53, 0.54)'))throw Error('Missing dark-card reading veil');
      const ink=[title,...(link?[getComputedStyle(link).color]:[])].map(c=>l(channels(c))).map(x=>Math.min(...backgrounds.map(rgb=>{const bg=l(rgb);return (Math.max(x,bg)+.05)/(Math.min(x,bg)+.05)})));
      const divider=getComputedStyle(el.querySelector('[data-reference-slot="sources"]')).borderTopWidth;
      return {light,ratio:Math.min(...ink),divider,paint:css.backgroundImage};
    }));
    const assertSurfaces=async rows=>{
      const result=await colors(rows);
      expect(result.length).toBeGreaterThan(2);
      expect(new Set(result.slice(0,4).map(row=>row.paint)).size).toBe(Math.min(4,result.length));
      expect(result.every(row=>row.paint.includes('radial-gradient')&&row.paint.includes(row.light?'linear-gradient(135deg':'linear-gradient(112deg'))).toBe(true);
      result.forEach(({light,ratio,divider},i)=>{
        expect(light).toBe(i%2===0);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
        expect(divider).toBe('1px');
      });
    };
    await assertSurfaces(catalog.locator('#public-reference-2026 .reference-work-list > li'));
    await catalog.locator('select').selectOption('2025');
    await assertSurfaces(catalog.locator('#public-reference-2025 .reference-work-list > li'));
    const hero=page.locator('#reference-menu');
    await expect(hero.locator('a[href="#public-reference-catalog"]')).toHaveCount(0);
    await expect(catalog.locator('#public-reference-title')).toBeVisible();
    await catalog.locator('select').selectOption('2026');
    const empowerment=catalog.locator('article[data-reference-card]:has(#story-published-amcham-empowerus-launch)');
    await expect(empowerment.locator('[data-reference-slot="meta"]')).toContainText('Webster Vienna Private University');
    await expect(empowerment.locator('[data-reference-slot="publication"]')).toContainText('REPORT');
    await expect(empowerment.locator('strong [data-reference-person]').first()).toBeVisible();
    // The owner limits the participant paragraph to people tagged in the published post.
    await expect(empowerment.locator('strong.reference-person-role')).toHaveCount(3);
    const taggedParagraph=empowerment.locator('.event-reference-people').filter({has:page.locator('.reference-person-role')});
    const names=(await taggedParagraph.locator('a[data-reference-person]').allTextContents()).map(text=>text.trim().replace(/\s+/g,' '));
    expect(names).toEqual(['Kami Witmer','Marco Porak','Michael Lackner']);
    await expect(empowerment.locator('.reference-source-disclosure')).not.toHaveAttribute('open','');
    const toggle=empowerment.locator('.reference-source-disclosure > summary');
    expect((await toggle.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await toggle.press('Enter');
    await expect(empowerment.locator('.reference-source-disclosure')).toHaveAttribute('open','');
    await expect(catalog.locator('select')).toBeVisible();
    await hero.locator('a[href="#wikipedia-uses"]').press('Enter');
    const wiki=page.locator('#wikipedia-uses');
    await expect(wiki).toBeFocused();
    const wikiCards=await audit(wiki);
    expect(wikiCards).toHaveLength(7);
    wikiCards.forEach(assertCard);
    await assertSurfaces(wiki.locator(':scope > .wrap > ul > li'));
    await expect(wiki.locator('a[href="#public-reference-catalog"]')).toHaveCount(0);
    await expect(wiki.locator('a[href="#reference-menu"]')).toHaveCount(2);
    const returnLink=wiki.locator('a[href="#reference-menu"]').first();
    expect((await returnLink.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await returnLink.press('Enter');
    await expect(hero).toBeFocused();
    await expect(catalog).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  });
  test(`event service links to the unified archive: ${service}`,async({page})=>{
    await page.goto(service);
    const link=page.locator('main .service-archive-link a');
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute('href',route);
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(url=>url.pathname===route&&!url.hash);
    await expect(page.locator('#public-reference-2026')).toHaveAttribute('open','');
  });
}
test('native year controls work without JavaScript',async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false});
  try {
    await page.goto('/references/');
    const catalog=page.locator('#public-reference-catalog');
    await expect(catalog.locator('.reference-year-picker')).toBeHidden();
    await catalog.locator('#public-reference-2025 > summary').click();
    await expect(catalog.locator('details[name="reference-year"][open]')).toHaveAttribute('id','public-reference-2025');
  } finally {await page.close();}
});

// The original Wikimedia portrait should fill the exact allocated media track;
// do not revive the legacy 13rem/20rem cap or crop the archival photograph.
for(const [route] of pages)test(`Wikimedia portrait track uses full width without crop: ${route}`,async({page})=>{
  test.setTimeout(120000);
  await page.goto(route+'#wikipedia-uses',{waitUntil:'domcontentloaded'});
  const wiki=page.locator('#wikipedia-uses');
  await expect(wiki.locator('article[data-reference-card="wiki-index"]')).toHaveCount(7);
  for(const width of [320,375,390,430,621,720,721,768,1024,1440,1920,3840]){
    await page.setViewportSize({width,height:900});
    const result=await wiki.evaluate(el=>({scroll:document.documentElement.scrollWidth,cards:[...el.querySelectorAll('article[data-reference-card="wiki-index"]')].map(a=>{
      const media=a.querySelector('.reference-card-media').getBoundingClientRect(),img=a.querySelector('img'),rect=img.getBoundingClientRect(),copy=a.querySelector('.reference-card-content').getBoundingClientRect();
      return {rightGap:media.right-rect.right,leftGap:rect.left-media.left,ratioError:Math.abs(rect.width/rect.height-Number(img.getAttribute('width'))/Number(img.getAttribute('height'))),textGap:copy.left-rect.right,textLeft:copy.left-rect.left,fit:getComputedStyle(img).objectFit};
    })}));
    expect(result.scroll).toBe(width);
    for(const card of result.cards){
      expect(Math.abs(card.leftGap)).toBeLessThan(1.1);expect(Math.abs(card.rightGap)).toBeLessThan(1.1);expect(card.ratioError).toBeLessThan(.01);expect(card.fit).toBe('contain');
      if(width<=720)expect(Math.abs(card.textLeft)).toBeLessThan(1.1);else{expect(card.textGap).toBeGreaterThanOrEqual(0);expect(card.textGap).toBeLessThan(33);}
    }
  }
});

// Reviewed no-photo exceptions are genuine graphics, not event-photo placeholders.
for(const [route] of pages)test(`Ten localized original reference graphics render without crop or overflow: ${route}`,async({page})=>{
  test.setTimeout(120000);
  await page.goto(route,{waitUntil:'domcontentloaded'});
  const figures=page.locator('#public-reference-catalog [data-reference-illustration]');
  await expect(figures).toHaveCount(10);
  for(const width of [390,768,1440]){
    await page.setViewportSize({width,height:900});
    for(let i=0;i<10;i++){
      const figure=figures.nth(i);
      await figure.evaluate(el=>{const year=el.closest('details[name="reference-year"]');if(year)year.open=true;});
      await figure.scrollIntoViewIfNeeded();
      const graphic=figure.locator('img');
      await graphic.evaluate(img=>img.decode());
      const result=await graphic.evaluate(img=>{
        const box=img.getBoundingClientRect(),style=getComputedStyle(img);
        return {natural:[img.naturalWidth,img.naturalHeight],ratio:box.width/box.height,inside:box.left>=-.5&&box.right<=innerWidth+.5,radius:parseFloat(style.borderRadius),fit:style.objectFit};
      });
      expect(result.natural).toEqual([960,640]);expect(result.ratio).toBeCloseTo(1.5,2);
      expect(result.inside).toBe(true);expect(result.radius).toBeGreaterThan(0);expect(result.fit).toBe('contain');
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  }
});
