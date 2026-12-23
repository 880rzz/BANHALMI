import {test, expect} from '@playwright/test';
import {createHash} from 'node:crypto';

const locales=[
  {routes:['/portrait/','/lifestyle/','/event-photography/'],title:'Pricing & packages',labels:['References','Monthly plan · Vienna firms','One-off quote'],ref:'/event-references/',monthly:'/monthly-photography/',quote:'/requestaquote/'},
  {routes:['/hu/portre/','/hu/brand/','/hu/rendezvenyfotozas/'],title:'Árak és csomagajánlatok',labels:['Referenciák','Havi keret · bécsi cégek','Alkalmi ajánlat'],ref:'/hu/rendezvenyreferenciak/',monthly:'/hu/havi-ceges-fotokeret/',quote:'/hu/ajanlatkeres/'},
  {routes:['/de-at/portrait/','/de-at/brand/','/de-at/eventfotografie/'],title:'Preise & Pakete',labels:['Referenzen','Monatsplan · Wiener Firmen','Einmaliges Angebot'],ref:'/de-at/eventreferenzen/',monthly:'/de-at/fotografie-monatskontingent/',quote:'/de-at/anfrage/'}
];
const portraitOrder='5d5a3928fa70055c9df456e58d2e3a519c1a6882013b85c6297a739c29f93727';
const spread=values=>Math.max(...values)-Math.min(...values);

