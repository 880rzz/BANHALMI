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
      const firstLink = drawer.locator('a.bn-mega-link').first();
      const lastClose = dialog.getByRole('button', { name, exact: true });
      const journal = drawer.locator('details.bn-mega-journal');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAttribute('aria-modal','true');
      await expect(trigger).toHaveAttribute('aria-expanded','true');
      await expect(firstLink).toBeFocused();
      await expect(page.locator('main')).toHaveAttribute('inert','');
      await expect(drawer.getByRole('link',{name: news, exact:true})).toHaveAttribute('href','https://www.linkedin.com/company/banhalmi');

      await page.keyboard.press('Shift+Tab');
      await expect(lastClose).toBeFocused();
      await expect(lastClose).toBeInViewport();
      await page.keyboard.press('Tab');
      await expect(firstLink).toBeFocused();

      const summary=journal.locator('summary');
      await summary.focus();
      await page.keyboard.press('Enter');
      await expect(journal).toHaveAttribute('open','');
      await page.keyboard.press('Tab');
      await expect(journal.locator('a.bn-mega-link').first()).toBeFocused();

      const backgroundBrand=page.locator('.site-header .brand');
      await backgroundBrand.evaluate(el=>el.focus());
      await expect(firstLink).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveAttribute('aria-expanded','false');
      await expect(drawer).toBeHidden();
      await expect(page.locator('main')).not.toHaveAttribute('inert','');

      // Pointer opening holds the dialog without auto-selecting a link.
      await trigger.click();
      await expect(dialog).toBeFocused();
      await expect(firstLink).not.toBeFocused();
      await page.keyboard.press('Tab');
      await expect(firstLink).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(lastClose).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(drawer).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(page.locator('main')).not.toHaveAttribute('inert','');
    });
  }
}
