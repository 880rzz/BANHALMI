import { test, expect } from '@playwright/test';
import { mockTurnstile, mockFormPost } from './helpers/turnstile.mjs';

test.beforeEach(async ({ page }) => { await mockTurnstile(page); });


// Every gateway response is intercepted in memory. These tests send no real email.
const routes = [
  {path:'/contact/', lang:'en'},
  {path:'/hu/kapcsolat/', lang:'hu'},
  {path:'/de-at/kontakt/', lang:'de'}
];
async function fillContact(page, path) {
  await page.goto(path);
  const form = page.locator('form[data-contact-form]');
  await expect(form).toHaveCount(1);
  await form.locator('[name="name"]').fill('Mock Contact');
  await form.locator('[name="email"]').fill('mock-only@example.com');
  await form.locator('[name="message"]').fill('This is a fully mocked browser test; no emails sent.');
  await form.locator('[name="privacy_acknowledged"]').check();
  return form;
}
async function mockConsent(page, allowed) {
  await page.evaluate(value => {
    window.__CONTACT_GA4_MOCK_EVENTS__ = [];
    window.BANHALMI_ANALYTICS = {hasConsent: () => value};
    window.gtag = (...args) => window.__CONTACT_GA4_MOCK_EVENTS__.push(args);
  }, allowed);
}
const events = page => page.evaluate(() => window.__CONTACT_GA4_MOCK_EVENTS__ || []);
for (const locale of routes) {
  test(locale.lang + ': server cooldown keeps contact details and shows localized wait message', async ({page}) => {
    const form=await fillContact(page,locale.path);
    await mockConsent(page,true);
    let sends=0;
    await mockFormPost(page,route=>{sends++;return route.fulfill({status:400,json:{ok:false,error:'Please wait before sending another request.'}});});
    await form.locator('[type="submit"]').click();
    const note=form.locator('[data-form-note]');
    await expect(note).toHaveAttribute('data-state','rate-limited');
    const copy={en:/Too many requests in a short time/,hu:/Rövid időn belül túl sok kérés/,de:/Zu viele Anfragen in kurzer Zeit/};
    await expect(note).toContainText(copy[locale.lang]);
    await expect(form.locator('[name="name"]')).toHaveValue('Mock Contact');
    await expect(form.locator('[name="email"]')).toHaveValue('mock-only@example.com');
    await expect(form.locator('[name="privacy_acknowledged"]')).toBeChecked();
    await expect(form.locator('[type="submit"]')).toBeEnabled();
    expect(sends).toBe(1);expect(await events(page)).toHaveLength(0);
  });
  test(locale.lang + ': contact shows required marks and focuses the first invalid field without sending', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto(locale.path);
    await page.evaluate(() => document.documentElement.style.scrollBehavior = 'auto');
    const form = page.locator('form[data-contact-form]');
    const labels = form.locator('label:has(.contact-required-mark)');
    const required = form.locator('[required]');
    await expect(labels).toHaveCount(4);
    await expect(form.locator('[data-contact-optional]')).toHaveJSProperty('open',false);
    await expect(form.locator('#phone')).not.toBeVisible();
    await expect(page.locator('.contact-locations')).toHaveJSProperty('open',true);
    await expect(page.locator('.contact-profile-stack, .banhalmi-contact-dock')).toHaveCount(0);
    await expect(required).toHaveCount(4);
    for (const id of ['name','email','message','consent']) {
      const mark = form.locator(`label[for="${id}"] > .contact-required-mark`);
      await expect(mark).toHaveText('*');
      await expect(mark).toHaveCSS('color', 'rgb(163, 32, 32)');
    }
    let sends = 0;
    await mockFormPost(page, route => {
      sends += 1;
      return route.fulfill({json:{ok:true,adminEmailSent:true,customerEmailSent:true}});
    });
    const button = form.locator('[type="submit"]');
    await button.click();
    await expect(form.locator('#name')).toBeFocused();
    await expect(form.locator('#name')).toBeInViewport();
    await expect(form.locator('[aria-invalid="true"]')).toHaveCount(4);
    await expect(form.locator('#name')).toHaveCSS('border-top-color', 'rgb(163, 32, 32)');
    await expect(form.locator('#consent')).toHaveCSS('outline-color', 'rgb(163, 32, 32)');
    await expect(form.locator('[data-form-note]')).toHaveAttribute('data-state','invalid');
    expect(sends).toBe(0);
    await form.locator('#name').fill('Mock Contact');
    await form.locator('#email').fill('mock@example.com');
    await form.locator('#message').fill('A test intercepted in memory.');
    await expect(form.locator('[aria-invalid="true"]')).toHaveCount(1);
    await button.click();
    await expect(form.locator('#consent')).toBeFocused();
    expect(sends).toBe(0);
    await form.locator('#consent').check();
    await expect(form.locator('[aria-invalid="true"]')).toHaveCount(0);
    await expect(form.locator('[data-form-note]')).toBeHidden();
    await button.click();
    await expect(form.locator('[data-form-note]')).toHaveAttribute('data-state','success');
    expect(sends).toBe(1);
  });
  test(locale.lang + ': ignore an in-flight duplicate and count one privacy-safe contact lead', async ({page}) => {
    const form = await fillContact(page, locale.path);
    await mockConsent(page, true);
    let intercepted = 0, release;
    const delivery = new Promise(resolve => { release = resolve; });
    await mockFormPost(page, async route => {
      intercepted += 1;
      await delivery;
      await route.fulfill({status:200, contentType:'application/json',
        body:JSON.stringify({ok:true,adminEmailSent:true,customerEmailSent:true,submissionId:'TEST-ONLY'})});
    });
    await form.locator('[type="submit"]').click();
    try {
      await expect.poll(() => intercepted).toBe(1);
      await form.evaluate(node => node.requestSubmit());
    } finally { release(); }
    await expect(form.locator('[data-form-note]')).toHaveAttribute('data-state','success');
    expect(intercepted).toBe(1);
    const leads = (await events(page)).filter(item => item[0] === 'event' && item[1] === 'generate_lead');
    expect(leads).toEqual([['event','generate_lead',{
      lead_type:'contact_enquiry',form_language:locale.lang,
      event_category:'contact_enquiry',event_label:locale.lang + '_contact'
    }]]);
    expect(JSON.stringify(leads)).not.toMatch(/Mock Contact|mock-only@example\.com|TEST-ONLY|fully mocked/);
  });
  test(locale.lang + ': blocked verification preserves the form; retry obtains a valid token', async ({page}) => {
    const form = await fillContact(page, locale.path);
    await page.evaluate(() => { window.__failFormVerification = true; });
    let count = 0;
    await mockFormPost(page, route => {
      count += 1;
      return route.fulfill({json:{ok:true,adminEmailSent:true,customerEmailSent:true}});
    });
    const button = form.locator('[type="submit"]');
    await button.click();
    await expect(form.locator('[data-form-note]')).toHaveAttribute('data-state', 'error');
    expect(count).toBe(0);
    await expect(form.locator('[name="email"]')).toHaveValue('mock-only@example.com');
    await expect(button).toBeEnabled();
    await page.evaluate(() => { window.__failFormVerification = false; });
    await button.click();
    await expect(form.locator('[data-form-note]')).toHaveAttribute('data-state', 'success');
    expect(count).toBe(1);
    expect(await page.evaluate(() => window.__verifiedFormOptions)).toEqual(['banhalmi_form', locale.lang, false]);
  });
  test(locale.lang + ': no lead event when gateway delivery is not confirmed', async ({page}) => {
    const form = await fillContact(page, locale.path);
    await mockConsent(page, true);
    await mockFormPost(page, route => route.fulfill({
      status:200, contentType:'application/json', body:JSON.stringify({ok:true,adminEmailSent:false})
    }));
    await form.locator('[type="submit"]').click();
    await expect(form.locator('[data-form-note]')).toHaveAttribute('data-state','error');
    await expect(form.locator('[name="name"]')).toHaveValue('Mock Contact');
    await expect(form.locator('[name="email"]')).toHaveValue('mock-only@example.com');
    await expect(form.locator('[name="message"]')).toHaveValue('This is a fully mocked browser test; no emails sent.');
    expect(await events(page)).toHaveLength(0);
  });
  test(locale.lang + ': unverified gateway response never clears the contact form', async ({page}) => {
    const form = await fillContact(page, locale.path);
    await mockConsent(page, true);
    await mockFormPost(page, route => route.fulfill({
      status:200, contentType:'application/json',
      body:JSON.stringify({ok:true,adminEmailSent:true,unverified:true})
    }));
    await form.locator('[type="submit"]').click();
    await expect(form.locator('[data-form-note]')).toHaveAttribute('data-state','error');
    await expect(form.locator('[name="email"]')).toHaveValue('mock-only@example.com');
    expect(await events(page)).toHaveLength(0);
  });
  test(locale.lang + ': no lead event without analytics consent', async ({page}) => {
    const form = await fillContact(page, locale.path);
    await mockConsent(page, false);
    await mockFormPost(page, route => route.fulfill({
      status:200, contentType:'application/json', body:JSON.stringify({ok:true,adminEmailSent:true,customerEmailSent:true})
    }));
    await form.locator('[type="submit"]').click();
    await expect(form.locator('[data-form-note]')).toHaveAttribute('data-state','success');
    expect(await events(page)).toHaveLength(0);
  });
}

