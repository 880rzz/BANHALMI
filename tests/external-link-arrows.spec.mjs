import {test,expect} from '@playwright/test';

const routes=[
 '/','/hu/','/de-at/',
 '/portrait/','/hu/portre/','/de-at/portrait/',
 '/lifestyle/','/hu/brand/','/de-at/brand/',
 '/event-photography/','/hu/rendezvenyfotozas/','/de-at/eventfotografie/',
 '/contact/','/hu/kapcsolat/','/de-at/kontakt/',
 '/requestaquote/','/hu/ajanlatkeres/','/de-at/anfrage/'
];

for(const route of routes){
 test(route+' renders only off-site text-link arrows',async({page})=>{
  await page.goto(route);
  const errors=await page.evaluate(()=>{
   const canonicalHost=h=>String(h||'').toLowerCase().replace(/^www\./,'');
   const local=canonicalHost(location.hostname);
   const violations=[];
   for(const a of document.querySelectorAll('a[href]')){
    const raw=a.getAttribute('href');
    let url=null;
    try{url=new URL(raw,document.baseURI);}catch{}
    const offsite=!!url&&['https:','http:'].includes(url.protocol)
      && canonicalHost(url.hostname)!==local
      && canonicalHost(url.hostname)!=='banhalmiphotography.com';
    let excluded=a.matches('.brand,.footer-wko-profile,.btn,.btn-primary,.btn-secondary,.btn-ghost,.nav-cta,.banhalmi-contact-studio,[role="button"]')
      || !!a.querySelector('img,picture,svg:not(.banhalmi-link-arrow),video');
    if(a.matches('.banhalmi-contact-action')){
      // Booking and News open external pages; WhatsApp and other dock actions stay arrow-free.
      excluded=!['booking','news'].includes(a.getAttribute('data-contact-role'));
    }
    const text=(a.textContent||'').replace(/\u2197/g,'').trim();
    const expected=offsite&&!excluded&&!!text;
    const arrows=[...a.querySelectorAll('.banhalmi-link-arrow')];
    if(expected){
      if(arrows.length!==1||arrows[0].getAttribute('aria-hidden')!=='true')
        violations.push('external arrow: '+raw+' ('+arrows.length+')');
      const arrow=arrows[0];
      if(arrow?.namespaceURI!=='http://www.w3.org/2000/svg'||!arrow.querySelector('path')||arrow.textContent)
        violations.push('not a decorative SVG: '+raw);
      if(!a.matches('.banhalmi-contact-action')){
        const style=getComputedStyle(a);
        if(style.fontStyle!=='italic'||style.textDecorationLine!=='none')
          violations.push('external link styling: '+raw);
      }
      const more=a.querySelector(':scope > .more, :scope > .partner-name');
      if(more && !more.contains(arrows[0]))
        violations.push('arrow left label host: '+raw);
    }else if(arrows.length||/↗\s*$/.test(a.textContent||'')){
      violations.push('forbidden arrow: '+raw);
    }
   }
   return violations;
  });
  expect(errors).toEqual([]);
 });
}

