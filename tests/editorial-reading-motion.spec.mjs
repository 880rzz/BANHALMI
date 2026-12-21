import { test, expect } from '@playwright/test';

const home = ['/', '/hu/', '/de-at/'];

for (const path of home) {
  test(`editorial continuity and footer read cleanly on ${path}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.route('**/*', route =>
      new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
    for (const width of [390, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path, { waitUntil: 'load' });
      await page.keyboard.press('Escape');
      const continuity = page.locator('#professional-continuity');
      const body = continuity.locator('.structural-prose');
      await expect(body.locator(':scope > p')).toHaveCount(6);
      expect(await body.locator('strong[data-editorial-emphasis]').count()).toBeGreaterThan(1);
      const probe = await body.evaluate(el => {
        const paragraphs = [...el.querySelectorAll(':scope > p')];
        const footer = document.querySelector('.site-footer');
        const clip = footer.querySelector(':scope > .bn-diagonal-motion-clip');
        const ink = clip?.firstElementChild;
        return {
          gaps: paragraphs.slice(1).map((p, i) => p.getBoundingClientRect().top - paragraphs[i].getBoundingClientRect().bottom),
          horizontal: document.documentElement.scrollWidth - innerWidth,
          opacity: getComputedStyle(el).opacity,
          footer: getComputedStyle(footer).backgroundImage,
          footerInk: ink && getComputedStyle(clip).display !== 'none' ? getComputedStyle(ink).backgroundImage : ''
        };
      });
      expect(probe.gaps.every(gap => gap >= 10)).toBe(true);
      expect(probe.horizontal).toBeLessThanOrEqual(1);
      expect(probe.opacity).toBe('1');
      expect(probe.footer).toContain('linear-gradient(126deg');
      expect(probe.footerInk || probe.footer).toMatch(/diagonal\/blue-index\.svg/);
      await continuity.scrollIntoViewIfNeeded();
      await expect(body).toHaveClass(/editorial-entered/);
      const details = page.locator('footer.site-footer details.footer-accordion').first();
      await expect.poll(() => details.evaluate(el => el.open)).toBe(width >= 721);
      if (width < 721) {
        const summary = details.locator('summary');
        expect(await summary.evaluate(el => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
        await summary.focus();
        await summary.press('Enter');
        await expect.poll(() => details.evaluate(el => el.open)).toBe(true);
      }
    }
  });
}

test('reduced motion leaves all editorial text visible without adding animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const node = page.locator('#professional-continuity .structural-prose');
  await node.scrollIntoViewIfNeeded();
  await expect(node).toBeVisible();
  expect(await node.evaluate(e => getComputedStyle(e).animationName)).toBe('none');
  await expect(node).not.toHaveClass(/editorial-entered/);
});

test('with JavaScript off the text, original links and static footer remain available', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL, viewport: { width: 390, height: 850 } });
  try {
    await page.goto('/');
    await expect(page.locator('#professional-continuity .structural-prose')).toBeVisible();
    await expect(page.locator('#professional-continuity a[href*="vipach.at"]')).toBeVisible();
    await expect(page.locator('footer.site-footer')).toBeVisible();
  } finally { await page.close(); }
});
