import { test, expect } from '@playwright/test';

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
  test(locale.lang + ': ignore an in-flight duplicate and count one privacy-safe contact lead', async ({page}) => {
    const form = await fillContact(page, locale.path);
    await mockConsent(page, true);
    let intercepted = 0, release;
    const delivery = new Promise(resolve => { release = resolve; });
    await page.route('**/api/banhalmi-form', async route => {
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
  test(locale.lang + ': no lead event when gateway delivery is not confirmed', async ({page}) => {
    const form = await fillContact(page, locale.path);
    await mockConsent(page, true);
    await page.route('**/api/banhalmi-form', route => route.fulfill({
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
    await page.route('**/api/banhalmi-form', route => route.fulfill({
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
    await page.route('**/api/banhalmi-form', route => route.fulfill({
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
      await expect(touchLinks).toHaveCount(isProfile ? 4 : 2);
      for (const target of await touchLinks.all()) {
        const bounds=await target.boundingBox();
        expect(bounds.height).toBeGreaterThanOrEqual(44);
        expect(bounds.width).toBeGreaterThanOrEqual(44);
      }
      if(isProfile) await expect(page.locator('main .hero p.lead a[href*="amcham.at/members-list"]')).toHaveCSS('text-decoration-line','underline');
    });
  }
}