test('added links and URL changes preserve external-only arrows and accessible labels',async({page})=>{
 await page.goto('/');
 await page.evaluate(()=>{
  const host=document.createElement('div');
  host.id='bn-external-arrow-test';
  host.innerHTML=[
   '<a id="bn-int" href="/hu/portre/">Internal ↗</a>',
   '<a id="bn-absolute-int" href="https://www.banhalmiphotography.com/de-at/portrait/">Internal absolute</a>',
   '<a id="bn-external" href="https://example.org/guide">Outside ↗</a>',
   '<a id="bn-mail" href="mailto:test@example.org">Email ↗</a>',
   '<a id="bn-external-button" class="btn" href="https://example.org/">Button ↗</a>',
   '<a id="bn-external-media" href="https://example.org/"><svg aria-hidden="true"></svg>Media</a>',
   '<a id="bn-ext-right" href="https://example.org/">Outside 2 →</a>',
   '<a id="bn-int-right" href="/portrait/">Internal 2 →</a>'
  ].join('');
  document.body.appendChild(host);
 });
 await expect(page.locator('#bn-int .banhalmi-link-arrow')).toHaveCount(0);
 await expect(page.locator('#bn-absolute-int .banhalmi-link-arrow')).toHaveCount(0);
 await expect(page.locator('#bn-mail .banhalmi-link-arrow')).toHaveCount(0);
 await expect(page.locator('#bn-external-button .banhalmi-link-arrow')).toHaveCount(0);
 await expect(page.locator('#bn-external-media .banhalmi-link-arrow')).toHaveCount(0);
 await expect(page.locator('#bn-ext-right')).toHaveAccessibleName('Outside 2');
 await expect(page.locator('#bn-int-right')).toHaveAccessibleName('Internal 2 →');
 await expect(page.locator('#bn-external')).toHaveCSS('font-style','italic');
 await expect(page.locator('#bn-int')).not.toHaveCSS('font-style','italic');
 await expect(page.locator('#bn-external-button')).not.toHaveCSS('font-style','italic');
 await expect(page.locator('#bn-external svg.banhalmi-link-arrow path')).toHaveCount(1);
 await expect(page.locator('#bn-external .banhalmi-link-arrow')).toHaveCount(1);
 await expect(page.locator('#bn-external .banhalmi-link-arrow')).toHaveAttribute('aria-hidden','true');
 await expect(page.locator('#bn-external')).toHaveAccessibleName('Outside');
 await page.keyboard.press('Tab');
 await page.locator('#bn-external').focus();
 await expect(page.locator('#bn-external')).toHaveCSS('outline-style','solid');
 await expect(page.locator('#bn-external')).toHaveCSS('text-decoration-line','none');
 await page.locator('#bn-external').evaluate(a=>a.setAttribute('href','/portrait/'));
 await expect(page.locator('#bn-external .banhalmi-link-arrow')).toHaveCount(0);
 await page.locator('#bn-int').evaluate(a=>a.setAttribute('href','https://example.org/new'));
 await expect(page.locator('#bn-int .banhalmi-link-arrow')).toHaveCount(1);
 await expect(page.locator('#bn-int')).toHaveAccessibleName('Internal');
});

for(const route of ['/','/hu/','/de-at/']) {
 test('WhatsApp contact action stays arrow-free: '+route, async({page})=>{
  await page.goto(route);
  const declineCookies = page.locator('[data-decline]');
  if (await declineCookies.isVisible()) await declineCookies.click();
  await page.locator('.banhalmi-contact-trigger').click();
  const whatsapp=page.locator('.banhalmi-contact-action[data-contact-role="whatsapp"]');
  await expect(whatsapp).toBeVisible();
  await expect(whatsapp.locator('.banhalmi-link-arrow')).toHaveCount(0);
  await expect(whatsapp).not.toContainText('↗');
 });

 test('Dock exposes booking and quote without inner scroll: '+route, async({page})=>{
  await page.goto(route);
  const declineCookies = page.locator('[data-decline]');
  if (await declineCookies.isVisible()) await declineCookies.click();
  await page.locator('.banhalmi-contact-trigger').click();
  const booking=page.locator('.banhalmi-contact-action[data-contact-role="booking"]');
  const quote=page.locator('.banhalmi-contact-action[data-contact-role="quote"]');
  await expect(booking).toBeVisible();
  await expect(quote).toBeVisible();
  await expect(booking.locator('.banhalmi-link-arrow')).toHaveCount(1);
  await expect(quote.locator('.banhalmi-link-arrow')).toHaveCount(0);
  const panelMetrics=await page.locator('#banhalmi-contact-panel').evaluate((el)=>({
    overflowY:getComputedStyle(el).overflowY,
    scrollHeight:el.scrollHeight,
    clientHeight:el.clientHeight,
    scrollWidth:el.scrollWidth,
    clientWidth:el.clientWidth
  }));
  expect(['visible','clip'].includes(panelMetrics.overflowY) || panelMetrics.overflowY==='visible').toBeTruthy();
  expect(panelMetrics.scrollHeight).toBeLessThanOrEqual(panelMetrics.clientHeight+1);
  expect(panelMetrics.scrollWidth).toBeLessThanOrEqual(panelMetrics.clientWidth+1);
 });
}

