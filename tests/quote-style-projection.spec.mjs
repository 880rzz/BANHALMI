import { test, expect, chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { excludedAnchors } from '../tools/quote-style-projection.mjs';
import { mockTurnstile } from './helpers/turnstile.mjs';
import { compareVisualPng, visualMetrics } from './helpers/visual-parity.mjs';

// Full Chromium new headless (not the separate headless shell); documented
// standard Playwright channel, no experimental GPU/font flags. Only this
// exact visual equivalence test uses it; production Lighthouse is unchanged.
// https://playwright.dev/docs/browsers#chromium-new-headless-mode
// Both variants receive identical HTML, URL, interactions and local CSS
// response except for the exact authoritative/projection bytes.
test.use({channel:'chromium'});
test.describe.configure({mode:'parallel'});
const routes=['/requestaquote/','/hu/ajanlatkeres/','/de-at/anfrage/'];
const widths=[390,768,1440];
const anchors=[...excludedAnchors];
const authoritativeCss=fs.readFileSync('assets/css/site.css');
const projectedCss=fs.readFileSync('assets/css/quote-runtime.css');
const states=['initial/cookie','navigation open','portrait','group','brand','business event','private event','information dialog','footer disclosures open'];
const categories={portrait:'#category-individual',group:'#category-group',brand:'#category-brand','business event':'#category-event','private event':'#category-event-private'};

async function snapshot(page) {
  return page.evaluate(async (anchors) => {
    const present=anchors.filter(a=>document.getElementsByClassName(a).length);
    const elements=[...document.querySelectorAll('html,body,body *')];
    // The form intentionally creates a unique idempotency UUID per session.
    // Assert its exact field, hidden semantics, v4 format and matching
    // default value; compare every other input value literally. Uniqueness
    // across fresh A1/A2/B sessions is asserted by the caller.
    const submissionFields=document.querySelectorAll('form[data-smart-quote] input[type=hidden][name=submission_key]');
    if(submissionFields.length!==1)throw Error('Expected exactly one hidden quote submission_key');
    const submissionField=submissionFields[0],submissionKey=submissionField.value;
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionKey)||submissionField.defaultValue!==submissionKey)throw Error('Quote submission_key must be a valid session UUID v4 with matching default');
    const encoder=new TextEncoder();
    async function hash(s){const bytes=await crypto.subtle.digest('SHA-256',encoder.encode(s));return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('');}
    const recorded=[],cachedRects=[];
    // CSSStyleDeclaration enumeration order is not stable across renderers.
    // Preserve all exact key/value pairs including both pseudo declarations.
    const properties=declaration=>[...declaration].sort().map(k=>[k,declaration.getPropertyValue(k)]);
    const rectValues=r=>[r.x,r.y,r.width,r.height].map(x=>Math.round(x*100)/100);
    function effectiveVisibility(el,st){
      // A closed native <details> can retain stale descendant layout boxes
      // after paint is skipped. Its summary remains rendered; descendants
      // outside the summary are semantically hidden, irrespective of cache.
      // An actual footer-open state below verifies those descendants' full
      // computed styles AND visible geometry when they are revealed.
      for(let node=el;node;node=node.parentElement){
        if(node.hasAttribute('hidden'))return {rendered:false,reason:'hidden-attribute',owner:elements.indexOf(node)};
        if(node!==el&&node.matches('details:not([open])')){
          const summary=[...node.children].find(c=>c.tagName==='SUMMARY');
          if(!summary?.contains(el))return {rendered:false,reason:'closed-native-details',owner:elements.indexOf(node)};
        }
        if(getComputedStyle(node).display==='none')return {rendered:false,reason:'display-none',owner:elements.indexOf(node)};
      }
      if(st.visibility==='hidden'||st.visibility==='collapse')return {rendered:false,reason:'css-visibility',owner:elements.indexOf(el)};
      if(!el.checkVisibility({checkVisibilityCSS:true,contentVisibilityAuto:true,checkOpacity:false}))return {rendered:false,reason:'no-presented-box',owner:elements.indexOf(el)};
      return {rendered:true,reason:'rendered',owner:null};
    }
    const rows=await Promise.all(elements.map(async(el,index)=>{
      const st=getComputedStyle(el),visibility=effectiveVisibility(el,st);
      // All raw boxes are retained in diagnostics; for actual painted layout
      // use the real effective visibility state and exact presented boxes.
      // Non-rendered elements have no painted geometry, not an ignored region.
      const raw=rectValues(el.getBoundingClientRect());cachedRects[index]=raw;
      const rect=visibility.rendered?raw:null;
      const fragments=visibility.rendered?[...el.getClientRects()].map(rectValues):[];
      const textNodes=[...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE);
      const textRects=visibility.rendered?textNodes.map(n=>{const r=document.createRange();r.selectNodeContents(n);return [...r.getClientRects()].map(rectValues);}):[];
      const style=properties(st);
      for(const pseudo of ['::before','::after'])style.push([pseudo,properties(getComputedStyle(el,pseudo))]);
      const serialized=JSON.stringify(style);recorded[index]=serialized;
      const semantic={hidden:el.hasAttribute('hidden'),inert:el.hasAttribute('inert'),open:el.matches('details,dialog')?el.hasAttribute('open'):null,disabled:'disabled' in el?!!el.disabled:null,checked:'checked' in el?!!el.checked:null,selected:'selected' in el?!!el.selected:null,name:el.getAttribute('name'),type:el.getAttribute('type'),value:el===submissionField?{kind:'per-session-submission-key',format:'uuid-v4',defaultMatches:true}:el.matches('input,select,textarea')?el.value:null,role:el.getAttribute('role'),href:el.getAttribute('href'),aria:[...el.attributes].filter(a=>a.name.startsWith('aria-')).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0])),text:await hash(JSON.stringify(textNodes.map(n=>n.textContent)))};
      return {tag:el.tagName,id:el.id,cls:el.getAttribute('class'),visibility,rect,fragments,textRects,semantic,style:await hash(serialized)};
    }));
    return {present,rows,submissionKey,recorded,cachedRects,width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,scroll:[scrollX,scrollY],focus:elements.indexOf(document.activeElement),hover:[...document.querySelectorAll(':hover')].map(e=>elements.indexOf(e))};
  },anchors);
}
async function settle(page){
  await page.evaluate(async()=>{
    await document.fonts.ready;
    if(document.fonts.status!=='loaded')throw Error('Font readiness not settled');
    const images=[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.width&&r.height&&r.bottom>0&&r.top<innerHeight;});
    const decoded=await Promise.race([Promise.allSettled(images.map(i=>i.decode())).then(()=>true),new Promise(r=>setTimeout(()=>r(false),3000))]);
    if(!decoded)throw Error('Visible images did not settle before visual parity sample');
    // CSS category-card/overlay transitions can outlive two animation frames.
    // Wait actual completion and a quiet mutation + visible layout interval.
    let lastMutation=performance.now();
    const observer=new MutationObserver(()=>{lastMutation=performance.now();});
    observer.observe(document.documentElement,{attributes:true,childList:true,subtree:true,characterData:true});
    try{
      const finite=()=>document.getAnimations().filter(a=>a.playState==='running'&&Number.isFinite(a.effect?.getComputedTiming().endTime));
      const started=performance.now();let stable=0,last='';
      while(performance.now()-started<3500){
        await new Promise(r=>requestAnimationFrame(r));
        const state=[scrollX,scrollY,document.documentElement.scrollWidth,document.documentElement.scrollHeight,...[...document.querySelectorAll('details,.info-modal,.cookie,.quote-summary-card,[data-smart-quote],.menu-btn,.banhalmi-contact-dock')].map(e=>{const r=e.getBoundingClientRect();return [e.className,e.hidden,e.open,e.getAttribute('aria-expanded'),e.getAttribute('data-pricing-ready'),r.x,r.y,r.width,r.height].join(':');})].join('/');
        stable=state===last?stable+1:0;last=state;
        if(stable>=6&&!finite().length&&performance.now()-lastMutation>=300)return;
      }
      throw Error('Quote runtime/layout mutations or finite animation did not settle');
    }finally{observer.disconnect();}
  });
}
function saveDiagnostic(state,images,comparison){
  const metrics=visualMetrics(comparison),prefix=state.replace(/[^a-z0-9]+/gi,'-');
  console.log('QUOTE-VISUAL-DIFFERENCES',state,JSON.stringify(metrics));
  const items=[...images];
  if(comparison.rawDiff)items.push(['raw-rgba-diff',comparison.rawDiff]);
  if(comparison.classifiedDiff)items.push(['classified-pixelmatch-diff',comparison.classifiedDiff]);
  for(const [suffix,body] of items){const output=test.info().outputPath(prefix+'-'+suffix+'.png');fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,body);}
  fs.writeFileSync(test.info().outputPath(prefix+'-metrics.json'),JSON.stringify(metrics,null,2));
}
async function stableScreenshot(page,state){
  await page.bringToFront();await settle(page);
  const options={animations:'disabled',caret:'hide',scale:'css'};
  const first=await page.screenshot(options);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const second=await page.screenshot(options);
  const stable=compareVisualPng(first,second);
  if(!stable.exactEqual)saveDiagnostic(state+' repeated-frame',[['first-frame',first],['second-frame',second]],stable);
  expect(visualMetrics(stable),state+': stable repeated frame, zero meaningful pixel changes').toMatchObject({equal:true,meaningfulPixels:0});
  return second;
}
async function compareStyles(a,b,state){
  const x=a.snapshot,y=b.snapshot;
  expect(x.present,state+': excluded anchors absent in first page').toEqual([]);
  expect(y.present,state+': excluded anchors absent in second page').toEqual([]);
  expect(y.rows.length,state+': element count').toBe(x.rows.length);
  expect([y.width,y.height,y.scroll,y.focus,y.hover],state+': document geometry, scroll, focus and hover').toEqual([x.width,x.height,x.scroll,x.focus,x.hover]);
  const differences=[];
  for(let i=0;i<Math.min(y.rows.length,x.rows.length);i++)if(JSON.stringify(y.rows[i])!==JSON.stringify(x.rows[i]))differences.push({index:i,projected:x.rows[i],full:y.rows[i]});
  const [cachedA,cachedB]=[x.cachedRects,y.cachedRects];
  const hiddenCache=[];
  for(let i=0;i<Math.min(x.rows.length,y.rows.length);i++)if(!x.rows[i].visibility.rendered&&!y.rows[i].visibility.rendered&&JSON.stringify(cachedA[i])!==JSON.stringify(cachedB[i]))hiddenCache.push({index:i,tag:x.rows[i].tag,href:x.rows[i].semantic.href,reason:x.rows[i].visibility.reason,projected:cachedA[i],full:cachedB[i]});
  if(hiddenCache.length)console.log('QUOTE-NONRENDERED-NATIVE-CACHE',state,JSON.stringify(hiddenCache));
  if(differences.length){
    const indices=differences.slice(0,10).map(d=>d.index);
    const [left,right]=[x,y].map(sample=>indices.map(index=>JSON.parse(sample.recorded[index])));
    const details=indices.map((index,i)=>{const a=new Map(left[i]),b=new Map(right[i]);return {index,properties:[...new Set([...a.keys(),...b.keys()])].filter(k=>JSON.stringify(a.get(k))!==JSON.stringify(b.get(k))).map(k=>({property:k,projected:a.get(k),full:b.get(k)})).slice(0,15)};});
    console.error('QUOTE-PARITY-DIFFERENCES',state,JSON.stringify(details));
  }
  expect(differences.slice(0,10),state+': all semantic/visibility states, computed and pseudo styles, presented element/text geometry').toEqual([]);
}
async function choose(form,selector){
  const radio=form.locator(selector),label=form.locator('label[for="'+selector.slice(1)+'"]');
  await label.locator('strong').click();await expect(radio).toBeChecked();
}
async function interact(page,state){
  await expect(page.locator('[data-pricing-ready="true"]')).toHaveCount(1,{timeout:15000});
  const refuse=page.locator('.cookie.show [data-decline]');await expect(refuse).toBeVisible();
  if(state==='initial/cookie')return;
  await refuse.click();await expect(page.locator('.cookie.show')).toHaveCount(0);
  if(state==='navigation open'){
    const menu=page.locator('.menu-btn');await expect(menu).toBeVisible();await menu.click();await expect(menu).toHaveAttribute('aria-expanded','true');return;
  }
  if(state==='footer disclosures open'){
    // Actual user actions exercise the formerly non-rendered footer content.
    // Open mobile footer accordion summaries and native contact disclosures;
    // desktop accordion columns are already open by their normal runtime.
    for(const details of await page.locator('.site-footer details.footer-accordion').all()){
      if(!await details.evaluate(d=>d.open)){
        const summary=details.locator('summary');
        await summary.evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
        await settle(page);
        await summary.click();
        await expect(details).toHaveAttribute('open','');
        await settle(page);
      }
      await expect(details).toHaveAttribute('open','');
    }
    for(const details of await page.locator('.site-footer details.footer-contact-disclosure').all()){
      if(!await details.evaluate(d=>d.open)){
        const summary=details.locator('summary');
        await summary.evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
        await settle(page);
        await summary.click();
        await expect(details).toHaveAttribute('open','');
        await settle(page);
      }
      await expect(details).toHaveAttribute('open','');
    }
    // Explicitly reveal the last opened control in the same viewport rather
    // than comparing Playwright's incidental actionability-scroll offsets.
    // The real interaction, focus, full DOM geometry and pixels remain checked.
    await page.locator('.site-footer details.footer-contact-disclosure > summary').last().evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
    await settle(page);
    return;
  }
  const details=page.locator('#quote-calculator');if(!await details.evaluate(n=>n.open))await details.locator('summary').first().click();
  const form=page.locator('form[data-smart-quote]');
  if(state==='private event'||state==='information dialog')await choose(form,categories['business event']);
  await choose(form,categories[state==='information dialog'?'private event':state]);
  if(state==='information dialog'){
    const info=form.locator('.info-tip:visible').first();await expect(info).toBeVisible();await info.click();await expect(page.locator('.info-modal.is-open[aria-modal="true"]')).toBeVisible();await expect(info).toHaveAttribute('aria-expanded','true');await expect(page.locator('.info-modal-close')).toBeFocused();
  }
}
async function assertRuntimeReady(page,width,state){
  // Wait concrete runtime states rather than trusting network idle alone.
  const footerOpen=width>=721||state==='footer disclosures open';
  await expect.poll(()=>page.locator('.site-footer details.footer-accordion').evaluateAll(nodes=>nodes.length>0&&nodes.every(d=>d.getAttribute('data-footer-disclosure-runtime')==='responsive-v1'&&d.querySelector('summary')?.getAttribute('aria-expanded')===String(d.open))),{timeout:10000}).toBe(true);
  await expect.poll(()=>page.locator('.site-footer details.footer-accordion').evaluateAll((nodes,open)=>nodes.every(d=>d.open===open),footerOpen)).toBe(true);
  await expect.poll(()=>page.locator('.site-footer details.footer-contact-disclosure').evaluateAll((nodes,open)=>nodes.length>0&&nodes.every(d=>d.open===open),state==='footer disclosures open')).toBe(true);
  await expect(page.locator('[data-pricing-ready="true"]')).toHaveCount(1);
  await expect(page.locator('.menu-btn')).toHaveAttribute('aria-expanded',String(state==='navigation open'));
  await expect(page.locator('.cookie.show')).toHaveCount(state==='initial/cookie'?1:0);
  await expect(page.locator('.info-modal.is-open')).toHaveCount(state==='information dialog'?1:0);
  if(state==='information dialog')await expect(page.locator('body')).toHaveClass(/info-modal-open/);
  if(categories[state]||state==='information dialog'){
    await expect(page.locator(categories[state==='information dialog'?'private event':state])).toBeChecked();
    await expect(page.locator('[data-smart-quote]')).toHaveAttribute('data-private-event-active',String(state==='private event'||state==='information dialog'));
  }
}
async function render(baseURL,route,width,state,css,variant){
  // Fresh renderer process as well as fresh storage for each control/variant.
  // Identical CSS A/A captures previously differed only on small glyphs,
  // despite exact computed styles and text geometry. Avoid cross-page
  // compositor/glyph-cache state; keep the exact standard Chromium channel,
  // same screenshots, all assertions and independent UUIDs.
  const browser=await chromium.launch({channel:'chromium',headless:true,...test.info().project.use.launchOptions});
  try {
    const context=await browser.newContext({baseURL,viewport:{width,height:900},reducedMotion:'reduce',deviceScaleFactor:1});
    const page=await context.newPage();let cssRequests=0;
    await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(baseURL).origin?route.continue():route.abort());
    await mockTurnstile(page);
    await page.route(/\/assets\/css\/quote-runtime\.css\?v=design-quote-[a-f0-9]+$/,async route=>{
      cssRequests++;await route.fulfill({status:200,contentType:'text/css; charset=utf-8',headers:{'cache-control':'no-store'},body:css});
    });
    await page.bringToFront();
    await page.goto(route,{waitUntil:'networkidle'});
    expect(cssRequests,variant+': single exact local CSS response').toBe(1);
    expect(await page.locator('link[rel=stylesheet]').count()).toBe(1);
    await interact(page,state);await assertRuntimeReady(page,width,state);
    const shot=await stableScreenshot(page,state+' '+variant);
    const measured=await snapshot(page);
    return {shot,snapshot:measured};
  } finally { await browser.close(); }
}
for(const route of routes)for(const width of widths){
  test(`${route} ${width}px projected CSS matches full authority in fresh quote runtime states`,async({baseURL})=>{
    // Each of 27 independent full-browser captures now starts a cold process.
    // This is a QA execution budget, not the unchanged Lighthouse threshold.
    test.setTimeout(420000);
    for(const state of states){
      console.log('QUOTE-PARITY-STATE',route,width,state);
      const a1=await render(baseURL,route,width,state,projectedCss,'A1');
      const a2=await render(baseURL,route,width,state,projectedCss,'A2');
      expect(new Set([a1.snapshot.submissionKey,a2.snapshot.submissionKey]).size,state+': independent session UUIDs must be unique').toBe(2);
      await compareStyles(a1,a2,state+' A1/A2 control');
      const aa=compareVisualPng(a1.shot,a2.shot);
      if(!aa.exactEqual)saveDiagnostic(state+' A1-A2',[['projected-A1',a1.shot],['projected-A2',a2.shot]],aa);
      expect(visualMetrics(aa),state+': fresh A1/A2 control, zero meaningful pixels before B').toMatchObject({equal:true,meaningfulPixels:0});
      const b=await render(baseURL,route,width,state,authoritativeCss,'B');
      expect(new Set([a1.snapshot.submissionKey,a2.snapshot.submissionKey,b.snapshot.submissionKey]).size,state+': all three session UUIDs must be unique').toBe(3);
      await compareStyles(a1,b,state+' A1/B');
      const ab=compareVisualPng(a1.shot,b.shot);
      if(!ab.exactEqual)saveDiagnostic(state+' A1-B',[['projected-A1',a1.shot],['full-B',b.shot]],ab);
      expect(visualMetrics(ab),state+': full viewport parity, zero meaningful pixels').toMatchObject({equal:true,meaningfulPixels:0});
    }
  });
}

