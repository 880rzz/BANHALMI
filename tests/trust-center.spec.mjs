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