const profilePaths={en:'/speier-viko/',hu:'/hu/speier-viko/',de:'/de-at/speier-viko/'};
for (const locale of routes) {
  for (const [path, isProfile] of [[locale.path,false],[profilePaths[locale.lang],true]]) {
    test(path + ': location labels include visible text and contact links are easy to tap', async ({page}) => {
      await page.setViewportSize({width:390,height:844});
      await page.goto(path);
      if (!isProfile) {
        const locations=page.locator('.contact-locations');
        const summary=locations.locator('summary');
        await expect(locations).toHaveJSProperty('open',true);
        await summary.click();
        await expect(locations).toHaveJSProperty('open',false);
        await summary.click();
        await expect(locations).toHaveJSProperty('open',true);
        await expect(locations.locator('.location-card-linkable').first().locator('h3')).toHaveCSS('color','rgb(244, 246, 251)');
      }
      const cards = page.locator('main .location-cards');
      const mapLinks = cards.locator('a.map-card-link');
      await expect(mapLinks).toHaveCount(isProfile ? 2 : 3);
      for (const link of await mapLinks.all()) {
        // Ignore the decorative external-link arrow inserted by the runtime.
        const visible=await link.evaluate(node=>Array.from(node.childNodes).filter(child=>child.nodeType===3).map(child=>child.textContent).join('').trim());
        const accessible=await link.getAttribute('aria-label');
        expect(accessible.startsWith(visible+': ') && visible.length>0).toBe(true);
      }
      const touchLinks=cards.locator('p a[href^="tel:"], p a[href^="mailto:"]');
      const revealControls=cards.locator('p button[data-contact-reveal]');
      const expectedContacts=isProfile ? 4 : 0;
      await expect(touchLinks).toHaveCount(0);
      await expect(revealControls).toHaveCount(expectedContacts);
      for (let i=0; i<expectedContacts; i++) {
        const control=revealControls.first();
        const bounds=await control.boundingBox();
        expect(bounds.height).toBeGreaterThanOrEqual(44);
        expect(bounds.width).toBeGreaterThanOrEqual(44);
        await control.click();
      }
      await expect(touchLinks).toHaveCount(expectedContacts);
      for (const target of await touchLinks.all()) {
        const bounds=await target.boundingBox();
        // Chromium can report 43.999969px for a 44px transformed box.
        expect(bounds.height + 0.001).toBeGreaterThanOrEqual(44);
        expect(bounds.width + 0.001).toBeGreaterThanOrEqual(44);
      }
      if (isProfile) {
        const profileLink = page.locator('main .hero p.lead a[href*="amcham.at/members-list"]');
        await expect(profileLink).toHaveCSS('text-decoration-line', 'none');
        await expect(profileLink).toHaveCSS('font-style', 'italic');
        const icon = profileLink.locator('svg.banhalmi-link-arrow');
        await expect(icon).toHaveCount(1);
        await expect(icon).toHaveAttribute('aria-hidden', 'true');
        await expect(icon.locator('path')).toHaveCount(1);
      }
    });
  }
}

