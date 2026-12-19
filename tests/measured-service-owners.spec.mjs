import {test,expect} from '@playwright/test';
const locales=[['/','/portrait/','/lifestyle/'],['/hu/','/hu/portre/','/hu/brand/'],['/de-at/','/de-at/portrait/','/de-at/brand/']];
const approvedPortraitH1={
 '/portrait/':'Business portraits for leaders and professionals.',
 '/hu/portre/':'Üzleti portrék vezetőknek és szakembereknek.',
 '/de-at/portrait/':'Business-Porträts für Führungskräfte und Fachleute.'
};
for(const [home,portrait,brand] of locales){
 test(home+' exposes four localized service owners without duplicate quick links',async({page})=>{
  await page.goto(home);
  await expect(page.locator('[data-service-owner-links]')).toHaveCount(0);
  const links=page.locator('#services .cards > a.card:not(.home-cv-package)');
  await expect(links).toHaveCount(4);
  for(const width of [375,768,1440,3840]){
   await page.setViewportSize({width,height:1000});
   await expect(links.first()).toBeVisible();
   expect(await links.evaluateAll(cards => cards.every(card => card.scrollWidth <= card.clientWidth + 1))).toBe(true);
  }
  await links.filter({ has: page.locator("h3") }).and(page.locator(`[href="${portrait}"]`)).click();
  await expect(page).toHaveURL(new RegExp(portrait+'$'));await expect(page.locator('h1')).toHaveText(approvedPortraitH1[portrait]);expect(await page.title()).toMatch(/portr|headshot/i);
  await page.goto(home);await links.filter({ has: page.locator("h3") }).and(page.locator(`[href="${brand}"]`)).click();
  await expect(page).toHaveURL(new RegExp(brand+'$'));await expect(page.locator('h1')).toContainText(/brand/i);
 });
}

const overviews=[
 ['/services-2027/','/monthly-photography/'],
 ['/hu/szolgaltatasok-2027/','/hu/havi-ceges-fotokeret/'],
 ['/de-at/leistungen-2027/','/de-at/fotografie-monatskontingent/']
];
for(const [overview,monthly] of overviews){
 test(overview+' leads to the real monthly calculator and respects high contrast',async({page})=>{
  await page.setViewportSize({width:375,height:900});
  await page.goto(overview);
  const cta=page.locator(`#services .overview-monthly-option a[href="${monthly}"]`);
  await expect(cta).toBeVisible();
  expect(await cta.evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
  await expect(cta).toHaveCSS('background-image',/linear-gradient/);
  await page.emulateMedia({forcedColors:'active'});
  expect(await cta.evaluate(el=>getComputedStyle(el).getPropertyValue('--bn-action-dark-trace').trim())).toBe('none');
  await cta.click();
  await expect(page).toHaveURL(new RegExp(monthly+'$'));
  await expect(page.locator('#hours')).toBeVisible();
 });
}