for(const route of ['/','/hu/','/de-at/']){
 test('Archive card external arrows stay on the label line: '+route, async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(route);
  const cards=page.locator('a.archive-card');
  const count=await cards.count();
  expect(count).toBeGreaterThan(0);
  for(let i=0;i<count;i++){
   const card=cards.nth(i);
   const more=card.locator(':scope > .more');
   const arrow=more.locator('.banhalmi-link-arrow');
   await expect(arrow).toHaveCount(1);
   const metrics=await card.evaluate((el)=>{
    const label=el.querySelector(':scope > .more');
    const arrow=label&&label.querySelector('.banhalmi-link-arrow');
    if(!label||!arrow) return null;
    const labelBox=label.getBoundingClientRect();
    const arrowBox=arrow.getBoundingClientRect();
    const insideLabel=
      arrowBox.left>=labelBox.left-1
      && arrowBox.right<=labelBox.right+1
      && arrowBox.top>=labelBox.top-1
      && arrowBox.bottom<=labelBox.bottom+1;
    return {
     insideLabel,
     singleLine: labelBox.height<=Math.max(arrowBox.height,24)*1.6,
     whiteSpace: getComputedStyle(label).whiteSpace,
     hostContains: label.contains(arrow),
     siblingArrow: !!el.querySelector(':scope > .banhalmi-link-arrow')
    };
   });
   expect(metrics).not.toBeNull();
   expect(metrics.hostContains).toBeTruthy();
   expect(metrics.siblingArrow).toBeFalsy();
   expect(metrics.insideLabel).toBeTruthy();
   expect(metrics.singleLine).toBeTruthy();
   expect(metrics.whiteSpace).toBe('nowrap');
  }
 });
}

for(const route of ['/contact/','/hu/kapcsolat/','/de-at/kontakt/']){
 test('Map card links keep a single external arrow: '+route, async({page})=>{
  await page.goto(route);
  const maps=page.locator('a.map-card-link');
  const count=await maps.count();
  expect(count).toBeGreaterThan(0);
  for(let i=0;i<count;i++){
   const link=maps.nth(i);
   await expect(link.locator('.banhalmi-link-arrow')).toHaveCount(1);
   const text=await link.evaluate(a=>Array.from(a.childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent||'').join(''));
   expect(text).not.toMatch(/[›↗]/);
  }
 });

 test('Contact form and contact details have a clear responsive gutter: '+route,async({page})=>{
  for(const width of [390,820,1100]){
   await page.setViewportSize({width,height:900});
   await page.goto(route);
   const layout=page.locator('.contact-layout');
   await expect(layout.locator(':scope > .contact-form-panel')).toBeVisible();
   await expect(layout.locator(':scope > .contact-sidebar')).toBeVisible();
   const metrics=await layout.evaluate(grid=>{
    const css=getComputedStyle(grid);
    const form=grid.querySelector('.contact-form-panel').getBoundingClientRect();
    const aside=grid.querySelector('.contact-sidebar').getBoundingClientRect();
    return {display:css.display,rowGap:parseFloat(css.rowGap),columnGap:parseFloat(css.columnGap),
      separation:innerWidth<=760?aside.top-form.bottom:aside.left-form.right};
   });
   expect(metrics.display).toBe('grid');
   expect(metrics.rowGap).toBeGreaterThanOrEqual(20);
   expect(metrics.columnGap).toBeGreaterThanOrEqual(20);
   expect(metrics.separation).toBeGreaterThanOrEqual(19);
  }
 });
}

