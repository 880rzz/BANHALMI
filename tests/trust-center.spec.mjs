import { test, expect } from '@playwright/test';

const trustPages = ['/trust/', '/hu/bizalom/', '/de-at/vertrauen/'];
for (const route of trustPages) {
  test(`Trust Center is contained and responsive on ${route}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(route);
    await expect(page.locator('h1')).toBeVisible();
    const desktop = await page.locator('.trust-grid').evaluate((el) => ({
      display: getComputedStyle(el).display,
      columns: getComputedStyle(el).gridTemplateColumns.split(' ').length,
      width: el.getBoundingClientRect().width,
      viewport: innerWidth
    }));
    expect(desktop.display).toBe('grid');
    expect(desktop.columns).toBe(3);
    expect(desktop.width).toBeLessThan(desktop.viewport);
    await page.setViewportSize({ width: 375, height: 812 });
    const mobile = await page.locator('.trust-grid').evaluate((el) => ({
      columns: getComputedStyle(el).gridTemplateColumns.split(' ').length,
      right: el.getBoundingClientRect().right,
      viewport: innerWidth
    }));
    expect(mobile.columns).toBe(1);
    expect(mobile.right).toBeLessThanOrEqual(mobile.viewport);
  });
}

// English slug under locale prefixes must not 404; canonical localized Trust routes stay unique.
test('legacy /hu/trust/ and /de-at/trust/ redirect to localized Trust Center', async ({ page }) => {
  await page.goto('/hu/trust/');
  await expect(page).toHaveURL(/\/hu\/bizalom\/?$/);
  await expect(page.locator('h1')).toBeVisible();
  await page.goto('/de-at/trust/');
  await expect(page).toHaveURL(/\/de-at\/vertrauen\/?$/);
  await expect(page.locator('h1')).toBeVisible();
});

// English /quote/ is a common typed alias; canonical quote route is /requestaquote/.
test('legacy /quote/ redirects to requestaquote', async ({ page }) => {
  await page.goto('/quote/');
  await expect(page).toHaveURL(/\/requestaquote\/?$/);
  await expect(page.locator('h1')).toBeVisible();
});

const legacyPages = ['/portrait/','/event-photography/','/privacy-policy/','/terms-conditions/','/requestaquote/','/faq/','/lifestyle/','/hu/portre/','/hu/brand/','/hu/rendezvenyfotozas/','/hu/adatvedelem/','/hu/aszf/','/hu/ajanlatkeres/','/hu/gyik/','/de-at/portrait/','/de-at/brand/','/de-at/eventfotografie/','/de-at/datenschutz/','/de-at/agb/','/de-at/anfrage/','/de-at/faq/'];
test('legacy container and card-grid markup uses the shared constrained grid', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const route of legacyPages) {
    await page.goto(route);
    const grids = page.locator('.card-grid');
    if (await grids.count()) {
      const result = await grids.first().evaluate((el) => ({ display: getComputedStyle(el).display, width: el.getBoundingClientRect().width, viewport: innerWidth }));
      expect(result.display, route).toBe('grid');
      expect(result.width, route).toBeLessThan(result.viewport);
    }
    const containers = page.locator('.container');
    if (await containers.count()) {
      const result = await containers.first().evaluate((el) => ({ width: el.getBoundingClientRect().width, viewport: innerWidth }));
      expect(result.width, route).toBeLessThan(result.viewport);
    }
  }
});

const navigationRoutes = ['/', '/hu/', '/de-at/'];
for (const route of navigationRoutes) {
  for (const viewport of [{width:1024,height:650},{width:1180,height:700},{width:1440,height:768}]) {
    test(`wide menu starts with six localized chapters, all folded and within view: ${route} ${viewport.width}×${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(route);
      const button = page.locator('.menu-btn');
      const consent = page.locator('.cookie.show');
      await expect(consent).toBeVisible();
      await button.click();
      await expect(consent).toBeHidden();
      const menu = page.locator('#bn-mega-menu');
      await expect(menu.getByRole('dialog')).toBeFocused();
      await expect(button).toHaveAttribute('aria-expanded', 'true');
      await expect(menu.locator('details[open]')).toHaveCount(0);
      await expect(menu.locator('.bn-mega-item > a:visible')).toHaveCount(0);
      await expect(menu.locator('.bn-mega-desc:visible')).toHaveCount(0);
      await expect(menu.locator('a[data-menu-contact-role="phone"]')).toHaveAttribute('href', /^tel:\+43/);
      const fits = await menu.evaluate(el => {
        const rect=el.getBoundingClientRect(), header=document.querySelector('.site-header').getBoundingClientRect();
        const tracks=getComputedStyle(el.querySelector('.bn-mega-stack')).gridTemplateColumns.split(' ');
        const controls=[...el.querySelectorAll('summary')];
        return controls.length===6 && tracks.length===4 && Math.abs(rect.top-header.bottom)<=2 &&
          controls[0].getBoundingClientRect().top-header.bottom>=50 &&
          el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1 &&
          controls.every(control=>{
            const r=control.getBoundingClientRect();
            return r.width>=44&&r.height>=44&&r.top>=rect.top&&r.bottom<=rect.bottom&&r.left>=rect.left&&r.right<=rect.right;
          });
      });
      expect(fits).toBe(true);
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();
      await expect(consent).toBeVisible();
      await expect(button).toBeFocused();
    });
  }

  test(`wide and narrow keyboards traverse the same localized links: ${route}`, async ({ page }) => {
    await page.setViewportSize({width:1024,height:340});
    await page.goto(route);
    const button=page.locator('.menu-btn');
    const menu=page.locator('#bn-mega-menu');
    const first=menu.locator('summary').first();
    const firstLink=menu.locator('.bn-mega-item > a').first();
    const close=menu.getByRole('button');
    const phone=menu.locator('a[data-menu-contact-role="phone"]');
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(first).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(firstLink).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(close).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    const contact=menu.locator('[data-menu-group="contact"] > summary');
    await expect(contact).toBeFocused();
    await page.keyboard.press('Space');
    await expect(menu.locator('details[open]')).toHaveCount(2);
    for(let i=0;i<4;i++)await page.keyboard.press('Tab');
    await expect(phone).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(phone).toBeFocused();
    await expect(phone).toBeInViewport();
    expect(await menu.evaluate(el=>el.scrollHeight>el.clientHeight&&el.scrollTop>0)).toBe(true);

    await page.setViewportSize({width:375,height:812});
    await expect(menu.locator('details[open]')).toHaveCount(1);
    await expect(phone).toBeFocused();
    await page.setViewportSize({width:1024,height:768});
    await expect(menu.locator('details[open]')).toHaveCount(1);
    await expect(phone).toBeFocused();
    await page.setViewportSize({width:375,height:812});
    await expect(phone).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
    await expect(menu).toBeHidden();
    await button.click();
    await expect(menu.locator('details[open]')).toHaveCount(0);
    const mobileColumns=await menu.locator('.bn-mega-stack').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(mobileColumns).toBe(1);
    await first.press('Enter');
    await expect(firstLink).toBeVisible();
    await menu.locator('[data-menu-group="prices"] > summary').press('Enter');
    await expect(menu.locator('details[open]')).toHaveCount(1);
    await expect(firstLink).toBeHidden();
    await close.focus();
    await close.press('Enter');
    await expect(menu).toBeHidden();
    await expect(button).toBeFocused();
  });
}

