import {test,expect} from '@playwright/test';

for(const [locale,quote] of [['EN','/requestaquote/'],['HU','/hu/ajanlatkeres/'],['DE-AT','/de-at/anfrage/']]){
  for(const width of [390,1440]){
    test(`${locale} quote terms remains a readable white disclosure at ${width}px`,async({page})=>{
      await page.setViewportSize({width,height:900});
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.goto(quote);
      const disclosure=page.locator('details.quote-deep-details');
      const control=disclosure.locator(':scope > summary');
      await expect(disclosure).not.toHaveAttribute('open','');
      await expect(control).toHaveCSS('background-color','rgb(255, 255, 255)');
      await expect(control).toHaveCSS('color','rgb(33, 73, 68)');
      const anchor=disclosure.locator(':scope > section.quote-legal-bridge');
      await expect(anchor).toBeHidden();
      const consent=page.locator('.cookie.show [data-decline]');
      if(await consent.isVisible())await consent.click();
      await control.press('Enter');
      await expect(anchor).toBeVisible();
      await control.press('Enter');
      await expect(anchor).toBeHidden();
    });
  }
}
for(const [locale,home] of [['EN','/'],['HU','/hu/'],['DE-AT','/de-at/']]){
  test(`${locale} desktop menu keeps its smaller and roomier rows without scrolling`,async({page})=>{
    await page.setViewportSize({width:1440,height:900});
    await page.goto(home);
    await page.locator('.menu-btn').click();
    const menu=page.locator('#bn-mega-menu');
    const boxes=await menu.evaluate(m=>{
      const stack=getComputedStyle(m.querySelector('.bn-mega-stack'));
      return {scroll:m.scrollHeight-m.clientHeight,font:parseFloat(getComputedStyle(m.querySelector('.bn-mega-row')).fontSize),
        x:parseFloat(stack.columnGap),y:parseFloat(stack.rowGap),open:m.querySelectorAll('details[open]').length};
    });
    expect(boxes.scroll).toBeLessThanOrEqual(1);
    expect(boxes.font).toBeLessThan(23);
    expect(boxes.x).toBeGreaterThan(50);
    expect(boxes.y).toBeGreaterThan(40);
    expect(boxes.open).toBe(0);
    await page.keyboard.press('Escape');
    await expect(page.locator('.menu-btn')).toBeFocused();
  });
}

for(const [locale,route] of [['EN','/requestaquote/'],['HU','/hu/ajanlatkeres/'],['DE-AT','/de-at/anfrage/']]){
  test(`${locale} quote search and sharing metadata use the active service scope`,async({page})=>{
    await page.goto(route);
    const data=await page.evaluate(()=>{
      const meta=(attr,key)=>document.querySelector(`meta[${attr}="${key}"]`)?.content;
      const canonical=document.querySelector('link[rel=canonical]')?.href;
      const nodes=[...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(tag=>{
        const json=JSON.parse(tag.textContent);return json['@graph']||[json];
      });
      const web=nodes.find(x=>x['@type']==='WebPage'&&x.url===canonical);
      return {title:document.title,ogTitle:meta('property','og:title'),socialTitle:meta('name','twitter:title'),
        description:meta('name','description'),openDescription:meta('property','og:description'),
        socialDescription:meta('name','twitter:description'),webTitle:web?.name,webDescription:web?.description};
    });
    expect(data.ogTitle).toBe(data.title);
    expect(data.socialTitle).toBe(data.title);
    expect(data.webTitle).toBe(data.title);
    expect(data.openDescription).toBe(data.description);
    expect(data.socialDescription).toBe(data.description);
    expect(data.webDescription).toBe(data.description);
    expect(data.title+' '+data.description).not.toMatch(/fine art|művész|künstlerisch|boudoir/i);
    expect(data.description).toMatch(/Vienna.*Budapest.*worldwide|Bécsben.*Budapesten.*egyedi egyeztetéssel|Wien.*Budapest.*weltweit/);
  });
}
