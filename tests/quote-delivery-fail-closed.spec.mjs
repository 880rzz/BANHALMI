import { test, expect } from '@playwright/test';
import { mockTurnstile, mockFormPost } from './helpers/turnstile.mjs';

test.beforeEach(async ({ page }) => { await mockTurnstile(page); });


// Every gateway response is intercepted. These tests must never send real email.
const routes = [
  { path: '/requestaquote/', lang: 'EN' },
  { path: '/hu/ajanlatkeres/', lang: 'HU' },
  { path: '/de-at/anfrage/', lang: 'DE-AT' }
];
const cases = [
  { name: 'HTTP failure with misleading success flags', status: 500, body: { ok: true, adminEmailSent: true, customerEmailSent: true } },
  { name: 'gateway failure with misleading success flags', status: 200, body: { ok: false, adminEmailSent: true, customerEmailSent: true } },
  { name: 'opt-out status without a verified team receipt', status: 200, requestedCopy: false, body: { ok: true, adminEmailSent: false, customerEmailSent: false, customerCopyStatus: 'not_requested' } },
  { name: 'a string team-delivery flag', status: 200, body: { ok: true, adminEmailSent: 'true', customerEmailSent: true } },
  { name: 'explicitly unverified despite both delivery flags', status: 200, body: { ok: true, adminEmailSent: true, customerEmailSent: true, unverified: true } }
];

const acceptedCopyCases = [
  { name: 'explicit copy opt-out', requestedCopy: false, flipDuringSend: true, state: 'success', copy: 'optOut', lead: true,
    body: { customerEmailSent: false, customerCopyStatus: 'not_requested' } },
  { name: 'legacy admin-only opt-out receipt', requestedCopy: false, state: 'success', copy: 'adminOnly', lead: false,
    body: { customerEmailSent: false } },
  { name: 'contradictory opt-out response', requestedCopy: false, state: 'success', copy: 'adminOnly', lead: false,
    body: { customerEmailSent: true, customerCopyStatus: 'not_requested' } },
  { name: 'legacy checked partial receipt', requestedCopy: true, state: 'partial', copy: 'partial', lead: false,
    body: { customerEmailSent: false } },
  { name: 'explicitly unverified requested copy after admin acceptance', requestedCopy: true, state: 'partial', copy: 'partial', lead: false,
    body: { customerEmailSent: false, customerCopyStatus: 'unverified' } },
  { name: 'contradictory requested-copy response', requestedCopy: true, state: 'partial', copy: 'partial', lead: false,
    body: { customerEmailSent: true, customerCopyStatus: 'unverified' } },
  { name: 'requested copy confirmed', requestedCopy: true, state: 'success', copy: 'sent', lead: true,
    body: { customerEmailSent: true, customerCopyStatus: 'sent' } }
];
const quoteCopyText = {
  EN: {
    optOut: /As requested, we did not send an email copy/,
    adminOnly: /There is no need to send it again/,
    partial: /could not confirm the requested email copy.*There is no need to send it again/,
    sent: /sent the email copy you requested/
  },
  HU: {
    optOut: /A választásának megfelelően nem küldtünk e-mailes másolatot/,
    adminOnly: /Nem kell újra elküldenie/,
    partial: /a kért e-mailes másolat küldését nem tudtuk megerősíteni.*Nem kell újra elküldenie/,
    sent: /elküldtük a kért e-mailes másolatot/
  },
  'DE-AT': {
    optOut: /Wie gewünscht haben wir keine Kopie per E-Mail gesendet/,
    adminOnly: /Bitte senden Sie sie nicht erneut/,
    partial: /gewünschten E-Mail-Kopie konnte nicht bestätigt werden.*Bitte senden Sie die Anfrage nicht erneut/,
    sent: /gewünschte Kopie per E-Mail gesendet/
  }
};

async function fillValidQuote(page, path, choosePackage = true) {
  await page.goto(path);
  const details = page.locator('#quote-calculator');
  if (!await details.evaluate(node => node.open)) await page.locator('#quote-calculator > summary').click();
  await expect(page.locator('[data-pricing-ready="true"]')).toHaveCount(1, { timeout: 15000 });
  const form = page.locator('form[data-smart-quote]');
  await expect(form).toHaveCount(1);
  if (choosePackage) {
    await form.locator('input[name="category"][value="individual"]').check();
    await form.locator('input[name="individual_mode"][value="headshotcv"]').check();
  }
  await form.locator('[name="name"]').fill('Regression Client');
  await form.locator('[name="email"]').fill('regression@example.com');
  await form.locator('[name="customer_type"]').selectOption('private');
  await form.locator('[name="billing_country"]').selectOption('AT');
  await form.locator('[name="message"]').fill('Mock-only delivery verification. Do not contact.');
  await form.locator('[name="date_coordination_requested"]').check();
  await form.locator('[name="privacy_acknowledged"]').check();
  return form;
}

async function mockAnalyticsConsent(page, consent) {
  // Intercept GA4 in memory. No network analytics requests and no real emails.
  await page.evaluate((allowed) => {
    window.__BANHALMI_TEST_GA4_EVENTS__ = [];
    window.BANHALMI_ANALYTICS = { hasConsent: () => allowed };
    window.gtag = (...args) => window.__BANHALMI_TEST_GA4_EVENTS__.push(args);
  }, consent);
}
async function analyticsEvents(page) {
  return page.evaluate(() => window.__BANHALMI_TEST_GA4_EVENTS__ || []);
}

