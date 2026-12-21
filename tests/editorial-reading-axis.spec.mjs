import { expect,test } from '@playwright/test';

const localized = [
  ['/contact/','/portrait/'],
  ['/hu/kapcsolat/','/hu/portre/'],
  ['/de-at/kontakt/','/de-at/portrait/'],
];
const firstTextX = (el) => {
  const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node=walk.currentNode;
    const match=node.data.match(/\S/);
    if(!match) continue;
    const r=new Range();
    r.setStart(node,match.index);
    r.setEnd(node,match.index+1);
    const rect=r.getBoundingClientRect();
    if(rect.width>0&&rect.height>0) return rect.left;
  }
  throw Error('Element has no visible text');
};
for(const [contact,portrait] of localized)for(const width of [390,820,1440]){
  test(`headline, lead and the short gold rule share a reading rail: ${contact} ${width}`,async({page})=>{
    await page.route('**/*',route=>{
      const host=new URL(route.request().url()).hostname;
      return ['localhost','127.0.0.1'].includes(host) ? route.continue() : route.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto(contact);
    const h=page.locator('main .contact-intro h1');
    const p=page.locator('main .contact-intro h1+p');
    await expect(h).toBeVisible();
    await expect(p).toBeVisible();
    expect(Math.abs((await h.evaluate(firstTextX))-(await p.evaluate(firstTextX)))).toBeLessThan(1);
    const mark=await h.evaluate(e=>{
      const s=getComputedStyle(e,'::before'), heading=getComputedStyle(e);
      return {position:s.position,display:s.display,height:parseFloat(s.blockSize),
        x:e.getBoundingClientRect().left+parseFloat(heading.paddingLeft)+parseFloat(heading.borderLeftWidth)+parseFloat(s.marginLeft)};
    });
    expect(mark).toMatchObject({position:'static',display:'block',height:1});
    expect(Math.abs(mark.x-(await p.evaluate(firstTextX)))).toBeLessThan(1);
    await page.goto(portrait);
    const pricing=page.locator('main details[data-pricing-disclosure="service"]');
    await pricing.locator('summary').press('Enter');
    const panels=pricing.locator('.service-price-examples:has(> h2 + p),section.section-band:has(> h2 + p)');
    expect(await panels.count()).toBeGreaterThan(0);
    for(const panel of await panels.all()){
      const title=panel.locator(':scope > h2').first(), copy=panel.locator(':scope > h2+p').first();
      await expect(title).toBeVisible();
      await expect(copy).toBeVisible();
      expect(Math.abs((await title.evaluate(firstTextX))-(await copy.evaluate(firstTextX)))).toBeLessThan(1);
    }
  });
}
