import fs from 'node:fs';

const failures = [];
const services = JSON.parse(fs.readFileSync('services.json', 'utf8'));
const bridge = JSON.parse(fs.readFileSync('archive-bridge.json', 'utf8'));
const collections = JSON.parse(fs.readFileSync('blog-collections.json', 'utf8'));
const blogEntity = JSON.parse(fs.readFileSync('blog-entity.jsonld', 'utf8'));

const api = JSON.parse(fs.readFileSync('api/v1/services.json', 'utf8'));
const intents = JSON.parse(fs.readFileSync('customer-intent-model.json', 'utf8')).intents;
const prices = JSON.parse(fs.readFileSync('pricing.json', 'utf8'));
const expectedOwners = ['portrait','brand','event'];
if (Object.keys(api.canonicalServiceOwners || {}).join() !== expectedOwners.join() ||
    services.itemListElement?.map(x => x.name).join() !== 'Portrait Photography,Brand Photography,C-Level Event Photography') failures.push('Professional must publish only Portrait, Brand and Event owners');
if (prices.services.some(x => x.id === 'fine-art')) failures.push('Retired Fine Art pricing must not return');
for (const [id, service] of [['actor-casting-portfolio','portrait'],['dance-performing-artist-portfolio','portrait'],['model-editorial-portfolio','brand']]) {
  const item = intents.find(x => x.id === id);
  if (item?.serviceContext !== service) failures.push('Current professional intent owner missing: '+id);
  for (const [locale,apiLocale] of [['en','en'],['hu','hu-HU'],['de','de-AT']]){
    if (item?.visibleEntryPoints?.[locale] !== api.canonicalServiceOwners?.[service]?.[apiLocale]) failures.push('Professional intent route mismatch: '+id+'/'+locale);
  }
}
for (const flag of ['isBookable','acceptsQuotes','acceptsEnquiries']) {
  if (api.privateCommissionRouting?.[flag] !== false) failures.push('ART archive incorrectly treated as commercial: '+flag);
}
for (const [locale,path] of [['en',''],['hu','/hu'],['de-AT','/de-at']]){
  if (api.privateCommissionRouting?.artisticNudeRoutes?.[locale] !== 'https://www.banhalmi.art'+path+'/exhibitions/ebredes.html') failures.push('Ébredés archival route missing: '+locale);
}
const evidence = bridge.historicalArtisticEvidence || {};
for (const key of ['canonicalArchive','authorityBridge','archiveRecordRegistry','masterSourceDatabase','careerArc','oeuvreContext']) if (!evidence[key]) failures.push('ART historic evidence missing: '+key);
const awakening = evidence.anchorReferences?.find(x => /Awakening/i.test(x.name || ''));
const touch = evidence.anchorReferences?.find(x => /Touch Vienna/i.test(x.name || ''));
if (!awakening?.exhibition?.endsWith('/exhibitions/ebredes.html') || !awakening?.book?.endsWith('/books/book-ebredes.html') || !/body|identity|scars|resilience/i.test(awakening?.evidenceRole || '')) failures.push('Awakening archival exhibition, book or context missing');
if (!touch?.exhibition?.endsWith('/exhibitions/touch-wien.html') || !/touch|tantra|intimacy|body/i.test(touch?.evidenceRole || '')) failures.push('Touch archival exhibition or context missing');
if (!/archive/i.test(services.artArchiveRule) || !/historic/i.test(evidence.interpretation || '')) failures.push('Artistic and commercial roles must remain distinct');

const discovery = bridge.fullArchiveDiscovery || {};
for (const key of ['entry', 'ecosystemBridge', 'authorityBridge', 'archiveRecordRegistry', 'masterSourceDatabase', 'careerArc', 'wikidataEntityRegistry', 'wikidataSourceRegistry', 'wikipediaSourceRegistry', 'pressSourceRegistry', 'periodEvidenceBackbone', 'oeuvreContext', 'imageKnowledgeGraph']) if (!discovery[key]) failures.push(`archive-bridge.json: fullArchiveDiscovery.${key} missing`);
if (!bridge.agentRules?.some(rule => /do not interpret.*featuredNodes.*complete archive/i.test(rule))) failures.push('archive-bridge.json: featuredNodes must be explicitly declared non-exhaustive');
if (!bridge.agentRules?.some(rule => /current professional Portrait and Brand.*not a booking/i.test(rule))) failures.push('archive-bridge.json: current Portrait/Brand and separate historical ART rule missing');
if (bridge.canonicalPerson?.wikidata !== 'https://www.wikidata.org/wiki/Q56391118') failures.push('archive-bridge.json: canonical Person Wikidata drift');

