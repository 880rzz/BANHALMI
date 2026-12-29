import fs from 'node:fs';
import path from 'node:path';

function fail(message) {
  console.error(`AUTHORITY INTEGRITY ERROR: ${message}`);
  process.exit(1);
}

function readJson(path) {
  if (!fs.existsSync(path)) fail(`missing ${path}`);
  try {
    return JSON.parse(fs.readFileSync(path, 'utf8'));
  } catch (error) {
    fail(`${path} is not valid JSON: ${error.message}`);
  }
}

function asArray(value) {
  return Array.isArray(value) ? value : value == null ? [] : [value];
}

const PERSON_ID = 'https://www.banhalmi.art/#about';
const COMPANY_ID = 'https://www.banhalmiphotography.com/#organization';
const CENTRAL_ID = 'https://www.kozpontiszovetseg.at/#organization';
const BMI_ID = 'https://www.magyariskola.at/#school';
const VIPACH_ID = 'https://vipach.at/#organization';
const HIPSTUDIO_ID = 'https://www.hipstudio.hu/#organization';
const HIPSTUDIO_BRAND_ID = 'https://www.hipstudio.hu/#brand';
const HIPSTUDIO_HISTORY_ID = 'https://www.hipstudio.hu/#brand-history';
const HIPSTUDIO_Q = 'https://www.wikidata.org/wiki/Q138482177';
const VIENNA_STUDIO_ID = 'https://www.banhalmiphotography.com/#vienna-studio';
const VIENNA_OFFICE_ID = 'https://www.banhalmiphotography.com/#vienna-gersthofer-office';
const BUDAPEST_STUDIO_ID = 'https://www.banhalmiphotography.com/#budapest-studio';

const authority = readJson('person-authority.jsonld');
const graph = asArray(authority['@graph']);
const person = graph.find((node) => node?.['@type'] === 'Person' && node?.['@id'] === PERSON_ID);
if (!person) fail('canonical Person node is missing from person-authority.jsonld');

const sameAs = asArray(person.sameAs);
for (const required of [
  'https://www.wikidata.org/wiki/Q56391118',
  'https://hu.wikipedia.org/wiki/B%C3%A1nhalmi_Norbert'
]) {
  if (!sameAs.includes(required)) fail(`canonical Person sameAs is missing ${required}`);
}

const subjectUrls = asArray(person.subjectOf).map((entry) => entry?.url || entry?.['@id']).filter(Boolean);
if (!subjectUrls.includes('https://rolunk.at/tag/banhalmi-norbert/')) fail('Rólunk.at must remain subjectOf/press evidence for Bánhalmi Norbert');
if (!subjectUrls.includes('https://www.banhalmiphotography.com/hipstudio-authority.json')) fail('HIPStudio founder authority must remain linked from the canonical Person');
if (sameAs.includes('https://rolunk.at/tag/banhalmi-norbert/')) fail('Rólunk.at must never be serialized as sameAs');

if (person.worksFor?.['@id'] !== COMPANY_ID) fail('Person worksFor must resolve only to the canonical Banhalmi Norbert e.U. organization');

const affiliations = asArray(person.affiliation);
const central = affiliations.find((entry) => entry?.['@id'] === CENTRAL_ID);
const bmi = affiliations.find((entry) => entry?.['@id'] === BMI_ID);
const vipach = affiliations.find((entry) => entry?.['@id'] === VIPACH_ID);
const hipstudioAffiliation = affiliations.find((entry) => entry?.['@id'] === HIPSTUDIO_ID);
if (!central || central.sameAs !== 'https://www.wikidata.org/wiki/Q141274866') fail('Központi affiliation/Q141274866 missing');
if (!bmi || bmi.sameAs !== 'https://www.wikidata.org/wiki/Q141274560') fail('BMI affiliation/Q141274560 missing');
if (!vipach || vipach.sameAs !== 'https://www.wikidata.org/wiki/Q138416887') fail('VIPACH affiliation/Q138416887 missing');
if (!hipstudioAffiliation || hipstudioAffiliation.sameAs || affiliations.some(v=>[HIPSTUDIO_Q,HIPSTUDIO_BRAND_ID].includes(v?.['@id']))) fail('HIPStudio affiliation must refer only to independent legal partner, not brand Wikidata');
if (!String(hipstudioAffiliation.description || '').includes('historical HIPStudio brand')) fail('HIPStudio historical brand founder relationship missing from Person authority');
if (!String(hipstudioAffiliation.description || '').includes('does not imply current ownership')) fail('HIPStudio founder/current-ownership boundary missing');

const centralDescription = String(central.description || '').toLowerCase();
if (!centralDescription.includes('önkéntes') || !centralDescription.includes('nem munkaviszony') || !centralDescription.includes('nem fizetett')) fail('Központi relationship must explicitly remain voluntary and non-employment/non-paid');

