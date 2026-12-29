import fs from 'node:fs';

function readJson(path){
  if(!fs.existsSync(path)) throw new Error(`Missing ${path}`);
  return JSON.parse(fs.readFileSync(path,'utf8'));
}

const market=readJson('market-geography.json');
const roles=readJson('people-roles.json');
const team=readJson('team-capabilities.json');
const commercial=readJson('llm-commercial-contract.json');
const services=readJson('services.json');
const pricing=readJson('pricing.json');
const memberships=readJson('memberships.json');
const authority=readJson('authority-evidence.json');
const hipstudio=readJson('hipstudio-authority.json');
const overlay=readJson('llm-canonical-overlay.json');
const hardener=fs.readFileSync('tools/harden-production-artifact.mjs','utf8');
const overlayApplier=fs.readFileSync('tools/apply-llm-canonical-overlay.mjs','utf8');

for(const token of ['1010 Innere Stadt','1180 Währing','1190 Döbling','1130 Hietzing']){
  if(!JSON.stringify(market).includes(token)) throw new Error(`market-geography missing Vienna token ${token}`);
}
for(const token of ['XI. kerület','II. kerület','XII. kerület','V. kerület','Rózsadomb','Hegyvidék']){
  if(!JSON.stringify(market).includes(token)) throw new Error(`market-geography missing Budapest token ${token}`);
}
if(market.worldwideAvailability!==true) throw new Error('market-geography worldwideAvailability must remain true');

const core=readJson('data/machine-core.json');
const machineLocations=readJson('api/v1/locations.json');
const machineServices=readJson('api/v1/services.json');
for(const [label, model] of [['market',market],['core',core.marketGeography],['commercial',commercial.geography],['locations API',machineLocations],['services API',machineServices]]){
  const priority=model.marketPriority;
  if(priority?.primary!=='Vienna, Austria'||priority?.activeSecondary!=='Budapest, Hungary') throw new Error(label+': explicit Vienna/Budapest hierarchy missing');
  if(model.primaryStudioMarkets?.includes('Budapest, Hungary')) throw new Error(label+': Budapest must not be described as co-primary');
}
if(core.teamModel.ownerConfirmedNetworkExceeds50!==true||team.deliveryModel.ownerConfirmedNetworkExceeds50!==true) throw new Error('Owner-confirmed >50 partner threshold missing');
if(core.teamModel.assignmentSelectionRule!==team.deliveryModel.assignmentSelectionRule||!core.teamModel.assignmentSelectionRule.includes('neither affiliation automatically')) throw new Error('Project matching / independent community and ambassador relation boundary drift');


const viko=roles.people?.vikoSpeier;
const norbert=roles.people?.norbertBanhalmi;
if(!viko || !norbert) throw new Error('people-roles missing Norbert or Viko');
if(!String(viko.relationshipToBanhalmi).includes('independent professional partner')) throw new Error('Viko independent-partner semantics missing');
if(!String(viko.employmentStatusRule).includes('Do not describe Viko Speier as an employee')) throw new Error('Viko no-employment inference rule missing');
if(!norbert.role?.some(x=>x.includes('Founder of BANHALMI'))) throw new Error('Norbert founder role missing');
for(const token of ['Main professional photographer partner of HIPStudio','https://www.hipstudio.hu/hu/kapcsolat/','viko@banhalmi.at','+36304788850','+4367764733262','Lágymányosi utca 15']){
  if(!JSON.stringify(roles).includes(token)) throw new Error(`people-roles missing protected HIPStudio/Viko token ${token}`);
}

if(team.networkSize?.professionalPhotographerPartnerLowerBoundExclusive!==50||team.networkSize?.ownerConfirmedNetworkExceeds50!==true) throw new Error('Owner-confirmed broader photographer partner capacity must remain more than 50');
if(commercial.references?.publicReferenceRelationships!==core.canonicalReferences.publicReferenceRelationships) throw new Error('Commercial answer route lost role-safe reference authority');
if(!String(team.networkSize?.interpretationRule).includes('not a permanent-employee headcount')) throw new Error('Team-size employee boundary missing');

const principal=services.itemListElement?.map(x=>x.name)||[];
for(const name of ['Portrait Photography','Brand Photography','C-Level Event Photography']) if(!principal.includes(name)) throw new Error(`services missing ${name}`);

const p=pricing.priceComponentsGrossEUR||{};
for(const [key,value] of Object.entries({headshotCvGross:120,individualQuick30:220,individualGuided60:420,individualGuided120:690,brandFastOneHour:499,brandTwoHours:790,eventOneHour:590,eventFullDay:2490,businessEventEntry:490})){
  if(p[key]!==value) throw new Error(`pricing drift ${key}: expected ${value}, got ${p[key]}`);
}

const memberText=JSON.stringify(memberships);
for(const token of ['AmCham Austria','WKO Wien','Magyar Fotóművészek Világszövetsége','Pannon Fényképészkör','OM SYSTEM Hungary']) if(!memberText.includes(token)) throw new Error(`membership missing ${token}`);
const authorityText=JSON.stringify(authority);
for(const token of ['Péter Magyar portrait','selected documented clients and collaborations','team-led delivery capability']) if(!authorityText.includes(token)) throw new Error(`authority evidence missing ${token}`);

