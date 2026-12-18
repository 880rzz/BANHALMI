import { test, expect } from '@playwright/test';

const routes = [
  ['/monthly-photography/','/requestaquote/','/client-orders/'],
  ['/hu/havi-ceges-fotokeret/','/hu/ajanlatkeres/','/hu/szerzodeses-megrendeles/'],
  ['/de-at/fotografie-monatskontingent/','/de-at/anfrage/','/de-at/auftragsportal/'],
];
for (const [plan,quote,portal] of routes) for (const width of [320,390,1440]) {
  test(plan + ' ' + width, async ({page}) => {
    await page.setViewportSize({width,height:900});
    let sends = 0, mode = 'ok';
    const locale = plan.startsWith('/hu/') ? 'hu' : plan.startsWith('/de-at/') ? 'de-AT' : 'en';
    const contact = { en:'/contact/#contact-form', hu:'/hu/kapcsolat/#kapcsolatfelveteli-urlap', 'de-AT':'/de-at/kontakt/#kontaktformular' }[locale];
    await page.route(/banhalmi-form-gateway.*\/api\/banhalmi-form/, async r => {
      if (r.request().method()==='GET') return r.fulfill({json:{turnstile:{required:false,action:'banhalmi_form'}}});
      sends++;
      const payload = r.request().postDataJSON();
      expect(payload.language).toBe(locale);
      expect(new URL(payload.pageUrl).pathname).toBe(plan);
      expect(payload.formType).toBe('contact');
      const labels = { en:'Retouched images per person', hu:'Retusált képek személyenként', 'de-AT':'Retuschierte Bilder pro Person' };
      expect(payload.message).toContain(labels[locale] + ': 1');
      expect(payload.sendCopy).toBe(true);
      expect(payload.privacyAcknowledged).toBe(true);
      expect(payload.message).toMatch(/Example Vienna GmbH/);
      expect(payload.message.replace(/\s/g,'')).toMatch(/1[,.]?950/);
      return r.fulfill({json:mode==='ok' ? {ok:true,adminEmailSent:true,customerEmailSent:true} : {ok:true,adminEmailSent:false,customerEmailSent:false}});
    });
    await page.goto(quote);
    await expect(page.locator('details#quote-calculator')).toHaveJSProperty('open',true);
    await expect(page.locator('.plan-picker,.quote-price-cards,.location-cards')).toHaveCount(0);
    await page.locator('main [data-monthly-alternative][href="'+plan+'"]').click();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href','https://www.banhalmiphotography.com'+plan);
    await expect(page.locator('main a[href="'+portal+'"]')).toHaveCount(0);
    await expect(page.locator('[data-existing-client-email] button[data-contact-reveal="email"]')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const fill = async () => {
      await page.locator('#membership').selectOption('member');
      await page.locator('#hours').fill('13');
      await page.locator('#term').selectOption('3');
      await page.locator('#people').fill('6');
      await page.locator('#images').fill('3');
      await expect(page.locator('[data-total="compare"]')).toHaveText(/1[ ,.\u00a0]?008/);
      await page.locator('#images').clear();
      await expect(page.locator('[data-total="compare"]')).toHaveText(/660/);
      await expect(page.locator('#images')).toHaveAttribute('placeholder','1');
      await expect(page.locator('[data-total="total"]')).toHaveText(/1[ ,.\u00a0]?950/);
      await expect(page.locator('[data-total="commit"]')).toHaveText(/5[ ,.\u00a0]?850/);
      await page.locator('#company').fill('Example Vienna GmbH');
      await page.locator('#address').fill('Wien 1010');
      await page.locator('#name').fill('QA Example');
      await page.locator('#email').fill('qa@example.invalid');
      await page.locator('#privacy').check();
    };
    await expect(page.locator('#company-options option').first()).toBeAttached();
    await fill();
    const [download] = await Promise.all([page.waitForEvent('download'),page.locator('[data-plan-download]').click()]);
    expect(download.suggestedFilename()).toBe('BANHALMI-draft.txt');
    const form = page.locator('form[data-monthly-plan]');
    const fallback = form.locator('[data-plan-fallback] a');
    await expect(fallback).toBeHidden();
    mode='fail';
    await form.locator('button[type="submit"]').click();
    await expect(form.locator('[data-plan-note]')).toHaveText(await form.getAttribute('data-copy-fail'));
    await expect(page.locator('#email')).toHaveValue('qa@example.invalid');
    await expect(fallback).toBeVisible();
    await expect(fallback).toHaveAttribute('href',contact);
    mode='ok';
    await form.locator('button[type="submit"]').click();
    await expect(form.locator('[data-plan-note]')).toHaveText(await form.getAttribute('data-copy-received'));
    await expect(fallback).toBeHidden();
    expect(sends).toBe(2);
  });
}

for (const [plan,quote] of routes) for (const width of [820,1024]) {
  test('tablet editorial rails: '+plan+' '+width, async ({page}) => {
    await page.setViewportSize({width,height:920});
    await page.goto(plan);
    const rates=page.locator('.plan-rate-grid');
    await expect(rates.locator('a')).toHaveAttribute('href','https://amcham.at/members-list/');
    await expect(rates.locator('strong')).toHaveText([/150/,/200/]);
    const geometry=await page.locator('.monthly-photography .ro-grid').evaluate(grid=>{
      const notes=grid.querySelector('.ro-notes');
      const p=notes.querySelector(':scope > p');
      const field=notes.querySelector('.ro-field');
      const panels=[...grid.children].map(node=>getComputedStyle(node).backgroundColor);
      const left=node=>node.getBoundingClientRect().left;
      return {
        paragraphOffset:Math.abs(left(p)+parseFloat(getComputedStyle(p).paddingInlineStart)-left(field)),
        panelWidths:[...grid.children].map(node=>node.getBoundingClientRect().width),
        panelRow:Math.abs(grid.children[0].getBoundingClientRect().top-grid.children[1].getBoundingClientRect().top),
        panels,
        inputs:[...grid.querySelectorAll('#hours,#term')].map(node=>node.getBoundingClientRect().top)
      };
    });
    expect(geometry.paragraphOffset).toBeLessThan(2);
    expect(new Set(geometry.panels).size).toBe(2);
    for (const card of ['.ro-card-main','.ro-notes']) {
      const layers = await page.locator(card).first().evaluate(node=>getComputedStyle(node).backgroundImage);
      expect(layers).toMatch(/editorial-card-contour\.svg/);
      expect(layers).toMatch(/linear-gradient/);
    }
    const asset = await page.request.get('/assets/img/brand/editorial-card-contour.svg');
    expect(asset.ok()).toBe(true);
    await page.emulateMedia({forcedColors:'active'});
    await expect(page.locator('.ro-card.ro-notes')).toHaveCSS('background-image','none');
    await page.emulateMedia({forcedColors:'none'});
    if(width===820) expect(geometry.panelRow).toBeGreaterThan(0);
    else {
      expect(geometry.panelRow).toBeLessThan(2);
      expect(Math.abs(geometry.panelWidths[0]-geometry.panelWidths[1])).toBeLessThan(2);
      expect(Math.abs(geometry.inputs[0]-geometry.inputs[1])).toBeLessThan(2);
    }
    await page.goto(quote);
    await expect(page.locator('form[data-smart-quote]')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  });
}
