import { test, expect } from '@playwright/test';
import { mockTurnstile, mockFormPost } from './helpers/turnstile.mjs';

test.beforeEach(async ({ page }) => { await mockTurnstile(page); });


async function openDetailedCalculator(page) {
  const summary = page.locator('#quote-calculator > summary');
  if (await summary.count() && !(await page.locator('#quote-calculator').evaluate((node) => node.open))) {
    await summary.click();
  }
}

const routes = ['/requestaquote/', '/hu/ajanlatkeres/', '/de-at/anfrage/'];

for (const path of routes) {
  test(`hardens quote dates, status, PDF placement and zero starting price on ${path}`, async ({ page }) => {
    await page.goto(path);
    await openDetailedCalculator(page);
    const form = page.locator('[data-smart-quote]');
    await expect(form).toHaveCount(1);
    await expect(page.locator('[data-pricing-ready="true"]')).toHaveCount(1, { timeout: 10000 });
    await expect(form.locator('input[type="radio"][name="category"]:checked')).toHaveCount(0);
    await expect(form.locator('input[type="radio"][value="headshotcv"]')).not.toBeChecked();
    await expect(form.locator('[name="estimate_gross"]')).toHaveValue('0');
    await expect(form.locator('[name="estimate_net"]')).toHaveValue('0');
    await expect(form.locator('[name="estimate_vat"]')).toHaveValue('0');
    await expect(form.locator('[data-form-note]')).toHaveAttribute('role', 'status');
    await expect(form.locator('[data-form-note]')).toHaveAttribute('aria-live', 'polite');
    const today = await page.evaluate(() => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    });
    const min = await form.locator('input[type="date"]').first().getAttribute('min');
    expect(min).not.toBe(today);
    expect(min).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await expect(form.locator('[name="submission_key"]')).not.toHaveValue('');
    const submitBox = await form.locator('.quote-submit-actions').boundingBox();
    const pdfBox = await form.locator('.quote-submit-pdf-actions').boundingBox();
    expect(submitBox).not.toBeNull();
    expect(pdfBox).not.toBeNull();
    expect(pdfBox.y).toBeGreaterThanOrEqual(submitBox.y + submitBox.height - 1);
  });
}