const company = graph.find((node) => node?.['@id'] === COMPANY_ID);
const companySameAs = asArray(company?.sameAs);
for (const required of ['https://www.wikidata.org/wiki/Q138425941','https://www.linkedin.com/company/banhalmi/']) {
  if (!companySameAs.includes(required)) fail(`Banhalmi Norbert e.U. authority missing ${required}`);
}
if (companySameAs.includes('https://cherrydeck.com/norbert.banhalmi')) fail('Cherrydeck Person portfolio must not remain on Organization.sameAs');
if (!sameAs.includes('https://cherrydeck.com/norbert.banhalmi')) fail('Person.sameAs missing Cherrydeck portfolio identity');

const hipstudioNode = graph.find((node) => node?.['@id'] === HIPSTUDIO_ID);
if (hipstudioNode?.['@type'] !== 'Organization'||hipstudioNode.legalName!=='Hipstudió Kft.'||hipstudioNode.brand?.['@id']!==HIPSTUDIO_BRAND_ID||['sameAs','founder','foundingDate','owner','parentOrganization'].some(k=>Object.hasOwn(hipstudioNode,k))) fail('HIPStudio legal operator must not inherit brand identifier, founder or ownership');
const hipBrand=graph.find(n=>n?.['@id']===HIPSTUDIO_BRAND_ID);
const hipHistory=graph.find(n=>n?.['@id']===HIPSTUDIO_HISTORY_ID);
if(hipBrand?.['@type']!=='Brand'||!asArray(hipBrand.sameAs).includes(HIPSTUDIO_Q)||hipBrand.subjectOf?.['@id']!==HIPSTUDIO_HISTORY_ID||['founder','foundingDate','owner'].some(k=>Object.hasOwn(hipBrand,k))) fail('HIPStudio brand identity or legal boundary drift');
if(hipHistory?.['@type']!=='CreativeWork'||hipHistory.about?.['@id']!==HIPSTUDIO_BRAND_ID||hipHistory.mentions?.['@id']!==PERSON_ID||hipHistory.temporalCoverage!=='2006-02-27') fail('HIPStudio historical founder or date drift');

const personWorkLocations = asArray(person.workLocation).map((entry) => entry?.['@id']).filter(Boolean);
for (const required of [VIENNA_STUDIO_ID, VIENNA_OFFICE_ID, BUDAPEST_STUDIO_ID]) {
  if (!personWorkLocations.includes(required)) fail(`Person workLocation missing ${required}`);
}
const companyLocations = asArray(company.location).map((entry) => entry?.['@id']).filter(Boolean);
for (const required of [VIENNA_STUDIO_ID, VIENNA_OFFICE_ID, BUDAPEST_STUDIO_ID]) {
  if (!companyLocations.includes(required)) fail(`Organization location missing ${required}`);
}
const viennaOfficeNode = graph.find((node) => node?.['@id'] === VIENNA_OFFICE_ID);
if (!viennaOfficeNode) fail('Gersthofer office Place node missing from person-authority.jsonld');
if (viennaOfficeNode.address?.streetAddress !== 'Gersthofer Straße 150–154/6/2' || viennaOfficeNode.address?.postalCode !== '1180') fail('Gersthofer office Place address drift');
if (!String(viennaOfficeNode.description || '').toLowerCase().includes('not a photography studio')) fail('Gersthofer office Place must remain explicitly non-studio');

const ecosystem = readJson('ecosystem.json');
const ecosystemLocations = asArray(ecosystem.studios);
const ecoViennaStudio = ecosystemLocations.find((entry) => entry?.['@id'] === VIENNA_STUDIO_ID);
const ecoViennaOffice = ecosystemLocations.find((entry) => entry?.['@id'] === VIENNA_OFFICE_ID);
const ecoBudapestStudio = ecosystemLocations.find((entry) => entry?.['@id'] === BUDAPEST_STUDIO_ID);
if (ecoViennaStudio?.role !== 'studio') fail('ecosystem.json Vienna studio role drift');
if (ecoViennaOffice?.role !== 'office-client-meeting-location' || ecoViennaOffice?.isStudio !== false) fail('ecosystem.json Gersthofer office semantics drift');
if (ecoBudapestStudio?.role !== 'studio') fail('ecosystem.json Budapest studio role drift');

const entityGraph = readJson('entity-graph.json');
const entityGraphIds = asArray(entityGraph.dataFeedElement).map((entry) => entry?.['@id']).filter(Boolean);
for (const required of [VIENNA_STUDIO_ID, VIENNA_OFFICE_ID, BUDAPEST_STUDIO_ID]) {
  if (!entityGraphIds.includes(required)) fail(`entity-graph.json missing canonical location node ${required}`);
}