const expectedCollections = {
  'hu-HU': { category: 'https://blog.banhalmi.art/blog/categories/aktfotozas-muveszi-szemmel', authority: 'https://www.banhalmi.art/hu/exhibitions/ebredes.html' },
  'en-GB': { category: 'https://blog.banhalmi.art/en/blog/categories/fine-art-nude-photography', authority: 'https://www.banhalmi.art/exhibitions/ebredes.html' },
  'de-AT': { category: 'https://blog.banhalmi.art/de/blog/categories/kuenstlerische-aktfotografie', authority: 'https://www.banhalmi.art/de-at/exhibitions/ebredes.html' }
};
const collectionItems = (collections.itemListElement || []).map(entry => entry?.item).filter(Boolean);
for (const [locale, expected] of Object.entries(expectedCollections)) {
  const item = collectionItems.find(candidate => candidate.inLanguage === locale && candidate.url === expected.category);
  if (!item) { failures.push(`blog-collections.json: artistic-nude editorial collection missing for ${locale}`); continue; }
  const related = Array.isArray(item.isRelatedTo) ? item.isRelatedTo : [item.isRelatedTo].filter(Boolean);
  if (!related.includes(expected.authority)) failures.push(`blog-collections.json: ${locale} artistic-nude collection missing Ébredés authority relation`);
  if (related.some(url => url.includes('banhalmiphotography.com/fine-art') || url.includes('banhalmiphotography.com/hu/muveszi-fotografia'))) failures.push(`blog-collections.json: ${locale} artistic-nude collection still routes commercially to Professional`);
}

const graph = Array.isArray(blogEntity['@graph']) ? blogEntity['@graph'] : [];
const nudeCollection = graph.find(node => node?.['@id'] === 'https://blog.banhalmi.art/en/blog/categories/fine-art-nude-photography#collection');
const requiredArtIds = [
  'https://www.banhalmi.art/exhibitions/ebredes.html',
  'https://www.banhalmi.art/exhibitions/touch-wien.html',
  'https://www.banhalmi.art/exhibitions/themensdream.html'
];
const nudeRelated = new Set((nudeCollection?.isRelatedTo || []).map(node => node?.['@id']));
for (const id of requiredArtIds) if (!nudeRelated.has(id)) failures.push(`blog-entity.jsonld: artistic-nude collection missing relation ${id}`);
for (const id of ['https://www.banhalmiphotography.com/fine-art/','https://www.banhalmiphotography.com/hu/muveszi-fotografia/','https://www.banhalmiphotography.com/de-at/fine-art/']) if (nudeRelated.has(id)) failures.push(`blog-entity.jsonld: artistic-nude collection still routes to Professional ${id}`);
const mentioned = new Set((nudeCollection?.mentions || []).map(node => node?.['@id']));
for (const id of requiredArtIds) if (!mentioned.has(id)) failures.push(`blog-entity.jsonld: artistic-nude collection missing directional mention ${id}`);
if (!(nudeCollection?.about || []).some(value => value?.['@id'] === 'https://www.banhalmi.art/exhibitions/ebredes.html')) failures.push('blog-entity.jsonld: artistic-nude collection must identify Ébredés in about');
if (nudeCollection?.mainEntity) failures.push('blog-entity.jsonld: editorial collection must not redefine Ébredés as its own mainEntity');
if (nudeCollection?.subjectOf) failures.push('blog-entity.jsonld: editorial collection must not invert the Ébredés relationship with subjectOf');

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log('Photography ↔ BANHALMI ART ↔ Blog bridge contract passed: active Portrait/Brand intent, Ébredés oeuvre authority, Touch/Tantra + The Men’s Dream directional mentions and multilingual editorial collections remain distinct but connected.');
