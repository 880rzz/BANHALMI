import fs from 'node:fs';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'..');
const errors=[];
const pages={
  "portrait/index.html": {
    "service": "brand",
    "category": "brand",
    "packageSelection": "brand60",
    "quote": "/requestaquote/",
    "kind": "commercial"
  },
  "lifestyle/index.html": {
    "service": "brand",
    "category": "brand",
    "packageSelection": "brand120",
    "quote": "/requestaquote/",
    "kind": "commercial"
  },
  "event-photography/index.html": {
    "service": "event",
    "category": "event",
    "quote": "/requestaquote/",
    "kind": "commercial"
  },
  "hu/portre/index.html": {
    "service": "brand",
    "category": "brand",
    "packageSelection": "brand60",
    "quote": "/hu/ajanlatkeres/",
    "kind": "commercial"
  },
  "hu/brand/index.html": {
    "service": "brand",
    "category": "brand",
    "packageSelection": "brand120",
    "quote": "/hu/ajanlatkeres/",
    "kind": "commercial"
  },
  "hu/rendezvenyfotozas/index.html": {
    "service": "event",
    "category": "event",
    "quote": "/hu/ajanlatkeres/",
    "kind": "commercial"
  },
  "de-at/portrait/index.html": {
    "service": "brand",
    "category": "brand",
    "packageSelection": "brand60",
    "quote": "/de-at/anfrage/",
    "kind": "commercial"
  },
  "de-at/brand/index.html": {
    "service": "brand",
    "category": "brand",
    "packageSelection": "brand120",
    "quote": "/de-at/anfrage/",
    "kind": "commercial"
  },
  "de-at/eventfotografie/index.html": {
    "service": "event",
    "category": "event",
    "quote": "/de-at/anfrage/",
    "kind": "commercial"
  }
};
const quotePages=["requestaquote/index.html","hu/ajanlatkeres/index.html","de-at/anfrage/index.html"];
const allowed={portrait:'individual',brand:'brand',event:'event'};
const contextualOccurrences=[];
function metadataWithoutJsonLd(html){
  const head=html.slice(0,html.indexOf('</head>'));
  return head.replace(/<script\b[^>]*type=(["'])application\/ld\+json\1[^>]*>[\s\S]*?<\/script>/gi,'');
}
for(const [relative,config] of Object.entries(pages)){
  const html=fs.readFileSync(path.join(root,relative),'utf8');
  const expected=config.quote+'?service='+config.service+(config.packageSelection?'&amp;brand_duration='+config.packageSelection:'')+'#quote-calculator';
  const heroExpected=config.packageSelection==='brand60'?config.quote+'?service=portrait#quote-calculator':expected;
  const expectedCount=config.packageSelection==='brand60'?3:4;
  if(!html.includes('data-service-hero-occasional href="'+heroExpected+'"')) errors.push(relative+': hero one-off quote must retain the service context');
  if((html.split('href="'+expected+'"').length-1)!==expectedCount) errors.push(relative+': expected '+expectedCount+' service-context quote links');
  if(config.kind==='commercial'&&!html.includes('data-service-custom-quote="true" href="'+expected+'"')) errors.push(relative+': service custom-quote handoff missing');
  if(config.packageSelection==='brand60'){
    const actorPort=html.match(/<details id="professional-portfolio"[^>]*>[\s\S]*?<\/details>/)?.[0]||'';
    if(!actorPort.includes('href="'+config.quote+'?service=portrait#quote-calculator"')) errors.push(relative+': performer Portrait handoff missing from its own decision');
    const shortcut=config.quote+'?service=portrait&amp;portrait_mode=headshotcv#quote-calculator';
    const choices=html.match(/<details[^>]*data-pricing-disclosure="service"[^>]*>[\s\S]*?<\/details>/)?.[0] || '';
    if (choices.split('href="'+shortcut+'"').length!==3 ||
        !choices.includes('data-service-custom-quote="true" href="'+expected+'"') ||
        html.split('href="'+shortcut+'"').length!==3)
      errors.push(relative+': Headshot / CV and Executive choices in the shared pricing row must retain their exact separate calculator selections');
  }
  const footer=html.slice(html.indexOf('<footer class="site-footer">'));
  if(!footer.includes('href="'+config.quote+'"')) errors.push(relative+': generic footer quote link missing');
  if(footer.includes('?service=')) errors.push(relative+': service query leaked into footer');
  if(metadataWithoutJsonLd(html).includes('?service=')) errors.push(relative+': service query leaked into metadata');
  if(config.kind==='commercial'){
    const selector=(html.match(/<section class="section-band next-step-selector"[\s\S]*?<\/section>/)||[''])[0];
    const pricing=config.packageSelection==='brand120'
      ? (html.match(/<div class="prose" data-brand-scope-comparison="true"[\s\S]*?<\/div>/)||[''])[0]
      : (html.match(/<details[^>]*data-pricing-disclosure="service"[^>]*>[\s\S]*?<\/details>/)||[''])[0];
    if(!selector.includes('href="'+expected+'"')) errors.push(relative+': final package link lacks service context');
    if(!pricing.includes('href="'+expected+'"')) errors.push(relative+': pricing quote link lacks service context');
  }
  for(const match of html.matchAll(/href="([^"]+\?service=([^"&#]+))/g)) contextualOccurrences.push({file:relative,href:match[1],service:match[2]});
}
const expectedScopes=45+2*Object.values(pages).filter(p=>p.packageSelection==='brand60').length+3;
if(contextualOccurrences.length!==expectedScopes) errors.push('expected exactly '+expectedScopes+' scoped service-context links, found '+contextualOccurrences.length);
for(const item of contextualOccurrences) {
  // The existing private-event module is a separate quote context, not a C-Level package.
  if(item.service==='private-event'){
    const config=pages[item.file];
    if(config?.service!=='event'||item.href!==config.quote+'?service=private-event'||!fs.readFileSync(path.join(root,item.file),'utf8').includes('href="'+config.quote+'?service=private-event#quote-calculator"')) errors.push(item.file+': private-event handoff must be the exact same-language separate family-event path');
  } else if(!Object.prototype.hasOwnProperty.call(allowed,item.service)) errors.push(item.file+': unsupported public service context '+item.service);
}
for (const [file,config] of Object.entries(pages).filter(([,p])=>p.service==='event')) {
  if(contextualOccurrences.filter(x=>x.file===file&&x.service==='private-event').length!==1) errors.push(file+': one separate family-event handoff required');
}
const privateEngine=fs.readFileSync(path.join(root,'assets/js/private-event-quote.js'),'utf8');
if(!privateEngine.includes("get('service')||'').toLowerCase()==='private-event'")) errors.push('separate private-event selection engine missing');

const engine=fs.readFileSync(path.join(root,'assets/js/quote-calculator.js'),'utf8');
for(const token of ['serviceContextToCategory','categoryToServiceContext','new URLSearchParams(window.location.search)','Object.prototype.hasOwnProperty.call(serviceContextToCategory','applyRequestedServiceContext(f)','syncServiceContextFromCategory(f,true)','input[name="service_context"]','updateServiceContextLanguageLinks','window.history.replaceState','brand_duration','ensureBrandDurationDefault','legacyArtDestination','private-photography.html']) if(!engine.includes(token)) errors.push('quote-calculator.js: missing '+token);
for(const [service,category] of Object.entries(allowed)) if(!engine.includes((service.includes('-')?"'"+service+"'":service)+":'"+category+"'")) errors.push('quote-calculator.js: missing allowlist mapping '+service+' → '+category);
for(const relative of quotePages){
  const html=fs.readFileSync(path.join(root,relative),'utf8');
  if(!html.includes('/assets/js/quote-calculator.js?v=20261222-retired-service-bridge-v1')) errors.push(relative+': current quote engine version missing');
  if(/name="art_(?:type|duration)"|data-panel="art"|value="art" data-audience=/.test(html)) errors.push(relative+': retired package leaked into calculator source');
  if(!html.includes('id="quote-calculator" open')) errors.push(relative+': service deep link must land on the open calculator');
  const head=(html.match(/<head>[\s\S]*?<\/head>/)||[''])[0];
  if(metadataWithoutJsonLd(html).includes('?service=')) errors.push(relative+': source metadata must stay query-free');
  const switcher=(html.match(/<div aria-label="[^"]+" class="lang-switch"[\s\S]*?<\/div>/)||[''])[0];
  if(!switcher||switcher.includes('?service=')) errors.push(relative+': source language switch must stay query-free');
  if((html.match(/name="category"[^>]*value="individual"|value="individual"[^>]*name="category"/g)||[]).length<1) errors.push(relative+': individual fallback category missing');
}
if(errors.length){console.error(errors.join('\n'));process.exit(1)}
console.log('Stage-twenty-four quote service-context audit passed: 54 scoped links map three public services and a separate private-event choice safely across three localized quote builders.');