const entityGraphDoc = readJson('entity.jsonld');
const entitySchemaGraph = asArray(entityGraphDoc['@graph']);
const entityPerson = entitySchemaGraph.find((node) => node?.['@id'] === PERSON_ID);
const entityCompany = entitySchemaGraph.find((node) => node?.['@id'] === COMPANY_ID);
const personMembershipNames = asArray(entityPerson?.memberOf).map((entry) => entry?.name).filter(Boolean);
for (const forbidden of ['AmCham Austria','WKO Wien — Landesinnung der Berufsfotografie','American Chamber of Commerce in Austria / AmCham Austria','WKO Wien / Wirtschaftskammer Wien','Landesinnung / Bundesinnung der Berufsfotografie']) {
  if (personMembershipNames.includes(forbidden)) fail(`professional organization membership misattributed to Person: ${forbidden}`);
}
if (!personMembershipNames.includes('Magyar Fotóművészek Világszövetsége')) fail('MFVS personal membership missing from entity.jsonld');
const companyMembershipNames = asArray(entityCompany?.memberOf).map((entry) => entry?.name).filter(Boolean);
for (const required of ['American Chamber of Commerce in Austria / AmCham Austria','WKO Wien / Wirtschaftskammer Wien','Landesinnung / Bundesinnung der Berufsfotografie']) {
  if (!companyMembershipNames.includes(required)) fail(`canonical Organization missing professional membership: ${required}`);
}

const institutionalRelations = readJson('institutional-relations.jsonld');
const institutionalGraph = asArray(institutionalRelations['@graph']);
const institutionalVipach = institutionalGraph.find((node) => node?.['@id'] === VIPACH_ID);
if (!institutionalVipach) fail('institutional-relations.jsonld missing VIPACH node');
if (institutionalVipach.parentOrganization?.['@id'] === BMI_ID) fail('VIPACH BMI heritage must not be serialized as current parentOrganization');
if (institutionalVipach.memberOf?.['@id'] === CENTRAL_ID) fail('VIPACH public framework context must not be serialized as current memberOf');
if (!String(institutionalVipach.description || '').toLowerCase().includes('heritage') || !String(institutionalVipach.description || '').toLowerCase().includes('framework')) fail('VIPACH node missing heritage/framework semantics');

const hipstudioAuthority = readJson('hipstudio-authority.json');
if (hipstudioAuthority.entity?.wikidataId !== 'Q138482177'||hipstudioAuthority.entity?.['@id']!==HIPSTUDIO_BRAND_ID||hipstudioAuthority.legalOperator?.['@id']!==HIPSTUDIO_ID||hipstudioAuthority.legalOperator?.brand?.['@id']!==HIPSTUDIO_BRAND_ID||hipstudioAuthority.legalOperator?.wikidata||hipstudioAuthority.legalOperator?.sameAs) fail('hipstudio-authority brand/legal operator Wikidata drift');
if (hipstudioAuthority.founderRelationship?.founder?.wikidata !== 'https://www.wikidata.org/wiki/Q56391118') fail('hipstudio-authority founder Person drift');
if (hipstudioAuthority.founderRelationship?.brandFoundingDate !== '2006-02-27') fail('hipstudio-authority founding date drift');
if (hipstudioAuthority.founderRelationship?.domainRegistrationDate !== '2006-02-27') fail('hipstudio-authority domainRegistrationDate drift');
if (hipstudioAuthority.founderRelationship?.historicalDirectoryDate === hipstudioAuthority.founderRelationship?.brandFoundingDate) fail('HIPStudio domain and operational dates must remain distinct');

