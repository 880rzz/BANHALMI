import { test, expect } from '@playwright/test';
import { excludedAnchors } from '../tools/quote-style-projection.mjs';
import { mockTurnstile } from './helpers/turnstile.mjs';

// Compare the projected stylesheet to the unmodified authoritative stylesheet
// on the EXACT SAME DOM at each state. No external email or analytics requests.
const routes=['/requestaquote/','/hu/ajanlatkeres/','/de-at/anfrage/'];
const widths=[390,768,1440];
const anchors=[...excludedAnchors];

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
    return {present,rows,width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight};
  },{anchors,slot});
}
async function settle(page){
  // CSS category-card transitions are 200ms even under reduced motion. Wait
  // for real finite animation/transition completion and stable scroll/paint;
  // don't finish, disable or ignore any compared CSS property.
  await page.evaluate(async()=>{
    await document.fonts.ready;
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
async function stableScreenshot(page,state){
  let previous;for(let i=0;i<4;i++){
    await settle(page);const next=await page.screenshot({animations:'disabled',caret:'hide'});
    if(previous?.equals(next))return next;previous=next;
  }
  throw Error(state+': screenshot itself is unstable; no comparison ignored');
}
async function assertParity(page,state,visual=false){
  await settle(page);
  const shot=visual?await stableScreenshot(page,state+' projected'):null;
  const projected=await snapshot(page,'projected');
  expect(projected.present,state+': excluded anchors must never exist in runtime DOM').toEqual([]);
  await page.evaluate(async()=>{
    const original=document.querySelector('link[rel=stylesheet][href*="quote-runtime.css"]');if(!original)throw Error('Missing projection stylesheet');
    const baseline=document.createElement('link');baseline.rel='stylesheet';baseline.id='test-authoritative-css';baseline.href='/assets/css/site.css?v=design-20261225-css-wire-compact';
    await new Promise((resolve,reject)=>{baseline.onload=resolve;baseline.onerror=reject;document.head.append(baseline);});original.disabled=true;
  });
  try{
    await settle(page);
    const full=await snapshot(page,'full');
    expect(full.present,state+': excluded anchors absent with full CSS too').toEqual([]);
    expect(full.rows.length,state+': element count').toBe(projected.rows.length);
    expect([full.width,full.height],state+': full document geometry').toEqual([projected.width,projected.height]);
    const differences=[];
    for(let i=0;i<Math.min(full.rows.length,projected.rows.length);i++)if(JSON.stringify(full.rows[i])!==JSON.stringify(projected.rows[i]))differences.push({index:i,projected:projected.rows[i],full:full.rows[i]});
    if(differences.length){
      const details=await page.evaluate(indices=>indices.map(index=>{
        const a=new Map(window.__quoteParityStyles.projected[index]),b=new Map(window.__quoteParityStyles.full[index]);
        return {index,properties:[...new Set([...a.keys(),...b.keys()])].filter(k=>JSON.stringify(a.get(k))!==JSON.stringify(b.get(k))).map(k=>({property:k,projected:a.get(k),full:b.get(k)})).slice(0,15)};
      }),differences.slice(0,10).map(d=>d.index));
      console.error('QUOTE-PARITY-DIFFERENCES',state,JSON.stringify(details));
    }
    expect(differences.slice(0,10),state+': all computed styles, including pseudo elements and geometry').toEqual([]);
    if(shot){const baseline=await stableScreenshot(page,state+' full');expect(baseline.equals(shot),state+': pixel-exact screenshot parity').toBe(true);}
  }finally{
    await page.evaluate(()=>{const original=document.querySelector('link[rel=stylesheet][href*="quote-runtime.css"]');original.disabled=false;document.getElementById('test-authoritative-css')?.remove();});
    await settle(page);
  }
}
for(const route of routes)for(const width of widths){
  test(`${route} ${width}px projected CSS matches full authority in quote runtime states`,async({browser,baseURL})=>{
    test.setTimeout(180000);
    const context=await browser.newContext({baseURL,viewport:{width,height:900},reducedMotion:'reduce',deviceScaleFactor:1});
    const page=await context.newPage();
    await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(baseURL).origin?route.continue():route.abort());
    await mockTurnstile(page);
    try{
      await page.goto(route,{waitUntil:'networkidle'});
      expect(await page.locator('link[rel=stylesheet]').count()).toBe(1);
      await assertParity(page,'initial/cookie',true);
      const refuse=page.locator('.cookie.show [data-decline]');if(await refuse.isVisible())await refuse.click();
      const menu=page.locator('.menu-btn');if(await menu.isVisible()){await menu.click();await assertParity(page,'navigation open',true);await page.keyboard.press('Escape');if(await menu.getAttribute('aria-expanded')==='true')await menu.click();}
      const details=page.locator('#quote-calculator');if(!await details.evaluate(n=>n.open))await details.locator('summary').first().click();
      await expect(page.locator('[data-pricing-ready="true"]')).toHaveCount(1,{timeout:15000});
      const form=page.locator('form[data-smart-quote]');
      for(const [name,selector] of [['portrait','#category-individual'],['group','#category-group'],['brand','#category-brand'],['business event','#category-event'],['private event','#category-event-private']]){
        const radio=form.locator(selector);await form.locator('label[for="'+selector.slice(1)+'"] strong').click();await expect(radio).toBeChecked();
        await assertParity(page,name,name==='portrait');
      }
      const info=form.locator('.info-tip:visible').first();if(await info.isVisible()){await info.click();await assertParity(page,'information dialog',true);await page.keyboard.press('Escape');}
    }finally{await context.close();}
  });
}