for (const locale of routes) {
  test(locale.lang + ': server cooldown keeps the quote and shows localized wait message', async ({page}) => {
    const form=await fillValidQuote(page,locale.path);
    await mockAnalyticsConsent(page,true);
    let sends=0;
    await mockFormPost(page,route=>{sends++;return route.fulfill({status:400,json:{ok:false,error:'Please wait before sending another request.'}});});
    await form.locator('[type="submit"]').click();
    const note=form.locator('[data-form-note]');
    await expect(note).toHaveAttribute('data-state','rate-limited');
    const copy={EN:/Too many requests in a short time/,HU:/Rövid időn belül túl sok kérés/,'DE-AT':/Zu viele Anfragen in kurzer Zeit/};
    await expect(note).toContainText(copy[locale.lang]);
    await expect(form.locator('[name="name"]')).toHaveValue('Regression Client');
    await expect(form.locator('[name="email"]')).toHaveValue('regression@example.com');
    await expect(form.locator('[name="privacy_acknowledged"]')).toBeChecked();
    await expect(form.locator('[type="submit"]')).toBeEnabled();
    expect(sends).toBe(1);expect(await analyticsEvents(page)).toHaveLength(0);
  });
  test(locale.lang + ': show checking and sending on the mobile button', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    let releaseCheck, releaseSend;
    const check = new Promise(resolve => { releaseCheck = resolve; });
    const send = new Promise(resolve => { releaseSend = resolve; });
    try {
      await mockTurnstile(page);
      const form = await fillValidQuote(page, locale.path);
      if (locale.lang === 'EN') await form.locator('[name="individual_mode"][value="guided120"]').check();
      const button = form.locator('[type="submit"]');
      const originalLabel = { EN: "Send quote request", HU: "Ajánlatkérés elküldése", "DE-AT": "Anfrage senden" }[locale.lang];
      const busy = { EN: ['Checking…', 'Sending…'], HU: ['Ellenőrzés folyamatban…', 'Küldés folyamatban…'], 'DE-AT': ['Wird geprüft…', 'Wird gesendet…'] }[locale.lang];
      let sent = 0;
      await page.route('**/api/banhalmi-form', async route => {
        if (route.request().method() === 'GET') await check;
        return route.fallback();
      });
      await mockFormPost(page, async route => {
        sent++;
        await send;
        return route.fulfill({ json: { ok: true, adminEmailSent: true, customerEmailSent: true } });
      });
      await form.locator('[name="privacy_acknowledged"]').uncheck();
      await button.tap();
      await expect(form.locator('[data-form-note]')).toHaveAttribute('data-state', 'invalid');
      await expect(button).toHaveText(originalLabel);
      expect(sent).toBe(0);
      await form.locator('[name="privacy_acknowledged"]').check();
      await button.tap();
      await expect(button).toHaveText(busy[0]);
      await expect(button).toBeDisabled();
      expect(sent).toBe(0);
      releaseCheck();
      await expect(button).toHaveText(busy[1]);
      await expect(button).toBeDisabled();
      await expect.poll(() => sent).toBe(1);
      releaseSend();
      await expect(form.locator('[data-form-note]')).toHaveAttribute('data-state', 'success');
      await expect(button).toHaveText(originalLabel);
      await expect(button).toBeEnabled();
      expect(sent).toBe(1);
    } finally { releaseCheck(); releaseSend(); await context.close(); }
  });

  for (const failure of cases) {
    test(locale.lang + ': reject ' + failure.name + ' without clearing quote', async ({ page }) => {
      const form = await fillValidQuote(page, locale.path);
      if (failure.requestedCopy === false) await form.locator('[name="send_copy"]').uncheck();
      await mockAnalyticsConsent(page, true);
      let intercepted = 0;
      await mockFormPost(page, async route => {
        intercepted += 1;
        expect(route.request().postDataJSON().sendCopy).toBe(failure.requestedCopy !== false);
        await route.fulfill({
          status: failure.status,
          contentType: 'application/json',
          body: JSON.stringify(failure.body)
        });
      });
      await form.locator('[type="submit"]').click();
      await expect.poll(() => intercepted).toBe(1);
      await expect(form.locator('[data-form-note]')).toHaveAttribute('data-state', 'error');
      await expect(form).toHaveAttribute('data-delivery-verified', 'false');
      await expect(form.locator('[name="name"]')).toHaveValue('Regression Client');
      await expect(form.locator('[name="email"]')).toHaveValue('regression@example.com');
      const draft = await form.evaluate(node => {
        const lang = node.getAttribute('data-lang') || document.documentElement.lang || 'en';
        return sessionStorage.getItem('banhalmi_quote_draft_v1:' + lang);
      });
      expect(draft).toContain('Regression Client');
      expect(await analyticsEvents(page)).toHaveLength(0);
    });
  }

  for (const sample of acceptedCopyCases) {
    test(locale.lang + ': verified team acceptance with ' + sample.name, async ({ page }) => {
      const form = await fillValidQuote(page, locale.path);
      const copyBox = form.locator('[name="send_copy"]');
      const submissionKey = form.locator('[name="submission_key"]');
      const startKey = await submissionKey.inputValue();
      expect(startKey).toBeTruthy();
      await expect(copyBox).toBeChecked();
      if (!sample.requestedCopy) await copyBox.uncheck();
      await mockAnalyticsConsent(page, true);
      let intercepted = 0, release;
      const wait = new Promise(resolve => { release = resolve; });
      await mockFormPost(page, async route => {
        intercepted++;
        const request = route.request().postDataJSON();
        expect(request.sendCopy).toBe(sample.requestedCopy);
        expect(request.submissionKey).toBe(startKey);
        await wait;
        return route.fulfill({
          status: 200,
          json: { ok:true, adminEmailSent:true, unverified:false, submissionId:'MOCK-COPY-CHOICE', ...sample.body }
        });
      });
      const button = form.locator('[type="submit"]');
      await button.click();
      try {
        await expect.poll(() => intercepted).toBe(1);
        await expect(button).toBeDisabled();
        if (sample.flipDuringSend) {
          // A last-second checkbox edit may not rewrite the submitted copy preference.
          await copyBox.evaluate(node => { node.checked = true; });
        }
        await form.evaluate(node => node.requestSubmit());
      } finally { release(); }

      const note = form.locator('[data-form-note]');
      await expect(note).toHaveAttribute('data-state',sample.state);
      const translated = quoteCopyText[locale.lang];
      await expect(note).toContainText(translated[sample.copy]);
      for (const other of ['optOut','partial','sent']) {
        if (other !== sample.copy) await expect(note).not.toContainText(translated[other]);
      }
      await expect(note).toContainText('MOCK-COPY-CHOICE');
      await expect(form.locator('[name="email"]')).toHaveValue('');
      await expect(copyBox).toBeChecked();
      await expect(submissionKey).not.toHaveValue(startKey);
      expect(await form.evaluate(node => sessionStorage.getItem('banhalmi_quote_draft_v1:' + node.dataset.lang))).toBeNull();
      await expect(button).toBeEnabled();
      // The completed request has been closed; this blank, newly keyed form cannot resend it.
      await form.evaluate(node => node.requestSubmit());
      expect(intercepted).toBe(1);
      expect((await analyticsEvents(page)).filter(args => args[1]==='generate_lead')).toHaveLength(sample.lead ? 1 : 0);
    });
  }

  test(locale.lang + ': ignore an in-flight duplicate and clear only after verified quote delivery', async ({ page }) => {
    const form = await fillValidQuote(page, locale.path);
    for (const selector of ['[data-project-summary]', '[data-quote-before-send]', '[data-form-note]', '[data-quote-summary]']) {
      await expect(page.locator(selector)).toHaveAttribute('data-clarity-mask', 'true');
    }
    await mockAnalyticsConsent(page, true);
    let intercepted = 0, release;
    const delivery = new Promise(resolve => { release = resolve; });
    await mockFormPost(page, async route => {
      intercepted += 1;
      await delivery;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, adminEmailSent: true, customerEmailSent: true, submissionId: 'MOCK-ONLY' })
      });
    });
    await form.locator('[type="submit"]').click();
    try {
      await expect.poll(() => intercepted).toBe(1);
      await form.evaluate(node => node.requestSubmit());
    } finally { release(); }
    await expect(form.locator('[data-form-note]')).toHaveAttribute('data-state', 'success');
    expect(intercepted).toBe(1);
    await expect(form.locator('[name="name"]')).toHaveValue('');
    await expect(form.locator('[name="email"]')).toHaveValue('');
    await expect(form.locator('input[name="category"]:checked')).toHaveCount(0);
    const draft = await form.evaluate(node => {
      const lang = node.getAttribute('data-lang') || document.documentElement.lang || 'en';
      return sessionStorage.getItem('banhalmi_quote_draft_v1:' + lang);
    });
    expect(draft).toBeNull();
    const events = await analyticsEvents(page);
    const leadEvents = events.filter(args => args[0] === 'event' && args[1] === 'generate_lead');
    expect(leadEvents).toHaveLength(1);
    const language = locale.lang === 'DE-AT' ? 'de' : locale.lang.toLowerCase();
    expect(leadEvents[0][2]).toEqual({
      lead_type: 'quote_request',
      form_language: language,
      event_category: 'quote_request',
      event_label: language + '_portrait'
    });
    expect(JSON.stringify(leadEvents[0])).not.toMatch(/Regression Client|regression@example\.com|MOCK-ONLY|Mock-only delivery/);
  });
  test(locale.lang + ': no GA4 event without analytics consent after verified quote', async ({ page }) => {
    const form = await fillValidQuote(page, locale.path);
    await mockAnalyticsConsent(page, false);
    await mockFormPost(page, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, adminEmailSent: true, customerEmailSent: true })
      });
    });
    await form.locator('[type="submit"]').click();
    await expect(form.locator('[data-form-note]')).toHaveAttribute('data-state', 'success');
    expect(await analyticsEvents(page)).toHaveLength(0);
  });

}