const companyNewsUrl='https://www.linkedin.com/company/banhalmi';
for(const [route,title] of [['/','News'],['/hu/','Hírek'],['/de-at/','Aktuelles']]){
  for(const [width,height] of [[320,568],[390,844],[768,1024],[844,390],[1440,900]]){
    test('News in both navigations: '+route+' at '+width+'×'+height,async({page})=>{
      const requests=[];
      page.on('request',req=>{if(new URL(req.url()).hostname.endsWith('linkedin.com')) requests.push(req.url());});
      await page.setViewportSize({width,height});
      await page.goto(route);
      const decline=page.locator('[data-decline]');
      if(await decline.isVisible())await decline.click();
      const menuButton=page.locator('.site-header .menu-btn');
      await expect(menuButton).toHaveAttribute('aria-controls','bn-mega-menu');
      await menuButton.focus();
      await page.keyboard.press('Enter');
      const menuNews=page.locator('#bn-mega-menu .bn-mega-footer a[href="'+companyNewsUrl+'"]');
      await expect(menuNews).toHaveAccessibleName(title);
      await menuNews.focus();
      await expect(menuNews).toBeFocused();
      await expect(menuNews.locator('.banhalmi-link-arrow')).toHaveCount(1);
      await page.keyboard.press('Escape');
      await expect(menuButton).toBeFocused();
      await expect(menuNews).not.toBeVisible();
      const dockButton=page.locator('.banhalmi-contact-trigger');
      // The dock intentionally yields to primary page actions and the consent bar.
      // Test from a normal unobstructed scroll position instead of focusing a hidden button.
      if (!await dockButton.isVisible()) {
        for (const fraction of [0.35,0.55,0.75,0.9]) {
          await page.evaluate(f => window.scrollTo(0, document.documentElement.scrollHeight*f),fraction);
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
          if (await dockButton.isVisible()) break;
        }
      }
      await expect(dockButton).toBeVisible();
      await dockButton.focus();
      await expect(dockButton).toBeFocused();
      await page.keyboard.press('Enter');
      const panel=page.locator('#banhalmi-contact-panel');
      const dockNews=panel.locator('[data-contact-role="news"]');
      await expect(dockNews).toHaveAccessibleName(title+' LinkedIn');
      await expect(dockNews).toHaveAttribute('href',companyNewsUrl);
      await expect(dockNews).toHaveAttribute('target','_blank');
      await expect(dockNews).toHaveAttribute('rel',/\bnoopener\b/);
      await expect(dockNews.locator('.banhalmi-link-arrow')).toHaveCount(1);
      await expect(dockNews).toBeInViewport({ratio:1});
      const box=await panel.boundingBox();
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y+box.height).toBeLessThanOrEqual(height);
      for(const key of ['Tab','Tab','Tab'])await page.keyboard.press(key);
      await expect(dockNews).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(dockButton).toBeFocused();
      await expect(panel).not.toBeVisible();
      expect(requests).toEqual([]);
    });
  }
}

// The owner retired named project highlights on the commercial service pages.
// The identical source links remain in the dedicated reference collection.
for(const [service,route,title] of [
 ['/event-photography/','/event-references/','Original post · LinkedIn'],
 ['/hu/rendezvenyfotozas/','/hu/rendezvenyreferenciak/','Eredeti poszt · LinkedIn'],
 ['/de-at/eventfotografie/','/de-at/eventreferenzen/','Originalbeitrag · LinkedIn']
]){
 test('Editorial LinkedIn and legacy Flickr references use the same SVG treatment: '+route,async({page})=>{
  await page.goto(service);
  await expect(page.locator('a[href*="7539696963684896768"],a[href*="72177720336086811"]')).toHaveCount(0);
  await expect(page.locator('[data-service-first-fold] a[href="'+route+'"]')).toHaveCount(1);
  await page.goto(route);
  const golin=page.locator('#published-golin-ketchum-christmas-2026 a[href*="7539696963684896768"]');
  const concert=page.locator('a[href*="72177720336086811"]').first();
  for(const source of [golin,concert])await source.evaluate(el=>{for(let node=el;node;node=node.parentElement){if(node.tagName==='DETAILS')node.open=true;}});
  await expect(golin).toHaveAccessibleName(title);
  for(const reference of [golin,concert]){
   await expect(reference.locator('svg.banhalmi-link-arrow path')).toHaveCount(1);
   await expect(reference).not.toContainText('↗');
  }
  const footerLinkedIn=page.locator('[data-social-footer] a[href*="linkedin.com"]').first();
  await expect(footerLinkedIn.locator('svg.banhalmi-link-arrow')).toHaveCount(1);
  expect(await footerLinkedIn.evaluate(a=>getComputedStyle(a,'::after').content)).toBe('none');
 });
}

test('Hungarian quote preserves the plain styling for internal absolute and JSON links',async({page})=>{
 await page.goto('/hu/ajanlatkeres/');
 for(const selector of ['a[href="https://www.banhalmiphotography.com/hu/"]','a[href^="/"][href$=".json"]']){
  const links=page.locator(selector);
  expect(await links.count()).toBeGreaterThan(0);
  for(const link of await links.all()){
   await expect(link.locator('svg.banhalmi-link-arrow')).toHaveCount(0);
   await expect(link).not.toHaveCSS('font-style','italic');
  }
 }
});