for(const [home,founder,leader,contactLabel] of [
 ['/','/about/','/speier-viko/','Contact & leadership'],
 ['/hu/','/hu/eletmu/','/hu/speier-viko/','Kapcsolat és vezetőség'],
 ['/de-at/','/de-at/werk/','/de-at/speier-viko/','Kontakt & Leitung']
])for(const viewport of [{width:320,height:780},{width:390,height:844},{width:844,height:390},{width:1024,height:650},{width:1440,height:900},{width:1920,height:1080}]){
 test(home+' '+viewport.width+': leadership navigation',async({page})=>{
  await page.setViewportSize(viewport);await page.emulateMedia({reducedMotion:'reduce'});await page.goto(home,{waitUntil:'domcontentloaded'});
  const trigger=page.locator('.site-header .menu-btn'),menu=page.locator('#bn-mega-menu');
  await expect(trigger).toHaveAttribute('aria-controls','bn-mega-menu');await trigger.press('Enter');
  const about=menu.locator('[data-menu-group="about"]'),contact=menu.locator('[data-menu-group="contact"]');
  await expect(contact.locator('summary')).toHaveText(contactLabel);
  await expect(menu.locator('.bn-mega-group')).toHaveCount(6);
  const services=menu.locator('[data-menu-group="services"]');
  await services.locator('summary').press('Enter');
  const serviceRows=services.locator('.bn-mega-item');
  await expect(serviceRows).toHaveCount(3);
  const localized={
   '/':[['/portrait/',/CV photos.*headshots.*personal social-media portraits.*magazine-level executive portraits.*job seekers.*private clients.*professionals.*leaders/],['/lifestyle/',/companies.*entrepreneurs.*artists.*performers.*models.*athletes/],['/event-photography/',/Corporate.*cultural.*sporting.*political.*charity.*conferences.*galas/]],
   '/hu/':[['/hu/portre/',/CV- és headshot.*személyes közösségimédia-portré.*magazinszintű executive portré.*magánszemélyeknek.*álláskeresőknek.*szakembereknek.*vezetőknek/],['/hu/brand/',/cégeknek.*vállalkozóknak.*művészeknek.*előadóknak.*modelleknek.*sportolóknak/],['/hu/rendezvenyfotozas/',/Üzleti.*kulturális.*sport-.*politikai.*jótékonysági.*konferenciák.*gálák/]],
   '/de-at/':[['/de-at/portrait/',/Bewerbungsfotos.*Headshots.*private Social-Media-Porträts.*Magazinniveau.*Privatpersonen.*Jobsuchende.*Fach- und Führungskräfte/],['/de-at/brand/',/Firmen.*Selbstständige.*Kunstschaffende.*Models.*Sportler/],['/de-at/eventfotografie/',/Firmen-.*Kultur-.*Sport-.*Politik-.*Benefizveranstaltungen.*Konferenzen.*Galas/]]
  }[home];
  for(let i=0;i<localized.length;i++){
   const row=serviceRows.nth(i),link=row.locator('a'),desc=row.locator('.bn-mega-desc');
   await expect(link).toHaveAttribute('href',localized[i][0]);
   await expect(desc).toHaveText(localized[i][1]);
   await expect(link).toHaveAttribute('aria-describedby',await desc.getAttribute('id'));
  }
  const serviceSize=await menu.evaluate(el=>({horizontal:el.scrollWidth-el.clientWidth,vertical:el.scrollHeight-el.clientHeight}));
  expect(serviceSize.horizontal).toBeLessThanOrEqual(1);if(viewport.width>=960)expect(serviceSize.vertical).toBeLessThanOrEqual(1);
  await services.locator('summary').press('Enter');
  await about.locator('summary').press('Enter');
  const links=about.locator('a.bn-mega-link');await expect(links).toHaveCount(4);
  await expect(links.nth(0)).toHaveAttribute('href',founder);await expect(links.nth(1)).toHaveAttribute('href',leader);
  await page.keyboard.press('Tab');await expect(links.nth(0)).toBeFocused();
  await page.keyboard.press('Tab');await expect(links.nth(1)).toBeFocused();
  const dimensions=await menu.evaluate(el=>({horizontal:el.scrollWidth-el.clientWidth,vertical:el.scrollHeight-el.clientHeight}));
  expect(dimensions.horizontal).toBeLessThanOrEqual(1);if(viewport.width>=960)expect(dimensions.vertical).toBeLessThanOrEqual(1);
  await page.keyboard.press('Escape');await expect(trigger).toBeFocused();await expect(menu).toBeHidden();
  for(const path of [founder,leader]){
   const response=await page.goto(path,{waitUntil:'domcontentloaded'});expect(response?.status()).toBe(200);
   await trigger.press('Enter');await about.locator('summary').press('Enter');
   await expect(about.locator('a[aria-current="page"]')).toHaveAttribute('href',path);await page.keyboard.press('Escape');
  }
 });
}

