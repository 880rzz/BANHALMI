import { test, expect } from '@playwright/test';
const locales=[
 {home:'/',portrait:'/portrait/',art:'/fine-art/',brand:'/lifestyle/',quote:'/requestaquote/',archive:'https://www.banhalmi.art/#works'},
 {home:'/hu/',portrait:'/hu/portre/',art:'/hu/muveszi-fotografia/',brand:'/hu/brand/',quote:'/hu/ajanlatkeres/',archive:'https://www.banhalmi.art/hu/#works'},
 {home:'/de-at/',portrait:'/de-at/portrait/',art:'/de-at/fine-art/',brand:'/de-at/brand/',quote:'/de-at/anfrage/',archive:'https://www.banhalmi.art/de-at/#works'}
];
const ready=async page=>{await expect(page.locator('[data-pricing-ready="true"]')).toHaveCount(1);};
for(const d of locales){
 test(d.home+' hero quote CTA is visible, keyboard-usable and lands on the shared quote flow',async({page})=>{
  await page.goto(d.home);
  await expect(page.locator('[data-homepage-quote-cta]')).toHaveCount(0);
  const entry=page.locator('.hero-copy-only a.btn.btn-primary');await expect(entry).toBeVisible();
  await entry.focus();await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp(d.quote.replace(/\//g,'\\/')+'$'));
  await ready(page);
 });
 test(d.portrait+' CV portrait options remain reachable from the portrait page',async({page})=>{
  await page.goto(d.portrait+'#portrait-options');
  await expect(page.locator('#portrait-options')).toBeVisible();
  await page.locator('[data-portrait-cv-entry]').click();await ready(page);
  await expect(page.locator('[name="individual_mode"][value="headshotcv"]')).toBeChecked();
  expect(await page.evaluate(()=>BANHALMI_QUOTE.calculate(document.querySelector('[data-smart-quote]')).gross)).toBe(120);
 });
 test(d.art+' routes career portraits and production concepts without republishing the retired offer',async({page,baseURL})=>{
  const origin=new URL(baseURL).origin;
  await page.route('https://www.banhalmi.art/**',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>ART</title><main id="works">ART archive</main>'}));
  // A URL fragment cannot be resolved by a server. Verify browser semantics.
  await page.goto(d.art+'#professional-portfolio');
  await expect(page).toHaveURL(origin+d.portrait+'#professional-portfolio');
  await expect(page.locator('#professional-portfolio summary')).toBeVisible();
  await page.goto(d.art+'#art-directed-concept');
  await expect(page).toHaveURL(origin+d.brand+'#art-directed-concept');
  await expect(page.locator('#art-directed-concept summary')).toBeVisible();
  await page.goto(d.art+'#selected-artistic-work');
  await expect(page).toHaveURL(d.archive);
 });
 test(d.art+' routes to localized Portrait with JavaScript disabled',async({browser,baseURL})=>{
  const ctx=await browser.newContext({javaScriptEnabled:false,baseURL});
  try{
   const page=await ctx.newPage();
   await page.goto(d.art);
   await expect(page).toHaveURL(new URL(d.portrait,baseURL).href);
   await expect(page.locator('h1')).toBeVisible();
  }finally{await ctx.close();}
 });
 test(d.quote+' legacy performer quote has no selectable art package',async({page,baseURL})=>{
  const origin=new URL(baseURL).origin;
  await page.goto(d.quote+'?art_type=performer&service=fine-art');
  await expect(page).toHaveURL(origin+d.portrait);
  await expect(page.locator('h1')).toBeVisible();
  await page.goto(d.quote);await ready(page);
  await expect(page.locator('[name="category"][value="art"],[name="art_type"]')).toHaveCount(0);
 });
 test(d.quote+' guided portrait selection is explicit and invalid values cannot select another scope',async({page})=>{
  await page.goto(d.quote+'?service=portrait&portrait_mode=guided60');await ready(page);
  await expect(page.locator('[name="individual_mode"][value="guided60"]')).toBeChecked();
  expect(await page.evaluate(()=>BANHALMI_QUOTE.calculate(document.querySelector('[data-smart-quote]')).gross)).toBe(420);
  await page.goto(d.quote+'?service=portrait&portrait_mode=invalid');await ready(page);
  await expect(page.locator('[name="category"][value="individual"]')).toBeChecked();
  await expect(page.locator('[name="individual_mode"][value="quick30"]')).toBeChecked();
 });
}
