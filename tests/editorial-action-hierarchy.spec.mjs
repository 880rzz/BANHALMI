import {test,expect} from '@playwright/test';

const variants=[
 {url:'/contact/',menu:'/about/'},
 {url:'/hu/kapcsolat/',menu:'/hu/eletmu/'},
 {url:'/de-at/kontakt/',menu:'/de-at/werk/'}
];
for(const {url,menu} of variants){
 for(const width of [390,820,1440]){
  test(url+' distinct internal and external references at '+width,async({page})=>{
   await page.setViewportSize({width,height:900});
   await page.goto(url);
   const area=page.locator('.contact-path-links');
   const internal=area.locator('a[href^="#"]').first();
   const external=area.locator('a[href^="https://"]').first();
   await expect(internal).toHaveCSS('text-decoration-line','none');
   await expect(internal).toHaveCSS('font-style','normal');
   await expect(internal).toHaveCSS('border-bottom-width','0px');
   await expect(internal).toHaveCSS('border-left-width','0px');
   const cue = await internal.evaluate(a => {
    const m = getComputedStyle(a,'::after');
    return [m.content, m.whiteSpace, m.pointerEvents];
   });
   expect(cue[0]).toContain('›');
   expect(cue[1]).toBe('nowrap');
   expect(cue[2]).toBe('none');
   expect(parseInt(await internal.evaluate(a=>getComputedStyle(a).fontWeight),10)).toBeGreaterThanOrEqual(650);
   await expect(internal.locator('svg.banhalmi-link-arrow')).toHaveCount(0);
   expect((await internal.boundingBox()).height).toBeGreaterThanOrEqual(44);
   await expect(external).toHaveCSS('text-decoration-line','none');
   await expect(external).toHaveCSS('font-style','italic');
   await expect(external).toHaveCSS('border-left-width','0px');
   const icon=external.locator('svg.banhalmi-link-arrow');
   await expect(icon).toHaveCount(1);
   await expect(icon).toHaveAttribute('aria-hidden','true');
   await expect(icon.locator('path')).toHaveCount(1);
   await page.keyboard.press('Tab');
   await internal.focus();
   await expect(internal).toHaveCSS('outline-style','solid');
  });
 }
 test(menu+' active and keyboard-focused menu link uses no underline',async({page})=>{
  await page.goto(menu);
  await page.locator('.menu-btn').click();
  const active=page.locator('#bn-mega-menu a[aria-current="page"]').first();
  await expect(active).toBeVisible();
  await expect(active).toHaveCSS('text-decoration-line','none');
  await page.keyboard.press('Tab');
  await active.focus();
  await expect(active).toHaveCSS('outline-style','solid');
 });
}


for(const route of ['/','/hu/','/de-at/']){
 for(const width of [320,390,768,1440]){
  test(route+' primary action retains readable geometry at '+width,async({page})=>{
   await page.setViewportSize({width,height:900});
   await page.goto(route);
   const primary=page.locator('main :is(.hero-copy-only,.hero-actions,.fp-decision-actions) .btn-primary').first();
   await expect(primary).toBeVisible();
   expect((await primary.boundingBox()).height).toBeGreaterThanOrEqual(44);
   await expect(primary).toHaveCSS('border-radius','7px');
   await expect(primary).toHaveCSS('color','rgb(255, 255, 255)');
   expect(await primary.evaluate(a => getComputedStyle(a).backgroundImage)).toContain('linear-gradient');
  });
 }
}


for(const width of [320,390,621,768,820,1024,1180,1280,1440,1920,2560,3840]){
 test('content spacing and action hierarchy at '+width,async({page})=>{
  await page.setViewportSize({width,height:920});
  await page.goto('/hu/');
  const grid=page.locator('main #services .cards').first();
  expect(parseFloat(await grid.evaluate(e=>getComputedStyle(e).rowGap))).toBeGreaterThanOrEqual(20);
  const card=grid.locator('.card').first();
  expect(parseFloat(await card.evaluate(e=>getComputedStyle(e).paddingBlockStart))).toBeGreaterThanOrEqual(20);
  await page.goto('/hu/portre/');
  const group=page.locator('.hero-actions.service-hero-actions').first();
  const link=group.locator('.btn-link').first();
  const button=group.locator('.btn-primary').first();
  await expect(link).toBeVisible();
  expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(link).toHaveCSS('text-decoration-line','none');
  await expect(link).toHaveCSS('background-image','none');
  expect(await button.evaluate(e=>getComputedStyle(e).backgroundImage)).toContain('linear-gradient');
  expect(parseFloat(await group.evaluate(e=>getComputedStyle(e).rowGap))).toBeGreaterThanOrEqual(10);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(2);
 });
}
