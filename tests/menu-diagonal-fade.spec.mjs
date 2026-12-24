import { test, expect } from '@playwright/test';

const editions=['/','/hu/','/de-at/'];
const sizes=[{width:390,height:844},{width:1024,height:420},{width:1440,height:900}];

async function menuPaint(page,menu){
  const box=await menu.boundingBox();
  const clip={x:box.x,y:box.y,width:box.width,height:box.height};
  const paint=await page.screenshot({clip,animations:'disabled'});
  // Remove only the new ornament layer, not the solid background or content.
  const baseline=await page.addStyleTag({content:'html body #bn-mega-menu::before{display:none!important}'});
  const plain=await page.screenshot({clip,animations:'disabled'});
  await baseline.evaluate(el=>el.remove());
  return page.evaluate(async ({paint,plain})=>{
    async function pixels(value){
      const response=await fetch('data:image/png;base64,'+value);
      const image=await createImageBitmap(await response.blob());
      const canvas=document.createElement('canvas');
      canvas.width=image.width;
      canvas.height=image.height;
      const context=canvas.getContext('2d',{willReadFrequently:true});
      context.drawImage(image,0,0);
      return context.getImageData(0,0,canvas.width,canvas.height);
    }
    const a=await pixels(paint),b=await pixels(plain);
    let changed=0, lower=0, bottom=0, highest=0;
    for(let i=0;i<a.data.length;i+=4){
      const alphaDiff=Math.max(Math.abs(a.data[i]-b.data[i]),Math.abs(a.data[i+1]-b.data[i+1]),Math.abs(a.data[i+2]-b.data[i+2]));
      if(!alphaDiff)continue;
      changed++;
      const relativeY=Math.floor(i/4/a.width)/a.height;
      if(relativeY>=.78)lower=Math.max(lower,alphaDiff);
      if(relativeY>=.90)bottom=Math.max(bottom,alphaDiff);
      highest=Math.max(highest,alphaDiff);
    }
    return {coverage:changed/(a.width*a.height),lower,bottom,highest};
  }, {paint:paint.toString('base64'),plain:plain.toString('base64')});
}

