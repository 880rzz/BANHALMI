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
  await expect(async()=>{
    await loc.hover();
    const hovered=await read(loc);
    expect(hovered).toMatchObject({color:expected.color,background:expected.hover,image:'none',edge:expected.color,thickness:'1px',width:initial.width,height:initial.height});
    expect(contrast(hovered.color,hovered.background)).toBeGreaterThanOrEqual(4.5);
  }).toPass({timeout:4000});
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
    const engagement=page.locator('.hero-copy-only .home-photography-paths');
    const oneOff=engagement.locator('a[data-photography-path="occasional"]');
    const recurring=engagement.locator('a[data-photography-path="monthly"]');
    const overview=page.locator('.hero-copy-only .home-hero-service-band a.btn-link');
    const routes={
      '/':['/requestaquote/','/monthly-photography/','/services-2027/'],
      '/hu/':['/hu/ajanlatkeres/','/hu/havi-ceges-fotokeret/','/hu/szolgaltatasok-2027/'],
      '/de-at/':['/de-at/anfrage/','/de-at/fotografie-monatskontingent/','/de-at/leistungen-2027/']
    }[home];
    await expect(oneOff).toHaveAttribute('href',routes[0]);
    await expect(recurring).toHaveAttribute('href',routes[1]);
    if(home==='/hu/') {
      await expect(recurring.locator('span')).toHaveText('Hosszú távú együttműködés');
      await expect(recurring.locator('strong')).toHaveText('Havi fotókeret');
    }
    await expect(overview).toHaveAttribute('href',routes[2]);
    for(const action of [oneOff,recurring])await checkAction(page,action,theming.dark);
    const [main,next,plain,headline]=await Promise.all([oneOff.boundingBox(),recurring.boundingBox(),overview.boundingBox(),page.locator('.hero-copy-only h1').boundingBox()]);
    expect(Math.abs(main.x-plain.x)).toBeLessThan(1);
    expect(Math.abs(main.x-headline.x)).toBeLessThan(1);
    if(viewport.width===390){
      expect(Math.abs(main.x-next.x)).toBeLessThan(1);expect(next.y>=main.y+main.height).toBe(true);
    }else{
      expect(Math.abs(main.y-next.y)).toBeLessThan(1);expect(next.x>=main.x+main.width).toBe(true);
    }
    await expect(overview).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
    await expect(overview).toHaveCSS('border-top-width','0px');
    expect(await overview.evaluate(a=>getComputedStyle(a,'::after').content)).toContain('›');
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

