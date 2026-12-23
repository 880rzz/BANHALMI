import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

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
      const amount=new Intl.NumberFormat(locale,{style:'currency',currency:'EUR'}).format(150);
      expect(payload.message).toContain(amount);
      expect(payload.message).not.toMatch(/minimum 10|legalább 10|mindestens 10/i);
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
    const hoursField=page.locator('#hours');
    await expect(hoursField).toHaveAttribute('min','0');
    await expect(hoursField).toHaveValue('');
    await expect(page.locator('.ro-intro')).not.toContainText(/2[ .]000|1[ .]950|€|EUR/);
    await hoursField.fill('0');
    expect(await hoursField.evaluate(el => el.checkValidity())).toBe(true);
    await expect(page.locator('[data-total="total"]')).toHaveText(/0[.,]00/);
    await hoursField.fill('1');
    await expect(page.locator('[data-total="total"]')).toHaveText(/200[.,]00/);
    await page.locator('#membership').selectOption('member');
    await expect(page.locator('[data-total="total"]')).toHaveText(/150[.,]00/);
    await hoursField.fill('-1');
    expect(await hoursField.evaluate(el => el.checkValidity())).toBe(false);
    await fill();
    const [download] = await Promise.all([page.waitForEvent('download'),page.locator('[data-plan-download]').click()]);
    expect(download.suggestedFilename()).toBe('BANHALMI-draft.txt');
    const draft=await readFile(await download.path(),'utf8');
    expect(draft).not.toMatch(/minimum 10|legalább 10|mindestens 10/i);
    await hoursField.fill('1');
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
      const layers = await page.locator(card).first().evaluate(node=>{
        const clip=node.querySelector(':scope > .bn-diagonal-motion-clip');
        const ink=clip?.firstElementChild;
        return {base:getComputedStyle(node).backgroundImage,
          overlay:ink&&getComputedStyle(clip).display!=='none'?getComputedStyle(ink).backgroundImage:'',
          mask:clip?getComputedStyle(clip).maskImage:''};
      });
      if(card === '.ro-notes'){
        expect(layers.overlay||layers.base).toMatch(/diagonal\/blue-index\.svg/);
        if(layers.overlay) expect(layers.mask).toMatch(/linear-gradient\(.*98%/);
      }else{
        expect(layers.overlay).toBe('');
        expect(layers.base).toMatch(/^linear-gradient\(rgba\(0, 0, 0, 0\) 10%, rgb\(245, 245, 245\) 89%\), linear-gradient\(135deg,/);
        expect(layers.base).not.toContain('url(');
      }
      expect(layers.base).toMatch(/linear-gradient/);
    }
    const asset = await page.request.get('/assets/img/brand/diagonal/blue-index.svg?v=quiet-v7-petrol-circular');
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

for (const [plan] of routes) for (const width of [320,390,1440]) {
  test('explicit hours and live EUR estimate: '+plan+' '+width, async ({page}) => {
    await page.setViewportSize({width,height:844});
    let attempts=0;
    await page.route(/banhalmi-form-gateway.*\/api\/banhalmi-form/, async r => {
      if (r.request().method()==='POST') { attempts++; return r.abort(); }
      return r.fulfill({json:{turnstile:{required:false,action:'banhalmi_form'}}});
    });
    const formZero = /^\D*0[.,]00\D*$/;
    const en=plan.startsWith('/monthly'), hu=plan.startsWith('/hu/');
    const locale=en?'en':hu?'hu':'de-AT';
    const eur=amount=>new Intl.NumberFormat(locale,{style:'currency',currency:'EUR'}).format(amount);
    await page.goto(plan);
    const form=page.locator('form[data-monthly-plan]');
    const rolling=form.locator('[data-plan-running-gross]');
    const hours=form.locator('#hours');
    const total=key=>form.locator('[data-total="'+key+'"]');
    const expectPlan=async gross=>{
      await expect(rolling).toHaveText(eur(gross));
      await expect(total('total')).toHaveText(eur(gross));
    };
    await expect(hours).toHaveValue('');
    await expect(hours).toHaveAttribute('min','0');
    await expectPlan(0);
    for(const key of ['net','tax','commit','compare']) await expect(total(key)).toHaveText(formZero);
    await form.locator('#company').fill('Example Vienna GmbH');
    await form.locator('#address').fill('Wien 1010');
    await form.locator('#name').fill('QA Example');
    await form.locator('#email').fill('qa@example.invalid');
    await form.locator('#privacy').check();
    await expectPlan(0);
    await form.locator('#term').selectOption('3');
    await form.locator('#membership').selectOption('member');
    await expectPlan(0);
    await form.locator('#events').fill('1');
    await expect(form.locator('[name="art"],[for="art"]')).toHaveCount(0);
    await expect(total('compare')).toHaveText(eur(590));
    await form.locator('#brand').fill('1');
    await expect(total('compare')).toHaveText(eur(1089));
    await form.locator('#brand').fill('0');
    await expect(total('compare')).toHaveText(eur(590));
    await expectPlan(0);
    const submit=form.locator('button[type="submit"]');
    await submit.click();
    expect(attempts).toBe(0);
    await hours.fill('9');
    await expectPlan(1350);
    await hours.fill('1');
    await expectPlan(150);
    await hours.fill('0');
    await expectPlan(0);
    expect(await hours.evaluate(input=>input.checkValidity())).toBe(true);
    await hours.fill('-1');
    await expect(rolling).toHaveText('–');
    await submit.click();
    expect(attempts).toBe(0);
    await hours.fill('10.5');
    await expect(rolling).toHaveText('–');
    await submit.click();
    expect(attempts).toBe(0);
    await hours.fill('13');
    await expectPlan(1950);
    await expect(total('net')).toHaveText(eur(1625));
    await expect(total('tax')).toHaveText(eur(325));
    await expect(total('commit')).toHaveText(eur(5850));
    await form.locator('#term').selectOption('12');
    await expect(total('commit')).toHaveText(eur(23400));
    await form.locator('#membership').selectOption('standard');
    await expectPlan(2600);
    await expect(total('commit')).toHaveText(eur(31200));
    await expect(total('compare')).toHaveText(eur(590));
    const decline=page.locator('.cookie.show [data-decline]');
    if(await decline.isVisible())await decline.click();
    await form.locator('#events').scrollIntoViewIfNeeded();
    await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,800)});
    const bar=form.locator('.plan-running-total');
    await expect(bar).toHaveCSS('position',width<=900?'fixed':'sticky');
    await expect(bar).toHaveCSS('bottom','10px');
    const box=await bar.boundingBox(),vp=page.viewportSize();
    expect(box.y).toBeGreaterThan(vp.height*.55);
    expect(box.y+box.height).toBeLessThanOrEqual(vp.height-9.5);
    await hours.focus();
    await expect(bar).toHaveCSS('position','static');
    await hours.clear();
    await expectPlan(0);
    await expect(total('commit')).toHaveText(formZero);
    await submit.click();
    expect(attempts).toBe(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

for (const [plan, quote] of routes) for (const width of [320, 390, 820, 1440]) {
  test('localized full footer and navy art: '+plan+' '+width, async ({page}) => {
    await page.setViewportSize({width,height:900});
    await page.goto(plan);
    const footer=page.locator('body > footer.site-footer');
    await expect(footer).toHaveCount(1);
    await expect(page.locator('.ro-footer')).toHaveCount(0);
    await expect(footer.locator('.footer-wko-profile img')).toBeVisible();
    await expect(footer.locator('.footer-amcham-profile')).toHaveAttribute('href','https://amcham.at/members-list/');
    await expect(footer.locator('.footer-location')).toHaveCount(3);
    const disclosure=footer.locator('details.footer-accordion').first();
    await expect(disclosure).toHaveJSProperty('open',width>=721);
    if(width<721){
      await disclosure.locator('summary').click();
      await expect(disclosure).toHaveJSProperty('open',true);
    }
    await expect(disclosure.locator('a[href="'+quote+'"]')).toBeVisible();
    const consent = page.locator('.cookie');
    if(await consent.isVisible()) await consent.locator('[data-decline]').click();
    await footer.locator('[data-cookie-settings]').click();
    await expect(consent).toBeVisible();
    await consent.locator('[data-decline]').click();
    const draws=[
      ['.plan-running-total','calibration'],
      ['.ro-card-main > h2','cadence'],
      ['.ro-intro','blue-register'],
      ['.monthly-quote-workbench','paper-counter'],
      ['.ro-notes','blue-index'],
      ['.ro-notes > h2','arc'],
      ['[aria-labelledby="plan-enquiry"] > h2','frame'],
    ];
    for (const [sel, motif] of draws) {
      const paint=await page.locator(sel).evaluate(el=>{
        const ink=el.querySelector(':scope > .bn-diagonal-motion-clip > .bn-diagonal-motion-ink');
        return {base:getComputedStyle(el).backgroundImage,ink:ink?getComputedStyle(ink).backgroundImage:''};
      });
      const shared=/^(blue|paper)-/.test(motif);
      expect(shared?(paint.ink||paint.base):paint.base).toContain((shared?'/diagonal/':'/navy-ink/')+motif+'.svg');
      if(sel==='.monthly-quote-workbench'){
        expect(paint.base).not.toContain('linear-gradient');
        const canvas=await page.locator('main.ro-shell').evaluate(el=>({image:getComputedStyle(el).backgroundImage,width:el.getBoundingClientRect().width,viewport:innerWidth}));
        expect(canvas.image).toContain('linear-gradient');
        expect(canvas.width).toBeCloseTo(canvas.viewport,0);
      }else expect(paint.base).toContain('linear-gradient');
    }
    const footerPaint=await footer.evaluate(el=>{
      const style=getComputedStyle(el);
      const clip=el.querySelector(':scope > .bn-diagonal-motion-clip');
      const ink=clip?.querySelector('.bn-diagonal-motion-ink');
      return {image:style.backgroundImage,size:style.backgroundSize,repeat:style.backgroundRepeat,
        art:ink?getComputedStyle(ink).backgroundImage:style.backgroundImage,
        mask:clip?getComputedStyle(clip).maskImage:null,pointer:clip?getComputedStyle(clip).pointerEvents:null};
    });
    expect(footerPaint.art).toContain('/assets/img/brand/diagonal/blue-register.svg?v=quiet-v7-petrol-circular');
    if(footerPaint.mask){
      expect(footerPaint.mask).toMatch(/rgba\(0, 0, 0, 0\) 98%/);
      expect(footerPaint.pointer).toBe('none');
      expect(footerPaint.image).toMatch(/^none, radial-gradient/);
    }else expect(footerPaint.image).toMatch(/^url\(/);
    expect(footerPaint.image).toMatch(/radial-gradient\(.*rgba\(0, 0, 0, 0\) 100%\), linear-gradient\((?:180deg, )?rgb\(27, 59, 55\), rgb\(38, 75, 71\) 100%\)$/);
    expect(footerPaint.size).toMatch(/92%, 100% 100%$/);
    expect(footerPaint.repeat).toBe('no-repeat, no-repeat, no-repeat');
    // These are now light outlined controls, not the older decorative navy
    // headings. Keep testing the actual surface and the full interaction.
    const planChapters=page.locator('details.plan-details');
    await expect(planChapters).toHaveCount(2);
    for(const chapter of await planChapters.all()){
      const summary=chapter.locator(':scope > summary');
      await expect(chapter).toHaveJSProperty('open',false);
      await expect(summary).toHaveCSS('background-image','none');
      await expect(summary).toHaveCSS('background-color','rgb(255, 255, 255)');
      await expect(summary).toHaveCSS('color','rgb(34, 72, 68)');
      await expect(summary).toHaveCSS('border-top-color','rgb(34, 72, 68)');
      await expect(summary).toHaveCSS('border-top-width','1px');
      expect((await summary.boundingBox()).height).toBeGreaterThanOrEqual(44);
      await summary.hover();
      await expect(summary).toHaveCSS('background-color','rgb(238, 243, 248)');
      await page.mouse.move(0,0);
      await summary.press('Enter');
      await expect(chapter).toHaveJSProperty('open',true);
      await expect(summary).toBeFocused();
      await expect(summary).toHaveCSS('outline-width','2px');
      await expect(summary).toHaveCSS('outline-color','rgb(61, 118, 111)');
      await summary.press('Space');
      await expect(chapter).toHaveJSProperty('open',false);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
    await page.emulateMedia({forcedColors:'active'});
    for(const summary of await planChapters.locator(':scope > summary').all()){
      await expect(summary).toHaveCSS('background-image','none');
      await expect(summary).toHaveCSS('border-top-style','solid');
      await expect(summary).toHaveCSS('border-top-width','1px');
    }
    await expect(footer).toHaveCSS('background-image','none');
    await expect(page.locator('.plan-running-total')).toHaveCSS('background-image','none');
    await expect(page.locator('[aria-labelledby="plan-enquiry"] > h2')).toHaveCSS('background-image','none');
  });
}

for (const [plan] of routes) {
  const language = plan.startsWith('/hu/') ? 'hu' : plan.startsWith('/de-at/') ? 'de' : 'en';
  const accepted = {ok:true, adminEmailSent:true, customerEmailSent:true};
  const cases = [
    {name:'accepted', consent:true, receipt:accepted, copy:'received', lead:true, concurrent:true},
    {name:'team accepted but copy not sent', consent:true, receipt:{...accepted,customerEmailSent:false}, copy:'partial', lead:true},
    {name:'no analytics consent', consent:false, receipt:accepted, copy:'received'},
    {name:'consent revoked before confirmation', consent:true, revoke:true, receipt:accepted, copy:'received'},
    {name:'unconfirmed team delivery', consent:true, receipt:{...accepted,adminEmailSent:false}, copy:'fail'},
    {name:'explicitly unverified receipt', consent:true, receipt:{...accepted,unverified:true}, copy:'fail'},
    {name:'HTTP failure even with success fields', consent:true, status:500, receipt:accepted, copy:'fail'},
    {name:'server cooldown', consent:true, status:400, receipt:{ok:false,error:'Please wait before sending another request.'}, copy:'rate-limit'},
    {name:'optional tracker throws without affecting verified receipt', consent:true, trackerThrows:true, receipt:accepted, copy:'received'}
  ];
  for (const sample of cases) test('monthly lead / '+language+' / '+sample.name, async ({page}) => {
    let calls=0, release;
    const receipt = new Promise(resolve => { release = resolve; });
    await page.route(/googletagmanager|google-analytics|doubleclick|clarity\.ms/, r => r.abort());
    await page.route(/banhalmi-form-gateway.*\/api\/banhalmi-form/, async r => {
      if (r.request().method()==='GET') return r.fulfill({ json:{turnstile:{required:false,action:'banhalmi_form'}} });
      calls++;
      await receipt;
      return r.fulfill({status:sample.status || 200,json:{...sample.receipt,submissionId:'synthetic-secret'}});
    });
    await page.goto(plan);
    await page.evaluate(({consent,trackerThrows}) => {
      window.__monthConsent=consent;
      window.__monthLeadEvents=[];
      window.BANHALMI_ANALYTICS={hasConsent:() => window.__monthConsent};
      window.gtag=(...args) => {
        if (trackerThrows) throw new Error('test analytics failure');
        window.__monthLeadEvents.push(args);
      };
    },sample);
    const form=page.locator('form[data-monthly-plan]');
    for (const [id,value] of Object.entries({hours:'1',company:'Test Company',address:'Test Address',name:'Test Name',email:'synthetic@example.invalid'})) {
      await form.locator('#'+id).fill(value);
    }
    await form.locator('#term').selectOption('3');
    await form.locator('#membership').selectOption('standard');
    await form.locator('#privacy').check();
    await form.locator('button[type="submit"]').click();
    try {
      await expect.poll(() => calls).toBe(1);
      expect(await page.evaluate(() => window.__monthLeadEvents)).toEqual([]);
      if (sample.concurrent) await form.evaluate(node => node.requestSubmit());
      if (sample.revoke) await page.evaluate(() => {window.__monthConsent=false;});
    } finally { release(); }
    if (sample.copy==='rate-limit'){
      const copy={en:/Too many requests in a short time/,hu:/Rövid időn belül túl sok kérés/,de:/Zu viele Anfragen in kurzer Zeit/};
      await expect(form.locator('[data-plan-note]')).toContainText(copy[language]);
      await expect(form.locator('#name')).toHaveValue('Test Name');
      await expect(form.locator('#email')).toHaveValue('synthetic@example.invalid');
      await expect(form.locator('#privacy')).toBeChecked();
      await expect(form.locator('button[type="submit"]')).toBeEnabled();
    }else await expect(form.locator('[data-plan-note]')).toHaveText(await form.getAttribute('data-copy-'+sample.copy));
    expect(calls).toBe(1);
    expect(await page.evaluate(() => window.__monthLeadEvents)).toEqual(sample.lead ? [['event','generate_lead',{
      lead_type:'monthly_enquiry',form_language:language,event_category:'monthly_enquiry',event_label:language+'_monthly'
    }]] : []);
  });
}

for(const [plan] of routes)for(const width of [320,390,768,1024,1440,1920]){
 test(plan+' '+width+': intact AmCham link, equal heading rail and bottom total',async({page})=>{
  await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(plan,{waitUntil:'domcontentloaded'});
  const form=page.locator('form[data-monthly-plan]'),bar=form.locator('.plan-running-total');
  const decline=page.locator('.cookie.show [data-decline]');
  if(await decline.isVisible()){await expect(bar).toHaveCSS('position','static');await decline.click();}
  const rates=form.locator('.plan-rate-grid');await expect(rates.locator('strong')).toHaveText([/150/,/200/]);
  const link=rates.locator('a');await expect(link).toHaveAttribute('href','https://amcham.at/members-list/');
  await expect(link.locator('.banhalmi-link-arrow')).toHaveCount(1);
  const heights=await link.evaluate(a=>{const svg=a.querySelector('svg'),card=a.closest('li'),ar=a.getBoundingClientRect(),sr=svg.getBoundingClientRect(),cr=card.getBoundingClientRect(),range=document.createRange();range.selectNode(a.firstChild);return {text:[...range.getClientRects()].map(r=>[r.left,r.right,r.top,r.bottom]),arrow:[sr.left,sr.right,sr.top,sr.bottom],cardRight:cr.right,linkHeight:ar.height,font:parseFloat(getComputedStyle(a).fontSize)};});
  expect(heights.text).toHaveLength(1);expect(heights.arrow[0]).toBeGreaterThanOrEqual(heights.text[0][1]-.5);expect(heights.arrow[2]).toBeLessThan(heights.text[0][3]);expect(heights.arrow[3]).toBeGreaterThan(heights.text[0][2]);expect(heights.arrow[1]).toBeLessThanOrEqual(heights.cardRight+.5);expect(heights.font).toBeGreaterThanOrEqual(16);expect(heights.linkHeight).toBeGreaterThanOrEqual(44);
  const rail=await form.evaluate(el=>{let h=el.querySelector('#plan-enquiry').getBoundingClientRect(),f=el.querySelector('#company').getBoundingClientRect(),p=el.querySelector('.ro-card-main h2').getBoundingClientRect();return {field:Math.abs(h.left-f.left),plan:Math.abs(h.left-p.left),mobileWidth:Math.abs(h.width-f.width)};});
  expect(rail.field).toBeLessThan(1);expect(rail.plan).toBeLessThan(1);if(width<=390)expect(rail.mobileWidth).toBeLessThan(1);
  const hours=form.locator('#hours'),membership=form.locator('#membership'),term=form.locator('#term');
  const locale=plan.startsWith('/monthly')?'en':plan.startsWith('/hu/')?'hu':'de-AT';const eur=n=>new Intl.NumberFormat(locale,{style:'currency',currency:'EUR'}).format(n);
  await hours.fill('2');await membership.selectOption('standard');await term.selectOption('6');
  await expect(bar.locator('strong')).toHaveText(eur(400));await expect(form.locator('[data-total="commit"]')).toHaveText(eur(2400));
  await membership.selectOption('member');await expect(bar.locator('strong')).toHaveText(eur(300));await expect(form.locator('[data-total="commit"]')).toHaveText(eur(1800));
  await expect(bar).toHaveCSS('position','static');
  await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,800)});
  await expect(bar).toHaveCSS('position',width<=900?'fixed':'sticky');await expect(bar).toHaveCSS('bottom','10px');
  const box=await bar.boundingBox();expect(box.y).toBeGreaterThan(500);expect(box.y+box.height).toBeLessThanOrEqual(890.5);
  await expect(page.locator('.banhalmi-contact-dock')).toBeHidden();
  await hours.focus();await expect(bar).toHaveCSS('position','static');await hours.fill('0');await expect(bar.locator('strong')).toHaveText(eur(0));
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 });
}
