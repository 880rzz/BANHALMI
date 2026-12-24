import { test, expect } from '@playwright/test';

// Read actual browser pixels behind the rendered glyph rail, not the CSS fallback
// color. Keep geometry and all decoration layers unchanged while sampling text.
async function contrastAtText(page, locator, minRatio=4.5, gradient=false) {
  await locator.scrollIntoViewIfNeeded();
  const entry=await locator.evaluate((el,gradient)=>{
    const cs=getComputedStyle(el),walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    const points=[];
    function rgb(value){return value.match(/\d+/g)?.slice(0,3).map(Number);}
    let colors=gradient?[...cs.backgroundImage.matchAll(/rgb\((\d+), (\d+), (\d+)\)/g)].map(m=>m.slice(1).map(Number)):[rgb(cs.color)];
    if(!colors.length||!colors[0])throw Error('Missing actual text color');
    while(walker.nextNode()){
      const node=walker.currentNode;if(!node.textContent.trim())continue;
      const range=document.createRange();range.selectNodeContents(node);
      for(const r of range.getClientRects()) if(r.width>3&&r.height>3) for(const f of [.15,.5,.85]){
        const x=Math.floor(r.left+r.width*f),y=Math.floor(r.top+r.height*.5);
        if(x>=0&&x<innerWidth&&y>=0&&y<innerHeight)points.push([x,y]);
      }
    }
    const before=el.getAttribute('style');const children=[...el.querySelectorAll('span,strong,em')].map(e=>[e,e.getAttribute('style')]);
    for(const child of [el,...children.map(x=>x[0])]){child.style.setProperty('color','transparent','important');child.style.setProperty('-webkit-text-fill-color','transparent','important');if(gradient)child.style.setProperty('background-image','none','important');}
    window.__paintRestore=()=>{for(const [e,v] of [[el,before],...children])v===null?e.removeAttribute('style'):e.setAttribute('style',v);delete window.__paintRestore;};
    return {points,colors,text:el.innerText.slice(0,60)};
  },gradient);
  try{
    expect(entry.points.length,`no visible text coordinates: ${entry.text}`).toBeGreaterThan(0);
    const screenshot=await page.screenshot({animations:'disabled'});
    const result=await page.evaluate(async ({png,entry})=>{
      const b=await (await fetch('data:image/png;base64,'+png)).blob();const im=await createImageBitmap(b);const canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);
      function luminance(rgb){return rgb.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);}
      const ratios=entry.points.map(([x,y])=>{const bg=luminance(Array.from(ctx.getImageData(x,y,1,1).data));return Math.min(...entry.colors.map(c=>{let fg=luminance(c);return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)}));});
      return {min:Math.min(...ratios),samples:ratios.length};
    },{png:screenshot.toString('base64'),entry});
    expect(result.min,`${entry.text} (${result.samples} pixels)`).toBeGreaterThanOrEqual(minRatio);
  }finally{await page.evaluate(()=>window.__paintRestore?.());}
}
const routes=[['/','/portrait/'],['/hu/','/hu/portre/'],['/de-at/','/de-at/portrait/']];
for(const [home,portrait] of routes)for(const width of [390,1440])test(`approved opal and champagne actual contrast ${home} ${width}`,async({page})=>{
  test.setTimeout(120000);
  await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});await page.goto(home,{waitUntil:'domcontentloaded'});await page.evaluate(()=>document.fonts.ready);
  const reject=page.locator('.cookie.show [data-decline]');if(await reject.isVisible())await reject.click();
  const h=page.locator('.hero-copy-only h1');await expect(h).toHaveCSS('-webkit-text-fill-color','rgba(0, 0, 0, 0)');
  await contrastAtText(page,h,3,true);await contrastAtText(page,page.locator('#professional-continuity .structural-prose > p').first());
  await contrastAtText(page,page.locator('#professional-continuity .continuity-action a').first());
  await page.evaluate(()=>scrollTo(0,0));await page.locator('.menu-btn').click();await contrastAtText(page,page.locator('#bn-mega-menu [data-menu-group="prices"] > summary'),4.5);await page.locator('#bn-mega-menu [data-menu-group="services"] > summary').click();await contrastAtText(page,page.locator('#bn-mega-menu [data-menu-group="services"] a').first());await page.locator('.menu-btn').click();
  await page.goto(portrait,{waitUntil:'domcontentloaded'});await page.evaluate(()=>document.fonts.ready);await contrastAtText(page,page.locator('[data-service-first-fold] .eyebrow'));await contrastAtText(page,page.locator('[data-service-first-fold] .service-hero-links a').first());await contrastAtText(page,page.locator('[data-service-approach] h2'),4.5,true);
  await page.emulateMedia({forcedColors:'active'});await expect(page.locator('[data-service-approach] h2')).not.toHaveCSS('-webkit-text-fill-color','rgba(0, 0, 0, 0)');
});

for(const route of ['/requestaquote/','/hu/ajanlatkeres/','/de-at/anfrage/'])for(const width of [390,1440])test(`quote closing opal paint remains readable ${route} ${width}`,async({page})=>{
  test.setTimeout(120000);
  await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});await page.goto(route,{waitUntil:'domcontentloaded'});await page.evaluate(()=>document.fonts.ready);
  const reject=page.locator('.cookie.show [data-decline]');if(await reject.isVisible())await reject.click();
  const closing=page.locator('[data-quote-next-steps]');await expect(closing).toHaveCSS('background-image',/confluence\.svg.*radial-gradient.*linear-gradient/);
  const title=page.locator('.quote-hero h1');
  await expect(title).toHaveCSS('color','rgb(244, 246, 251)');
  await expect(title).toHaveCSS('-webkit-text-fill-color','rgba(0, 0, 0, 0)');
  await expect(title).toHaveCSS('background-clip','text');
  await contrastAtText(page,title,4.5,true);
  await contrastAtText(page,closing.locator('h2'),4.5,true);
  await contrastAtText(page,closing.locator('p').first(),4.5);
});

const totalRoutes=[
  ['/requestaquote/','/monthly-photography/'],
  ['/hu/ajanlatkeres/','/hu/havi-ceges-fotokeret/'],
  ['/de-at/anfrage/','/de-at/fotografie-monatskontingent/']
];
for(const [occasional,monthly] of totalRoutes)for(const width of [320,390,1440])test(`occasional estimate matches monthly paint ${occasional} ${width}`,async({page})=>{
  test.setTimeout(120000);
  await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(monthly,{waitUntil:'domcontentloaded'});
  const monthlyPaint=await page.locator('.plan-running-total').evaluate(el=>getComputedStyle(el).backgroundImage);
  expect(monthlyPaint).toContain('calibration.svg');
  await page.goto(occasional,{waitUntil:'domcontentloaded'});await page.evaluate(()=>document.fonts.ready);
  const reject=page.locator('.cookie.show [data-decline]');if(await reject.isVisible())await reject.click();
  const total=page.locator('[data-quote-summary]');
  await expect(total).toHaveCSS('background-image',monthlyPaint);
  await contrastAtText(page,total.locator('.eyebrow'));
  await contrastAtText(page,total.locator('[data-estimate-gross]'));
  if(await total.locator('dl').isVisible()){
    await contrastAtText(page,total.locator('dt').first());
    await contrastAtText(page,total.locator('dd').first());
  }
  await page.emulateMedia({forcedColors:'active'});
  await expect(total).not.toHaveCSS('background-image',monthlyPaint);
});
