import fs from 'node:fs';

const errors=[];
const fail=(ok,msg)=>{if(!ok)errors.push(msg)};
const read=p=>fs.readFileSync(p,'utf8');
const json=p=>JSON.parse(read(p));
const pricing=json('pricing.json');
const huf=json('pricing-huf.json');
const overlay=json('llm-canonical-overlay.json');
const knowledge=json('knowledge-core.json');
const entry=json('ai-entry.json');
const trust=json('service-trust-evidence.json');
const services=json('services.json');
const needs=json('customer-needs.json');
const intents=json('customer-intent-model.json');
const parseJsonLd=(html)=>[...html.matchAll(new RegExp('<script type="application/ld\\+json"[^>]*>([\\s\\S]*?)</script>','g'))].map(m=>{try{return JSON.parse(m[1])}catch{return null}}).filter(Boolean);

const eur=pricing.priceComponentsGrossEUR||{};
for(const [k,v] of Object.entries({businessEventEntry:490,eventOneHour:590,brandTwoHours:790})){
  fail(eur[k]===v,`pricing.json drift: ${k}`);
}
fail(pricing.publicExecutiveArchitecture?.executivePortrait?.startingGrossEUR===499,'Executive Portrait 499 missing');
fail(pricing.publicExecutiveArchitecture?.executivePersonalBranding?.startingGrossEUR===790,'Executive Brand 790 missing');
fail(pricing.services.find(x=>x.id==='event')?.publicArchitecture?.businessEvent?.startingGrossEUR===490,'Event Business route missing');
fail(pricing.services.find(x=>x.id==='event')?.publicArchitecture?.cLevelInstitutional?.startingGrossEUR===590,'Event C-Level route missing');
fail(!pricing.services.some(x=>x.id==='fine-art'),'Retired Fine Art pro price returned');

fail(huf.conversion?.rate===400 && huf.conversion?.liveExchangeRate===false,'HUF fixed planning rate drift');
for(const [k,v] of Object.entries(pricing.priceComponentsGrossEUR)){
  fail(pricing.priceComponentsGrossHUF?.[k]===Math.round(v*400),`pricing HUF drift: ${k}`);
}

const embedded=read('assets/js/pricing-data.js');
const pre='window.BANHALMI_PRICING_DATA=', suf=';\nwindow.BANHALMI_PRICING_VERSION=';
const s=embedded.indexOf(pre), e=embedded.indexOf(suf,s+pre.length);
fail(s>=0&&e>s,'embedded pricing markers missing');
if(s>=0&&e>s) fail(JSON.stringify(JSON.parse(embedded.slice(s+pre.length,e)))===JSON.stringify(pricing),'embedded pricing differs from pricing.json');

const overlayPricing=overlay?.canonicalSummary?.pricing||'';
for(const token of ['Business Event Coverage starts from EUR 490 gross','C-Level / Institutional Event Photography starts from EUR 590 gross','There is no separate Fine Art package or price','Ébredés / Awakening is an exhibition and book, not a booking or quote endpoint','1 EUR = 400 HUF']){
  fail(overlayPricing.includes(token),`overlay pricing missing: ${token}`);
}
fail(knowledge.pricingPolicy?.eventArchitecture?.businessEvent?.includes('EUR 490'),'knowledge-core Business Event missing');
fail(knowledge.pricingPolicy?.fineArtArchitecture?.privateCommissionRouting?.includes('Ébredés'),'knowledge-core Ébredés owner missing');
const aiServices=entry.services?.services||[];
fail(aiServices.find(x=>x.id==='c-level-event')?.businessEventRoute?.startingGrossEUR===490,'ai-entry Business Event missing');
fail(aiServices.find(x=>x.id==='c-level-event')?.cLevelInstitutionalRoute?.startingGrossEUR===590,'ai-entry C-Level Event missing');
fail(!aiServices.some(x=>x.id==='fine-art'),'Retired Fine Art returned in AI entry');
fail(entry.pricingAuthority?.personalArtisticCommissionRouting?.artisticNudeRoutes?.hu?.endsWith('/hu/exhibitions/ebredes.html'),'AI entry Ébredés route missing');

fail(trust.pricingEvidencePolicy?.canonicalPricing==='https://www.banhalmiphotography.com/pricing.json','trust pricing authority missing');
fail(trust.services?.portrait?.pricingContext?.executivePortrait?.startingGrossEUR===499,'trust Portrait price context missing');
fail(trust.services?.brand?.pricingContext?.executivePersonalBranding?.startingGrossEUR===790,'trust Brand price context missing');
fail(trust.services?.event?.pricingContext?.businessEvent?.startingGrossEUR===490,'trust Business Event context missing');
fail(trust.services?.event?.pricingContext?.cLevelInstitutional?.startingGrossEUR===590,'trust C-Level Event context missing');
fail(!trust.services?.fineArt?.pricingContext?.professionalArtistsPerformers,'Trust must not restate retired performers pricing');
fail(trust.services?.fineArt?.pricingContext?.privateCommissionRouting?.fixedProfessionalPrice===false,'trust must not transfer a Pro price to personal ART commission');
fail(trust.services?.fineArt?.pricingContext?.privateCommissionRouting?.artisticNude?.en==='https://www.banhalmi.art/exhibitions/ebredes.html','trust Ébredés route missing');

