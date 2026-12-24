import { test, expect } from '@playwright/test';

const routes = ['/', '/hu/', '/de-at/'];
const optionalHost = /(?:googletagmanager\.com|google-analytics\.com|googleadservices\.com|googlesyndication\.com|doubleclick\.net|google\.[a-z.]+\/pagead|clarity\.ms|clarity\.microsoft\.com|elfsightcdn\.com|elfsight\.com)/i;

for (const route of routes) {
  test(`optional third parties are consent-gated on ${route}`, async ({ page }) => {
    const optionalRequests = [];
    let consentPhase = 'before-consent';
    page.on('request', async (request) => {
      if (!optionalHost.test(request.url())) return;
      const url = new URL(request.url());
      const headers = request.headers();
      optionalRequests.push({
        phase: consentPhase,
        host: url.hostname,
        path: url.pathname,
        recipientId: url.searchParams.get('id') || url.pathname.match(/\/tag\/([^/?]+)/)?.[1] || null,
        consentSignals: Object.fromEntries(['gcs', 'gcd', 'npa', 'dma_cps'].filter(key => url.searchParams.has(key)).map(key => [key, url.searchParams.get(key)])),
        requestKind: request.resourceType(),
        cookieNames: String(headers.cookie || '').split(';').map(cookie => cookie.split('=')[0].trim()).filter(Boolean)
      });
    });

    // Observe/verify requests to optional providers without calling the real
    // providers. Unrelated networking must not stall the homepage's load event.
    const expectedOrigin = new URL(test.info().project.use.baseURL).origin;
    await page.route('**/*', request => {
      const url = new URL(request.request().url());
      if (url.origin === expectedOrigin) return request.continue();
      if (optionalHost.test(url.href) && request.request().resourceType() === 'script') {
        return request.fulfill({ contentType: 'application/javascript', body: '/* opt-in test stub */' });
      }
      return request.abort();
    });
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      localStorage.removeItem('banhalmi_consent_v3');
      document.cookie.split(';').forEach((part) => {
        const name = part.split('=')[0].trim();
        if (name === '_ga' || name.startsWith('_ga_')) document.cookie = `${name}=; Max-Age=0; path=/`;
      });
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(750);

    expect(optionalRequests.filter(request => request.phase === 'before-consent'), `${route}: optional service request before consent`).toEqual([]);
    await expect(page.locator('.cookie')).toHaveClass(/show/);

    const reviews = page.locator('[data-third-party-reviews="true"]');
    if (await reviews.count()) {
      const details = reviews.locator('details').first();
      if (await details.count()) {
        await details.locator('summary').click();
        await page.waitForTimeout(250);
        expect(optionalRequests, `${route}: review provider request before consent`).toEqual([]);
        await expect(details.locator('.reviews-consent-note')).toBeVisible();
      }
    }

    await expect.poll(() => page.evaluate(() => !!window.BANHALMI_ANALYTICS),{timeout:12000}).toBe(true);
    expect(optionalRequests, `${route}: no provider requests after local initialization without consent`).toEqual([]);
    const googleAttempt = page.waitForRequest((request) => /googletagmanager\.com\/gtag\/js/i.test(request.url()));
    const clarityAttempt = page.waitForRequest((request) => /clarity\.ms\/tag\//i.test(request.url()));
    consentPhase = 'after-consent';
    await page.locator('.cookie [data-accept]').click();
    await googleAttempt;
    await clarityAttempt;
    await expect.poll(() => optionalRequests.filter(request => request.phase === 'after-consent').length).toBeGreaterThan(0);

    const storedAll = await page.evaluate(() => JSON.parse(localStorage.getItem('banhalmi_consent_v3') || '{}'));
    expect(storedAll.version).toBe('3.0');
    expect(storedAll.choice).toBe('all');
    expect(storedAll.savedAt).toBeTruthy();
    expect(storedAll.expiresAt).toBeGreaterThan(storedAll.savedAt);

    await page.locator('[data-cookie-settings]').first().click();
    consentPhase = 'revoking';
    await page.locator('.cookie [data-decline]').click();
    await page.waitForLoadState('domcontentloaded');
    const storedEssential = await page.evaluate(() => JSON.parse(localStorage.getItem('banhalmi_consent_v3') || '{}'));
    expect(storedEssential.version).toBe('3.0');
    expect(storedEssential.choice).toBe('essential');
    await expect(page.locator('#banhalmi-ga4')).toHaveCount(0);
    await expect(page.locator('#banhalmi-clarity')).toHaveCount(0);

    const remainingGaCookies = await page.context().cookies();
    expect(remainingGaCookies.filter((cookie) => cookie.name === '_ga' || cookie.name.startsWith('_ga_'))).toEqual([]);
    // Teardown may flush one in-flight beacon during `revoking`; the settled
    // window must stay free of optional tracker hosts.
    await page.waitForTimeout(500);
    consentPhase = 'after-revocation';
    await page.waitForTimeout(2800);
    const postRevoke = optionalRequests.filter((request) => request.phase === 'after-revocation');
    expect(postRevoke, `${route}: optional tracker request after revoke settle`).toEqual([]);
    const networkEvidence = optionalRequests.map(({ phase, ...record }) => ({ phase, ...record }));
    await test.info().attach(`consent-network-${route.replaceAll('/', '_') || 'home'}.json`, {
      body: Buffer.from(JSON.stringify(networkEvidence, null, 2)),
      contentType: 'application/json'
    });
  });
}

for (const route of ['/about/', '/hu/eletmu/', '/de-at/werk/']) {
  test(`reviews do not reopen declined cookie settings on ${route}`, async ({ page }) => {
    await page.route(/elfsight|trustindex|google-analytics|googletagmanager|clarity\.ms/i, route => route.abort());
    const beforeConsent = [];
    page.on('request', request=>{if(optionalHost.test(request.url()))beforeConsent.push(request.url());});
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    const cookie = page.locator('.cookie');
    await expect(cookie).toHaveClass(/show/);
    await cookie.locator('[data-decline]').click();
    await expect(cookie).not.toHaveClass(/show/);
    const reviews = page.locator('[data-third-party-reviews="true"] details').first();
    const summary = reviews.locator('summary');
    await summary.focus();
    await summary.press('Enter');
    await expect(reviews.locator('.reviews-consent-note')).toBeVisible();
    await expect(cookie).not.toHaveClass(/show/);
    await expect(summary).toBeFocused();
    expect(beforeConsent).toEqual([]);
    await reviews.locator('.reviews-consent-note button').click();
    await expect(cookie).toHaveClass(/show/);
  });
}

for (const route of routes) {
  for (const choice of ['all','essential']) {
    test(`visible consent is operable above the mobile menu on ${route} (${choice})`, async ({ browser }, testInfo) => {
      const context=await browser.newContext({baseURL:testInfo.project.use.baseURL,viewport:{width:390,height:680},isMobile:true,hasTouch:true});
      const page=await context.newPage();
      try {
        const optional=[];
        page.on('request',request=>{if(optionalHost.test(request.url()))optional.push(request.url());});
        const origin=new URL(testInfo.project.use.baseURL).origin;
        await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
        await page.goto(route,{waitUntil:'domcontentloaded'});
        await expect(page.locator('.cookie.show')).toBeVisible();
        await page.locator('.site-header .menu-btn').tap();
        await expect(page.locator('#bn-mega-menu')).toBeVisible();
        const control=page.locator('.cookie '+(choice==='all'?'[data-accept]':'[data-decline]'));
        await expect(control).toBeVisible();
        expect(await control.evaluate(el=>!!el.closest('[inert]'))).toBe(false);
        expect(await control.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})).toBe(true);
        await control.focus();
        await expect(control).toBeFocused();
        expect(optional).toEqual([]);
        await control.tap();
        await expect(page.locator('.cookie')).not.toHaveClass(/show/);
        expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('banhalmi_consent_v3')).choice)).toBe(choice);
        if(choice==='essential')expect(optional).toEqual([]);
        await expect(page.locator('#bn-mega-menu')).toBeVisible();
      } finally { await context.close(); }
    });
  }
}
