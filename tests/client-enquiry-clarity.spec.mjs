import { test, expect } from '@playwright/test';

const groups = [
  ['/portrait/','/hu/portre/','/de-at/portrait/'],
  ['/lifestyle/','/hu/brand/','/de-at/brand/'],
  ['/event-photography/','/hu/rendezvenyfotozas/','/de-at/eventfotografie/']
];
const quotes = [
  ['/requestaquote/','/hu/ajanlatkeres/','/de-at/anfrage/'],
  ['/monthly-photography/','/hu/havi-ceges-fotokeret/','/de-at/fotografie-monatskontingent/']
];

for (const path of groups.flat()) for (const width of [320,390,768,1440,1920]) {
  test(`decision clarity ${path} at ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:1000});
    await page.route('**/*', route => {
      const req=route.request();
      return req.method() !== 'GET' || !req.url().startsWith('http://127.0.0.1:') ? route.abort() : route.continue();
    });
    await page.goto(path);
    const folds=page.locator('details[data-service-decision]');
    await expect(folds).toHaveCount(5);
    await expect(page.locator('details[data-service-decision][open]')).toHaveCount(0);
    for(let i=0;i<5;i++){
      const fold=folds.nth(i);
      await fold.locator('summary').click();
      await expect(fold).toHaveJSProperty('open',true);
      await expect(page.locator('details[data-service-decision][open]')).toHaveCount(1);
      const answer=fold.locator('[data-decision-quick-answer]').first();
      await expect(answer).toBeVisible();
      await expect(answer.locator('strong')).not.toHaveCount(0);
      const bounds=await answer.evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth,box:el.getBoundingClientRect().toJSON(),viewport:document.documentElement.clientWidth}));
      expect(bounds.scroll).toBeLessThanOrEqual(bounds.client+1);
      expect(bounds.box.left).toBeGreaterThanOrEqual(-1);
      expect(bounds.box.right).toBeLessThanOrEqual(bounds.viewport+1);
    }
  });
}
for (const [kind,paths] of quotes.entries()) for (const path of paths) for (const width of [320,1440]) {
  test(`optional brief help ${path} at ${width}px`, async ({page})=>{
    await page.setViewportSize({width,height:1000});
    await page.route('**/*', route => {
      const req=route.request();
      return req.method() !== 'GET' || !req.url().startsWith('http://127.0.0.1:') ? route.abort() : route.continue();
    });
    await page.goto(path);
    if(kind===0) {
      const calc=page.locator('#quote-calculator');
      if(!await calc.evaluate(n=>n.open)) await calc.locator('summary').first().click();
      await page.locator('form[data-smart-quote] input[name="category"][value="brand"]').check();
    }
    const helper=page.locator(kind===0?'#quote-brief-help':'#monthly-notes-help');
    await expect(helper).toBeVisible();
    const id=await helper.getAttribute('id');
    const field=page.locator(`textarea[aria-describedby~="${id}"]`);
    await expect(field).toBeVisible();
    const size=await helper.evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth,box:el.getBoundingClientRect().toJSON(),viewport:document.documentElement.clientWidth}));
    expect(size.scroll).toBeLessThanOrEqual(size.client+1);
    expect(size.box.left).toBeGreaterThanOrEqual(-1);
    expect(size.box.right).toBeLessThanOrEqual(size.viewport+1);
  });
}
