import { test, expect } from '@playwright/test';
import { excludedAnchors } from '../tools/quote-style-projection.mjs';
import { mockTurnstile } from './helpers/turnstile.mjs';

// Compare the projected stylesheet to the unmodified authoritative stylesheet
// on the EXACT SAME DOM at each state. No external email or analytics requests.
const routes=['/requestaquote/','/hu/ajanlatkeres/','/de-at/anfrage/'];
const widths=[390,768,1440];
const anchors=[...excludedAnchors];

async function snapshot(page) {
  return page.evaluate(async (anchors) => {
    const present=anchors.filter(a=>document.getElementsByClassName(a).length);
    const elements=[...document.querySelectorAll('html,body,body *')];
    const encoder=new TextEncoder();
    async function hash(s){const bytes=await crypto.subtle.digest('SHA-256',encoder.encode(s));return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('');}
    const rows=await Promise.all(elements.map(async(el)=>{
      const st=getComputedStyle(el),rect=el.getBoundingClientRect();
      const style=[...st].map(k=>[k,st.getPropertyValue(k)]);
      for(const pseudo of ['::before','::after']){
        const ps=getComputedStyle(el,pseudo);if(!['none','normal',''].includes(ps.content))style.push([pseudo,[...ps].map(k=>[k,ps.getPropertyValue(k)])]);
      }
      return {tag:el.tagName,id:el.id,cls:el.getAttribute('class'),rect:[rect.x,rect.y,rect.width,rect.height].map(x=>Math.round(x*100)/100),style:await hash(JSON.stringify(style))};
    }));
    return {present,rows,width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight};
  },anchors);
}
async function settle(page){await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});}
async function assertParity(page,state,visual=false){
  await settle(page);
  const shot=visual?await page.screenshot({animations:'disabled',caret:'hide'}):null;
  const projected=await snapshot(page);
  expect(projected.present,state+': excluded anchors must never exist in runtime DOM').toEqual([]);
  await page.evaluate(async()=>{
    const original=document.querySelector('link[rel=stylesheet][href*="quote-runtime.css"]');if(!original)throw Error('Missing projection stylesheet');
    const baseline=document.createElement('link');baseline.rel='stylesheet';baseline.id='test-authoritative-css';baseline.href='/assets/css/site.css?v=design-20261225-css-wire-compact';
    await new Promise((resolve,reject)=>{baseline.onload=resolve;baseline.onerror=reject;document.head.append(baseline);});original.disabled=true;
  });
  try{
    await settle(page);
    const full=await snapshot(page);
    expect(full.present,state+': excluded anchors absent with full CSS too').toEqual([]);
    expect(full.rows.length,state+': element count').toBe(projected.rows.length);
    expect([full.width,full.height],state+': full document geometry').toEqual([projected.width,projected.height]);
    const differences=[];
    for(let i=0;i<Math.min(full.rows.length,projected.rows.length);i++)if(JSON.stringify(full.rows[i])!==JSON.stringify(projected.rows[i]))differences.push({index:i,projected:projected.rows[i],full:full.rows[i]});
    expect(differences.slice(0,10),state+': all computed styles, including pseudo elements and geometry').toEqual([]);
    if(shot){const baseline=await page.screenshot({animations:'disabled',caret:'hide'});expect(baseline.equals(shot),state+': pixel-exact screenshot parity').toBe(true);}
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