// Verify the site's real service-to-estimate entry points, without submitting anything.
const journeys = [
  { locale: 'EN', portrait: '/portrait/', brand: '/lifestyle/', event: '/event-photography/', quote: '/requestaquote/', currency: 'EUR' },
  { locale: 'DE-AT', portrait: '/de-at/portrait/', brand: '/de-at/brand/', event: '/de-at/eventfotografie/', quote: '/de-at/anfrage/', currency: 'EUR' },
  { locale: 'HU', portrait: '/hu/portre/', brand: '/hu/brand/', event: '/hu/rendezvenyfotozas/', quote: '/hu/ajanlatkeres/', currency: 'HUF' }
];
async function assertEstimate(page, currency, euro) {
  const form = page.locator('form[data-smart-quote]');
  await expect(page.locator('[data-pricing-ready="true"]')).toHaveCount(1, { timeout: 15000 });
  await expect(page.locator('#quote-calculator')).toHaveJSProperty('open', true);
  const result = await form.evaluate(node => window.BANHALMI_QUOTE.calculate(node));
  expect(result.gross).toBe(euro);
  expect(result.displayCurrency).toBe(currency);
  expect(result.displayGross).toBe(currency === 'HUF' ? euro * 400 : euro);
  await expect(form.locator('[name="location"]')).toHaveValue('vienna');
}
async function openAdvertisedEstimate(page, quoteHref, linkSelector) {
  const pricing = page.locator('details[data-pricing-disclosure="service"]');
  const summary = pricing.locator(':scope > summary');
  const offer = pricing.locator(linkSelector + '[href="' + quoteHref + '"]');
  await expect(pricing).toHaveCount(1);
  await expect(pricing).toHaveJSProperty('open', false);
  await expect(summary).toBeVisible();
  await expect(offer).toHaveCount(1);
  await expect(offer).toBeHidden();
  await summary.click();
  await expect(pricing).toHaveJSProperty('open', true);
  await expect(offer).toBeVisible();
  await offer.click();
}
for (const j of journeys) {
  test(j.locale + ': portrait and branding links select the advertised package', async ({ page }) => {
    await mockFormPost(page, route => route.abort());
    await page.goto(j.portrait);
    await openAdvertisedEstimate(page, j.quote + '?service=brand&brand_duration=brand60#quote-calculator', 'a[data-service-custom-quote]');
    await expect(page).toHaveURL(/service=brand&brand_duration=brand60#quote-calculator$/);
    await assertEstimate(page, j.currency, 499);
    const other = j.currency === 'HUF' ? journeys[0] : journeys[2];
    await page.locator('.lang-switch:not(.lang-switch--footer) a[hreflang="' + (other.currency === 'HUF' ? 'hu-HU' : 'en') + '"]').first().click();
    await expect(page).toHaveURL(new RegExp(other.quote+'\\?service=brand&brand_duration=brand60#quote-calculator$'));
    await assertEstimate(page, other.currency, 499);
    await page.goto(j.portrait);
    await openAdvertisedEstimate(page, j.quote + '?service=portrait&portrait_mode=headshotcv#quote-calculator', '#portrait-options a');
    await assertEstimate(page, j.currency, 120);
    await page.goto(j.brand);
    await openAdvertisedEstimate(page, j.quote + '?service=brand&brand_duration=brand120#quote-calculator', 'a[data-service-custom-quote]');
    await expect(page).toHaveURL(/service=brand&brand_duration=brand120#quote-calculator$/);
    await assertEstimate(page, j.currency, 790);
  });
  test(j.locale + ': Business, C-Level and private event estimates remain distinct', async ({ page }) => {
    await mockFormPost(page, route => route.abort());
    await page.goto(j.event);
    await openAdvertisedEstimate(page, j.quote + '?service=event#quote-calculator', 'a[data-service-custom-quote]');
    await assertEstimate(page, j.currency, 490);
    await page.goto(j.event);
    await openAdvertisedEstimate(page, j.quote + '?service=event&event_duration=event60#quote-calculator', '.service-price-examples a');
    await expect(page).toHaveURL(/service=event&event_duration=event60#quote-calculator$/);
    await assertEstimate(page, j.currency, 590);
    const other = j.currency === 'HUF' ? journeys[0] : journeys[2];
    await page.locator('.lang-switch:not(.lang-switch--footer) a[hreflang="' + (other.currency === 'HUF' ? 'hu-HU' : 'en') + '"]').first().click();
    await expect(page).toHaveURL(new RegExp(other.quote+'\\?service=event&event_duration=event60#quote-calculator$'));
    await assertEstimate(page, other.currency, 590);
    await page.locator('[data-smart-quote] input[name="event_duration"][value="eventFullDay"]').check();
    await expect(page).toHaveURL(/service=event&event_duration=eventFullDay#quote-calculator$/);
    await assertEstimate(page, other.currency, 2490);
    const returnLanguage = j.locale === 'DE-AT' ? 'de-AT' : j.locale === 'HU' ? 'hu-HU' : 'en';
    await page.locator('.lang-switch a[hreflang="' + returnLanguage + '"]').first().click();
    await expect(page).toHaveURL(new RegExp(j.quote+'\\?service=event&event_duration=eventFullDay#quote-calculator$'));
    await assertEstimate(page, j.currency, 2490);
    await page.locator('[data-smart-quote] input[name="category"][data-private-event="true"]').check();
    await expect(page).toHaveURL(/service=private-event(?:#quote-calculator)?$/);
    await expect(page.locator('[data-smart-quote] input[name="event_duration"][value="event120"]')).toBeChecked();
    await page.goto(j.quote + '?service=private-event&event_duration=event60');
    await expect(page.locator('[data-smart-quote] input[name="category"][data-private-event="true"]')).toBeChecked();
    await expect(page.locator('[data-smart-quote] input[name="event_duration"][value="event120"]')).toBeChecked();
  });
}

const guidedQuotes = [
  { path: '/requestaquote/', lang: 'EN', label: '60-minute guided portrait', duration: '1 hour', count: '1 retouched image', amount: /€\s*420(?:\.00)?/, decline: 'Only necessary' },
  { path: '/hu/ajanlatkeres/', lang: 'HU', label: '60 perces vezetett portré', duration: '1 óra', count: '1 retusált kép', amount: /168\s*000\s*Ft/, equivalent: /420,00\s*EUR/, decline: 'Csak szükséges' },
  { path: '/de-at/anfrage/', lang: 'DE-AT', label: 'Geführtes 60-Minuten-Porträt', duration: '1 Stunde', count: '1 retuschiertes Bild', amount: /(?:€\s*420[,.]00|420(?:[,.]00)?\s*€)/, decline: 'Nur notwendige' }
];

async function openGuidedQuote(page, fixture) {
  await page.goto(fixture.path + '?service=portrait&portrait_mode=guided60#quote-calculator');
  const form = page.locator('form[data-smart-quote]');
  await expect(form).toHaveAttribute('data-pricing-ready', 'true');
  await expect(form.locator('input[name="individual_mode"][value="guided60"]')).toBeChecked();
  await page.keyboard.press('Tab'); // Load the production deferred first-interaction runtime.
  await expect(page.locator('.cookie.show')).toBeVisible();
  await form.locator('[name="location"]').selectOption('budapest');
  return form;
}

async function mockOnlyQuoteNetwork(page, onSubmit = null) {
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin === new URL(test.info().project.use.baseURL).origin) {
      if (route.request().method() === 'GET') return route.continue();
      throw new Error('Unexpected request to the isolated local site');
    }
    const method = route.request().method();
    if (method === 'GET' && (
      (url.origin === 'https://challenges.cloudflare.com' && url.pathname === '/turnstile/v0/api.js') ||
      (url.origin === 'https://banhalmi-form-gateway.6ymnrwgnv9.workers.dev' && url.pathname === '/api/banhalmi-form')
    )) return route.fallback(); // intercepted by the Turnstile fixture, never fetched live
    if (method === 'POST' && url.pathname === '/api/banhalmi-form' && onSubmit) {
      expect(route.request().postDataJSON()['cf-turnstile-response']).toMatch(/^mock-token-\d+$/);
      return onSubmit(route);
    }
    return route.abort();
  });
}

async function expectQuoteAmountUnobscured(amount, width, withCookiePrompt) {
  async function measure(recenter) {
    return amount.evaluate((node, recenter) => {
      if (recenter) node.scrollIntoView({ block: 'center', behavior: 'instant' });
      const a = node.getBoundingClientRect();
      const c = document.querySelector('.cookie.show')?.getBoundingClientRect();
      const floats = document.querySelector('[data-quote-summary]');
      const hit = document.elementFromPoint((a.left + a.right) / 2, (a.top + a.bottom) / 2);
      return {
        fullBounds: a.width > 0 && a.height > 0 &&
          a.top >= 0 && a.bottom <= innerHeight && a.left >= 0 && a.right <= innerWidth,
        hitTarget: node.contains(hit),
        cookieVisible: Boolean(c),
        clearOfCookie: !c || a.bottom <= c.top || a.right <= c.left || a.left >= c.right,
        mobileSummaryStaticWithConsent: !c || innerWidth > 900 || getComputedStyle(floats).position === 'static'
      };
    }, recenter);
  }
  const expected = {
    fullBounds: true, hitTarget: true, cookieVisible: withCookiePrompt,
    clearOfCookie: true, mobileSummaryStaticWithConsent: true
  };
  // The deep link may replay its entrance scroll after initial paint. Keep
  // centering, geometry, occlusion and native viewport checks in one retry.
  // Never scroll between the native assertion and the final geometry check.
  await expect(async () => {
    expect(await measure(true), 'quote amount before native viewport check at ' + width).toEqual(expected);
    await expect(amount).toBeInViewport({ ratio: 1, timeout: 250 });
    expect(await measure(false), 'quote amount after native viewport check at ' + width).toEqual(expected);
  }, 'complete unobscured quote amount at ' + width).toPass({ timeout: 5000 });
}

for (const fixture of guidedQuotes) {
  test(fixture.lang + ': portrait option, gross estimate and consent layout at 320–1440 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 667 });
    await mockOnlyQuoteNetwork(page);
    const form = await openGuidedQuote(page, fixture);
    const recap = form.locator('[data-quote-before-send]');
    const amount = recap.locator('[data-quote-before-send-amount]');
    const option = form.locator('[data-quote-option-price="guided60"]');
    await expect(option).toContainText(fixture.amount);
    await expect(recap).toContainText(fixture.label);
    await expect(recap).toContainText(fixture.duration);
    await expect(recap).toContainText(fixture.count);
    const budget = form.locator('[name="budget"]');
    await expect(budget).toHaveValue('');
    await expect(budget).not.toHaveAttribute('required', /.*/);
    await expect(budget).not.toHaveAttribute('placeholder', /.*/);
    await expect(budget).toHaveAttribute('aria-describedby', 'quote-budget-help');
    for (const width of [320, 375, 390, 430, 768, 900, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: width <= 430 ? 667 : 900 });
      await expectQuoteAmountUnobscured(amount, width, true);
      await expect(amount).toContainText(fixture.amount);
      await expect(amount.locator('[data-currency]')).toHaveCount(fixture.equivalent ? 2 : 1);
    }
    await page.setViewportSize({ width: 390, height: 667 });
    const original = await amount.textContent();
    await budget.fill('50000');
    await expect(amount).toHaveText(original);
    await budget.clear();
    // Consent control remains actionable, then smaller visual space + input
    // focus simulate an on-screen keyboard without claiming native iOS testing.
    await page.locator('.cookie.show [data-decline]').click();
    await expect(page.locator('.cookie.show')).toHaveCount(0);
    await budget.focus();
    await page.setViewportSize({ width: 390, height: 380 });
    await expect(page.locator('[data-quote-summary]')).toHaveCSS('position', 'static');
    await budget.blur();
    await expect(page.locator('[data-quote-summary]')).toHaveCSS('position', 'fixed');
    await expectQuoteAmountUnobscured(amount, 390, false);
    if (fixture.equivalent) await expect(amount.locator('[data-currency="EUR"]')).toContainText(fixture.equivalent);
  });

  test(fixture.lang + ': blank-budget portrait sends the chosen estimate and preserves receipt during an edit', async ({ page }) => {
    let submitted, completeDelivery;
    const delivery = new Promise(resolve => { completeDelivery = resolve; });
    await mockOnlyQuoteNetwork(page, async route => {
      submitted = route.request().postDataJSON();
      await delivery;
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, adminEmailSent: true, customerEmailSent: true, submissionId: 'MOCK-GUIDED' }) });
    });
    const form = await openGuidedQuote(page, fixture);
    await page.locator('.cookie.show [data-decline]').click();
    await form.locator('[name="name"]').fill('Regression Client');
    await form.locator('[name="email"]').fill('portrait@example.invalid');
    await form.locator('[name="customer_type"]').selectOption('private');
    await form.locator('[name="billing_country"]').selectOption('HU');
    await form.locator('[name="message"]').fill('Mock-only portrait test.');
    await form.locator('[name="date_coordination_requested"]').check();
    await form.locator('[name="privacy_acknowledged"]').check();
    await expect(form.locator('[data-quote-before-send]')).toContainText(fixture.amount);
    await form.locator('[type="submit"]').click();
    await expect.poll(() => submitted?.packageLabel).toBe(fixture.label);
    expect(submitted).toMatchObject({
      budget: '', categoryCode: 'individual', packageCode: 'guided60', duration: fixture.duration,
      retouchedImagesTotal: '1', grossAmount: '420', vatRate: '20%',
      displayCurrency: fixture.lang === 'HU' ? 'HUF' : 'EUR',
      displayGrossAmount: fixture.lang === 'HU' ? '168000' : '420'
    });
    expect(submitted.category).not.toMatch(/Executive/i);
    await form.locator('[name="retouched_images"]').fill('2');
    await expect(form.locator('[data-quote-before-send]')).not.toContainText(fixture.amount);
    completeDelivery();
    const receipt = form.locator('[data-form-note][data-state="success"]');
    await expect(receipt).toContainText(fixture.label);
    await expect(receipt).toContainText(fixture.duration);
    await expect(receipt).toContainText(fixture.count);
    await expect(receipt).toContainText(fixture.amount);
    expect((await receipt.textContent()).match(/20\s*%/g)).toHaveLength(1);
    if (fixture.lang === 'HU') await expect(receipt).toContainText('1 EUR = 400 Ft');
    await expect(receipt).not.toContainText('guided60');
  });
}

