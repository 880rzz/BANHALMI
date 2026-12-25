import {test, expect} from '@playwright/test';
const locales=[
 {home:'/',event:'/event-photography/',quote:'/requestaquote/',homeTitle:'Photography and visual positioning, built around you.',eventTitle:'Event photography for business, culture and private celebrations',who:/individuals, artists, athletes, businesses and organisations/},
 {home:'/hu/',event:'/hu/rendezvenyfotozas/',quote:'/hu/ajanlatkeres/',homeTitle:'Fotózás és vizuális pozicionálás az Ön céljaihoz.',eventTitle:'Rendezvényfotózás céges, kulturális és családi alkalmakra',who:/magánszemélyeknek, művészeknek, sportolóknak, vezetőknek, cégeknek és szervezeteknek/},
 {home:'/de-at/',event:'/de-at/eventfotografie/',quote:'/de-at/anfrage/',homeTitle:'Fotografie und visuelle Positionierung für Ihre Ziele.',eventTitle:'Eventfotografie für Unternehmen, Kultur und private Feiern',who:/Privatpersonen, Kunstschaffende, Sportler:innen, Unternehmen und Organisationen/}
];
async function prep(page,route,width){await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});await page.goto(route,{waitUntil:'domcontentloaded'});const decline=page.locator('.cookie.show [data-decline]');if(await decline.isVisible())await decline.click();await page.evaluate(()=>document.fonts.ready);}
async function geometry(page,selector){const g=await page.locator(selector).evaluate(el=>({left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));expect(g.left).toBeGreaterThanOrEqual(-1);expect(g.right).toBeLessThanOrEqual(g.width+1);expect(g.scroll).toBeLessThanOrEqual(g.width+1);}
for(const l of locales)for(const w of [320,390,768,960,1440,1920]){
 test(l.home+' '+w+' broad plain homepage and valid menu cache',async({page})=>{
  await prep(page,l.home,w);
  const hero=page.locator('.hero-copy-only');
  await expect(hero.locator('h1')).toHaveText(l.homeTitle);
  await expect(hero.locator('h1 + p')).toContainText(l.who);
  expect((await hero.locator('h1 + p').innerText()).length).toBeLessThanOrEqual(260);
  await geometry(page,'.hero-copy-only h1');await geometry(page,'.hero-copy-only h1 + p');
  await expect(hero.locator('.home-photography-paths a')).toHaveCount(2);
  await geometry(page,'.home-photography-paths');
  const continuity=page.locator('#professional-continuity');
  await expect(continuity).toHaveAttribute('data-surface','dark');
  await expect(continuity).toHaveCSS('background-image',/rgb\(12, 115, 115\)/);
  await expect(continuity.locator('.section-head h2')).toHaveCSS('color','rgb(244, 246, 251)');
  await expect(continuity.locator('.section-head .eyebrow')).toHaveCSS('color','rgb(243, 217, 161)');
  for(const p of await continuity.locator('.structural-prose > p').all())await expect(p).toHaveCSS('color','rgb(244, 246, 251)');
  await geometry(page,'#professional-continuity .structural-prose');

  await expect(page.locator('script[src*="mega-menu.js?v=20261225-decision-menu-v1"]')).toHaveCount(1,{timeout:10000});
  const labels={
    '/':['Vikó Speier – Creative Production Lead','Photographer and AmCham Austria liaison.'],
    '/hu/':['Speier Vikó – kreatív produkciós vezető','Fotográfus és AmCham Austria-kapcsolattartó.'],
    '/de-at/':['Vikó Speier – kreative Produktionsleitung','Fotografin und AmCham Austria-Ansprechpartnerin.']
  }[l.home];
  await page.locator('.menu-btn').click();
  const group=page.locator('#bn-mega-menu [data-menu-group="about"]');
  await group.locator('summary').click();
  const role=group.getByRole('link',{name:labels[0],exact:true});
  await expect(role).toBeVisible();
  const desc=role.locator('xpath=following-sibling::*[1]');
  await expect(desc).toHaveText(labels[1]);
  const m=await role.evaluate(el=>{const a=el.getBoundingClientRect(),b=el.nextElementSibling.getBoundingClientRect();return {h:a.height,gap:b.top-a.bottom};});
  expect(m.h).toBeGreaterThanOrEqual(44);expect(m.gap).toBeGreaterThanOrEqual(-1);

 });
 test(l.event+' '+w+' private celebration route remains separate',async({page})=>{
  await prep(page,l.event,w);
  await expect(page.locator('main h1')).toHaveText(l.eventTitle);await geometry(page,'main h1');
  const lead=page.locator('[data-service-pain]');await geometry(page,'[data-service-pain]');
  await expect(page.locator('[data-service-hero-occasional]')).toHaveAttribute('href',l.quote+'?service=event#quote-calculator');
  const link=page.locator('a[href="'+l.quote+'?service=private-event#quote-calculator"]');await expect(link).toHaveCount(1);
  const summary=link.locator('xpath=ancestor::details[1]/summary');if(!await link.isVisible())await summary.click();await expect(link).toBeVisible();await geometry(page,'a[href="'+l.quote+'?service=private-event#quote-calculator"]');
  if(w===390){await link.click();await expect(page.locator('[data-smart-quote]')).toHaveAttribute('data-service-context','private-event');await expect(page.locator('input[data-private-event="true"]')).toBeChecked();}
 });
}

// Owner-approved original signature hero: same right portrait in mobile and desktop, no altered photo.
for(const route of ['/','/hu/','/de-at/']) for(const width of [320,390,430,620,621,720,768,769,1024,1440,1920,3840]) {
 test(`signature photo right focus in every view: ${route} ${width}`,async({page})=>{
  await page.setViewportSize({width,height:900});await page.goto(route,{waitUntil:'domcontentloaded'});
  const state=await page.locator('.hero-visual-only').evaluate(async el=>{const im=el.querySelector('picture>img'),logo=el.querySelector('.hero-center-logo'),sig=el.querySelector('.hero-signature-line'),copy=el.nextElementSibling;await im.decode();const r=el.getBoundingClientRect(),f=im.getBoundingClientRect();return {src:im.currentSrc,fit:getComputedStyle(im).objectFit,position:getComputedStyle(im).objectPosition,width:r.width,height:r.height,iw:f.width,ih:f.height,layoutHeight:im.offsetHeight,scale:new DOMMatrix(getComputedStyle(im).transform).m11,logo:logo.getBoundingClientRect().left,sig:sig.getBoundingClientRect().left,gap:copy.getBoundingClientRect().top-r.bottom,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};});
  const since=page.locator('.hero-signature-line > .hero-signature-since');
  await expect(since).toHaveText({'/':'Since 1999','/hu/':'1999 óta','/de-at/':'Seit 1999'}[route]);
  await expect(since).toHaveCSS('color','rgb(120, 87, 24)');
  await expect(since).toHaveCSS('font-weight','400');
  const type=await since.evaluate(el=>({stamp:parseFloat(getComputedStyle(el).fontSize),motto:parseFloat(getComputedStyle(el.parentElement).fontSize)}));expect(type.stamp).toBeGreaterThanOrEqual(10);expect(type.stamp).toBeLessThanOrEqual(12);expect(type.stamp).toBeLessThan(type.motto);
  const stamp=await since.evaluate(el=>{const r=el.getBoundingClientRect(),hero=el.closest('.hero-visual-only').getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,heroTop:hero.top,heroBottom:hero.bottom,heroRight:hero.right,height:r.height,scroll:document.documentElement.scrollWidth-document.documentElement.clientWidth};});
  expect(stamp.left).toBeGreaterThanOrEqual(0);expect(stamp.right).toBeLessThanOrEqual(stamp.heroRight+1);expect(stamp.top).toBeGreaterThan(stamp.heroTop);expect(stamp.bottom).toBeLessThan(stamp.heroBottom-6);expect(stamp.height).toBeGreaterThanOrEqual(13);expect(stamp.scroll).toBeLessThanOrEqual(1);
  const handoff=await page.locator('.hero-copy-only').evaluate(el=>({bg:getComputedStyle(el).backgroundImage,size:getComputedStyle(el).backgroundSize,position:getComputedStyle(el).backgroundPosition,color:getComputedStyle(el).backgroundColor,rule:getComputedStyle(el.previousElementSibling.querySelector('.hero-figure'),'::after').backgroundColor}));
  expect(handoff.bg).toMatch(/linear-gradient\(rgb\(24, 57, 53\) 0%, rgb\(24, 57, 53\) 36%/);
  expect(handoff.size.split(',').map(x=>x.trim())).toEqual(['100% 52%',...Array(width<=960?4:3).fill('100% 100%')]);
  expect(handoff.bg).toMatch(/radial-gradient\(66% 80% at 98% 14%, rgba\(20, 146, 140, 0.9\)/);
  await expect(page.locator('.hero-copy-only h1')).toHaveCSS('background-image',/linear-gradient\(103deg, rgb\(255, 255, 255\) 0%, rgb\(255, 248, 233\) 42%, rgb\(234, 203, 135\) 100%\)/);
  await expect(page.locator('.hero-copy-only h1')).toHaveCSS('-webkit-text-fill-color','rgba(0, 0, 0, 0)');
  expect(handoff.position).toContain('100% 100%');
  expect(handoff.color).toBe('rgb(24, 57, 53)');
  if(width<=768)expect(handoff.rule).toBe(handoff.color);
  expect(state.src).toMatch(/hero-signature-/);expect(state.overflow).toBeLessThanOrEqual(1);expect(Math.abs(state.gap)).toBeLessThanOrEqual(2);
  if(width<=768){
   const clear=await page.locator('.hero-visual-only').evaluate(el=>{const im=el.querySelector('picture>img'),w=el.clientWidth,h=el.clientHeight,nw=im.naturalWidth,nh=im.naturalHeight,sc=Math.max(w/nw,h/nh)*1.075,c=document.createElement('canvas');c.width=nw;c.height=nh;const cx=c.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0);const x0=nw-w/sc,y0=(nh-h/sc)/2;let min=255;for(const x of [0,.03,.06,.10])for(const y of [.75,.85,.92,.95,.97]){const p=cx.getImageData(Math.round(x0+x*w/sc),Math.round(y0+y*h/sc),1,1).data;min=Math.min(min,(p[0]+p[1]+p[2])/3);}return min;});
   expect(clear).toBeGreaterThan(200);expect(state.fit).toBe('cover');expect(state.position).toBe('100% 50%');expect(Math.abs(state.height-Math.min(620,Math.max(260,width*.82)))).toBeLessThan(2);expect(Math.abs(state.layoutHeight-state.height)).toBeLessThan(2);expect(Math.abs(state.scale-1.075)).toBeLessThan(.001);expect(Math.abs(state.ih-state.height*1.075)).toBeLessThan(2);expect(state.logo).toBeGreaterThanOrEqual(0);expect(state.sig).toBeGreaterThanOrEqual(0);}
  else{expect(state.position).toBe('100% 50%');expect(Math.abs(state.scale-1.45)).toBeLessThan(.001);const desktop=await page.locator('.hero-visual-only').evaluate(el=>{const f=el.querySelector('.hero-figure'),i=f.querySelector('picture img'),l=f.querySelector('.hero-center-logo'),s=f.querySelector('.hero-signature-line'),fr=f.getBoundingClientRect(),lr=l.getBoundingClientRect(),sr=s.getBoundingClientRect();return {left:fr.left,right:fr.right,clip:getComputedStyle(i).clipPath,mask:getComputedStyle(i).maskImage,fill:getComputedStyle(f).backgroundColor,logoCenter:lr.left+lr.width/2,mottoCenter:sr.left+sr.width/2,gap:sr.top-lr.bottom}});expect(desktop.clip).toBe('inset(0px 0px 0px 43%)');expect(desktop.mask).toMatch(/linear-gradient.*43%.*46%/);expect(desktop.fill).toBe('rgb(232, 232, 232)');expect(Math.abs(desktop.left)).toBeLessThanOrEqual(1);expect(Math.abs(desktop.right-width)).toBeLessThanOrEqual(1);expect(Math.abs(desktop.logoCenter-width*.27)).toBeLessThanOrEqual(1.5);expect(Math.abs(desktop.mottoCenter-desktop.logoCenter)).toBeLessThanOrEqual(1.5);expect(desktop.gap).toBeGreaterThanOrEqual(4);}
 });
}

// Opal turquoise is only a paint change. Preserve the dark copy panel and the
// separate accessible light reading heading, original photo and dark fallback.
for(const route of ['/portrait/','/hu/portre/','/de-at/portrait/'])for(const width of [320,390,768,1440,3840]){
 test(`approved opal gradient keeps reading contrast: ${route} ${width}`,async({page})=>{
  await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});await page.goto(route,{waitUntil:'domcontentloaded'});
  const hero=page.locator('[data-service-first-fold]');const light=page.locator('[data-service-approach] h2');
  await expect(hero).toHaveCSS('background-image',/rgb\(12, 115, 115\)/);
  await expect(hero.locator('h1')).toHaveCSS('color','rgb(244, 246, 251)');
  await expect(hero.locator('.eyebrow')).toHaveCSS('color','rgb(243, 217, 161)');
  const colors=await light.evaluate(el=>({image:getComputedStyle(el).backgroundImage,fill:getComputedStyle(el).webkitTextFillColor,base:getComputedStyle(el.closest('section')).backgroundColor}));
  expect(colors.image).toMatch(/rgb\(115, 83, 25\)/);expect(colors.fill).toBe('rgba(0, 0, 0, 0)');
  const L=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
  const base=L(colors.base.match(/\d+/g).slice(0,3).map(Number));
  for(const matched of colors.image.matchAll(/rgb\((\d+), (\d+), (\d+)\)/g)){const ink=L(matched.slice(1).map(Number));expect((base+.05)/(ink+.05)).toBeGreaterThanOrEqual(4.5);}
  await page.emulateMedia({forcedColors:'active'});expect(await light.evaluate(el=>getComputedStyle(el).webkitTextFillColor)).not.toBe('rgba(0, 0, 0, 0)');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
 });
}