// A consent banner appears only after deferred main.js resolves storage.
// Force the pre-runtime paint, where a fixed estimate previously migrated
// to static and Chromium retained a different glyph raster at 768px.
// The production layout must be static before and after the first-visit
// banner, then restore the existing fixed estimate after user consent.
for(const route of routes){
  test(`${route} 768px estimate layout waits for consent initialization`,async({page,baseURL})=>{
    await page.setViewportSize({width:768,height:900});
    await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(baseURL).origin?r.continue():r.abort());
    await mockTurnstile(page);
    let releaseMain;
    const mainGate=new Promise(resolve=>{releaseMain=resolve;});
    await page.route(/\/assets\/js\/main\.js\?/,async r=>{await mainGate;await r.continue();});
    try{
      await page.goto(route,{waitUntil:'commit'});
      const estimate=page.locator('.quote-summary-card');
      await expect(estimate).toBeVisible();
      // Waiting for the existing projected CSS confirms that this checks
      // the real styled first frame, not browser default document flow.
      await expect(estimate).toHaveCSS('border-inline-start-width','2px');
      await expect(page.locator('body')).not.toHaveAttribute('data-cookie-layout-ready','true');
      await expect(estimate).toHaveCSS('position','static');
      const before=await estimate.boundingBox();
      releaseMain();
      await expect(page.locator('body')).toHaveAttribute('data-cookie-layout-ready','true');
      await expect(page.locator('.cookie.show [data-decline]')).toBeVisible();
      await expect(page.locator('[data-pricing-ready="true"]')).toHaveCount(1);
      await expect(estimate).toHaveCSS('position','static');
      // The card remains in flow at consent resolution; compare x/width,
      // because unrelated localized content can update its y/height on init.
      const shown=await estimate.boundingBox();
      expect([shown.x,shown.width]).toEqual([before.x,before.width]);
      await page.locator('.cookie.show [data-decline]').click();
      await expect(page.locator('.cookie.show')).toHaveCount(0);
      await expect(estimate).toHaveCSS('position','fixed');
      await page.locator('[data-cookie-settings]').first().click();
      await expect(page.locator('.cookie.show')).toBeVisible();
      await expect(estimate).toHaveCSS('position','static');
      await page.locator('.cookie.show [data-decline]').click();
      await expect(estimate).toHaveCSS('position','fixed');
      // Existing, locally stored essential consent has no banner on reload.
      await page.reload({waitUntil:'domcontentloaded'});
      await expect(page.locator('body')).toHaveAttribute('data-cookie-layout-ready','true');
      await expect(page.locator('.cookie.show')).toHaveCount(0);
      await expect(estimate).toHaveCSS('position','fixed');
    }finally{releaseMain();}
  });
}