for(const route of ['/','/hu/','/de-at/'])for(const width of [320,390,768,960,1024,1440,1920]){
 test(`${route} ${width}px: each open menu group keeps description below the link hit area`,async({page})=>{
  await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});await page.goto(route,{waitUntil:'domcontentloaded'});
  const menu=page.locator('#bn-mega-menu'),trigger=page.locator('.site-header .menu-btn');await trigger.press('Enter');
  for(const name of ['services','prices','work','journal','about','contact']){
   const group=menu.locator(`[data-menu-group="${name}"]`),label=group.locator('summary');await label.press('Enter');await expect(menu.locator('details[open]')).toHaveCount(1);
   const results=await group.evaluate(el=>[...el.querySelectorAll('.bn-mega-item > a')].map(a=>{const desc=document.getElementById(a.getAttribute('aria-describedby')),r=a.getBoundingClientRect(),d=desc.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(desc);return {width:r.width,height:r.height,boxGap:d.top-r.bottom,glyphGap:Math.min(...[...range.getClientRects()].filter(x=>x.width&&x.height).map(x=>x.top-r.bottom)),overflow:desc.scrollWidth-desc.clientWidth};}));
   expect(results.length).toBeGreaterThan(0);for(const r of results){expect(r.width).toBeGreaterThanOrEqual(43.5);expect(r.height).toBeGreaterThanOrEqual(43.5);expect(r.boxGap).toBeGreaterThanOrEqual(-.5);expect(r.glyphGap).toBeGreaterThanOrEqual(-.5);expect(r.overflow).toBeLessThanOrEqual(1);}
   const dims=await menu.evaluate(el=>({horizontal:el.scrollWidth-el.clientWidth,vertical:el.scrollHeight-el.clientHeight}));expect(dims.horizontal).toBeLessThanOrEqual(1);if(width>=960)expect(dims.vertical).toBeLessThanOrEqual(1);await label.press('Enter');
  }
  await page.keyboard.press('Escape');await expect(trigger).toBeFocused();
 });
}