for(const locale of editions)for(const viewport of sizes){
  test(`faint large menu arcs fade into the approved petrol base: ${locale} ${viewport.width}×${viewport.height}`,async({page})=>{
    await page.setViewportSize(viewport);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto(locale,{waitUntil:'domcontentloaded'});
    const trigger=page.locator('.site-header .menu-btn'),menu=page.locator('#bn-mega-menu');
    await trigger.press('Enter');
    await expect(menu.locator('details[open]')).toHaveCount(0);
    const seal=menu.locator('.bn-mega-seal');
    const words={'/':['The Art of Presence. Making what matters visible.','Since 1999'],'/hu/':['A jelenlét művészete. Láthatóvá tenni, ami számít.','1999 óta'],'/de-at/':['Die Kunst der Präsenz. Sichtbar machen, was zählt.','Seit 1999']}[locale];
    await expect(seal.locator('.bn-mega-signature')).toHaveText(words[0]);
    await expect(seal.locator('.bn-mega-since')).toHaveText(words[1]);
    await expect(seal.locator('.bn-mega-since')).toHaveCSS('color','rgb(243, 217, 161)');
    await expect(seal.locator('.bn-mega-since')).toHaveCSS('font-weight','400');
    const stampSize=await seal.locator('.bn-mega-since').evaluate(el=>parseFloat(getComputedStyle(el).fontSize));expect(stampSize).toBeGreaterThanOrEqual(10);expect(stampSize).toBeLessThanOrEqual(12);
    const initial=await menu.evaluate(el=>({overflow:el.scrollHeight-el.clientHeight,visible:el.querySelector('.bn-mega-since').getBoundingClientRect().bottom<=el.getBoundingClientRect().bottom+1}));
    expect(initial.overflow).toBeLessThanOrEqual(1);expect(initial.visible).toBe(true);
    const center=await seal.locator('.bn-mega-since').evaluate(el=>{const r=el.getBoundingClientRect(),m=el.closest('#bn-mega-menu').getBoundingClientRect();return Math.abs(r.left+r.width/2-(m.left+m.width/2));});
    expect(center).toBeLessThanOrEqual(2);


    await page.evaluate(()=>document.fonts.ready);
    const style=await menu.evaluate(element=>{
      const paint=getComputedStyle(element,'::before');
      return {base:getComputedStyle(element).backgroundImage,pointer:paint.pointerEvents,pin:paint.position,
        shape:paint.backgroundImage,scrollWidth:element.scrollWidth,clientWidth:element.clientWidth};
    });
    expect(style.base).toContain('radial-gradient(66% 80% at 98% 76%, rgba(20, 146, 140, 0.9), rgba(20, 146, 140, 0) 100%)');
    expect(style.base).toContain('linear-gradient(112deg, rgb(27, 99, 92) 0%, rgb(20, 58, 53) 42%, rgb(11, 91, 89) 57%, rgb(12, 115, 115) 100%)');
    expect(style.base).toMatch(/linear-gradient\(rgba\(20, 58, 53, 0.56\) 0%, rgba\(20, 58, 53, 0.56\) (70|100)%/);
    expect(style.pointer).toBe('none');
    expect(style.pin).toBe('fixed');
    expect(style.shape).toMatch(/blue-register\.svg\?v=quiet-v8-large-arcs/);expect(style.shape).not.toContain('repeating-linear-gradient');
    expect(style.scrollWidth).toBe(style.clientWidth);
    // Readable gold is deliberately distinct from the original gold icon.
    const priced=menu.locator('[data-menu-group="prices"] > summary');
    await expect(priced).toHaveCSS('color','rgb(234, 213, 163)');
    const L=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
    const gold=L([234,213,163]);
    // Conservative composite of *all* four hero stops and the separate opal
    // highlight beneath the 56% reading veil, plus the 7-channel arc tolerance.
    for(const rgb of [[27,99,92],[20,58,53],[11,91,89],[12,115,115],[20,146,140]]){
      const brightest=L(rgb.map((v,i)=>Math.min(255,Math.round(v*.44+[20,58,53][i]*.56)+7)));
      expect((gold+.05)/(brightest+.05)).toBeGreaterThanOrEqual(4.5);
    }
    expect(await priced.evaluate(el=>getComputedStyle(el,'::before').backgroundColor)).toBe('rgb(227, 197, 82)');

    const image=await menuPaint(page,menu);
    expect(image.coverage).toBeGreaterThan(.002);
    expect(image.coverage).toBeLessThan(.045);
    expect(image.highest).toBeLessThanOrEqual(7);
    expect(image.lower).toBeLessThanOrEqual(2);
    expect(image.bottom).toBe(0);

    const services=menu.locator('[data-menu-group="services"] summary');
    const contact=menu.locator('[data-menu-group="contact"] summary');
    await services.press('Enter');
    await expect(menu.locator('details[open]')).toHaveCount(1);
    await contact.press('Enter');
    await expect(menu.locator('details[open]')).toHaveCount(viewport.width>=960?2:1);
    if(viewport.width===1024)await menu.locator('[data-menu-group="about"] summary').press('Enter');
    const phone=menu.locator('a[data-menu-contact-role="phone"]');
    await phone.focus();
    await expect(phone).toBeInViewport();
    if(viewport.width===1024){
      expect(await menu.evaluate(element=>element.scrollTop)).toBeGreaterThan(0);
      expect((await menuPaint(page,menu)).bottom).toBe(0);
    }
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
  });
}

test('forced colors keep the menu surface and controls without decorative paint',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.emulateMedia({forcedColors:'active'});
  await page.goto('/',{waitUntil:'domcontentloaded'});
  const trigger=page.locator('.site-header .menu-btn');
  await trigger.click();
  const menu=page.locator('#bn-mega-menu');
  await expect(menu.locator('summary')).toHaveCount(6);
  expect(await menu.evaluate(el=>({ornament:getComputedStyle(el,'::before').display,image:getComputedStyle(el).backgroundImage})))
    .toEqual({ornament:'none',image:'none'});
  await menu.locator('[data-menu-group="services"] summary').press('Enter');
  await expect(menu.locator('details[open]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});
