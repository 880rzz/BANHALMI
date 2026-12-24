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
    await page.evaluate(()=>document.fonts.ready);
    const style=await menu.evaluate(element=>{
      const paint=getComputedStyle(element,'::before');
      return {base:getComputedStyle(element).backgroundImage,pointer:paint.pointerEvents,pin:paint.position,
        shape:paint.backgroundImage,scrollWidth:element.scrollWidth,clientWidth:element.clientWidth};
    });
    expect(style.base).toBe('linear-gradient(165deg, rgb(36, 73, 68) 0%, rgb(32, 69, 64) 58%, rgb(28, 59, 56) 100%)');
    expect(style.pointer).toBe('none');
    expect(style.pin).toBe('fixed');
    expect(style.shape).toMatch(/blue-register\.svg\?v=quiet-v8-large-arcs/);expect(style.shape).not.toContain('repeating-linear-gradient');
    expect(style.scrollWidth).toBe(style.clientWidth);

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