// Decision support without pressure: evidence, clear service choice, and a non-binding estimate.
const decisionPaths=[
  {home:'/',svc:['/portrait/','/lifestyle/','/event-photography/'],quote:'/requestaquote/',monthly:'/monthly-photography/',faq:'/faq/',label:'Download estimate (PDF)'},
  {home:'/hu/',svc:['/hu/portre/','/hu/brand/','/hu/rendezvenyfotozas/'],quote:'/hu/ajanlatkeres/',monthly:'/hu/havi-ceges-fotokeret/',faq:'/hu/gyik/',label:'Irányár letöltése (PDF)'},
  {home:'/de-at/',svc:['/de-at/portrait/','/de-at/brand/','/de-at/eventfotografie/'],quote:'/de-at/anfrage/',monthly:'/de-at/fotografie-monatskontingent/',faq:'/de-at/faq/',label:'Kostenschätzung herunterladen (PDF)'}
];
for(const l of decisionPaths) for(const w of [390,1440]) test('decision journey '+l.home+' '+w,async({page})=>{
  await prep(page,l.home,w);
  const proof=page.locator('[data-home-decision-evidence]');
  await expect(proof).toBeVisible(); await expect(proof.locator('a')).toHaveCount(3); await geometry(page,'[data-home-decision-evidence]');
  for(const route of l.svc){
    await prep(page,route,w); await expect(page.locator('[data-service-decision-summary]')).toBeVisible(); await geometry(page,'[data-service-decision-summary]');
    await expect(page.locator('details[data-service-decision]')).toHaveCount(5);
    await expect(page.locator('details[data-service-decision][open]')).toHaveCount(0);
  }
  await prep(page,l.quote,w); await expect(page.locator('[data-download-quote-pdf]')).toHaveText(l.label);
  await prep(page,l.monthly,w); await expect(page.locator('[data-monthly-rate-summary]')).toBeVisible();
  await expect(page.locator('[data-monthly-rate-summary]')).toContainText('200');
  await expect(page.locator('[data-monthly-rate-summary]')).toContainText('150');
  await prep(page,l.faq,w); const topics=page.locator('[data-faq-topic-index] a'); await expect(topics).toHaveCount(5);
  for(const link of await topics.all()) await expect(page.locator(await link.getAttribute('href'))).toHaveCount(1);
});