for(const {routes,title,labels,ref,monthly,quote} of locales)for(const route of routes)for(const width of [390,1440,1920]){
  const desktop=width>=1440;
  test(`${route} ${width}: readable next steps and ordered portrait gallery`,async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto(route,{waitUntil:'domcontentloaded'});
    const decline=page.locator('.cookie.show [data-decline]');
    if(await decline.isVisible())await decline.click();
    await page.evaluate(()=>document.fonts.ready);
    const hero=page.locator('main > [data-service-first-fold]');
    const navigation=hero.locator('[data-service-pain] + [data-service-hero-links]');
    const links=navigation.locator('a');
    await expect(navigation).toHaveCount(1);
    await expect(links).toHaveCount(3);
    await expect(links).toHaveText(labels);
    await expect(links.nth(0)).toHaveAttribute('href',ref);
    await expect(links.nth(1)).toHaveAttribute('href',monthly);
    const kind=routes.indexOf(route);
    const query=['?service=portrait','?service=brand&brand_duration=brand120','?service=event'][kind];
    await expect(links.nth(2)).toHaveAttribute('href',quote+query+'#quote-calculator');
    await expect(page.locator('main .service-archive-link a')).toHaveCount(1);
    await expect(page.locator('main .service-closing .service-archive-link')).toHaveCount(0);
    const geometry=await navigation.evaluate(el=>{
      const r=el.getBoundingClientRect(),lead=el.previousElementSibling.getBoundingClientRect();
      return {x:r.x,gap:r.top-lead.bottom,leadX:lead.x,right:r.right,links:[...el.querySelectorAll('a')].map(a=>{const b=a.getBoundingClientRect(),s=getComputedStyle(a);return {x:b.x,right:b.right,h:b.height,style:s.backgroundImage,bg:s.backgroundColor,border:s.borderTopWidth,underline:s.textDecorationLine,btn:a.classList.contains('btn'),color:s.color};})};
    });
    expect(Math.abs(geometry.x-geometry.leadX)).toBeLessThan(1);
    expect(geometry.gap).toBeGreaterThanOrEqual(17);
    expect(Math.abs(geometry.links[0].x-geometry.leadX)).toBeLessThan(1);
    for(const a of geometry.links) {
      expect(a.h).toBeGreaterThanOrEqual(43.5);
      expect(a.x).toBeGreaterThanOrEqual(geometry.x-.5);
      expect(a.right).toBeLessThanOrEqual(geometry.right+.5);
      expect(a.style).toBe('none');expect(a.bg).toBe('rgba(0, 0, 0, 0)');
      expect(a.border).toBe('0px');expect(a.underline).toContain('underline');expect(a.btn).toBe(false);
      expect(a.color).toBe('rgb(243, 217, 161)');
    }
    const section=page.locator('main > #next-step.next-step-selector');
    const cards=section.locator(':scope > .wrap > .cards > .card');
    await expect(cards).toHaveCount(3);
    const heading=cards.first().locator('h3');
    await expect(heading).toHaveText(title);
    expect(await heading.evaluate(el=>getComputedStyle(el,'::after').content)).toBe('none');
    const surface=await section.evaluate(el=>{const s=getComputedStyle(el);return {image:s.backgroundImage,size:s.backgroundSize,repeat:s.backgroundRepeat};});
    expect(surface.image).toContain('gradient(');
    expect(surface.size.split(',').every(s=>s.trim()==='100% 100%')).toBe(true);
    expect(surface.repeat.split(',').every(s=>s.trim()==='no-repeat')).toBe(true);
    const bounds=await cards.evaluateAll(els=>els.map(el=>{const {x,y,width,height}=el.getBoundingClientRect();return {x,y,width,height};}));
    expect(bounds.every(r=>r.width>0&&r.height>0)).toBe(true);
    if(desktop){
      expect(spread(bounds.map(r=>r.y))).toBeLessThan(1);
      expect(spread(bounds.map(r=>r.width))).toBeLessThan(1);
      expect(spread(bounds.map(r=>r.height))).toBeLessThan(1);
      for(let j=1;j<3;j++)expect(bounds[j].x).toBeGreaterThanOrEqual(bounds[j-1].x+bounds[j-1].width);
    }else{
      expect(spread(bounds.map(r=>r.x))).toBeLessThan(1);
      for(let j=1;j<3;j++)expect(bounds[j].y).toBeGreaterThanOrEqual(bounds[j-1].y+bounds[j-1].height);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if(route!==routes[0])return;
    const gallery=page.locator('#selected-work .collage-gallery[data-portrait-gallery-balanced]');
    const groups=gallery.locator(':scope > .portrait-gallery-column');
    const tiles=gallery.locator('[data-lightbox-src]');
    await expect(groups).toHaveCount(3);
    await expect(tiles).toHaveCount(81);
    expect(await groups.evaluateAll(els=>els.map(el=>el.querySelectorAll('figure').length))).toEqual([28,24,29]);
    const order=await tiles.evaluateAll(els=>els.map(el=>el.getAttribute('data-lightbox-src')));
    expect(createHash('sha256').update(JSON.stringify(order)).digest('hex')).toBe(portraitOrder);
    const images=await gallery.locator('figure img').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,w:r.width,h:r.height,intrinsicW:Number(el.getAttribute('width')),intrinsicH:Number(el.getAttribute('height')),naturalW:el.naturalWidth,naturalH:el.naturalHeight,fit:getComputedStyle(el).objectFit};}));
    expect(images).toHaveLength(81);
    // Responsive derivative dimensions are integer-rounded. Contain must never crop,
    // and the CSS image box must match the decoded ratio within two CSS pixels.
    for(const im of images){expect(im.intrinsicW).toBeGreaterThan(0);expect(im.intrinsicH).toBeGreaterThan(0);const nativeRatio=im.naturalW&&im.naturalH?im.naturalW/im.naturalH:im.intrinsicW/im.intrinsicH;expect(im.fit).toBe('contain');expect(Math.abs(im.h-im.w/nativeRatio)).toBeLessThanOrEqual(2);}
    if(desktop){
      const bottoms=await groups.evaluateAll(els=>els.map(el=>el.getBoundingClientRect().bottom));
      expect(spread(bottoms)).toBeLessThanOrEqual(20);
    }else expect(spread(images.map(im=>im.x))).toBeLessThan(1);
    if(width===1920||width===390){
      const lb=page.locator('[data-universal-lightbox]');
      for(const index of [27,51,80]){
        const trigger=tiles.nth(index);
        await trigger.click();
        await expect(lb).toHaveAttribute('aria-hidden','false');
        await expect(lb.locator('img')).toHaveAttribute('src',order[index]);
        await page.keyboard.press('ArrowRight');
        await expect(lb.locator('img')).toHaveAttribute('src',order[(index+1)%81]);
        await page.keyboard.press('ArrowLeft');
        await expect(lb.locator('img')).toHaveAttribute('src',order[index]);
        await page.keyboard.press('Escape');
        await expect(lb).toHaveAttribute('aria-hidden','true');
        await expect(trigger).toBeFocused();
      }
    }
  });
}
