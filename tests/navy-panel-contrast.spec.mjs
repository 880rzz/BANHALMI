import {test, expect} from '@playwright/test';

const layouts = [
 ['/hu/kapcsolat/', '/hu/havi-ceges-fotokeret/'],
 ['/de-at/kontakt/', '/de-at/fotografie-monatskontingent/'],
 ['/contact/', '/monthly-photography/'],
];
const navy = '.ro-card.ro-notes,.contact-urgent-block';
const check = (node, selector) => {
 const rgb = color => color.match(/[\d.]+/g).slice(0,3).map(Number);
 const luminance = color => color.map(n => {
  const x = n / 255;
  return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
 }).reduce((n,x,i)=>n+x*[.2126,.7152,.0722][i],0);
 const ratio = (x,y) => {
  const [a,b]=[luminance(x),luminance(y)].sort((m,n)=>m-n);
  return (b+.05)/(a+.05);
 };
 const own = getComputedStyle(node);
 const panel = getComputedStyle(node.closest(selector));
 const stops=[...panel.backgroundImage.matchAll(/rgb\([^)]+\)/g)].map(m=>rgb(m[0]));
 return {
  stops:stops.length,
  label:Math.min(...stops.map(stop=>ratio(rgb(own.webkitTextFillColor),stop))),
  outline:Math.min(...stops.map(stop=>ratio(rgb(own.outlineColor),stop))),
  fieldText:ratio(rgb(own.webkitTextFillColor),rgb(own.backgroundColor)),
 };
};
for(const [contact,monthly] of layouts) for(const width of [390,820,1440]){
 test('navy keyboard focus and hover '+contact+' at '+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto(contact);
  const link=page.locator('.contact-urgent-block a[href]').first();
  expect((await link.evaluate(check,navy)).stops).toBeGreaterThanOrEqual(2);
  await link.hover();
  await expect.poll(async()=> (await link.evaluate(check,navy)).label).toBeGreaterThanOrEqual(4.5);
  await page.keyboard.press('Tab'); await link.focus();
  await expect(link).toHaveCSS('outline-style','solid');
  expect((await link.evaluate(check,navy)).outline).toBeGreaterThanOrEqual(3);
  await page.goto(monthly);
  const field=page.locator('.ro-card.ro-notes input[type="number"]').first();
  await page.keyboard.press('Tab'); await field.focus();
  await expect(field).toHaveCSS('outline-style','solid');
  const metrics=await field.evaluate(check,navy);
  expect(metrics.fieldText).toBeGreaterThanOrEqual(4.5);
  expect(metrics.outline).toBeGreaterThanOrEqual(3);
 });
}

for(const route of ['/fine-art/','/de-at/fine-art/','/hu/muveszi-fotografia/']){
 test('fine-art evidence links retain dark ink on light inset cards '+route,async({page})=>{
  await page.goto(route);
  const links=page.locator('.trust-proof[data-surface="dark"] .grid-3 > .card p.more a');
  await expect(links).toHaveCount(3);
  for(const a of await links.all())await expect(a).toHaveCSS('color','rgb(36, 81, 118)');
 });
}