for (const fixture of guidedQuotes) {
  test(fixture.lang + ': PDF uses the portrait name, not its visible base-price caption', async ({ page }) => {
    await mockOnlyQuoteNetwork(page);
    await page.addInitScript(() => {
      window.__quotePdfText = [];
      const original = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
        window.__quotePdfText.push(text);
        return original.call(this, text, ...args);
      };
    });
    const form = await openGuidedQuote(page, fixture);
    await page.locator('.cookie.show [data-decline]').click();
    await form.locator('[name="name"]').fill('PDF Fixture');
    await form.locator('[name="email"]').fill('portrait@example.invalid');
    await form.locator('[name="customer_type"]').selectOption('private');
    await form.locator('[name="billing_country"]').selectOption('HU');
    await form.locator('[name="message"]').fill('Mock-only local PDF test.');
    await form.locator('[name="date_coordination_requested"]').check();
    await form.locator('[name="privacy_acknowledged"]').check();
    await form.locator('[name="retouched_images"]').fill('2');
    const [pdf] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('[data-download-quote-pdf]').click()
    ]);
    expect(pdf.suggestedFilename()).toMatch(/\.pdf$/);
    const words = await page.evaluate(() => window.__quotePdfText);
    const packageLabel = { EN: 'Package', HU: 'Csomag', 'DE-AT': 'Paket' }[fixture.lang];
    expect(words[words.indexOf(packageLabel) + 1]).toBe(fixture.label);
    // The final estimate includes the second retouch; the unselected one-image
    // package's base-price caption must not leak onto a separate PDF line.
    const updated = fixture.lang === 'HU' ? /182\s*000\s*Ft/ : /€\s*455[.,]00/;
    expect(words.some(line => updated.test(line))).toBe(true);
    expect(words.some(line => fixture.amount.test(line))).toBe(false);
  });
}

