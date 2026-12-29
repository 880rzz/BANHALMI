import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { excludedAnchors } from '../tools/quote-style-projection.mjs';
import { mockTurnstile } from './helpers/turnstile.mjs';

// Compare the projected stylesheet to the unmodified authoritative stylesheet
// on the EXACT SAME DOM at each state. No external email or analytics requests.
const routes=['/requestaquote/','/hu/ajanlatkeres/','/de-at/anfrage/'];
const widths=[390,768,1440];
const anchors=[...excludedAnchors];
const authoritativeCss=fs.readFileSync('assets/css/site.css','utf8');
const projectedCss=fs.readFileSync('assets/css/quote-runtime.css','utf8');
// Deterministic software raster/compositor for visual equivalence ONLY.
// Production browser, Lighthouse collection and quality gates are unchanged.
test.use({launchOptions:{args:['--disable-gpu','--disable-gpu-compositing','--disable-threaded-compositing','--disable-threaded-animation','--disable-threaded-scrolling','--force-color-profile=srgb','--disable-lcd-text','--run-all-compositor-stages-before-draw']}});

async function snapshot(page,slot) {
  return page.evaluate(async ({anchors,slot}) => {
    const present=anchors.filter(a=>document.getElementsByClassName(a).length);
    const elements=[...document.querySelectorAll('html,body,body *')];
    const encoder=new TextEncoder();
    async function hash(s){const bytes=await crypto.subtle.digest('SHA-256',encoder.encode(s));return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('');}
    const recorded=[];
    const rows=await Promise.all(elements.map(async(el,index)=>{
      const st=getComputedStyle(el),rect=el.getBoundingClientRect();
      const style=[...st].map(k=>[k,st.getPropertyValue(k)]);
      for(const pseudo of ['::before','::after']){
        const ps=getComputedStyle(el,pseudo);if(!['none','normal',''].includes(ps.content))style.push([pseudo,[...ps].map(k=>[k,ps.getPropertyValue(k)])]);
      }
      recorded[index]=style;
      return {tag:el.tagName,id:el.id,cls:el.getAttribute('class'),rect:[rect.x,rect.y,rect.width,rect.height].map(x=>Math.round(x*100)/100),style:await hash(JSON.stringify(style))};
    }));
    window.__quoteParityStyles ||= {};window.__quoteParityStyles[slot]=recorded;
    return {present,rows,width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,scroll:[scrollX,scrollY],focus:elements.indexOf(document.activeElement),hover:[...document.querySelectorAll(':hover')].map(e=>elements.indexOf(e))};
  },{anchors,slot});
}
async function settle(page){
  // CSS category-card transitions are 200ms even under reduced motion. Wait
  // for real finite animation/transition completion and stable scroll/paint;
  // don't finish, disable or ignore any compared CSS property.
  await page.evaluate(async()=>{
    await document.fonts.ready;
    await Promise.allSettled([...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.width&&r.height&&r.bottom>0&&r.top<innerHeight;}).map(i=>i.decode()));
    await new Promise(r=>setTimeout(r,350));
    const finite=()=>document.getAnimations().filter(a=>a.playState==='running'&&Number.isFinite(a.effect?.getComputedTiming().endTime));
    if(finite().length)await Promise.race([Promise.allSettled(finite().map(a=>a.finished)),new Promise(r=>setTimeout(r,1500))]);
    if(finite().length)throw Error('Finite animation did not settle before visual parity sample');
    let stable=0,last='';for(let i=0;i<30&&stable<4;i++){
      await new Promise(r=>requestAnimationFrame(r));const now=[scrollX,scrollY,document.documentElement.scrollWidth,document.documentElement.scrollHeight].join('/');
      stable=now===last?stable+1:0;last=now;
    }
    if(stable<4)throw Error('Quote layout/scroll did not settle before parity sample');
  });
}
// Compare decoded pixels, not PNG compression/metadata. Every RGBA channel
// and every pixel participates. Diagnostic bounding boxes never mask areas.
async function pixelDiff(page,a,b){
  return page.evaluate(async({a,b})=>{
    async function decode(data){const raw=Uint8Array.from(atob(data),c=>c.charCodeAt(0));const image=await createImageBitmap(new Blob([raw],{type:'image/png'}),{colorSpaceConversion:'none'});const c=new OffscreenCanvas(image.width,image.height),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);const rgba=ctx.getImageData(0,0,c.width,c.height).data;image.close();return {width:c.width,height:c.height,rgba};}
    const [x,y]=await Promise.all([decode(a),decode(b)]);
    if(x.width!==y.width||x.height!==y.height)return {equal:false,dimensions:[[x.width,x.height],[y.width,y.height]]};
    let changedPixels=0,maxDelta=0,minX=x.width,minY=x.height,maxX=-1,maxY=-1;const first=[];
    for(let i=0;i<x.rgba.length;i+=4){let delta=0;for(let k=0;k<4;k++)delta=Math.max(delta,Math.abs(x.rgba[i+k]-y.rgba[i+k]));if(!delta)continue;
      const p=i/4,px=p%x.width,py=Math.floor(p/x.width);changedPixels++;maxDelta=Math.max(maxDelta,delta);minX=Math.min(minX,px);minY=Math.min(minY,py);maxX=Math.max(maxX,px);maxY=Math.max(maxY,py);
      if(first.length<12)first.push({x:px,y:py,a:[...x.rgba.slice(i,i+4)],b:[...y.rgba.slice(i,i+4)]});
    }
    return {equal:changedPixels===0,changedPixels,totalPixels:x.width*x.height,maxDelta,bbox:changedPixels?[minX,minY,maxX,maxY]:null,first};
  },{a:a.toString('base64'),b:b.toString('base64')});
}
async function stableScreenshot(page,state){
  let previous;for(let i=0;i<4;i++){
    await settle(page);const next=await page.screenshot({animations:'disabled',caret:'hide'});
    if(previous&&(await pixelDiff(page,previous,next)).equal)return next;previous=next;
  }
  throw Error(state+': screenshot itself is unstable; no comparison ignored');
}
async function compareStyles(page,a,b,state,slot='full'){
  expect(b.present,state+': excluded anchors absent').toEqual([]);
  expect(b.rows.length,state+': element count').toBe(a.rows.length);
  expect([b.width,b.height,b.scroll,b.focus,b.hover],state+': geometry, scroll, focus and hover').toEqual([a.width,a.height,a.scroll,a.focus,a.hover]);
  const differences=[];
  for(let i=0;i<Math.min(b.rows.length,a.rows.length);i++)if(JSON.stringify(b.rows[i])!==JSON.stringify(a.rows[i]))differences.push({index:i,projected:a.rows[i],full:b.rows[i]});
  if(differences.length){
    const details=await page.evaluate(({indices,slot})=>indices.map(index=>{
      const a=new Map(window.__quoteParityStyles.projected[index]),b=new Map(window.__quoteParityStyles[slot][index]);
      return {index,properties:[...new Set([...a.keys(),...b.keys()])].filter(k=>JSON.stringify(a.get(k))!==JSON.stringify(b.get(k))).map(k=>({property:k,projected:a.get(k),full:b.get(k)})).slice(0,15)};
    }),{indices:differences.slice(0,10).map(d=>d.index),slot});
    console.error('QUOTE-PARITY-DIFFERENCES',state,JSON.stringify(details));
  }
  expect(differences.slice(0,10),state+': all computed styles, including pseudo elements and geometry').toEqual([]);
}
async function saveDiagnostic(state,images,details){
  console.error('QUOTE-PIXEL-DIFFERENCES',state,JSON.stringify(details));
  for(const [suffix,body] of images){
    const output=test.info().outputPath(state.replace(/[^a-z0-9]+/gi,'-')+'-'+suffix+'.png');
    fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,body);
    await test.info().attach(state+'-'+suffix,{path:output,contentType:'image/png'});
  }
}
async function assertParity(page,cdp,sheet,state,visual=false){
  // Precondition both variants through the identical stylesheet-text update.
  // A→A measured first: if exact software-rendered control is unstable, the
  // comparison fails rather than accepting a tolerance or selecting pixels.
  await cdp.send('CSS.setStyleSheetText',{styleSheetId:sheet,text:projectedCss});
  await settle(page);
  const shot=visual?await stableScreenshot(page,state+' projected A'):null;
  const projected=await snapshot(page,'projected');
  expect(projected.present,state+': excluded anchors must never exist in runtime DOM').toEqual([]);
  await cdp.send('CSS.setStyleSheetText',{styleSheetId:sheet,text:projectedCss});
  await settle(page);
  const control=await snapshot(page,'control');
  await compareStyles(page,projected,control,state+' A/A-before-B','control');
  if(shot){
    const controlShot=await stableScreenshot(page,state+' same projection A control');
    const aaBefore=await pixelDiff(page,shot,controlShot);
    if(!aaBefore.equal)await saveDiagnostic(state,[['projected-A',shot],['same-projection-control-A',controlShot]],{aaBefore});
    expect(aaBefore,state+': exact decoded RGBA A→A baseline before B').toMatchObject({equal:true,changedPixels:0});
  }
  // The link, DOM, source URL base, focus, scroll and compositor layer remain
  // the same; never briefly attach two active stylesheets or toggle one off.
  let baseline,full;
  await cdp.send('CSS.setStyleSheetText',{styleSheetId:sheet,text:authoritativeCss});
  try{
    await settle(page);full=await snapshot(page,'full');
    await compareStyles(page,projected,full,state+' A/B');
    if(shot)baseline=await stableScreenshot(page,state+' full B');
  }finally{
    await cdp.send('CSS.setStyleSheetText',{styleSheetId:sheet,text:projectedCss});
    await settle(page);
  }
  const restored=await snapshot(page,'restored');
  await compareStyles(page,projected,restored,state+' A/A-restored','restored');
  if(shot){
    const again=await stableScreenshot(page,state+' restored A');
    const ab=await pixelDiff(page,shot,baseline),aa=await pixelDiff(page,shot,again);
    if(!ab.equal||!aa.equal)await saveDiagnostic(state,[['projected-A',shot],['full-B',baseline],['restored-A',again]],{ab,aa});
    expect(aa,state+': exact decoded RGBA A→B→A control').toMatchObject({equal:true,changedPixels:0});
    expect(ab,state+': exact decoded RGBA full viewport parity').toMatchObject({equal:true,changedPixels:0});
  }
}
for(const route of routes)for(const width of widths){
  test(`${route} ${width}px projected CSS matches full authority in quote runtime states`,async({browser,baseURL})=>{
    test.setTimeout(180000);
    const context=await browser.newContext({baseURL,viewport:{width,height:900},reducedMotion:'reduce',deviceScaleFactor:1});
    const page=await context.newPage();
    const cdp=await context.newCDPSession(page);const sheets=[];
    await cdp.send('DOM.enable');cdp.on('CSS.styleSheetAdded',({header})=>sheets.push(header));await cdp.send('CSS.enable');
    await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(baseURL).origin?route.continue():route.abort());
    await mockTurnstile(page);
    try{
      await page.goto(route,{waitUntil:'networkidle'});
      expect(await page.locator('link[rel=stylesheet]').count()).toBe(1);
      const sheet=sheets.find(x=>x.sourceURL.includes('/assets/css/quote-runtime.css'))?.styleSheetId;expect(sheet).toBeTruthy();
      expect((await cdp.send('CSS.getStyleSheetText',{styleSheetId:sheet})).text).toBe(projectedCss);
      await assertParity(page,cdp,sheet,'initial/cookie',true);
      const refuse=page.locator('.cookie.show [data-decline]');if(await refuse.isVisible())await refuse.click();
      const menu=page.locator('.menu-btn');if(await menu.isVisible()){await menu.click();await assertParity(page,cdp,sheet,'navigation open',true);await page.keyboard.press('Escape');if(await menu.getAttribute('aria-expanded')==='true')await menu.click();}
      const details=page.locator('#quote-calculator');if(!await details.evaluate(n=>n.open))await details.locator('summary').first().click();
      await expect(page.locator('[data-pricing-ready="true"]')).toHaveCount(1,{timeout:15000});
      const form=page.locator('form[data-smart-quote]');
      for(const [name,selector] of [['portrait','#category-individual'],['group','#category-group'],['brand','#category-brand'],['business event','#category-event'],['private event','#category-event-private']]){
        const radio=form.locator(selector);await form.locator('label[for="'+selector.slice(1)+'"] strong').click();await expect(radio).toBeChecked();
        await assertParity(page,cdp,sheet,name,name==='portrait');
      }
      const info=form.locator('.info-tip:visible').first();if(await info.isVisible()){await info.click();await assertParity(page,cdp,sheet,'information dialog',true);await page.keyboard.press('Escape');}
    }finally{await context.close();}
  });
}
