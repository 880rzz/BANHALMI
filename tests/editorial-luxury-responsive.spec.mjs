import { expect,test } from '@playwright/test';

const localeCases = [
  { home:'/', quote:'/requestaquote/', portrait:'/portrait/' },
  { home:'/hu/', quote:'/hu/ajanlatkeres/', portrait:'/hu/portre/' },
  { home:'/de-at/', quote:'/de-at/anfrage/', portrait:'/de-at/portrait/' },
];
test.beforeEach(async({page})=>{
  await page.route('**/*',route=>{
    const host=new URL(route.request().url()).hostname;
    return ['localhost','127.0.0.1'].includes(host) ? route.continue() : route.abort();
  });
});
for(const {home,quote,portrait} of localeCases){
  test(`quote date and time stay legible in a tablet track: ${quote}`,async({page})=>{
    await page.setViewportSize({width:820,height:1180});
    await page.goto(quote);
    await expect(page.locator('#quote-calculator')).toHaveAttribute('open','');
    for(let i=1;i<=3;i++){
      const box=await page.locator('#preferred_daypart_'+i).boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(175);
      expect(box?.height).toBeGreaterThanOrEqual(44);
      await expect(page.locator('#preferred_daypart_'+i)).toHaveValue('any');
    }
  });
  test(`unfolded portrait evidence leaves a readable measure: ${portrait}`,async({page})=>{
    await page.setViewportSize({width:768,height:1024});
    await page.goto(portrait);
    const copy=page.locator('.trust-proof .grid-3 .card p').first();
    await copy.evaluate(el=>{ for(let p=el.parentElement;p;p=p.parentElement)if(p.matches('details'))p.open=true; });
    const box=await copy.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(250);
  });
  test(`first visit on short landscape uses equal compact choices: ${home}`,async({page})=>{
    await page.setViewportSize({width:844,height:390});
    await page.goto(home);
    const bar=page.locator('.cookie.show');
    await expect(bar).toBeVisible();
    const [barBox,accept,decline]=await Promise.all([bar.boundingBox(),bar.locator('[data-accept]').boundingBox(),bar.locator('[data-decline]').boundingBox()]);
    expect(barBox?.height).toBeLessThan(110);
    expect(accept?.height).toBeGreaterThanOrEqual(44);
    expect(decline?.height).toBeGreaterThanOrEqual(44);
    expect(Math.abs(accept.width-decline.width)).toBeLessThan(1);
    await bar.locator('[data-decline]').press('Enter');
    await expect(bar).not.toBeVisible();
  });
}