const serviceMediaRoutes=[
 ['portrait', '/portrait/','/de-at/portrait/','/hu/portre/'],
 ['brand','/lifestyle/','/de-at/brand/','/hu/brand/'],
 ['event','/event-photography/','/de-at/eventfotografie/','/hu/rendezvenyfotozas/'],
 ['artist','/fine-art/','/de-at/fine-art/','/hu/muveszi-fotografia/']
];
for(const [kind,...routes] of serviceMediaRoutes)for(const route of routes)for(const [width,height] of [[320,720],[390,844],[820,1180],[1024,768],[1440,900],[2560,1440]]){
  test(`service hero shows original ${kind} frame and the navy overlay ends above the bottom: ${route} ${width}×${height}`,async({page})=>{
    await page.setViewportSize({width,height});
    await page.goto(route,{waitUntil:'domcontentloaded'});
    const hero=page.locator(`[data-service-first-fold="${kind}"]`);
    const photo=hero.locator(kind==='event'?'.youtube-poster > img':'.service-hero-image img');
    const geometry=await photo.evaluate(async img=>{
      await img.decode();
      const f=img.closest('figure'), box=f.getBoundingClientRect(), media=img.getBoundingClientRect();
      const css=getComputedStyle(f), cssImage=getComputedStyle(img), pseudo=getComputedStyle(f,'::after');
      const borders=['Top','Bottom','Left','Right'].map(side=>parseFloat(css['border'+side+'Width']));
      return {shown:[media.width,media.height],natural:[img.naturalWidth,img.naturalHeight],
        inline:[media.left-box.left-borders[2],box.right-media.right-borders[3]],
        block:[media.top-box.top-borders[0],box.bottom-media.bottom-borders[1]],
        filler:css.backgroundColor,crop:cssImage.objectFit,sweep:pseudo.content,view:innerWidth,scroll:document.documentElement.scrollWidth};
    });
    expect(geometry.natural.every(n=>n>0)).toBe(true);
    expect(geometry.shown.every(n=>n>0)).toBe(true);
    expect(geometry.inline.concat(geometry.block).every(n=>Math.abs(n)<1)).toBe(true);
    expect(geometry).toMatchObject({sweep:'none',view:width,scroll:width});
    if(kind==='event'){
      // YouTube's 480×360 export contains the full 16:9 still between black
      // bars; the presentation crops only those empty pixels, not the photo.
      const content=await photo.evaluate(img=>{
        const w=img.naturalWidth,h=img.naturalHeight, canvas=document.createElement('canvas');
        Object.assign(canvas,{width:w,height:h});
        const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
        const nonBlack=y=>{const a=ctx.getImageData(0,y,w,1).data;let count=0;for(let i=0;i<a.length;i+=4)if(Math.max(a[i],a[i+1],a[i+2])>=10)count++;return count;};
        let first=0,last=h-1;while(first<h&&!nonBlack(first))first++;while(last>=0&&!nonBlack(last))last--;
        return [w,first,last];
      });
      expect(content).toEqual([480,45,314]);
      expect(Math.abs(geometry.shown[0]/geometry.shown[1]-16/9)).toBeLessThan(.015);
      expect(geometry).toMatchObject({crop:'cover',filler:'rgb(18, 36, 60)'});
    }else{
      expect(Math.abs(geometry.shown[0]/geometry.shown[1]-geometry.natural[0]/geometry.natural[1])).toBeLessThan(.015);
      expect(geometry).toMatchObject({crop:'contain',filler:'rgba(0, 0, 0, 0)'});
    }
    const panels=page.locator('main > [data-service-first-fold], main section[data-service-approach][data-surface="dark"]');
    await expect(panels).toHaveCount(2);
    for(const panel of await panels.all()){
      const layer=await panel.evaluate(el=>{
        const under=getComputedStyle(el), ink=getComputedStyle(el,'::before');
        return {base:under.backgroundColor,priorOverlay:under.backgroundImage,ink:ink.backgroundImage,
          mask:ink.maskImage,inset:ink.inset,position:ink.position,pointerEvents:ink.pointerEvents};
      });
      expect(layer).toMatchObject({base:'rgb(16, 32, 55)',priorOverlay:'none',inset:'0px',position:'absolute',pointerEvents:'none'});
      expect(layer.ink).toContain('45deg');
      expect(layer.mask).toMatch(/rgba\(0, 0, 0, 0\) 98%/);
    }
    if(kind==='event')await expect(page.locator('#event-showreel-dialog')).toBeHidden();
  });
}