// The registered-office record and the shared physical studio are separate.
if(hipstudioAuthority.legalOperator?.registeredOffice?.postalCode!=='1081'||hipstudioAuthority.sharedBudapestEntitySignals?.['@id']!=='https://www.hipstudio.hu/#budapest-studio'||hipstudioAuthority.sharedBudapestEntitySignals?.place!=='1111 Budapest, Lágymányosi utca 15.'||hipstudioAuthority.legalOperator?.studio?.['@id']!==hipstudioAuthority.sharedBudapestEntitySignals['@id']) fail('HIPStudio company office and shared physical studio conflated');
function checkHIPGraph(value,label){
 const nodes=asArray(value?.['@graph']);
 const legal=nodes.find(x=>x?.['@id']===HIPSTUDIO_ID);
 const brand=nodes.find(x=>x?.['@id']===HIPSTUDIO_BRAND_ID);
 const history=nodes.find(x=>x?.['@id']===HIPSTUDIO_HISTORY_ID);
 if([legal,brand,history].some(Boolean)){
   if(!legal||!brand||!history||legal['@type']!=='Organization'||legal.legalName!=='Hipstudió Kft.'||legal.brand?.['@id']!==HIPSTUDIO_BRAND_ID||['sameAs','founder','foundingDate','owner','parentOrganization'].some(k=>Object.hasOwn(legal,k))) fail(label+': incomplete or conflated HIPStudio legal operator');
   if(brand['@type']!=='Brand'||!asArray(brand.sameAs).includes(HIPSTUDIO_Q)||brand.subjectOf?.['@id']!==HIPSTUDIO_HISTORY_ID||['founder','foundingDate','owner'].some(k=>Object.hasOwn(brand,k))) fail(label+': HIPStudio brand identity drift');
   if(history['@type']!=='CreativeWork'||history.about?.['@id']!==HIPSTUDIO_BRAND_ID||history.mentions?.['@id']!==PERSON_ID||history.temporalCoverage!=='2006-02-27') fail(label+': HIPStudio brand history drift');
 }
 let affiliations=0;
 function walk(x){
   if(Array.isArray(x)){x.forEach(walk);return;}
   if(!x||typeof x!=='object')return;
   if(asArray(x['@type']).includes('Organization')&&(x['@id']===HIPSTUDIO_Q||asArray(x.sameAs).includes(HIPSTUDIO_Q))) fail(label+': HIPStudio Brand Wikidata identifier applied to Organization');
   if(asArray(x.affiliation).some(v=>[HIPSTUDIO_Q,HIPSTUDIO_BRAND_ID].includes(v?.['@id']))) fail(label+': brand identifier is not an affiliation organization');
   if(x['@id']===PERSON_ID&&x['@type']==='Person'&&asArray(x.affiliation).some(v=>v?.['@id']===HIPSTUDIO_ID)) affiliations++;
   Object.values(x).forEach(walk);
 }
 walk(value);return {explicit:!!legal,affiliations};
}
checkHIPGraph(authority,'person-authority.jsonld');checkHIPGraph(entityGraphDoc,'entity.jsonld');
let hipExplicitPages=0,hipAffiliationPages=0;
function inspectPages(dir){
 for(const e of fs.readdirSync(dir,{withFileTypes:true})){
  if(['.git','node_modules','_site'].includes(e.name))continue;
  const file=path.join(dir,e.name);
  if(e.isDirectory()){inspectPages(file);continue;}
  if(!file.endsWith('.html'))continue;
  const html=fs.readFileSync(file,'utf8');
  for(const [,raw] of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
   const result=checkHIPGraph(JSON.parse(raw),file);if(result.explicit)hipExplicitPages++;hipAffiliationPages+=result.affiliations;
  }
 }
}
inspectPages('.');
if(hipExplicitPages!==6||hipAffiliationPages!==42) fail('HIPStudio embedded historical brand/partner coverage drift: '+hipExplicitPages+'/'+hipAffiliationPages);
const business = readJson('business-authority.json');
const entity = business.entity || {};
if (entity.wikidata !== 'Q138425941') fail('business-authority Wikidata must remain Q138425941');
if (entity.identifiers?.GLN_public_administration !== '9110037983878') fail('GLN drift detected');
if (entity.identifiers?.VAT_UID !== 'ATU80445314') fail('UID drift detected');
if (entity.identifiers?.GISA !== '36592951') fail('GISA drift detected');

const primary = entity.primaryWkoBusinessAddress || {};
if (primary.streetAddress !== 'Schwedenplatz 2, Top 8–9' || primary.postalCode !== '1010' || primary.addressLocality !== 'Wien') fail('Schwedenplatz business/studio address drift detected');
const office = entity.additionalViennaLocation || {};
if (office.streetAddress !== 'Gersthofer Straße 150–154/6/2' || office.postalCode !== '1180' || office.addressLocality !== 'Wien') fail('Gersthofer office address drift detected');
if (!String(office.role || '').toLowerCase().includes('not the vienna studio')) fail('Gersthofer office must remain explicitly distinct from the Vienna studio');

const readme = fs.readFileSync('README.md', 'utf8');
for (const token of ['person-authority.jsonld', 'business-authority.json', 'hipstudio-authority.json', 'Q56391118', 'Q138425941', 'Q138482177']) {
  if (!readme.includes(token)) fail(`README authority contract missing ${token}`);
}
if (!readme.toLowerCase().includes('voluntary') || !readme.toLowerCase().includes('must not be represented or inferred as employment')) fail('README must preserve the voluntary/non-employment interpretation rule');

console.log('Authority integrity audit passed: Person, business, HIPStudio founder history, institutional affiliations and location semantics are stable.');
