import {test,expect} from '@playwright/test';

const editions=[
 ['/','main #services','h2'],
 ['/hu/rendezvenyreferenciak/','.event-reference-site-hero','h1'],
 ['/de-at/brand/','[data-service-first-fold]','h1'],
 ['/event-photography/','[data-service-first-fold]','h1'],
];
test.beforeEach(async({page})=>{
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    return ['localhost','127.0.0.1'].includes(url.hostname)&&route.request().method()==='GET'?route.continue():route.abort();
  });
});
async function positionAt(host,offset){
  await host.evaluate(async(el,n)=>{
    const y=scrollY+el.getBoundingClientRect().top+n;
    window.scrollTo({top:y,behavior:'instant'});
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  },offset);
}
for(const [route,scope,caption] of editions)for(const [width,height] of [[390,844],[1024,768],[1440,900]]){
  test(`only scoped decorative ink moves and never crosses its aperture: ${route} ${width}`,async({page})=>{
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.setViewportSize({width,height});
    await page.goto(route,{waitUntil:'domcontentloaded'});
    const consent=page.locator('.cookie.show [data-decline]');
    if(await consent.isVisible())await consent.click();
    const host=page.locator(scope);
    await expect(host).toHaveAttribute('data-bn-diagonal-motion',/^(image|service)$/);
    const clip=host.locator(':scope > .bn-diagonal-motion-clip');
    await expect(clip).toHaveAttribute('aria-hidden','true');
    const capture=()=>host.evaluate((el,caption)=>{
      const ink=el.querySelector(':scope > .bn-diagonal-motion-clip > .bn-diagonal-motion-ink');
      const clip=ink?.parentElement;
      const frame=el.getBoundingClientRect(), title=el.querySelector(caption).getBoundingClientRect();
      const p=clip?.getBoundingClientRect(), style=ink&&getComputedStyle(ink);
      return {scrollY:scrollY,w:frame.width,h:frame.height,fore:[title.x-frame.x,title.y-frame.y,title.width,title.height],
        shift:style?new DOMMatrix(style.transform).m42:null,mask:clip&&getComputedStyle(clip).maskImage,
        pointer:clip&&getComputedStyle(clip).pointerEvents,clip:p?[p.top-frame.top,p.bottom-frame.bottom]:null,clipWidth:p?.width,
        overflow:document.documentElement.scrollWidth-innerWidth,background:getComputedStyle(el).backgroundImage};
    },caption);
    // The existing one-off editorial entrance is independent. Measure the
    // scroll layer after that transition, not in the middle of initial reveal.
    await host.locator(caption).first().scrollIntoViewIfNeeded();
    await host.locator(caption).first().evaluate(async title=>{
      await document.fonts.ready;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const clips=[];
      for(let node=title;node&&!node.hasAttribute('data-bn-diagonal-motion');node=node.parentElement){
        clips.push(...node.getAnimations().filter(a=>a.playState==='running'&&a.timeline===document.timeline));
      }
      await Promise.allSettled(clips.map(a=>a.finished));
    });
    await positionAt(host,-height*.35);
    const first=await capture();
    await positionAt(host,height*.32);
    const second=await capture();
    expect(second.scrollY-first.scrollY).toBeGreaterThan(80);
    expect(Math.abs(first.shift-second.shift)).toBeGreaterThan(.6);
    expect(Math.max(Math.abs(first.shift),Math.abs(second.shift))).toBeLessThanOrEqual(12);
    expect(second.fore).toEqual(first.fore);
    expect(second).toMatchObject({w:first.w,h:first.h,pointer:'none',overflow:0});
    expect(second.clip.every(p=>Math.abs(p)<2)).toBe(true);
    expect(second.mask).toMatch(/rgba\(0, 0, 0, 0\) 98%/);

    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(clip).toHaveCount(0);
    const after=await capture();
    expect(after.fore).toEqual(second.fore);
    expect(after).toMatchObject({w:second.w,h:second.h,shift:null,overflow:0});
    if(!scope.includes('data-service'))expect(after.background).toContain('/brand/diagonal/');
  });
}
test('without native timeline support the original static fade stays in place',async({page})=>{
  await page.addInitScript(()=>{
    const supported=CSS.supports.bind(CSS);
    CSS.supports=(name,value)=>name==='animation-timeline'?false:supported(name,value);
  });
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/event-references/',{waitUntil:'domcontentloaded'});
  const hero=page.locator('.event-reference-site-hero');
  await expect(hero).not.toHaveAttribute('data-bn-diagonal-motion');
  await expect(hero).toHaveCSS('background-image',/blue-index\.svg/);
  await expect(hero).toHaveCSS('background-size',/auto, 100% 100%/);
  await expect(hero).not.toHaveCSS('background-image',/navy-rail-fade/);
});

