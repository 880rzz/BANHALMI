import {expect,test} from '@playwright/test';

const locales=[
  ['/','/event-photography/','/fine-art/'],
  ['/hu/','/hu/rendezvenyfotozas/','/hu/muveszi-fotografia/'],
  ['/de-at/','/de-at/eventfotografie/','/de-at/fine-art/']
];
const theming={
  dark:{color:'rgb(229, 204, 145)',background:'rgb(20, 40, 63)',hover:'rgb(32, 60, 87)',outline:'rgb(243, 217, 161)'},
  light:{color:'rgb(25, 46, 72)',background:'rgb(255, 255, 255)',hover:'rgb(238, 243, 248)',outline:'rgb(49, 87, 121)'}
};
const read=loc=>loc.evaluate(el=>{
  const style=getComputedStyle(el), r=el.getBoundingClientRect();
  return {color:style.color,background:style.backgroundColor,image:style.backgroundImage,edge:style.borderTopColor,
    thickness:style.borderTopWidth,kind:style.borderTopStyle,outline:style.outlineColor,outlineWidth:style.outlineWidth,
    outlineStyle:style.outlineStyle,width:r.width,height:r.height,focusVisible:el.matches(':focus-visible')};
});
function contrast(x,y){
  const light=rgb=>rgb.match(/\d+/g).map(Number).map(a=>a/255).map(a=>a<=.04045?a/12.92:((a+.055)/1.055)**2.4)
    .reduce((acc,v,i)=>acc+v*[.2126,.7152,.0722][i],0);
  const a=light(x),b=light(y);
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}
async function checkAction(page,loc,expected){
  await expect(loc).toBeVisible();
  const initial=await read(loc);
  expect(initial).toMatchObject({color:expected.color,background:expected.background,image:'none',edge:expected.color,thickness:'1px',kind:'solid'});
  expect(initial.height).toBeGreaterThanOrEqual(44);
  expect(contrast(initial.color,initial.background)).toBeGreaterThanOrEqual(4.5);
  await loc.hover();
  const hovered=await read(loc);
  expect(hovered).toMatchObject({color:expected.color,background:expected.hover,image:'none',edge:expected.color,thickness:'1px',width:initial.width,height:initial.height});
  expect(contrast(hovered.color,hovered.background)).toBeGreaterThanOrEqual(4.5);
  await page.mouse.move(0,0);
  await page.keyboard.press('Tab');
  await loc.focus();
  const focused=await read(loc);
  expect(focused).toMatchObject({focusVisible:true,outline:expected.outline,outlineWidth:'2px',outlineStyle:'solid'});
}

test.beforeEach(async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    return (['localhost','127.0.0.1'].includes(url.hostname)&&route.request().method()==='GET')?route.continue():route.abort();
  });
});
for(const [home,event,fine] of locales)for(const viewport of [{width:390,height:844},{width:1024,height:650},{width:1440,height:768}]){
  test(`editorial destinations follow the light and navy surfaces: ${event} ${viewport.width}`,async({page})=>{
    await page.setViewportSize(viewport);
    await page.goto(event,{waitUntil:'domcontentloaded'});
    const consent=page.locator('.cookie.show [data-decline]');
    if(await consent.isVisible())await consent.click();
    const hero=page.locator('[data-event-hero]');
    await expect(hero).toHaveAttribute('data-surface','white');
    await expect(hero).toHaveAttribute('data-bn-hero-edition',/\S/);
    const flickr=hero.locator('[data-event-album-action] a.btn-primary');
    await expect(flickr).toHaveAttribute('href','https://www.flickr.com/photos/vipach/albums');
    await checkAction(page,flickr,theming.dark);
    const play=hero.locator('[data-event-showreel-play]');
    await expect(play).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
    await expect(play).toHaveCSS('border-top-width','0px');
    await expect(page.locator('#event-showreel-dialog')).toBeHidden();
    const inline=hero.locator('a[href^="https://www.youtube.com/"]');
    await expect(inline).toHaveCSS('background-color','rgba(0, 0, 0, 0)');

    await page.goto(fine,{waitUntil:'domcontentloaded'});
    const white=page.locator('.service-closing a.btn-primary').first();
    await checkAction(page,white,theming.light);
    const secondary=page.locator('.service-closing a.btn-ghost').first();
    await checkAction(page,secondary,theming.light);

    await page.goto(home,{waitUntil:'domcontentloaded'});
    const secondaryHero=page.locator('.hero-copy-only a.btn-ghost').first();
    await checkAction(page,secondaryHero,theming.dark);
    await expect(page.locator('.site-header .menu-btn')).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  });
}
test('editorial button honors forced system colors and keeps the focus indicator',async({page})=>{
  await page.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});
  await page.goto('/event-photography/',{waitUntil:'domcontentloaded'});
  const consent=page.locator('.cookie.show [data-decline]');
  if(await consent.isVisible())await consent.click();
  const a=page.locator('[data-event-album-action] a');
  const current=await read(a);
  expect(current).toMatchObject({image:'none',thickness:'1px'});
  expect(current.background).not.toBe(theming.dark.background);
  expect(contrast(current.color,current.background)).toBeGreaterThanOrEqual(4.5);
  await page.keyboard.press('Tab');
  await a.focus();
  expect(await read(a)).toMatchObject({focusVisible:true,outlineWidth:'2px',outlineStyle:'solid'});
});