for (const locale of routes) {
  test(locale.lang + ': show a detailed contact receipt even if the customer email fails', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    const form = await fillContact(page, locale.path);
    await form.locator('[data-contact-optional] > summary').click();
    await form.locator('[name="phone"]').fill('+43 111 222');
    await form.locator('[name="company"]').fill('Mock Organisation');
    await form.locator('[name="subject"]').fill('Mock Management Shoot');
    await form.locator('[name="budget"]').fill('500–600 EUR');
    await form.locator('[name="timeframe"]').fill('Next Friday');
    await form.locator('[name="specific_location"]').fill('Vienna test venue');
    await form.locator('[data-production-brief] summary').click();
    await form.locator('[name="production_delivery"]').fill('Test JPEG and web crop');
    await mockConsent(page,true);
    let transmitted;
    await mockFormPost(page, async route => {
      transmitted=route.request().postDataJSON();
      await route.fulfill({status:200, contentType:'application/json',
        body:JSON.stringify({ok:true,adminEmailSent:true,customerEmailSent:false,submissionId:'TEST-DETAIL-ONLY'})});
    });
    await form.locator('[type="submit"]').click();
    await expect(form.locator('[data-form-note]')).toHaveAttribute('data-state','success');
    const receipt=form.locator('[data-contact-receipt]');
    await expect(receipt).toHaveAttribute('data-clarity-mask', 'true');
    await expect(receipt).toBeVisible();
    for (const value of ['TEST-DETAIL-ONLY','Mock Contact','mock-only@example.com','+43 111 222',
      'Mock Organisation','Mock Management Shoot','500–600 EUR','Next Friday','Vienna test venue',
      'Test JPEG and web crop','This is a fully mocked browser test; no emails sent.']) {
      await expect(receipt).toContainText(value);
    }
    await expect(form.locator('[name="email"]')).toHaveValue('');
    await expect(page.locator('[data-contact-response]')).toContainText('48');
    const urgent = page.locator('[data-urgent-phones]');
    const urgentControls = urgent.locator('button[data-contact-reveal="phone"]');
    await expect(urgent.locator('a[href^="tel:"]')).toHaveCount(0);
    await expect(urgentControls).toHaveCount(4);
    for (let i=0; i<4; i++) await urgentControls.first().press('Enter');
    const numbers = await urgent.locator('a[href^="tel:"]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href')));
    expect(numbers).toEqual(['tel:+4367764733262','tel:+36304788850','tel:+4367761655592','tel:+36704698397']);
    expect(transmitted.message).toContain('Test JPEG and web crop');
    expect(JSON.stringify(await events(page))).not.toMatch(/Mock Organisation|mock-only@example|TEST-DETAIL-ONLY|Vienna test venue/);
  });
}