const readingRoutes=[
 ['/fine-art/','/faq/','/monthly-photography/','/about/','/event-references/','/terms-conditions/'],
 ['/de-at/fine-art/','/de-at/faq/','/de-at/fotografie-monatskontingent/','/de-at/werk/','/de-at/eventreferenzen/','/de-at/agb/'],
 ['/hu/muveszi-fotografia/','/hu/gyik/','/hu/havi-ceges-fotokeret/','/hu/eletmu/','/hu/rendezvenyreferenciak/','/hu/aszf/']
];
const firstTextX=loc=>loc.evaluate(el=>{
  const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const n=walker.currentNode, i=n.textContent.search(/\S/);
    if(i<0)continue;
    const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);
    const p=r.getBoundingClientRect();
    if(p.width)return p.left;
  }
  throw Error('No visible text in '+el.tagName);
});
async function openByKeyboard(disclosure){
  const summary=disclosure.locator(':scope > summary');
  await summary.press('Enter');
  await expect(disclosure).toHaveAttribute('open','');
  expect((await summary.boundingBox()).height).toBeGreaterThanOrEqual(44);
  return summary;
}
for(const [fine,faq,monthly,bio,archive,terms] of readingRoutes)for(const [width,height] of [[390,844],[1024,768],[1440,900]]){
  test(`editorial text shares the reading edge and nested destinations use their painted surface: ${fine} ${width}`,async({page})=>{
    await page.setViewportSize({width,height});
    await page.goto(fine,{waitUntil:'domcontentloaded'});
    const consent=page.locator('.cookie.show [data-decline]');
    if(await consent.isVisible())await consent.click();
    const decision=page.locator('.service-decision[data-service-decision="4"]');
    const summary=await openByKeyboard(decision);
    const heading=decision.locator('#private-conversation h2');
    const prose=decision.locator('p[data-photography-method]');
    const cta=decision.locator('#personal-fine-art');
    const rail=await firstTextX(summary);
    expect(Math.abs(await firstTextX(heading)-rail)).toBeLessThan(1);
    expect(Math.abs(await firstTextX(prose)-rail)).toBeLessThan(1);
    expect(Math.abs((await cta.boundingBox()).x-rail)).toBeLessThan(1);
    const labelInset=await cta.evaluate(a=>parseFloat(getComputedStyle(a).paddingInlineStart)+parseFloat(getComputedStyle(a).borderInlineStartWidth));
    expect(Math.abs(await firstTextX(cta)-rail-labelInset)).toBeLessThan(1);
    await checkAction(page,cta,theming.light);

    await page.goto(faq,{waitUntil:'domcontentloaded'});
    const questions=[];
    for(const f of ['.faq-item','.customer-intent-faq .faq-list > details','.faq > details']){
      const current=page.locator(f).first();
      const q=await openByKeyboard(current);
      const answer=current.locator(':scope > p').first();
      const start=await firstTextX(q);
      questions.push(start);
      expect(Math.abs(await firstTextX(answer)-start)).toBeLessThan(1);
    }
    expect(Math.max(...questions)-Math.min(...questions)).toBeLessThan(1);

    await page.goto(monthly,{waitUntil:'domcontentloaded'});
    const plan=page.locator('.plan-details').first();
    const planSummary=await openByKeyboard(plan);
    expect(Math.abs(await firstTextX(planSummary)-await firstTextX(plan.locator(':scope > p').first()))).toBeLessThan(1);
    await checkAction(page,planSummary,theming.light);

    await page.goto(bio,{waitUntil:'domcontentloaded'});
    const reviews=page.locator('.review-drawer');
    const reviewSummary=await openByKeyboard(reviews);
    expect(Math.abs(await firstTextX(reviewSummary)-await firstTextX(reviews.locator(':scope > h2')))).toBeLessThan(1);
    expect(Math.abs(await firstTextX(reviewSummary)-await firstTextX(reviews.locator(':scope > p').first()))).toBeLessThan(1);

    await page.goto(archive,{waitUntil:'domcontentloaded'});
    const wiki=page.locator('.reference-menu a');
    await checkAction(page,wiki,theming.dark);
    await wiki.click();
    const back=page.locator('.wiki-reference-return a').first();
    await checkAction(page,back,theming.light);
    await back.click();
    const source=page.locator('#public-reference-2026 .reference-source-disclosure').first();
    const sourceSummary=await openByKeyboard(source);
    const sourceLink=source.locator('a').first();
    expect(Math.abs(await firstTextX(sourceSummary)-await firstTextX(sourceLink))).toBeLessThan(1);
    await expect(sourceLink).toHaveCSS('background-color','rgba(0, 0, 0, 0)');

    await page.goto(terms,{waitUntil:'domcontentloaded'});
    await checkAction(page,page.locator('main a.button').first(),theming.light);
  });
}