for (const path of routes) {
  test(`direct portrait package computes from a fresh mobile quote on ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    await openDetailedCalculator(page);
    const form = page.locator('[data-smart-quote]');
    const root = page.locator('[data-quote-root]');
    await expect(form).toHaveAttribute('data-pricing-ready', 'true');
    await expect(form.locator('[name="category"]:checked')).toHaveCount(0);
    await expect(root.locator('[data-estimate-gross] [data-currency="EUR"]')).toHaveText(/^\D*0[.,]00\D*$/);
    await expect(form.locator('[data-quote-before-send-amount] [data-currency="EUR"]')).toHaveText(/^\D*0[.,]00\D*$/);
    await expect(form.locator('[data-quote-choice-prompt]')).toBeVisible();
    if (path.startsWith('/hu/')) {
      await expect(root.locator('[data-estimate-gross] [data-currency="HUF"]')).toHaveText(/^0\s*Ft$/);
    }
    await form.locator('[name="email"]').fill('initial@example.invalid');
    await expect(root.locator('[data-estimate-gross] [data-currency="EUR"]')).toHaveText(/^\D*0[.,]00\D*$/);
    await expect(form.locator('[data-event-details]')).toBeHidden();
    await form.locator('#individual_mode-headshotcv').click();
    await expect(form.locator('[name="category"][value="individual"]')).toBeChecked();
    for (const [part, value] of [['gross', '120'], ['net', '100'], ['vat', '20']]) {
      await expect(form.locator(`[name="estimate_${part}"]`)).toHaveValue(value);
      await expect(root.locator(`[data-estimate-${part}] [data-currency="EUR"]`)).toContainText(value);
    }
    await expect(form.locator('[data-event-details]')).toBeHidden();
    await form.locator('[name="category"][value="event"]:not([data-private-event])').check();
    await expect(form.locator('[data-event-details]')).toBeVisible();
  });
}

test('explicit tap on the already selected 30-minute portrait activates its category', async ({ page }) => {
  await page.goto('/requestaquote/');
  await openDetailedCalculator(page);
  const form = page.locator('[data-smart-quote]');
  await expect(form).toHaveAttribute('data-pricing-ready', 'true');
  await expect(form.locator('[name="category"]:checked')).toHaveCount(0);
  await expect(form.locator('[name="individual_mode"][value="quick30"]')).toBeChecked();
  await form.locator('#individual_mode-quick30').click();
  await expect(form.locator('[name="category"][value="individual"]')).toBeChecked();
  await expect(form.locator('[name="estimate_gross"]')).toHaveValue('220');
});

test('a saved explicit portrait without a category restores with a total', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem(
    'banhalmi_quote_draft_v1:en', JSON.stringify({ category: [], individual_mode: ['headshotcv'] })
  ));
  await page.goto('/requestaquote/');
  await openDetailedCalculator(page);
  const form = page.locator('[data-smart-quote]');
  await expect(form.locator('[name="category"][value="individual"]')).toBeChecked();
  await expect(form.locator('[name="estimate_gross"]')).toHaveValue('120');
});

test('quote amount grows only after a package is selected', async ({ page }) => {
  await page.goto('/requestaquote/');
    await openDetailedCalculator(page);
  const form = page.locator('[data-smart-quote]');
  await expect(page.locator('[data-pricing-ready="true"]')).toHaveCount(1, { timeout: 10000 });
  await expect(form.locator('[name="estimate_gross"]')).toHaveValue('0');
  await form.locator('input[type="radio"][value="individual"]').check();
  await form.locator('input[type="radio"][value="headshotcv"]').check();
  await expect(form.locator('[name="estimate_gross"]')).toHaveValue('120');
});

test('preserves entered quote data when delivery is not explicitly verified', async ({ page }) => {
  await page.goto('/requestaquote/');
    await openDetailedCalculator(page);
  const form = page.locator('[data-smart-quote]');
  await expect(page.locator('[data-pricing-ready="true"]')).toHaveCount(1, { timeout: 10000 });
  await form.locator('input[type="radio"][value="individual"]').check();
  await form.locator('input[type="radio"][value="headshotcv"]').check();
  await form.locator('[name="name"]').fill('Preserved Client');
  await form.locator('[name="email"]').fill('client@example.com');
  await form.locator('[name="customer_type"]').selectOption('private');
  await form.locator('[name="billing_country"]').selectOption('AT');
  await form.locator('[name="message"]').fill('Keep this content until delivery is verified.');
  await form.locator('[name="date_coordination_requested"]').check();
  await form.locator('[name="privacy_acknowledged"]').check();
  await mockFormPost(page, route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ok:true, submissionId:'UNVERIFIED-1'})
  }));
  await form.locator('[type="submit"]').click();
  await expect(form.locator('[data-form-note]')).toHaveAttribute('data-state','error');
  await expect(form.locator('[name="name"]')).toHaveValue('Preserved Client');
  await expect(form.locator('[name="email"]')).toHaveValue('client@example.com');
});

test('clears quote data only when both email deliveries are explicitly verified', async ({ page }) => {
  await page.goto('/requestaquote/');
    await openDetailedCalculator(page);
  const form = page.locator('[data-smart-quote]');
  await expect(page.locator('[data-pricing-ready="true"]')).toHaveCount(1, { timeout: 10000 });
  await form.locator('input[type="radio"][value="individual"]').check();
  await form.locator('input[type="radio"][value="headshotcv"]').check();
  await form.locator('[name="name"]').fill('Verified Client');
  await form.locator('[name="email"]').fill('verified@example.com');
  await form.locator('[name="customer_type"]').selectOption('private');
  await form.locator('[name="billing_country"]').selectOption('AT');
  await form.locator('[name="message"]').fill('Verified delivery test.');
  await form.locator('[name="date_coordination_requested"]').check();
  await form.locator('[name="privacy_acknowledged"]').check();
  await mockFormPost(page, route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ok:true, submissionId:'VERIFIED-1', adminEmailSent:true, customerEmailSent:true})
  }));
  await form.locator('[type="submit"]').click();
  await expect(form.locator('[data-form-note]')).toContainText('VERIFIED-1');
  await expect(form.locator('[name="name"]')).toHaveValue('');
  await expect(form.locator('[name="email"]')).toHaveValue('');
  await expect(form.locator('input[type="radio"][name="category"]:checked')).toHaveCount(0);
  await expect(form.locator('input[type="radio"][value="headshotcv"]')).not.toBeChecked();
  await expect(form.locator('[name="estimate_gross"]')).toHaveValue('0');
  await expect(form.locator('[name="estimate_net"]')).toHaveValue('0');
  await expect(form.locator('[name="estimate_vat"]')).toHaveValue('0');
  await expect(form.locator('[name="submission_key"]')).not.toHaveValue('');
});

const validationCases = [
  { path: '/requestaquote/', package: 'quick30', countryLabel: 'Billing country' },
  { path: '/hu/ajanlatkeres/', package: 'quick30', countryLabel: 'Számlázási ország' },
  { path: '/de-at/anfrage/', package: 'group', countryLabel: 'Rechnungsland' },
];

for (const scenario of validationCases) {
  test(`mobile quote identifies the missing country but ignores an inactive input on ${scenario.path}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    // No real third-party browser requests or delivery in this regression test.
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.pathname === '/api/banhalmi-form' || url.hostname === 'challenges.cloudflare.com') return route.fallback();
      if (url.hostname === '127.0.0.1' && route.request().method() === 'GET') return route.continue();
      return route.abort();
    });
    let requests = 0;
    await mockFormPost(page, route => {
      requests++;
      return route.fulfill({ json: { ok: true, submissionId: 'MOBILE-VERIFIED', adminEmailSent: true, customerEmailSent: true } });
    });
    await page.goto(scenario.path);
    await openDetailedCalculator(page);
    const form = page.locator('[data-smart-quote]');
    const note = form.locator('[data-form-note]');
    const country = form.locator('[name="billing_country"]');
    const inactiveGuests = form.locator('[name="event_guest_count"]');
    await expect(form).toHaveAttribute('data-pricing-ready', 'true');
    await form.locator('[name="category"][value="event"]:not([data-private-event])').check();
    await inactiveGuests.fill('0');
    if (scenario.package === 'group') await form.locator('[name="category"][value="group"]').check();
    else {
      await form.locator('[name="category"][value="individual"]').check();
      await form.locator('[name="individual_mode"][value="quick30"]').check();
    }
    await expect(inactiveGuests).toBeHidden();
    // An invalid hidden value survives switching package, but isn't relevant.
    expect(await inactiveGuests.evaluate(node => node.validity.rangeUnderflow)).toBe(true);
    await form.locator('[name="name"]').fill('Mock Client');
    await form.locator('[name="email"]').fill('test@example.com');
    await form.locator('[name="customer_type"]').selectOption('private');
    await form.locator('[name="message"]').fill('Mock quote validation test.');
    await form.locator('[name="date_coordination_requested"]').check();
    await form.locator('[name="privacy_acknowledged"]').check();
    await expect(country).toHaveValue('');
    await expect(country.locator('option:checked')).not.toContainText(': AT');
    await form.locator('[type="submit"]').click();
    await expect(country).toHaveAttribute('aria-invalid', 'true');
    await expect(country).toBeFocused();
    await expect(note).toContainText(scenario.countryLabel);
    expect(requests).toBe(0);
    await country.selectOption('AT');
    await expect(note).toBeHidden();
    await form.locator('[type="submit"]').click();
    await expect(note).toContainText('MOBILE-VERIFIED');
    expect(requests).toBe(1);
  });
}