const formLegalLinks = [
  ['/contact/', '/requestaquote/', '/privacy-policy/', '/terms-conditions/'],
  ['/hu/kapcsolat/', '/hu/ajanlatkeres/', '/hu/adatvedelem/', '/hu/aszf/'],
  ['/de-at/kontakt/', '/de-at/anfrage/', '/de-at/datenschutz/', '/de-at/agb/'],
];
for (const [contact, quote, privacy, terms] of formLegalLinks) {
  for (const path of [contact, quote]) {
    test(path + ': localized terms open without changing consent or leaving the form', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(path);
      if (path === quote) {
        const calculator = page.locator('#quote-calculator');
        if (!await calculator.evaluate(details => details.open)) await calculator.locator(':scope > summary').click();
      }
      const enteredName = page.locator('form[data-contact-form] [name="name"]');
      await enteredName.fill('Local keyboard test, not submitted');
      const checkbox = page.locator('form input[name="privacy_acknowledged"]');
      const consent = page.locator('.field.consent').filter({ has: page.locator('input[name="privacy_acknowledged"]') });
      const label = consent.locator('label[for="consent"]');
      const documents = consent.locator('.consent-document-links');
      const termsLink = documents.locator('a').nth(1);
      await expect(checkbox).toHaveAttribute('required', '');
      await expect(checkbox).not.toBeChecked();
      await expect(label.locator('a')).toHaveCount(0);
      await expect(documents.getByRole('link')).toHaveCount(2);
      expect(await documents.locator('a').first().evaluate(anchor => new URL(anchor.href).pathname)).toBe(privacy);
      await expect(termsLink).toHaveAttribute('href', terms);
      await termsLink.scrollIntoViewIfNeeded();
      const bounds = await termsLink.boundingBox();
      expect(bounds.height + 0.001).toBeGreaterThanOrEqual(44);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(375.001);
      await checkbox.focus();
      await page.keyboard.press('Tab');
      await expect(documents.locator('a').first()).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(termsLink).toBeFocused();
      const popupEvent = page.waitForEvent('popup');
      await page.keyboard.press('Enter');
      const popup = await popupEvent;
      await popup.waitForURL(url => url.pathname === terms);
      await expect(popup.locator('main h1')).toBeVisible();
      await popup.close();
      await expect(page).toHaveURL(url => url.pathname === path);
      await expect(enteredName).toHaveValue('Local keyboard test, not submitted');
      await expect(checkbox).not.toBeChecked();
      await label.click();
      await expect(checkbox).toBeChecked();
    });
  }
}
