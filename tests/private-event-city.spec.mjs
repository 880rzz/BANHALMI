import {test,expect} from '@playwright/test';
import {mockTurnstile,mockFormPost} from './helpers/turnstile.mjs';

async function openDetailedCalculator(page) {
  const summary = page.locator('#quote-calculator > summary');
  if (await summary.count() && !(await page.locator('#quote-calculator').evaluate((node) => node.open))) {
    await summary.click();
  }
}
const routes=['/requestaquote/','/hu/ajanlatkeres/','/de-at/anfrage/'];
const estimate=page=>page.evaluate(()=>window.BANHALMI_QUOTE.calculate(document.querySelector('[data-smart-quote]')));
async function privateVenue(page,path){
 await page.goto(path+'?service=private-event');
    await openDetailedCalculator(page);
 const form=page.locator('[data-smart-quote]');
 await expect(form).toHaveAttribute('data-pricing-ready','true');
 await expect(form.locator('[data-private-event="true"]')).toBeChecked();
 await form.locator('[name="event_duration"][value="event120"]').check();
 await form.locator('[name="location"]').selectOption('custom');
 await form.locator('[name="specific_location"]').fill('QA example venue - no real booking');
 await form.locator('[name="private_event_city"]').selectOption('vienna');
 await expect(form.locator('[data-private-event-guide]')).toBeVisible();
 await expect(form.locator('[data-corporate-event-guide]')).toBeHidden();
 return form;
}
for(const path of routes){
  test(path+' pristine quote avoids duplicate private-adapter paint and preserves the first selection',async({page})=>{
    await page.addInitScript(()=>{
      let engine;
      window.__qaExternalQuotePaints=0;
      Object.defineProperty(window,'BANHALMI_QUOTE',{configurable:true,get:()=>engine,set:value=>{
        engine=value;
        const paint=value.paint;
        value.paint=function(...args){window.__qaExternalQuotePaints++;return paint.apply(this,args);};
      }});
    });
    let posts=0;
    await mockFormPost(page,route=>{posts++;return route.abort();});
    await page.goto(path);
    await openDetailedCalculator(page);
    const form=page.locator('[data-smart-quote]');
    await expect(form).toHaveAttribute('data-pricing-ready','true');
    await expect(form).toHaveAttribute('data-private-mode-rendered','false');
    await expect(form.locator('[data-private-event="true"]')).toHaveCount(1);
    await expect(form.locator('[name="category"]:checked')).toHaveCount(0);
    await expect(page.locator('[data-quote-pristine-zero]')).toHaveCount(4);
    await expect(page.locator('[data-estimate-gross] [data-currency="'+(path.startsWith('/hu/')?'HUF':'EUR')+'"]')).toBeVisible();
    expect(await estimate(page)).toMatchObject({gross:0,category:'',pricingReady:true});
    expect(await page.evaluate(()=>window.__qaExternalQuotePaints)).toBe(0);
    // The static defaults must match a full runtime paint, including the
    // two-currency VAT explanation and conditionally enabled fields.
    const parity=await page.evaluate(()=>{
      const f=document.querySelector('[data-smart-quote]');
      const root=f.closest('[data-quote-root]')||f.closest('.smart-quote-layout')||f.parentElement;
      function state(){return {fields:[...f.elements].map(el=>[el.name,el.value,el.checked,el.disabled,el.required,el.hidden,el.readOnly,el.min,el.max,el.getAttribute('aria-required')]),visibility:[...f.querySelectorAll('[data-panel],[data-private-event-guide],[data-corporate-event-guide],[data-retouch-extra],[data-quote-before-send] [hidden]')].map(el=>[el.tagName,el.hidden,el.textContent]),vat:(root.querySelector('[data-estimate-vat-note]')||root.querySelector('[data-vat-note]')).textContent,addons:[...f.querySelectorAll('[name="addons"]')].map(el=>el.closest('label').getAttribute('aria-disabled'))};}
      const before=state();window.BANHALMI_QUOTE.paint(f);return {before,after:state()};
    });
    expect(parity.after).toEqual(parity.before);
    await form.locator('[data-private-event="true"]').check();
    await expect(form.locator('[data-private-event-guide]')).toBeVisible();
    await expect(form.locator('[name="event_duration"][value="event120"]')).toBeChecked();
    expect(await estimate(page)).toMatchObject({gross:590,canonicalPackageCode:'privateEvent120',serviceContext:'private-event'});
    await expect(page.locator('[data-quote-pristine-zero]')).toHaveCount(0);
    expect(await page.evaluate(()=>window.__qaExternalQuotePaints)).toBeGreaterThan(0);
    expect(posts).toBe(0);
  });
 test(path+' a pre-rendered zero never authorizes sending when pricing is unavailable',async({page})=>{
    await page.route('**/assets/js/pricing-data.js*',route=>route.abort());
    await page.route('**/pricing.json',route=>route.abort());
    let posts=0;
    await mockFormPost(page,route=>{posts++;return route.abort();});
    await page.goto(path);
    await openDetailedCalculator(page);
    const form=page.locator('[data-smart-quote]');
    await expect(form).toHaveAttribute('data-pricing-ready','false');
    await expect(form.locator('button[type="submit"]')).toBeDisabled();
    await expect(page.locator('[data-download-quote-pdf]')).toBeDisabled();
    await form.locator('[data-private-event="true"]').check();
    await expect(page.locator('[data-quote-pristine-zero]')).toHaveCount(0);
    expect(await estimate(page)).toMatchObject({pricingReady:false,gross:0});
    await expect(form.locator('button[type="submit"]')).toBeDisabled();
    expect(posts).toBe(0);
  });
 test(path+' private venue uses city travel, not studio identity or a global fee override',async({page})=>{
  const form=await privateVenue(page,path);
  let e=await estimate(page);
  expect(e).toMatchObject({gross:590,cityTravelIncluded:true,travelGross:0,canonicalPackageCode:'privateEvent120',serviceContext:'private-event',pricingSource:'private-event-pricing.json'});
  expect(e.displayGross).toBe(path.startsWith('/hu/')?236000:590);
  await expect(form.locator('[name="location"]')).toHaveValue('custom');
  await form.locator('[name="private_event_city"]').selectOption('budapest');
  expect(await estimate(page)).toMatchObject({gross:590,travelCountry:'HU',privateEventCity:'budapest',cityTravelIncluded:true});
  for(const [code,gross] of [['event60',390],['event120',590],['event180',790],['event240',990]]){
   await form.locator('[name="event_duration"][value="'+code+'"]').check();
   await form.locator('[name="retouched_images"]').fill('40');
   expect((await estimate(page)).gross).toBe(gross);
   await expect(form.locator('[name="event_duration"][value="'+code+'"]')).toBeChecked();
  }
  await form.locator('[name="event_duration"][value="event120"]').check();
  await form.locator('[name="private_event_city"]').selectOption('outside');
  await form.locator('[name="travel_country"]').selectOption('AT');
  expect(await estimate(page)).toMatchObject({gross:830,cityTravelIncluded:false,travelGross:240});
  await form.locator('[name="travel_country"]').selectOption('OTHER');
  expect(await estimate(page)).toMatchObject({gross:590,customTravel:true,cityTravelIncluded:false});
 });
 test(path+' validates city-country agreement and preserves corporate fees after switching',async({page})=>{
  const form=await privateVenue(page,path);
  await form.locator('[name="date_coordination_requested"]').check();
  expect(await page.evaluate(()=>window.BANHALMI_QUOTE.validate(document.querySelector('[data-smart-quote]'),false))).toBe(true);
  await form.locator('[name="travel_country"]').selectOption('HU');
  expect((await estimate(page)).cityTravelIncluded).toBe(false);
  expect(await page.evaluate(()=>window.BANHALMI_QUOTE.validate(document.querySelector('[data-smart-quote]'),false))).toBe(false);
  await form.locator('[name="private_event_city"]').selectOption('');
  expect(await page.evaluate(()=>window.BANHALMI_QUOTE.validate(document.querySelector('[data-smart-quote]'),false))).toBe(false);
  await form.locator('[name="category"][value="event"]:not([data-private-event])').check();
  await form.locator('[name="event_duration"][value="event120"]').check();
  await form.locator('[name="travel_country"]').selectOption('AT');
  expect(await estimate(page)).toMatchObject({gross:1130,cityTravelIncluded:false,travelGross:240,serviceContext:'event'});
  expect(await page.evaluate(()=>window.BANHALMI_QUOTE.pricesGross.event120)).toBe(890);
  await expect(form.locator('[data-private-event-guide]')).toBeHidden();
  await expect(form.locator('[data-corporate-event-guide]')).toBeVisible();
  await expect(form.locator('[name="private_event_city"]')).toBeDisabled();
  await form.locator('[name="event_duration"][value="eventBusiness"]').check();
  expect((await estimate(page)).gross).toBe(730);
  await form.locator('[for="category-event-private"] strong').click();
  await expect(form.locator('[data-private-event="true"]')).toBeChecked();
  await form.locator('[name="event_duration"][value="event120"]').check();
  await form.locator('[name="private_event_city"]').selectOption('vienna');
  expect((await estimate(page)).gross).toBe(590);
 });
 test(path+' private quote PDF and intercepted submission use the same identity and amounts',async({page},testInfo)=>{
  await mockTurnstile(page);
  const form=await privateVenue(page,path);
  await form.locator('[name="name"]').fill('Automated QA - not a booking');
  await form.locator('[name="email"]').fill('qa@example.com');
  await form.locator('[name="customer_type"]').selectOption('private');
  await form.locator('[name="billing_country"]').selectOption('AT');
  await form.locator('[name="message"]').fill('Isolated regression test. No real submission.');
  await form.locator('[name="date_coordination_requested"]').check();
  await form.locator('[name="privacy_acknowledged"]').check();
  await page.evaluate(()=>{
   window.__qaCanvasText=[];
   const original=CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText=function(text,...args){window.__qaCanvasText.push(String(text));return original.call(this,text,...args);};
  });
  const before=await estimate(page);
  const downloadPromise=page.waitForEvent('download');
  await page.locator('[data-download-quote-pdf]').click();
  const download=await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.pdf$/i);
  await download.saveAs(testInfo.outputPath('private-city-quote.pdf'));
  const text=await page.evaluate(()=>window.__qaCanvasText.join('\n'));
  const name=await page.evaluate(()=>{const d=window.BANHALMI_PRIVATE_EVENT_PRICING;const l=document.documentElement.lang;return d.name[l.startsWith('hu')?'hu':l.startsWith('de')?'de-AT':'en'];});
  expect(text.replace(/\s+/g,' ')).toContain(name.replace(/\s+/g,' '));
  expect(text).toContain(path.startsWith('/hu/')?'236': '590');
  let payload;
  await mockFormPost(page,async route=>{
   payload=route.request().postDataJSON();
   // This receipt deliberately lacks verified delivery flags: inspect the
   // payload, but keep the entered details instead of clearing the draft.
   await route.fulfill({json:{ok:true,submissionId:'LOCAL-QA-NO-EMAIL'}});
  });
  await form.locator('[type="submit"]').click();
  await expect.poll(()=>payload?.serviceContext).toBe('private-event');
  expect(payload.canonicalPackageCode).toBe('privateEvent120');
  expect(payload.packageCode).toBe('event120');
  expect(payload.category).toBe(name);
  expect(payload.cityTravelIncluded).toBe(true);
  expect(payload.privateEventCity).toBe('vienna');
  expect(payload.travelPricingStatus).toBe('city-included');
  expect(Number(payload.travelGrossAmount)).toBe(0);
  expect(Number(payload.grossAmount)).toBe(before.gross);
  expect(Number(payload.displayGrossAmount)).toBe(before.displayGross);
  expect(Number(payload.netAmount)+Number(payload.vatAmount)).toBeCloseTo(before.gross,2);
  await expect(form.locator('[name="name"]')).toHaveValue('Automated QA - not a booking');
 });
}
