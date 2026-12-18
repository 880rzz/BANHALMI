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
   await expect(internal).toHaveCSS('border-bottom-width','1px');
   await expect(internal).toHaveCSS('border-left-width','1px');
   await expect(internal).toHaveCSS('border-top-width','0px');
   await expect(internal).toHaveCSS('border-bottom-color','rgba(0, 0, 0, 0)');
   const lip = await internal.evaluate(a => {
    const m = getComputedStyle(a,'::before');
    return [parseFloat(m.height), m.borderBottomWidth, m.pointerEvents];
   });
   expect(lip[0]).toBeGreaterThan(0);
   expect(lip[0]).toBeLessThan(9);
   expect(lip.slice(1)).toEqual(['1px','none']);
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