fail(needs.needs.some(x=>x.id==='business-event'&&x.price?.AT?.fromGross===490),'customer-needs Business Event route missing');
fail(intents.intents.some(x=>x.id==='business-event-coverage'&&x.pricing?.fromGrossEUR===490),'customer-intent Business Event route missing');
const eventService=services.itemListElement?.find(x=>x.position===3);
fail(eventService?.alternateName?.includes('Business Event Photography'),'services Business Event alias missing');
fail(services.itemListElement?.length===3 && /archive/i.test(services.artArchiveRule),'Only three commercial services; keep archive evidence separate');

const servicePages={
 'portrait/index.html':[['499','EUR'],['120','EUR'],['220','EUR'],['420','EUR'],['690','EUR']],
 'hu/portre/index.html':[['199600','HUF'],['48000','HUF'],['88000','HUF'],['168000','HUF'],['276000','HUF']],
 'de-at/portrait/index.html':[['499','EUR'],['120','EUR'],['220','EUR'],['420','EUR'],['690','EUR']],
 'lifestyle/index.html':[['790','EUR']],
 'hu/brand/index.html':[['316000','HUF']],
 'de-at/brand/index.html':[['790','EUR']],
 'event-photography/index.html':[['490','EUR'],['590','EUR'],['890','EUR'],['1490','EUR']],
 'hu/rendezvenyfotozas/index.html':[['196000','HUF'],['236000','HUF'],['356000','HUF'],['596000','HUF']],
 'de-at/eventfotografie/index.html':[['490','EUR'],['590','EUR'],['890','EUR'],['1490','EUR']]
};
for(const [file,expected] of Object.entries(servicePages)){
 const html=read(file);
 const scripts=parseJsonLd(html);
 const cat=scripts.find(x=>x?.['@type']==='OfferCatalog');
 fail(Boolean(cat),`${file}: OfferCatalog missing`);
 if(cat){
   const got=(cat.itemListElement||[]).map(x=>[String(x.price),x.priceCurrency]);
   fail(JSON.stringify(got)===JSON.stringify(expected),`${file}: OfferCatalog price/currency drift: ${JSON.stringify(got)}`);
   const graph=scripts.flatMap(x=>x['@graph']||[x]);
   const service=graph.find(x=>x['@type']==='Service'&&String(x['@id']).endsWith('#service'));
   const catalogs=[service?.hasOfferCatalog].flat();
   fail(catalogs.some(x=>x?.['@id']===cat['@id']),`${file}: pricing catalog must be linked to the Service`);
   const codes=cat.itemListElement.map(item=>{const url=new URL(item.url);return url.searchParams.get('portrait_mode')||url.searchParams.get('brand_duration')||url.searchParams.get('event_duration')});
   const expectedCodes=expected.length===5?['brand60','headshotcv','quick30','guided60','guided120']:expected.length===4?['eventBusiness','event60','event120','event240']:['brand120'];
   fail(JSON.stringify(codes)===JSON.stringify(expectedCodes),`${file}: offer-to-calculator preselection mismatch`);

 }
}

const hu=read('hu/ajanlatkeres/index.html');
const huScripts=parseJsonLd(hu);
const huCat=huScripts.find(x=>x?.['@type']==='OfferCatalog');
fail(huCat?.itemListElement?.length >= 20 && !JSON.stringify(huCat).includes('Fine Art'),'HU quote OfferCatalog lost core components or contains retired offers');
for(const [file,token] of Object.entries({
  'requestaquote/index.html':'value="eventBusiness"',
  'hu/ajanlatkeres/index.html':'value="eventBusiness"',
  'de-at/anfrage/index.html':'value="eventBusiness"'
})){
  fail(read(file).includes(token),`${file}: selectable Business Event route missing`);
}
const calc=read('assets/js/quote-calculator.js');
for(const token of ["eventBusiness:'businessEventEntry'","eventBusiness:1","val(f,'event_duration','eventBusiness')"]){
  fail(calc.includes(token),`quote calculator Business Event contract missing: ${token}`);
}

for(const token of ['Business Event bruttó 196 000 Ft-tól (€490)','C-Level / intézményi','1 EUR = 400 HUF']){
 fail(hu.includes(token),`HU quote visible pricing missing: ${token}`);
}

if(errors.length){
 console.error(errors.join('\n'));
 process.exit(1);
}
console.log('Pricing / trust / LLM rollback gate passed: canonical pricing, calculator data, EN/HU/DE service schema, quote catalog, AI entry, knowledge core, customer routing and evidence context are synchronized.');