const prefillRoutes = [{path:'/requestaquote/'},{path:'/hu/ajanlatkeres/'},{path:'/de-at/anfrage/'}];
const gross = (page) => page.locator('[name="estimate_gross"]');
const base = [499, 790, 490];
const expectedCounts = ['3', '3', ''];
const durations = [
  [/1 hour/, /2 hours/, /up to 1 hour/],
  [/1 óra/, /2 óra/, /legfeljebb 1 óra/],
  [/1 Stunde/, /2 Stunden/, /bis zu 1 Stunde/]
];

for (const [locale, route] of prefillRoutes.entries()) {
  for (const width of [320, 390, 768, 1024, 1440, 3840]) {
    test(route.path + ' deep links, keyboard disclosure and monetary contract at ' + width, async ({page}) => {
      await page.setViewportSize({width, height: width < 500 ? 780 : 1000});
      await page.route('**/*', req => {
        const request=req.request();
        return new URL(request.url()).origin === new URL(test.info().project.use.baseURL).origin && request.method()==='GET' ? req.continue() : req.abort();
      });
      await page.goto(route.path);
      const intents=['service=brand&brand_duration=brand60','service=brand&brand_duration=brand120','service=event'];
      await expect(page.locator('.quote-price-cards, .plan-picker, .location-cards')).toHaveCount(0);
      const toggle = page.locator('#quote-calculator > summary');
      const panel = page.locator('#quote-calculator');
      const count = page.locator('[name="retouched_images"]');
      const recap = page.locator('[data-quote-selection]');
      for (const i of [0, 1, 2]) {
        await page.goto(route.path+'?'+intents[i]+'#quote-calculator');
        await expect(panel).toHaveJSProperty('open', true);
        await expect(count).toHaveValue(expectedCounts[i]);
        await expect(gross(page)).toHaveValue(String(base[i]));
        await expect(recap).toHaveText(durations[locale][i]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
        await toggle.click();
        await expect(panel).toHaveJSProperty('open', false);
        await toggle.press('Enter');
        await expect(panel).toHaveJSProperty('open', true);
        await expect(count).toHaveValue(expectedCounts[i]);
        if (i<2) {
          await expect(page.locator('[data-retouch-extra]')).toHaveText([/total for the whole project/, /projekt teljes képszámát/, /Gesamtzahl für das Projekt/][locale]);
          const people=page.locator('[name="brand_people_count"]');
          await people.fill('2');
          await count.fill('3');
          await expect(gross(page)).toHaveValue(String(base[i]));
          await count.fill('4');
          await expect(gross(page)).toHaveValue(String(base[i]+35));
          const result = await page.locator('[data-smart-quote]').evaluate(form => window.BANHALMI_QUOTE.calculate(form));
          expect(result.peopleCount).toBe(2);
          expect(result.retouchedImagesTotal).toBe(4);
          expect(result.retouchedImagesPerPerson).toBeNull();
          await count.fill('3');
        } else if (i===2) {
          await expect(count).toHaveAttribute('min','0');
          const unset = await page.locator('[data-smart-quote]').evaluate(form => window.BANHALMI_QUOTE.calculate(form));
          expect(unset.eventDeliveredImagesEstimate).toBe(0);
          await count.fill('40');
          await expect(gross(page)).toHaveValue('490');
          await expect(recap).toHaveText(/40/);
          await count.fill('');
          await expect(gross(page)).toHaveValue('490');
          await expect(recap).not.toHaveText(/40/);
        }
      }
      await page.goto(route.path+'?service=portrait&portrait_mode=headshotcv#quote-calculator');
      await expect(panel).toHaveJSProperty('open',true);
      await expect(page.locator('[name="individual_mode"][value="headshotcv"]')).toBeChecked();
      await expect(count).toHaveValue('1');
      await expect(count).toHaveJSProperty('readOnly',true);
      await expect(count).toHaveAttribute('max','1');
      await expect(recap).toHaveText([/10 minutes/, /10 perc/, /10 Minuten/][locale]);
      await expect(gross(page)).toHaveValue('120');
    });
  }

  test(route.path+' category changes and localized link keep the correct scope', async ({page}) => {
    await page.goto(route.path+'?service=event#quote-calculator');
    const count=page.locator('[name="retouched_images"]');
    await count.fill('40');
    await page.locator('[name="category"][value="brand"]').check();
    await expect(count).toHaveValue('3');
    await expect(gross(page)).toHaveValue('499');
    await count.fill('4');
    await page.locator('[name="brand_duration"][value="brand120"]').check();
    await expect(count).toHaveValue('4');
    await expect(gross(page)).toHaveValue('825');
    await page.reload();
    await expect(count).toHaveValue('4');
    await expect(gross(page)).toHaveValue('825');
    await page.locator('.lang-switch a[hreflang]').nth((locale===0?1:0)).click();
    await expect(page.locator('#quote-calculator')).toHaveJSProperty('open',true);
    await expect(page.locator('[name="brand_duration"][value="brand120"]')).toBeChecked();
    await expect(count).toHaveValue('3');
    await expect(gross(page)).toHaveValue('790');
  });
}

for (const locale of routes) {
  for (const [code, price] of [['brand60', 499], ['brand120', 790]]) {
    test(locale.lang + ': ' + code + ' mock submission carries the project total only', async ({page}) => {
      let sent;
      await mockOnlyQuoteNetwork(page, async route => {
        sent=route.request().postDataJSON();
        await route.fulfill({status:200, contentType:'application/json', body:JSON.stringify({ok:true, adminEmailSent:true, customerEmailSent:true,submissionId:'MOCK-BRAND-TOTAL'})});
      });
      const form = await fillValidQuote(page, locale.path);
      const decline=page.locator('.cookie.show [data-decline]');
      if(await decline.isVisible())await decline.click();
      await form.locator('[name="category"][value="brand"]').check();
      await form.locator('[name="brand_duration"][value="'+code+'"]').check();
      await form.locator('[name="brand_people_count"]').fill('2');
      await form.locator('[name="retouched_images"]').fill('4');
      await expect(gross(page)).toHaveValue(String(price+35));
      await expect(form.locator('[data-project-summary] [data-summary-retouch]')).toHaveText(/: 4$/);
      await form.locator('[type="submit"]').click();
      await expect.poll(() => sent?.packageCode).toBe(code);
      expect(sent).toMatchObject({
        categoryCode:'brand', peopleCount:'2', retouchedImages:'4', retouchedImagesTotal:'4', retouchedImagesPerPerson:'',
        grossAmount:String(price+35)
      });
    });
  }
}


for (const locale of routes) {
  test(locale.lang + ': PDF requires a calculated selection and never submits the inquiry', async ({ page }) => {
    const form = await fillValidQuote(page, locale.path, false);
    await expect(form.locator('[name="category"]:checked')).toHaveCount(0);
    const button = form.locator('[data-download-quote-pdf]');
    const status = form.locator('[data-quote-pdf-status]');
    const downloads = [];
    let posts = 0;
    page.on('download', download => downloads.push(download));
    await mockFormPost(page, route => { posts += 1; return route.abort(); });
    await button.click();
    await expect(status).toBeVisible();
    await expect(form.locator('[name="estimate_gross"]')).toHaveValue('0');
    expect(downloads).toHaveLength(0);
    await form.locator('#individual_mode-headshotcv').click();
    await expect(form.locator('[name="estimate_gross"]')).toHaveValue('120');
    const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
    expect(download.suggestedFilename()).toMatch(/^banhalmi-.+\.pdf$/);
    await expect(status).toBeHidden();
    expect(downloads).toHaveLength(1);
    expect(posts).toBe(0);
  });
}

for (const locale of routes) {
  test(locale.lang + ': required fields stay marked and focus the first missing input', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    let posts = 0;
    await mockFormPost(page, route => { posts++; return route.abort(); });
    await page.goto(locale.path);
    await expect(page.locator('#quote-calculator')).toHaveJSProperty('open',true);
    await expect(page.locator('[data-pricing-ready="true"]')).toHaveCount(1);
    const form = page.locator('form[data-smart-quote]');
    const submit = form.locator('button[type="submit"]');
    for (const id of ['name','email','customer_type','billing_country','message','consent']) {
      const star = form.locator(`label[for="${id}"] > .quote-required-mark`);
      await star.scrollIntoViewIfNeeded();
      await expect(star).toBeVisible();
      await expect(star).toHaveText('*');
      await expect(star).toHaveCSS('color','rgb(163, 32, 32)');
    }
    await expect(form.locator('label[for="phone"] .quote-required-mark')).toHaveCount(0);
    await expect(form.locator('label[for="company"] .quote-required-mark')).toBeHidden();
    await expect(form.locator('#name')).not.toHaveAttribute('aria-invalid','true');
    await submit.click();
    await expect(form.locator('#category-individual')).toBeFocused();
    for (const id of ['name','email','customer_type','billing_country','message','consent','preferred_date_1']) {
      await expect(form.locator('#'+id)).toHaveAttribute('aria-invalid','true');
      await expect(form.locator('#'+id)).toHaveCSS('outline-color','rgb(163, 32, 32)');
    }
    await form.locator('#category-individual').check();
    await submit.click();
    await expect(form.locator('#name')).toBeFocused();
    await expect(form.locator('#name')).toBeInViewport();
    await form.locator('#name').fill('Regression Client');
    await expect(form.locator('#name')).not.toHaveAttribute('aria-invalid','true');
    await form.locator('#customer_type').selectOption('business');
    await form.locator('#billing_country').selectOption('HU');
    await form.locator('#company').scrollIntoViewIfNeeded();
    await expect(form.locator('label[for="company"] .quote-required-mark')).toBeVisible();
    await expect(form.locator('label[for="vatid"] .quote-required-mark')).toBeVisible();
    await expect(form.locator('#company')).toHaveAttribute('aria-invalid','true');
    await expect(form.locator('#vatid')).toHaveAttribute('aria-invalid','true');
    await form.locator('#customer_type').selectOption('private');
    await expect(form.locator('label[for="company"] .quote-required-mark')).toBeHidden();
    await expect(form.locator('#vatid')).not.toHaveAttribute('aria-invalid','true');
    const day2 = form.locator('#preferred_date_2');
    await day2.fill(await day2.getAttribute('min'));
    await expect(form.locator('#preferred_date_1')).not.toHaveAttribute('aria-invalid','true');
    await expect(form.locator('[data-availability-error]')).toBeHidden();
    await expect(form.locator('#consent')).toHaveAttribute('aria-invalid','true');
    expect(posts).toBe(0);
  });
}