for(const [route,viko,norbert] of [
 ['/contact/','/speier-viko/','/about/'],
 ['/hu/kapcsolat/','/hu/speier-viko/','/hu/eletmu/'],
 ['/de-at/kontakt/','/de-at/speier-viko/','/de-at/werk/']
])for(const width of [320,390,820,960,1440,1920,2048]){
 test(`${route} ${width}: team profiles and full-width contact locations`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto(route,{waitUntil:'domcontentloaded'});
  const layout=page.locator('.contact-layout');
  const form=layout.locator(':scope > .contact-form-panel');
  const aside=layout.locator(':scope > .contact-sidebar');
  const team=aside.locator('.contact-team-profiles');
  const locations=layout.locator(':scope > .contact-locations');
  await expect(form.locator('form[data-contact-form]')).toHaveCount(1);
  await expect(aside.locator('[data-urgent-phones] li')).toHaveCount(2);
  await expect(team.locator('article')).toHaveCount(2);
  for(const article of await team.locator('article').all()){
    await expect(article.locator('button[data-contact-reveal="phone"]')).toHaveCount(2);
    await expect(article.locator('.contact-wa')).toHaveCount(1);
    await expect(article.locator('.contact-team-photo-rights')).toHaveJSProperty('open',false);
    await expect(article.locator('.contact-team-credit')).toBeHidden();
  }
  const licenseDisclosure=team.locator('.contact-team-photo-rights').nth(1);
  await licenseDisclosure.locator('summary').press('Enter');
  await expect(licenseDisclosure.locator('a[rel="license"]')).toBeVisible();
  await licenseDisclosure.locator('summary').press('Enter');
  await expect(licenseDisclosure.locator('a[rel="license"]')).toBeHidden();
  const consent=form.locator('.field.consent');
  const consentGeometry=await consent.evaluate(el=>{const box=el.querySelector('input'),label=el.querySelector('label');const b=box.getBoundingClientRect(),l=label.getBoundingClientRect(),p=el.getBoundingClientRect();return {w:b.width,h:b.height,gap:l.left-b.right,remaining:p.right-l.right,associated:label.control===box};});
  expect(consentGeometry.associated).toBe(true);
  expect(Math.abs(consentGeometry.w-24)).toBeLessThan(1);
  expect(Math.abs(consentGeometry.h-24)).toBeLessThan(1);
  expect(Math.abs(consentGeometry.gap-12)).toBeLessThan(1);
  expect(Math.abs(consentGeometry.remaining)).toBeLessThan(1);

  await expect(team.locator('h3 a, a img')).toHaveCount(0);
  const profileLinks=team.locator('.contact-team-person-bio > p + a.contact-team-profile-link');
  await expect(profileLinks).toHaveCount(2);
  const label={'/contact/':'View profile','/hu/kapcsolat/':'Profil megtekintése','/de-at/kontakt/':'Profil ansehen'}[route];
  for(const [index,href] of [viko,norbert].entries()){const link=profileLinks.nth(index); await expect(link).toBeVisible(); await expect(link).toHaveAttribute('href',href); await expect(link).toHaveText(label); await expect(link).toHaveAccessibleName(`${label}: ${await team.locator('h3').nth(index).textContent()}`); await expect(link).toHaveCSS('color','rgb(224, 232, 242)'); await link.focus();await expect(link).toBeFocused(); expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);}
  await expect(team.locator('img').nth(0)).toHaveAttribute('src','/assets/img/team/speier-viko-profile-480.webp');
  await expect(team.locator('img').nth(1)).toHaveAttribute('src','/assets/img/curated/official-wikimedia-portrait-420.webp');
  await expect(team.locator('#contact-viko-photo-credit')).toContainText('BANHALMI Photography');
  await expect(team.locator('#contact-norbert-photo-credit a[rel="license"]')).toHaveAttribute('href','https://creativecommons.org/licenses/by-sa/4.0/');
  await expect(team.locator('#contact-norbert-photo-credit a').first()).toHaveAttribute('href','https://commons.wikimedia.org/wiki/File:Norbert-Banhalmi-self-portrait.jpg');
  for(const image of await team.locator('img').all()){
    await image.scrollIntoViewIfNeeded();
    const result=await image.evaluate(async el=>{await el.decode();const r=el.getBoundingClientRect(),parent=el.closest('.contact-team-person-layout').getBoundingClientRect(),bio=el.closest('.contact-team-person-layout').querySelector('.contact-team-person-bio').getBoundingClientRect();return {w:r.width,h:r.height,nw:el.naturalWidth,nh:el.naturalHeight,fit:getComputedStyle(el).objectFit,radius:getComputedStyle(el).borderRadius,centerOffset:Math.abs(r.left+r.width/2-parent.left-parent.width/2),gap:bio.top-r.bottom};});
    expect(result.nw).toBeGreaterThan(0);expect(result.nh).toBeGreaterThan(0);
    expect(result.fit).toBe('cover');expect(result.radius).toBe('50%');expect(Math.abs(result.h-result.w)).toBeLessThan(1);expect(result.w).toBeGreaterThanOrEqual(171);expect(result.centerOffset).toBeLessThan(1);expect(result.gap).toBeGreaterThanOrEqual(17);
  }
  const wko=page.locator('.site-footer .footer-wko-profile img');
  await wko.scrollIntoViewIfNeeded();
  await expect(wko).toHaveAttribute('src','/assets/img/partners/wko-wien.png');
  const wkoStyle=await wko.evaluate(async img=>{await img.decode();return {w:img.naturalWidth,h:img.naturalHeight,filter:getComputedStyle(img).filter,bg:getComputedStyle(img).backgroundColor,parentBg:getComputedStyle(img.parentElement).backgroundColor};});
  expect(wkoStyle.w).toBe(236);expect(wkoStyle.h).toBe(76);
  expect(wkoStyle.filter).toBe('brightness(0) invert(1)');
  expect(wkoStyle.bg).toBe('rgba(0, 0, 0, 0)');expect(wkoStyle.parentBg).toBe('rgba(0, 0, 0, 0)');
  await expect(locations).toHaveJSProperty('open',true);
  await expect(locations.locator('.map-card-link')).toHaveCount(3);
  await page.evaluate(()=>document.fonts.ready);
  const geom=await layout.evaluate(grid=>{const rect=e=>{const {x,y,width,height,bottom,right}=e.getBoundingClientRect();return {x,y,width,height,bottom,right};};return {form:rect(grid.querySelector('.contact-form-panel')),aside:rect(grid.querySelector('.contact-sidebar')),section:rect(grid.querySelector('.contact-locations')),cards:[...grid.querySelectorAll('.location-card-linkable')].map(rect),overflow:document.documentElement.scrollWidth>innerWidth};});
  expect(geom.overflow).toBe(false);
  expect(geom.section.y).toBeGreaterThanOrEqual(Math.max(geom.form.bottom,geom.aside.bottom));
  expect(Math.abs(geom.section.x-geom.form.x)).toBeLessThan(1);
  expect(Math.abs(geom.section.right-Math.max(geom.form.right,geom.aside.right))).toBeLessThan(1);
  const spread=a=>Math.max(...a)-Math.min(...a);
  if(width>=960){for(const k of ['y','width','height'])expect(spread(geom.cards.map(r=>r[k]))).toBeLessThan(1);}
  else{expect(spread(geom.cards.map(r=>r.x))).toBeLessThan(1);expect(geom.cards[1].y).toBeGreaterThanOrEqual(geom.cards[0].bottom);expect(geom.cards[2].y).toBeGreaterThanOrEqual(geom.cards[1].bottom);}
  for(const link of await locations.locator('.map-card-link').all())expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
 });
}

