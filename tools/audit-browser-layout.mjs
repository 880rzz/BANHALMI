import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const base=process.env.AUDIT_BASE_URL||'http://127.0.0.1:4173';
const siteDir=path.resolve(process.env.AUDIT_SITE_DIR||'_site');
const widths=process.env.AUDIT_WIDTHS?.split(',').map(Number)||[375,390,430,768,1024,1280,1440];
const screenshotWidths=new Set([390,768,1440]);
const failures=[];
const summary={pages:0,renders:0,checks:{overflow:0,alignment:0,targets:0,overlap:0,headerGap:0,contrast:0,runtime:0}};
fs.mkdirSync('artifacts/browser-layout',{recursive:true});
function walk(dir){const out=[];for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const full=path.join(dir,entry.name);if(entry.isDirectory())out.push(...walk(full));else if(entry.isFile()&&entry.name.endsWith('.html'))out.push(full)}return out}
function toUrl(file){const rel=path.relative(siteDir,file).split(path.sep).join('/');if(rel==='index.html')return '/';if(rel.endsWith('/index.html'))return `/${rel.slice(0,-'index.html'.length)}`;return `/${rel}`}
function discover(){if(!fs.existsSync(siteDir))throw new Error(`AUDIT_SITE_DIR missing: ${siteDir}`);const pages=[];for(const file of walk(siteDir)){const html=fs.readFileSync(file,'utf8');if(!/<main\b/i.test(html))continue;if(/http-equiv=["']refresh["']/i.test(html))continue;if(!/assets\/css\//i.test(html))continue;pages.push(toUrl(file))}return [...new Set(pages)].sort()}
const envPaths=(process.env.AUDIT_PATHS||'').split(',').map(s=>s.trim()).filter(Boolean);const paths=envPaths.length?envPaths:discover();summary.pages=paths.length;
const browser=await chromium.launch({headless:true});
for(const width of widths){const context=await browser.newContext({viewport:{width,height:width<=430?900:1000},deviceScaleFactor:1});for(const pathname of paths){summary.renders++;const page=await context.newPage();const jsErrors=[];page.on('pageerror',e=>jsErrors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/favicon|analytics|googletagmanager/i.test(m.text()))jsErrors.push(`console: ${m.text()}`)});let response=null;try{response=await page.goto(new URL(pathname,base).href,{waitUntil:'domcontentloaded',timeout:30000})}catch(e){failures.push(`${width}px ${pathname}: navigation failed ${e.message}`);await page.close();continue}if(!response||!response.ok())failures.push(`${width}px ${pathname}: HTTP ${response?.status()??'no response'}`);await page.waitForTimeout(220);
// Use a separate tab so the keyboard probe does not scroll the measurements.
if ([390,1440].includes(width) && ['/contact/','/hu/kapcsolat/','/de-at/kontakt/'].includes(pathname)) {
  const probe = await context.newPage();
  try {
    await probe.goto(new URL(pathname,base).href,{waitUntil:'domcontentloaded'});
    const directory = probe.locator('main [data-urgent-phones]');
    const phones = directory.locator('button[data-contact-reveal="phone"]');
    const dialLinks = probe.locator('main a[href^="tel:"], footer a[href^="tel:"]');
    const shortcut = probe.locator('footer .footer-phone[href="#contact-phone"]');
    const email = probe.locator('footer details[data-contact-disclosure="email"]');
    const emailControl = email.locator('summary');
    const emailLink = email.locator('a[href^="mailto:"]');
    if (await directory.count() !== 1 || await phones.count() !== 4 || await dialLinks.count() ||
        await shortcut.count() !== 1 || await email.count() !== 1 || await emailLink.isVisible() ||
        await probe.locator('main a[href^="mailto:"], main .banhalmi-contact-dock').count()) {
      failures.push(`${width}px ${pathname}: direct contacts must start concealed in one directory`);
    } else {
      await shortcut.press('Enter');
      if (new URL(probe.url()).hash !== '#contact-phone')
        failures.push(`${width}px ${pathname}: footer phone shortcut must lead to the directory`);
      const dial = directory.locator('a[href^="tel:"]');
      const expected = new Set(['+4367764733262','+36304788850','+4367761655592','+36704698397']);
      for (let i=0; i<4; i++) {
        const control=phones.first();
        const label=(await control.textContent()).trim();
        if (!/^\+(43|36)\s+·\s+[^0-9]+$/u.test(label))
          failures.push(`${width}px ${pathname}: phone reveal must show only a country prefix`);
        await control.press('Enter');
        const revealed=dial.nth(i);
        if (!await revealed.isVisible() || !await revealed.evaluate(link => document.activeElement === link) ||
            !expected.delete((await revealed.getAttribute('href')).slice(4)))
          failures.push(`${width}px ${pathname}: phone reveal must focus its unique dial action`);
      }
      if (await dialLinks.count() !== 4 || expected.size)
        failures.push(`${width}px ${pathname}: unexpected phone destination or duplicate`);
      await emailControl.press('Enter');
      if (!await emailLink.isVisible()) failures.push(`${width}px ${pathname}: email cannot be revealed from keyboard`);
      await emailControl.press('Space');
      if (await emailLink.isVisible()) failures.push(`${width}px ${pathname}: email did not close`);
    }
    await probe.goto(new URL(pathname+'#production-brief',base).href,{waitUntil:'domcontentloaded'});
    if (!await probe.locator('[data-contact-optional][open] [data-production-brief][open] textarea, [data-contact-optional][open] [data-production-brief][open] input').first().isVisible())
      failures.push(`${width}px ${pathname}: production brief link must open both disclosures`);
  } finally { await probe.close(); }
}
// Verify actual collapsed and expanded navigation at every release width.
if (['/','/hu/','/de-at/'].includes(pathname)) {
  const menuPage=await context.newPage();
  try {
    await menuPage.emulateMedia({reducedMotion:'reduce'});
    await menuPage.goto(new URL(pathname,base).href,{waitUntil:'domcontentloaded'});
    const trigger=menuPage.locator('.site-header .menu-btn');
    const overlay=menuPage.locator('#bn-mega-menu');
    await overlay.waitFor({state:'attached'});
    await trigger.click();
    const wide=width>=960;
    const geometry=await overlay.evaluate((menu,wide)=>{
      const display=(node)=>!!node?.getClientRects().length&&getComputedStyle(node).visibility!=='hidden'&&getComputedStyle(node).display!=='none';
      const rows=[...menu.querySelectorAll('.bn-mega-row')].filter(display);
      const root=rows.map(element=>element.getBoundingClientRect());
      const icons=rows.map(element=>getComputedStyle(element,'::before'));
      const portal=menu.getBoundingClientRect(), header=document.querySelector('.site-header').getBoundingClientRect();
      const anchors=[...menu.querySelectorAll('.bn-mega-item > a')].filter(display).map(a=>a.getBoundingClientRect());
      const columns=[...menu.querySelectorAll('.bn-mega-column')].map(col=>col.getBoundingClientRect());
      const inside=r=>r.left>=portal.left-1&&r.right<=portal.right+1&&r.bottom<=portal.bottom+1;
      return {
        iconsFit:icons.length===6&&new Set(icons.map(icon=>icon.maskImage)).size===6&&icons.every(icon=>icon.content==='""'&&icon.width==='14px'&&icon.height==='14px'&&icon.backgroundColor==='rgb(227, 197, 82)'&&icon.pointerEvents==='none'),
        allFit:root.length===6&&root.every((r,i)=>r.width>=43.5&&r.height>=43.5&&inside(r)&&(wide||Math.abs(r.left-root[0].left)<=1&&(!i||r.top>=root[i-1].bottom-1)))&&
          (!wide||columns.length===4&&columns.every((r,i)=>r.width>=150&&inside(r)&&(!i||r.left>columns[i-1].right)&&Math.abs(r.top-columns[0].top)<=1)&&
           anchors.length===0),
        viewport:Math.abs(portal.top-header.bottom)<=2&&Math.abs(portal.bottom-innerHeight)<=1&&menu.scrollWidth<=menu.clientWidth+1&&menu.scrollHeight<=menu.clientHeight+1,
        launcherHidden:!display(document.querySelector('.banhalmi-contact-dock')),
        consentClear:!wide||!display(document.querySelector('.cookie.show')),
        seal:display(menu.querySelector('.bn-mega-seal')),
        headerGap:root[0]?.top-header.bottom
      };
    },wide);
    if(!geometry.iconsFit || !geometry.allFit || !geometry.viewport || !geometry.launcherHidden || !geometry.consentClear || !geometry.seal || await overlay.locator('details[open]').count()!==0 || geometry.headerGap<(wide?40:15) || await overlay.locator('[data-menu-group="contact"] > summary:visible').count()!==1)
      failures.push(`${width}px ${pathname}: ${wide?'wide collapsed':'single-column collapsed'} menu, seal or overlay geometry failed`);
    const pricingRoutes={
        '/':['/requestaquote/','/monthly-photography/'],
        '/hu/':['/hu/ajanlatkeres/','/hu/havi-ceges-fotokeret/'],
        '/de-at/':['/de-at/anfrage/','/de-at/fotografie-monatskontingent/']
      };
    const references={'/':'/event-references/','/hu/':'/hu/rendezvenyreferenciak/','/de-at/':'/de-at/eventreferenzen/'};
    const partners={'/':'/partners/','/hu/':'/hu/partnerek/','/de-at/':'/de-at/partner/'};
    const referenceLabels={'/':'References','/hu/':'Referenciák','/de-at/':'Referenzen'};
    for(const [group,count] of [['services',3],['prices',2],['work',4],['journal',4],['about',4],['contact',4]]){
      const chapter=overlay.locator('[data-menu-group="'+group+'"]');
      await chapter.locator('summary').press('Enter');
      const described=await chapter.evaluate(el=>[...el.querySelectorAll('a')].every(a=>{
        const desc=document.getElementById(a.getAttribute('aria-describedby')), r=a.getBoundingClientRect();
        if(!desc?.textContent.trim()||!desc.getClientRects().length||desc.scrollWidth>desc.clientWidth+1||r.height<43.5)return false;
        const range=document.createRange();range.selectNodeContents(desc);
        return desc.getBoundingClientRect().top>=r.bottom-.5&&[...range.getClientRects()].filter(x=>x.width&&x.height).every(x=>x.top>=r.bottom-.5);
      }));
      if(!described || await overlay.locator('.bn-mega-seal').isVisible() || await overlay.locator('details[open]').count()!==1 || await chapter.locator('.bn-mega-desc:visible').count()!==count)
        failures.push(`${width}px ${pathname}: menu group ${group} lost a touch target, local description or disclosure state`);
      if(group==='journal' && await chapter.locator('a[href*="fine-art-nude-photography"],a[href*="aktfotozas-muveszi-szemmel"],a[href*="kuenstlerische-aktfotografie"]').count())
        failures.push(`${width}px ${pathname}: Journal menu must not include the nude photography article`);
      if(group==='prices'){
        const expected=pricingRoutes[pathname];
        const shown=await chapter.locator('a:visible').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')));
        if(shown.join('|')!==expected.join('|') || (await Promise.all(expected.map(href=>overlay.locator('a[href="'+href+'"]').count()))).some(n=>n!==1))
          failures.push(`${width}px ${pathname}: Prices must show exactly one of each localized quote route`);
      }
      if(group==='contact'){
        const forms={'/':'/contact/#contact-form','/hu/':'/hu/kapcsolat/#kapcsolatfelveteli-urlap','/de-at/':'/de-at/kontakt/#kontaktformular'};
        const hrefs=await chapter.locator('[data-menu-contact-role]').evaluateAll(nodes=>Object.fromEntries(nodes.map(el=>[el.dataset.menuContactRole,el.getAttribute('href')])));
        if(hrefs.form!==forms[pathname] || !hrefs.booking?.startsWith('https://meet.bookipi.com/') || !hrefs.whatsapp?.startsWith('https://wa.me/') || !hrefs.phone?.startsWith('tel:+43'))
          failures.push(`${width}px ${pathname}: menu Contact must offer booking, form, WhatsApp and the localized phone`);
      }
      if(group==='work'){
        const expected=[references[pathname],partners[pathname]];
        const shown=await chapter.locator('a:visible').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')));
        if((await chapter.locator('summary').textContent()).trim()!==referenceLabels[pathname] ||
           shown.slice(0,2).join('|')!==expected.join('|') ||
           (await Promise.all(expected.map(href=>overlay.locator('a[href="'+href+'"]').count()))).some(n=>n!==1))
          failures.push(`${width}px ${pathname}: References must contain unique localized archive and partners links`);
      }
      await chapter.locator('summary').press('Space');
    }
    await menuPage.keyboard.press('Escape');
    if(!await overlay.isHidden() || !await trigger.evaluate(el=>document.activeElement===el))
      failures.push(`${width}px ${pathname}: navigation focus could not be restored`);
  } finally { await menuPage.close(); }
}
const decisionRegion=page.locator('main [data-service-decisions]');
if(await decisionRegion.count()){
  const folds=decisionRegion.locator('details[data-service-decision]');
  const total=await folds.count();
  if(total!==5 || await page.locator('main details').count()!==5)
    failures.push(`${width}px ${pathname}: expected five peer service decisions; found ${total}`);
  const baseline=await page.evaluate(()=>{
    const ordered=['[data-service-pain]','[data-service-approach]','[data-service-decisions]','section[data-service-gallery]'].map(sel=>document.querySelector(sel));
    const sizes=[...ordered[2].querySelectorAll('summary')].map(n=>n.getBoundingClientRect());
    const links=[...document.querySelectorAll('main .service-archive-link a')].map(a=>a.getAttribute('href'));
    const referencesByLanguage={en:'/event-references/','hu-HU':'/hu/rendezvenyreferenciak/','de-AT':'/de-at/eventreferenzen/'};
    const locale=document.documentElement.lang;
    const expected=[referencesByLanguage[locale]];
    return ordered.every((n,i)=>n && (!i || ordered[i-1].compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING)) &&
      links.length===expected.length && expected.every(href=>href && links.includes(href)) &&
      sizes.every(r=>r.height>=44 && Math.abs(r.left-sizes[0].left)<=1 && Math.abs(r.right-sizes[0].right)<=1);
  });
  if(!baseline || await folds.locator('details').count() || await decisionRegion.locator('details[open]').count())
    failures.push(`${width}px ${pathname}: open, nested or uneven service disclosure or missing service layout/links`);
  if([390,1440].includes(width)) {
    for(const fold of await folds.all()){
      const mode=await fold.getAttribute('data-service-decision');
      const control=fold.locator(':scope > summary');
      const panel=fold.locator(':scope > .service-decision__body');
      if(await panel.isVisible() || !(await control.textContent()).trim()) failures.push(`${width}px ${pathname}: ${mode} must start closed with a readable label`);
      await control.press('Enter');
      if(await fold.getAttribute('open')===null || !await panel.isVisible()) failures.push(`${width}px ${pathname}: ${mode} cannot be opened from the keyboard`);
      await control.press('Space');
      if(await fold.getAttribute('open')!==null || await panel.isVisible()) failures.push(`${width}px ${pathname}: ${mode} cannot be closed from the keyboard`);
    }
    await page.evaluate(()=>{ document.activeElement?.blur(); window.scrollTo(0,0); });
  }
}
// Check the open quote pricing panel, not just its default closed state.
if (['/requestaquote/','/hu/ajanlatkeres/','/de-at/anfrage/'].includes(pathname)) {
  const calculator = page.locator('#quote-calculator');
  const calculatorTrigger = calculator.locator(':scope > summary');
  const panel = page.locator('#pricing-logic');
  const trigger = panel.locator(':scope > summary');
  const calculatorWasOpen = await calculator.evaluate(el => el.open);
  if (!calculatorWasOpen)
    failures.push(`${width}px ${pathname}: quote calculator must open by default`);
  if (!calculatorWasOpen) await calculatorTrigger.press('Enter');
  const panelWasOpen = await panel.evaluate(el => el.open);
  if (panelWasOpen)
    failures.push(`${width}px ${pathname}: pricing explanation should start closed`);
  if (!panelWasOpen) await trigger.press('Enter');
  const content = panel.locator('.pricing-logic-details');
  if (!await content.isVisible())
    failures.push(`${width}px ${pathname}: pricing panel cannot be opened from the keyboard`);
  const spacing = await content.isVisible() && await panel.evaluate(card => {
    const frame = card.getBoundingClientRect();
    const cardContent = card.querySelector('.pricing-logic-details');
    const textBlocks = [...cardContent.querySelectorAll('h3, ul, li, p')];
    const list = cardContent.querySelector('ul');
    const link = cardContent.querySelector('.machine-data-links a');
    const inset = box => box.left >= frame.left + 16 && box.right <= frame.right - 16;
    return card.open && textBlocks.length >= 5 &&
      textBlocks.every(el => inset(el.getBoundingClientRect()) && el.scrollWidth <= el.clientWidth + 1) &&
      parseFloat(getComputedStyle(list).paddingInlineStart) >= 16 &&
      Array.from(link.getClientRects()).every(inset) &&
      document.documentElement.scrollWidth <= innerWidth + 1;
  });
  if (!spacing) failures.push(`${width}px ${pathname}: open pricing panel copy or list markers lack internal space`);
  if (!panelWasOpen && await panel.evaluate(el => el.open)) await trigger.press('Space');
  if (!calculatorWasOpen && await calculator.evaluate(el => el.open)) await calculatorTrigger.press('Space');
  if (await panel.evaluate(el => el.open) !== panelWasOpen || await calculator.evaluate(el => el.open) !== calculatorWasOpen)
    failures.push(`${width}px ${pathname}: pricing disclosures did not return to their initial state`);
  await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0,0); });
}
const result=await page.evaluate(()=>{
const visible=el=>{const s=getComputedStyle(el),r=el.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)!==0&&r.width>0&&r.height>0};const cls=el=>String(el.className||'').trim().replace(/\s+/g,'.').slice(0,90);const id=el=>el.id?`#${el.id}`:'';const tag=el=>`${el.tagName.toLowerCase()}${id(el)}${cls(el)?'.'+cls(el):''}`;const doc=document.documentElement,body=document.body;const overflow=Math.max(doc.scrollWidth,body.scrollWidth)-window.innerWidth;
const allow='.statement,.text-center,.cta-band,.hero,footer,nav,.gallery,.logo-wall,.socials';const alignSelectors=['.section-head','.section-intro','.intro','.prose','.copy','.text','.steps','.timeline','.chronology','.faq','.form','.legal','.quote-step','.service-copy','.case-copy','.contact-copy'];const badAlign=[];for(const sel of alignSelectors)for(const el of document.querySelectorAll(sel)){if(!visible(el)||el.closest(allow))continue;const a=getComputedStyle(el).textAlign;if(a!=='left'&&a!=='start')badAlign.push(`${tag(el)}:${a}`)}for(const el of document.querySelectorAll('main section,main article')){if(!visible(el)||el.closest(allow))continue;const text=(el.innerText||'').replace(/\s+/g,' ').trim();if(text.length>220&&getComputedStyle(el).textAlign==='center')badAlign.push(`${tag(el)}:center-longform`)}
const badTargets=[];for(const el of document.querySelectorAll('button,.btn,[role="button"],summary,input[type="submit"],input[type="button"],select')){if(!visible(el))continue;const r=el.getBoundingClientRect(),min=window.innerWidth<=768?43.5:39.5;if(r.height<min)badTargets.push(`${tag(el)}:${r.height.toFixed(1)}px`);if(r.width<min&&['BUTTON','INPUT','SELECT'].includes(el.tagName))badTargets.push(`${tag(el)}:width ${r.width.toFixed(1)}px`)}
const badOverlap=[];const parents=[...document.querySelectorAll('main section,main article,.grid,.cards,.stats,.metrics,.timeline,.chronology,.steps,.actions,.hero-cta,.quote-grid,.service-grid,.case-grid')];for(const parent of parents){if(!visible(parent))continue;const children=[...parent.children].filter(visible).filter(el=>{const p=getComputedStyle(el).position;return p!=='absolute'&&p!=='fixed'});for(let i=0;i<children.length;i++)for(let j=i+1;j<children.length;j++){const a=children[i].getBoundingClientRect(),b=children[j].getBoundingClientRect();const iw=Math.min(a.right,b.right)-Math.max(a.left,b.left),ih=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(iw>3&&ih>3&&getComputedStyle(children[i]).position==='static'&&getComputedStyle(children[j]).position==='static')badOverlap.push(`${tag(parent)} > ${tag(children[i])} x ${tag(children[j])}`)}}
function rgba(v){const m=v.match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(/[ ,/]+/).filter(Boolean).map(Number);if(p.length<3)return null;return{r:p[0],g:p[1],b:p[2],a:Number.isFinite(p[3])?p[3]:1}}function blend(f,b){const a=f.a+(b.a||1)*(1-f.a);return{r:(f.r*f.a+b.r*(b.a||1)*(1-f.a))/a,g:(f.g*f.a+b.g*(b.a||1)*(1-f.a))/a,b:(f.b*f.a+b.b*(b.a||1)*(1-f.a))/a,a}}function bgFor(el){let cur=el,acc={r:255,g:255,b:255,a:1},layers=[];while(cur&&cur.nodeType===1){const c=rgba(getComputedStyle(cur).backgroundColor);if(c&&c.a>0)layers.push(c);if(c&&c.a>=.98)break;cur=cur.parentElement}for(const c of layers.reverse())acc=blend(c,acc);return acc}const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b)};const ratio=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};const badContrast=[];for(const el of document.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,dt,dd,label,summary,button,a,small,strong,em,figcaption,.label,.meta,.eyebrow,.kicker,.lead')){if(!visible(el))continue;const direct=[...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent).join('').trim();if(!direct&&el.children.length)continue;const text=(el.innerText||direct).trim();if(!text)continue;const s=getComputedStyle(el),fg=rgba(s.color);if(!fg)continue;const bg=bgFor(el),cr=ratio(blend(fg,bg),bg),fs=parseFloat(s.fontSize)||16,fw=parseInt(s.fontWeight)||400,need=(fs>=24||(fs>=18.66&&fw>=700))?3:4.5;const hasImage=[el,...(()=>{const a=[];let x=el.parentElement;while(x&&a.length<4){a.push(x);x=x.parentElement}return a})()].some(x=>getComputedStyle(x).backgroundImage!=='none');if(cr+.05<need&&!hasImage)badContrast.push(`${tag(el)} ${cr.toFixed(2)}:1 < ${need}:1 (${text.slice(0,55)})`)}
for(const h of document.querySelectorAll('h1,h2,h3')){if(!visible(h))continue;const r=h.getBoundingClientRect();if(r.left< -1||r.right>window.innerWidth+1)badOverlap.push(`${tag(h)} outside viewport`)}
// The shared editorial contract and event hero must hold at the rendered geometry.
for(const heading of document.querySelectorAll('main h1,main .section-head h2,main .hero .lead,main blockquote')){
  if(!visible(heading))continue;
  const title=heading.matches('h1,h2,h3,h4,h5,h6');
  const css=getComputedStyle(heading), rootSize=parseFloat(getComputedStyle(document.documentElement).fontSize);
  const hero=heading.closest('[data-bn-hero-edition]');
  const heroTitle=!!hero&&heading.matches('h1');
  const size=heroTitle
    ?Math.min(2.7*rootSize,Math.max(1.7*rootSize,1.42*rootSize+innerWidth*.0115))
    :(title?1:1.0625)*rootSize;
  const weight=Number(css.fontWeight);
  const marker=getComputedStyle(heading,'::before');
  const contentInset=parseFloat(css.paddingInlineStart)+parseFloat(css.borderInlineStartWidth);
  const ornamentAbsent=marker.content==='none'||marker.content==='normal';
  const overline=marker.position==='static'&&marker.display==='block'&&
    Math.abs(parseFloat(marker.marginInlineStart))<=.5&&parseFloat(marker.blockSize)===1;
  const centered=!!heading.closest('.cta-band,.statement,.editorial-statement,.text-center');
  const expectedRule=title&&!centered;
  let glyphStart=null;
  if(expectedRule){
    const walk=document.createTreeWalker(heading,NodeFilter.SHOW_TEXT);
    while(walk.nextNode()){
      const node=walk.currentNode, i=node.data.search(/\S/);
      if(i<0)continue;
      const r=new Range();
      r.setStart(node,i);r.setEnd(node,i+1);
      const glyph=r.getBoundingClientRect();
      if(glyph.width&&glyph.height){glyphStart=glyph.left;break;}
    }
  }
  const ruleStart=heading.getBoundingClientRect().left+contentInset+parseFloat(marker.marginInlineStart);
  const correctRule=expectedRule
    ?overline&&Math.abs(parseFloat(marker.inlineSize)-(heroTitle?2.5:1.55)*rootSize)<.5&&
      (glyphStart===null||Math.abs(ruleStart-glyphStart)<=1)
    :ornamentAbsent;
  if(Math.abs(parseFloat(css.fontSize)-size)>.5 || (title?weight<650:weight>500) || contentInset>.5 || !correctRule)
    badOverlap.push(`${tag(heading)}: typography, aligned text or the editorial marker failed`);
  // Actual contrast over the painted text rail is pixel-tested in approved-opal-paint.
  // Here verify the accessible solid fallback and all ink stops over that fallback;
  // distant decorative background stops do not necessarily intersect the title.
  if(heroTitle && hero.matches('.quote-hero') && !matchMedia('(forced-colors: active)').matches){
    const paint=getComputedStyle(hero),base=rgba(paint.backgroundColor),
      inkStops=[...(css.backgroundImage.match(/rgba?\([^)]*\)/g)||[])].map(rgba).filter(Boolean);
    if(css.color!=='rgb(244, 246, 251)'||css.webkitTextFillColor!=='rgba(0, 0, 0, 0)'||css.backgroundClip!=='text'||
      !css.backgroundImage.includes('linear-gradient')||inkStops.length!==3||!base||
      inkStops.some(ink=>ratio(blend(ink,base),base)<4.5))
      badOverlap.push('quote hero title must retain accessible white-to-gold gradient and solid fallback');
  }
}
// The closing quote action paints text on a navy gradient, not merely a navy base color.
const quoteNextSteps=document.querySelector('[data-quote-next-steps]');
if(quoteNextSteps && !matchMedia('(forced-colors: active)').matches){
  const nextHeading=quoteNextSteps.querySelector('h2');
  const paint=getComputedStyle(quoteNextSteps);
  const base=rgba(paint.backgroundColor);
  const ink=nextHeading&&rgba(getComputedStyle(nextHeading).color);
  const stops=[...(paint.backgroundImage.match(/rgba?\([^)]*\)/g)||[])].map(rgba).filter(Boolean);
  if(!base||!ink||!paint.backgroundImage.includes('navy-ink/confluence.svg')||!paint.backgroundImage.includes('linear-gradient')||!stops.length||
    [base,...stops.map(stop=>blend(stop,base))].some(surface=>ratio(blend(ink,surface),surface)<4.5))
    badContrast.push('quote closing action: painted gradient or navy contrast failed');
}
// Keep homepage amounts readable but quieter than service titles; keep real air after each photo.
const homeServices=document.querySelector('main[data-homepage-redesign] > #services');
if(homeServices){
  const media=[...homeServices.querySelectorAll('.card > picture[data-home-service-image]')];
  const prices=[...homeServices.querySelectorAll('.card > .home-service-price')];
  if(media.length!==3 || prices.length!==4)
    badOverlap.push('homepage service photos or price lines missing');
  const rootSize=parseFloat(getComputedStyle(document.documentElement).fontSize);
  for(const image of media){
    const bitmap=image.querySelector('img');
    const bitmapFrame=bitmap?.getBoundingClientRect();
    if(!bitmapFrame || bitmapFrame.width<=0 || Math.abs(bitmapFrame.width-bitmapFrame.height)>1)
      badOverlap.push('homepage service photo must have a square frame');
    const first=image.nextElementSibling;
    if(!first?.matches('.home-service-price') || first.getBoundingClientRect().top-image.getBoundingClientRect().bottom < .875*rootSize-.5)
      badOverlap.push('homepage photo: insufficient space before price');
  }
  for(const price of prices){
    const box=price.getBoundingClientRect(), card=price.parentElement.getBoundingClientRect();
    const font=parseFloat(getComputedStyle(price).fontSize), title=parseFloat(getComputedStyle(price.parentElement.querySelector('h3')).fontSize);
    if(!visible(price) || font<.75*rootSize-.5 || font>=title || box.left<card.left-1 || box.right>card.right+1 || price.scrollWidth>price.clientWidth+1)
      badOverlap.push('homepage price: unreadable scale or overflowing card');
    const before=price.previousElementSibling;
    if(before?.matches('.home-service-price') && box.top-before.getBoundingClientRect().bottom < .1875*rootSize-.5)
      badOverlap.push('homepage stacked prices must have a small separation');
  }
}
const eventHero=document.querySelector('[data-event-hero]');
if(eventHero){
  const description=eventHero.querySelector('[data-service-pain]');
  const gallery=document.querySelector('section[data-service-gallery]');
  const film=eventHero.querySelector('#event-film[data-event-hero-showreel]');
  const player=film?.querySelector('video[data-event-native-player]');
  const videoPath='/assets/video/banhalmi-event-showreel.mp4';
  const posterPath='/assets/img/video/banhalmi-event-showreel-poster.webp';
  const source=player?.querySelector('source[type="video/mp4"]');
  const fallback=player?.querySelector('a[href="'+videoPath+'"]');
  const label=document.getElementById(player?.getAttribute('aria-labelledby') || '');
  const album=eventHero.querySelector('[data-event-album-action] .btn-primary[href="https://www.flickr.com/photos/vipach/albums"]');
  const sources=[...(gallery?.querySelectorAll('.service-photo-sources a') || [])];
  const creditUrls=['https://www.flickr.com/photos/vipach/55548217073/','https://www.flickr.com/photos/vipach/55547083552/'];

  if(!description || !visible(description) || !album || !visible(album) ||
      album.parentElement.previousElementSibling!==description.parentElement || !description.nextElementSibling?.matches("[data-service-hero-links]") || album.getBoundingClientRect().height<43.5 ||
      document.querySelectorAll('main a[href="https://www.flickr.com/photos/vipach/albums"]').length!==1)
    badOverlap.push('event service: one prominent Flickr album action must follow the visible hero description');
  if(!film || !visible(film) || !player || !visible(player) ||
      !player.controls || !player.playsInline || player.autoplay || player.preload!=='none' ||
      player.getAttribute('poster')!==posterPath || source?.getAttribute('src')!==videoPath ||
      !fallback?.textContent.trim() || !label?.textContent.trim() || !film.contains(label) || !visible(label) ||
      document.querySelectorAll('#event-film').length!==1 ||
      document.querySelectorAll('video[data-event-native-player]').length!==1 ||
      film.querySelector('iframe,[data-youtube-id],[data-event-showreel-play]') ||
      document.querySelector('#event-showreel-dialog') ||
      eventHero.querySelector('.service-hero-image') || gallery?.querySelector('#event-film'))
    badOverlap.push('event service: one visible native hero video with local poster, accessible controls and MP4 fallback, without a modal, old hero or gallery embed');
  else {
    const media=player.getBoundingClientRect(), region=film.getBoundingClientRect(), copy=description?.getBoundingClientRect();
    const heroBox=eventHero.getBoundingClientRect();
    if(media.width<180 || Math.abs(media.width/media.height-16/9)>.035 ||
        region.left<heroBox.left-1 || region.right>heroBox.right+1 || region.bottom>heroBox.bottom+1 ||
        (innerWidth>=761 && copy && media.left<copy.right-1) ||
        (innerWidth<=760 && album && media.top<album.getBoundingClientRect().bottom-1))
      badOverlap.push('event service: hero reel must use 16:9 media, beside desktop copy and below mobile action, without clipping');
  }
  if(sources.length!==creditUrls.length || creditUrls.some(url=>{
    const a=sources.find(link=>link.href===url);
    return !a || !a.textContent.trim() || !visible(a);
  }))
    badOverlap.push('event service: both exact Wiesn image credits must remain visible and linked');
  if(sources.some(a=>!a.hasAttribute('data-banhalmi-link-arrow') || a.querySelectorAll('svg.banhalmi-link-arrow[aria-hidden="true"]').length!==1))
    badOverlap.push('event service: each credited photo link must keep one canonical decorative arrow after runtime normalization');
}
const header=document.querySelector('header.site-header');
const firstTextNodes=[...document.querySelectorAll('body > section h2,main h1,main h2,main p,main nav.crumb')].filter(visible);
const textTops=firstTextNodes.flatMap(el=>{
  const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  const tops=[];
  for(let node=walker.nextNode();node;node=walker.nextNode()){
    if(!node.textContent.trim())continue;
    const range=document.createRange();range.selectNodeContents(node);
    const rect=range.getBoundingClientRect();
    if(rect.width>0&&rect.height>0)tops.push(rect.top);
  }
  return tops;
});
const headerGap=header&&visible(header)&&textTops.length?Math.min(...textTops)-header.getBoundingClientRect().bottom:null;
// Partner reference links must start on the same axis as their card copy or grid.
for (const section of document.querySelectorAll('main [aria-labelledby="public-project-references"], main .partner-memberships')) {
  const grid=section.querySelector('.partner-grid');
  const cta=section.querySelector('.partner-cta > a');
  if (grid && cta && Math.abs(grid.getBoundingClientRect().left-cta.getBoundingClientRect().left)>2) {
    badAlign.push('partner CTA / card-grid start');
  }
}
for (const card of document.querySelectorAll('main article.partner-card')) {
  const copy=card.querySelector('p');
  if(!copy)continue;
  for(const a of card.querySelectorAll('.partner-reference-links a')) {
    if(Math.abs(copy.getBoundingClientRect().left-a.getBoundingClientRect().left)>2) badAlign.push('partner reference link / copy start');
  }
}
return{overflow,headerGap,badAlign:[...new Set(badAlign)].slice(0,80),badTargets:[...new Set(badTargets)].slice(0,80),badOverlap:[...new Set(badOverlap)].slice(0,80),badContrast:[...new Set(badContrast)].slice(0,120)};
});
if(result.headerGap!==null&&result.headerGap<12){summary.checks.headerGap++;failures.push(`${width}px ${pathname}: first text only ${result.headerGap.toFixed(1)}px below header`)}if(result.overflow>2){summary.checks.overflow++;failures.push(`${width}px ${pathname}: horizontal overflow ${result.overflow}px`)}if(result.badAlign.length){summary.checks.alignment++;failures.push(`${width}px ${pathname}: alignment ${result.badAlign.join(' | ')}`)}if(result.badTargets.length){summary.checks.targets++;failures.push(`${width}px ${pathname}: target size ${result.badTargets.join(' | ')}`)}if(result.badOverlap.length){summary.checks.overlap++;failures.push(`${width}px ${pathname}: block overlap ${result.badOverlap.join(' | ')}`)}if(result.badContrast.length){summary.checks.contrast++;failures.push(`${width}px ${pathname}: contrast ${result.badContrast.join(' | ')}`)}if(jsErrors.length){summary.checks.runtime++;failures.push(`${width}px ${pathname}: page errors ${[...new Set(jsErrors)].slice(0,12).join(' | ')}`)}if(screenshotWidths.has(width)){const safe=pathname==='/'?'home':pathname.replace(/^\/+|\/+$/g,'').replace(/[^a-z0-9]+/gi,'-').slice(0,120);await page.screenshot({path:path.join('artifacts/browser-layout',`${width}-${safe}.png`),fullPage:true})}
const eventQuotePaths={
  '/event-photography/':'/requestaquote/',
  '/de-at/eventfotografie/':'/de-at/anfrage/',
  '/hu/rendezvenyfotozas/':'/hu/ajanlatkeres/'
};
if(Object.hasOwn(eventQuotePaths,pathname)){
  const issue=message=>failures.push(`${width}px ${pathname}: event service ${message}`);
  const pricing=page.locator('details[data-pricing-disclosure="service"]');
  const control=pricing.locator(':scope > summary');
  const quotePath=eventQuotePaths[pathname];
  if(await page.locator('[data-event-hero]').count()!==1)issue('missing canonical hero');
  if(await pricing.count()!==1 || await control.count()!==1 || !await control.isVisible()) issue('missing visible native pricing control');
  else {
    if(await pricing.evaluate(d=>d.open))issue('pricing disclosure must start closed');
    else await control.press('Enter');
    if(!await pricing.evaluate(d=>d.open))issue('pricing disclosure cannot open from the keyboard');
    for(const query of ['service=event','service=event&event_duration=event60']){
      const link=pricing.locator('.service-price-examples a[href="'+quotePath+'?'+query+'#quote-calculator"]');
      if(await link.count()!==1 || !await link.isVisible())issue('missing advertised calculator link for '+query);
    }
    if(await pricing.evaluate(d=>d.open)){
      await control.press('Space');
      if(await pricing.evaluate(d=>d.open))issue('pricing disclosure cannot close from the keyboard');
    }
  }
}
await page.close()}await context.close()}
await browser.close();fs.writeFileSync('artifacts/browser-layout/summary.json',JSON.stringify({...summary,failures},null,2));if(failures.length){console.error(`Exhaustive BANHALMI browser QA found ${failures.length} failing render checks across ${summary.pages} pages / ${summary.renders} renders.`);console.error(failures.join('\n'));process.exit(1)}console.log(`Exhaustive BANHALMI browser QA passed: ${summary.pages} content pages × ${widths.length} widths = ${summary.renders} renders; screenshots at 390/768/1440.`);