for (const locale of routes) {
  test(locale.lang + ': bundled contact disclosure preserves the static fallback and keyboard focus', async ({page}) => {
    const requests = [];
    page.on('request', request => requests.push(new URL(request.url()).pathname));
    let posts = 0;
    await mockFormPost(page, route => { posts++; return route.abort(); });
    await page.goto(locale.path);
    await page.waitForLoadState('load');
    expect(requests.filter(path => path === '/assets/js/quote-path-picker.js')).toHaveLength(1);
    expect(requests.filter(path => path === '/assets/js/contact-disclosure.js')).toHaveLength(0);
    const note = page.locator('[data-form-note]');
    await expect(note).toBeHidden();
    const calculator = page.locator('#quote-calculator');
    if (!await calculator.evaluate(node => node.open)) await calculator.locator(':scope > summary').click();
    // Reveal the original hidden fallback only in this test fixture; no real form
    // submit, navigation, or receipt simulation is involved.
    await note.evaluate(node => { node.hidden = false; });
    const button = note.locator('button[data-contact-reveal="email"]');
    const template = note.locator('template[data-contact-target]');
    const href = await template.evaluate(node => node.content.firstElementChild.getAttribute('href'));
    expect(href).toMatch(/^mailto:/);
    await button.focus();
    await button.press('Enter');
    await expect(button).toHaveCount(0);
    await expect(template).toHaveCount(0);
    const link = note.locator('a[href^="mailto:"]');
    await expect(link).toHaveAttribute('href', href);
    await expect(link).toBeFocused();
    expect(posts).toBe(0);
  });
}