for (const [route,role,locale,linkedin,channels] of [
 ['/speier-viko/','viko','en','https://www.linkedin.com/in/vikospeier/',['mailto:viko@banhalmi.at','tel:+36304788850','tel:+4367761655592']],
 ['/hu/speier-viko/','viko','hu','https://www.linkedin.com/in/vikospeier/',['mailto:viko@banhalmi.at','tel:+36304788850','tel:+4367761655592']],
 ['/de-at/speier-viko/','viko','de','https://www.linkedin.com/in/vikospeier/',['mailto:viko@banhalmi.at','tel:+36304788850','tel:+4367761655592']],
 ['/about/','norbert','en','https://www.linkedin.com/in/norbertbanhalmi/',['mailto:hello@norbertbanhalmi.com','tel:+36704698397','tel:+4367761655592']],
 ['/hu/eletmu/','norbert','hu','https://www.linkedin.com/in/norbertbanhalmi/',['mailto:hello@norbertbanhalmi.com','tel:+36704698397','tel:+4367761655592']],
 ['/de-at/werk/','norbert','de','https://www.linkedin.com/in/norbertbanhalmi/',['mailto:hello@norbertbanhalmi.com','tel:+36704698397','tel:+4367761655592']]
]) for (const width of [320,390,820,960,1440,1920]) {
 test(`${route} ${width}: paired profile portrait rail and labelled contact disclosure`,async({page})=>{
  await page.setViewportSize({width,height:900});await page.goto(route,{waitUntil:'domcontentloaded'});
  const hero=page.locator(`[data-profile-portrait="${role}"]`),rail=hero.locator('.profile-portrait-rail'),figure=rail.locator('figure'),image=figure.locator('img'),social=rail.locator('a');
  await expect(social).toHaveCount(1);await expect(social).toHaveAttribute('href',linkedin);await expect(social).toHaveText({en:'LinkedIn profile',hu:'LinkedIn-profil',de:'LinkedIn-Profil'}[locale]);await expect(rail.locator('figure+ a.profile-portrait-social')).toHaveCount(1);await expect(hero.locator('.viko-profile-hero-actions')).toHaveCount(0);
  const geometry=await figure.evaluate(async el=>{const im=el.querySelector('img');await im.decode();const f=el.getBoundingClientRect(),r=im.getBoundingClientRect(),a=el.nextElementSibling.getBoundingClientRect();return {width:f.width,height:f.height,iw:r.width,ih:r.height,nw:im.naturalWidth,nh:im.naturalHeight,shape:getComputedStyle(el).borderRadius,crop:getComputedStyle(im).objectFit,src:im.currentSrc,delta:a.top-f.bottom,linkHeight:a.height,scroll:document.documentElement.scrollWidth-document.documentElement.clientWidth};});
  expect(Math.abs(geometry.width-geometry.iw)).toBeLessThan(3);expect(Math.abs(geometry.height-geometry.ih)).toBeLessThan(3);expect(Math.abs(geometry.iw/geometry.ih-1)).toBeLessThan(.015);expect(geometry.shape).toBe("50%");expect(geometry.crop).toBe("cover");expect(geometry.nw).toBeGreaterThan(0);expect(geometry.nh).toBeGreaterThan(0);expect(geometry.src).toMatch(role==="norbert"?/official-wikimedia-portrait/:/speier-viko-profile/);expect(geometry.delta).toBeGreaterThanOrEqual(10);expect(geometry.linkHeight).toBeGreaterThanOrEqual(44);expect(geometry.scroll).toBeLessThanOrEqual(1);
  expect(await figure.evaluate(el=>getComputedStyle(el,"::after").content)).toBe("none");
  await expect(social).toHaveCSS("color","rgb(243, 217, 161)");
  const panel=page.locator('.profile-contact-panel');const fields=panel.locator('.profile-contact-field');await expect(panel).toHaveCount(1);await expect(fields).toHaveCount(3);await expect(panel.locator('.profile-contact-social')).toHaveAttribute('href',linkedin);
  const labels={en:['Email','Budapest studio','Vienna office'],hu:['E-mail','Budapesti stúdió','Bécsi központ'],de:['E-Mail','Studio Budapest','Zentrale Wien']}[locale];
  for(let i=0;i<3;i++){const field=fields.nth(i);await expect(field.locator(':scope > span')).toHaveText(labels[i]);await expect(field.locator('button')).toBeVisible();await expect(field.locator('a')).toHaveCount(0);expect(await field.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1);expect((await field.locator('button').boundingBox()).height).toBeGreaterThanOrEqual(44);}
  for(let i=0;i<3;i++){const field=fields.nth(i);await field.locator('button').press('Enter');await expect(field.locator(':scope > span')).toHaveText(labels[i]);await expect(field.locator('a')).toHaveAttribute('href',channels[i]);await expect(field.locator('a')).toBeFocused();await expect(panel.locator('button[data-contact-reveal]')).toHaveCount(2-i);}
  if(role==='norbert')await expect(page.locator('#wikimedia-self-portrait-credit a[rel="license"]')).toHaveAttribute('href','https://creativecommons.org/licenses/by-sa/4.0/');
 });
}
