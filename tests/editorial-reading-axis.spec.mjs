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
  test(`headline, lead and the outer gold mark use separate rails: ${contact} ${width}`,async({page})=>{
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
    const mark=await h.evaluate(e=>{const s=getComputedStyle(e,'::before');return [s.position,parseFloat(s.insetInlineStart),parseFloat(getComputedStyle(e).paddingInlineStart)]});
    expect(mark).toEqual(['absolute',-10,0]);
    await page.goto(portrait);
    const panels=page.locator('main .project-framework-content > section.section-band:has(> h2 + p)');
    await panels.first().evaluate(e=>{for(let p=e.parentElement;p;p=p.parentElement)if(p.matches('details'))p.open=true;});
    for(const panel of await panels.all()){
      const title=panel.locator(':scope > h2').first(), copy=panel.locator(':scope > h2+p').first();
      await expect(title).toBeVisible();
      await expect(copy).toBeVisible();
      expect(Math.abs((await title.evaluate(firstTextX))-(await copy.evaluate(firstTextX)))).toBeLessThan(1);
    }
  });
}