test('sparse upper strokes fade on the photographed home and portrait surfaces',async({page})=>{
  await page.setViewportSize({width:1180,height:820});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await expect(page.locator('.hero-copy-only')).toHaveCSS('background-image',/blue-fold\.svg\?v=quiet-v8-large-arcs/);
  await expect(page.locator('#services')).toHaveCSS('background-image',/paper-fold\.svg\?v=quiet-v8-large-arcs/);
  await page.goto('/portrait/',{waitUntil:'domcontentloaded'});
  for(const scope of ['[data-service-first-fold]']){
    const el=page.locator(scope);
    await expect(el).not.toHaveAttribute('data-bn-diagonal-motion');
    const ink=await el.evaluate(e=>{
      const s=getComputedStyle(e,'::before');
      return {image:s.backgroundImage,mask:s.maskImage,repeat:s.backgroundRepeat};
    });
    expect(ink.image).toMatch(/blue-index\.svg\?v=quiet-v8-large-arcs/);
    expect(ink.image).not.toContain('repeating-linear-gradient');
    expect(ink.mask).toMatch(/rgba\(0, 0, 0, 0\) 98%/);
    expect(ink.repeat).toBe('no-repeat');
  }
  const approach=page.locator('[data-service-approach][data-surface="soft"]');
  await expect(approach).toHaveCSS('background-color','rgb(238, 236, 231)');
  await expect(approach).toHaveCSS('background-image',/^url\(.*paper-mount\.svg.*linear-gradient\(.*90%\), linear-gradient\(135deg,/);
  await expect(page.locator('[data-service-decisions]')).toHaveCSS('background-color','rgb(255, 255, 255)');
  for(const name of ['blue-index','blue-fold','paper-fold','navy-rail-fade','paper-rail-fade']){
    const asset=await page.evaluate(async(name)=>{
      const text=await (await fetch('/assets/img/brand/diagonal/'+name+'.svg')).text();
      const svg=new DOMParser().parseFromString(text,'image/svg+xml');
      return {paths:svg.querySelectorAll('path').length,pattern:svg.querySelector('pattern')!==null,tail:svg.querySelector('stop[stop-opacity="0"]')?.getAttribute('offset')};
    },name);
    expect(asset,{name}).toEqual({paths:3,pattern:false,tail:'88%'});
  }
});

for(const route of ['/requestaquote/','/hu/ajanlatkeres/','/de-at/anfrage/']){
  test(`quote decoration stays behind the copy without an image: ${route}`,async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto(route,{waitUntil:'domcontentloaded'});
    const hero=page.locator('.quote-hero[data-bn-hero-edition]');
    await expect(page.locator('#quote-calculator form[data-smart-quote]')).toHaveCount(1);
    const genericClips=page.locator('.bn-diagonal-motion-clip');
    await expect(genericClips).toHaveCount(0);
    const capture=()=>hero.evaluate(el=>{
      const ink=getComputedStyle(el,'::after');
      const heading=el.querySelector('h1'), bounds=heading.getBoundingClientRect();
      return { ink:ink.backgroundImage, position:ink.backgroundPositionY,
        animation:ink.animationName, mask:ink.maskImage, pointer:ink.pointerEvents,
        hero:getComputedStyle(el).backgroundImage, heading:[bounds.x,bounds.width,bounds.height] };
    });
    const first=await capture();
    expect(first.ink.match(/radial-gradient/g)).toHaveLength(3);
    expect(first.ink).not.toContain('url(');
    expect(first.hero).not.toContain('url(');
    expect(first.mask).toMatch(/rgba\(0, 0, 0, 0\) 82%/);
    expect(first.pointer).toBe('none');
    expect(first.animation).toBe('bn-quote-ink-drift');
    await positionAt(hero,180);
    const second=await capture();
    expect(second.position).not.toBe(first.position);
    await expect(genericClips).toHaveCount(0);
    expect(second.heading).toEqual(first.heading);
    await page.emulateMedia({reducedMotion:'reduce'});
    expect((await capture()).animation).toBe('none');
    await page.emulateMedia({forcedColors:'active'});
    expect((await capture()).ink).toBe('none');
  });
}