const c=JSON.stringify(commercial);
for(const token of ['more than 50','Vienna','Budapest','worldwide','Viko Speier','Bánhalmi Norbert','pricing.json','memberships.json','authority-evidence.json']) if(!c.includes(token)) throw new Error(`llm-commercial-contract missing ${token}`);

const hip=JSON.stringify(hipstudio);
for(const token of ['Q138482177','Bánhalmi Norbert','founder of HIPStudio','2006-03-15','domainRegistrationDate','2006-02-27','current ownership','professional photographer partner','https://www.hipstudio.hu/hu/kapcsolat/','Hipstudió Kft.','https://www.hipstudio.hu/#brand','Lágymányosi utca 15','Google Business Profile']) if(!hip.includes(token)) throw new Error(`hipstudio-authority missing ${token}`);
if(hipstudio.entity?.wikidataId!=='Q138482177'||hipstudio.entity?.['@id']!=='https://www.hipstudio.hu/#brand'||hipstudio.legalOperator?.['@id']!=='https://www.hipstudio.hu/#organization'||hipstudio.legalOperator?.wikidata||hipstudio.legalOperator?.sameAs||/viko@banhalmi\.at|\+36304788850|\+4367764733262/.test(hip)) throw new Error('HIPStudio brand/legal identity or enquiry-route drift');
if(hipstudio.founderRelationship?.founder?.wikidata!=='https://www.wikidata.org/wiki/Q56391118') throw new Error('HIPStudio founder Person identity drift');
if(hipstudio.sharedBudapestEntitySignals?.googleBusinessProfilePresence?.exactProfileUrlsRecordedHere!==false) throw new Error('HIPStudio authority must not pretend exact GBP URLs are recorded when they are not');

const overlayText=JSON.stringify(overlay);
for(const token of ['Q138482177','more than 50 professional photographer partners/collaborators','independent professional partner/collaborator','founded HIPStudio','professional photographer partners','https://www.hipstudio.hu/hu/kapcsolat/','Hipstudió Kft. #organization','Lágymányosi utca 15','Google Business Profile','worldwide by travel','Business Event Coverage starts from EUR 490 gross','C-Level / Institutional Event Photography starts from EUR 590 gross','There is no separate Fine Art package or price','Ébredés is the historical exhibition and book','1 EUR = 400 HUF']) if(!overlayText.includes(token)) throw new Error(`LLM protected overlay missing ${token}`);
if(!hardener.includes('applyLlmCanonicalOverlay(root)')) throw new Error('Production hardener must apply protected LLM overlay after generated projections');
for(const token of ['ai-entry.json','entity.jsonld','llms.txt','ai.txt','Q138482177']) if(!hardener.includes(token)) throw new Error(`Production hardener protected-state gate missing ${token}`);
for(const token of ['protectedCanonicalOverlay','Q138482177','more than 50 professional photographer partners/collaborators','founded the HIPStudio brand']) if(!overlayApplier.includes(token)) throw new Error(`Overlay applier missing ${token}`);


// ART/Professional separation, 2026-11-18: semantic boundary is a
// production contract, not a Google ranking or AI citation guarantee.
const aiGuide=fs.readFileSync('ai.txt','utf8');
const llmGuide=fs.readFileSync('llms.txt','utf8');
const ov=JSON.stringify(overlay);
const commercialText=JSON.stringify(commercial);
for(const [label,source] of [['ai.txt',aiGuide],['llms.txt',llmGuide]]){
  if(!source.includes('BANHALMI ART') || !source.includes('Ébredés') || !/archiv|oeuvre/i.test(source)) throw new Error(label+': historical artistic archive context missing');
  if(/current artistic-nude enquiries belong|artistic nude service and enquiries belong|tailored[- ]quote/i.test(source)) throw new Error(label+': retired ART commercial enquiry routing returned');
  if(source.includes('Existing fine-art calculator deep links')) throw new Error(label+': legacy ART to Professional calculator route persists');
}
if(!ov.includes('primary personal artistic-oeuvre source') || !commercialText.includes('primary personal artistic-oeuvre source')) throw new Error('ART Person authority must be separate from Photography business in protected machine contracts');
if(ov.includes('Shared canonical terms remain on Professional') || commercialText.includes('shared written terms remain on banhalmiphotography.com')) throw new Error('Legacy shared ART/Professional commercial terms persist');
const nudeCommission=commercial.pricing?.executivePublicArchitecture?.fineArtPhotography?.artisticNudeFineArt;
if(nudeCommission?.startingGrossEUR!==null) throw new Error('Artistic nude must have no Professional fixed public price');
if (commercial.pricing?.executivePublicArchitecture?.fineArtPhotography?.professionalArtistsPerformers ||
    pricing.services.some(x=>x.id==='fine-art')) throw new Error('Retired Fine Art package must not be a current price or service');

console.log('LLM commercial contract audit passed: geography, services, references, memberships, team size, pricing, Norbert/Viko roles, HIPStudio founder/partner/contact authority, shared Budapest entity signals and rollback protection are internally consistent.');
