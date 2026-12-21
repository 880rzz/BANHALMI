import { test, expect } from '@playwright/test';

const localized = [
  { path: '/', name: 'Close menu', news: 'News' },
  { path: '/hu/', name: 'Menü bezárása', news: 'Hírek' },
  { path: '/de-at/', name: 'Menü schließen', news: 'Aktuelles' },
];
const viewports = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1440, height: 900 },
];

for (const {path,name,news} of localized) {
  for (const viewport of viewports) {
    test(`modal menu contains keyboard and restores trigger: ${path} at ${viewport.width}x${viewport.height}`, async ({page}) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const trigger = page.locator('.site-header .menu-btn');
      await expect(trigger).toHaveAttribute('aria-controls', 'bn-mega-menu');
      const drawer = page.locator('#bn-mega-menu');
      const dialog = drawer.getByRole('dialog');
      const firstSummary = drawer.locator('.bn-mega-group > summary').first();
      const lastClose = dialog.getByRole('button', { name, exact: true });
      const about = drawer.locator('details[data-menu-group="about"]');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAttribute('aria-modal','true');
      await expect(trigger).toHaveAttribute('aria-expanded','true');
      await expect(firstSummary).toBeFocused();
      await expect(page.locator('main')).toHaveAttribute('inert','');
      await expect(about).toHaveJSProperty('open',false);
      await expect(drawer.getByRole('link',{name: news, exact:true})).toHaveCount(0);

      await page.keyboard.press('Shift+Tab');
      await expect(lastClose).toBeFocused();
      await expect(lastClose).toBeInViewport();
      await page.keyboard.press('Tab');
      await expect(firstSummary).toBeFocused();

      const summary=about.locator('summary');
      await summary.focus();
      await page.keyboard.press('Enter');
      await expect(about).toHaveJSProperty('open',true);
      await expect(drawer.getByRole('link',{name: news, exact:true})).toHaveAttribute('href','https://www.linkedin.com/company/banhalmi');
      await page.keyboard.press('Tab');
      await expect(about.locator('a.bn-mega-link').first()).toBeFocused();

      const backgroundBrand=page.locator('.site-header .brand');
      await backgroundBrand.evaluate(el=>el.focus());
      await expect(firstSummary).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveAttribute('aria-expanded','false');
      await expect(drawer).toBeHidden();
      await expect(page.locator('main')).not.toHaveAttribute('inert','');

      // Pointer opening holds the dialog without auto-selecting a link.
      await trigger.click();
      await expect(dialog).toBeFocused();
      await expect(firstSummary).not.toBeFocused();
      await page.keyboard.press('Tab');
      await expect(firstSummary).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(lastClose).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(drawer).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(page.locator('main')).not.toHaveAttribute('inert','');
    });
  }
}

for(const {path} of localized)for(const viewport of [{width:390,height:844},{width:1024,height:650},{width:1440,height:900}]){
  test(`open subnavigation separates its links without desktop scrolling: ${path} at ${viewport.width}px`,async({page})=>{
    await page.setViewportSize(viewport);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto(path,{waitUntil:'domcontentloaded'});
    await page.locator('.site-header .menu-btn').click();
    const menu=page.locator('#bn-mega-menu');
    const groups=menu.locator('.bn-mega-group');
    await expect(groups.filter({has:page.locator('summary')})).not.toHaveCount(0);
    await expect(menu.locator('.bn-mega-group[open]')).toHaveCount(0);
    const group=menu.locator('.bn-mega-group[data-menu-group="services"]');
    await group.locator('summary').click();
    await expect(menu.locator('.bn-mega-group[open]')).toHaveCount(1);
    const list=group.locator('.bn-mega-submenu');
    const geometry=await list.evaluate(el=>{
      const items=[...el.querySelectorAll(':scope > li')].map(e=>e.getBoundingClientRect());
      const a=el.closest('#bn-mega-menu');
      return {space:items.slice(1).map((r,i)=>r.top-items[i].bottom),gap:getComputedStyle(el).rowGap,sizes:[a.clientHeight,a.scrollHeight]};
    });
    const requested=viewport.width<960?9:viewport.height<740?4:8;
    expect(geometry.gap).toBe(requested+'px');
    expect(geometry.space.length).toBeGreaterThan(0);
    expect(geometry.space.every(gap=>Math.abs(gap-requested)<.5)).toBe(true);
    if(viewport.width>=960)expect(geometry.sizes[1]).toBeLessThanOrEqual(geometry.sizes[0]+1);
  });
}
