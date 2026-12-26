import fs from 'node:fs';

const core = JSON.parse(fs.readFileSync('data/machine-core.json', 'utf8'));
const errors = [];
const fail = (condition, message) => { if (!condition) errors.push(message); };

fail(core.schemaVersion === '1.5', 'machine-core schemaVersion must remain 1.5 or be intentionally migrated with this audit');
fail(core.canonicalId === 'https://www.banhalmiphotography.com/data/machine-core.json', 'canonicalId must stay on the professional domain');
fail(core.person?.wikidata === 'https://www.wikidata.org/wiki/Q56391118', 'Person Wikidata identity drift');
fail(core.organization?.wikidata === 'https://www.wikidata.org/wiki/Q138425941', 'Organization Wikidata identity drift');
fail(core.brand?.name === 'BANHALMI', 'Brand identity drift');
fail(core.brand?.positioning === 'Photography Team', 'BANHALMI brand positioning must remain Photography Team');
fail(core.person?.practiceSince === 1999, 'Practice-since history drift');
fail(core.organization?.legalBusinessStart === '2023-11-27', 'Legal business start drift');
fail(!core.brand?.foundingDate && core.organization?.foundingDate !== '1999' && core.organization?.foundingDate !== 1999, 'Photographic career start must not become Brand or Organization foundingDate');
fail(core.disambiguationRules.some(rule => rule.includes('photographic career only') && rule.includes('BANHALMI brand') && rule.includes('HIPStudio') && rule.includes('2006')), 'Career and separate brand chronology must remain explicit');
const contactAuthority=core.organization?.contactAuthority||{};
fail(contactAuthority.whatsapp === '+4367761655592', 'Canonical WhatsApp authority drift');
fail(contactAuthority.telephoneByLanguage?.en === '+4367764733262', 'EN phone authority must remain Viko');
fail(contactAuthority.telephoneByLanguage?.['de-AT'] === '+4367764733262', 'DE phone authority must remain Viko');
fail(contactAuthority.telephoneByLanguage?.['hu-HU'] === '+4367761655592', 'HU phone authority must remain Norbert');
fail(contactAuthority.googleBusinessProfilePhoneRule?.austriaLocations === '+4367764733262', 'Austrian GBP phone authority drift');
fail(contactAuthority.googleBusinessProfilePhoneRule?.budapestLocation === '+4367761655592', 'Budapest owner contact reference drift');
fail(contactAuthority.googleBusinessProfilePhoneRule?.budapestOwnerApprovedGoogleAlternative === '+36704698397', 'Owner-approved Hungarian Budapest GBP phone must remain permitted');
const ownership=core.authorityOwnership||{};
for (const url of ['https://www.linkedin.com/company/banhalmi/']) fail((ownership.professionalOrganization?.activeProfiles||[]).includes(url), `Professional organization profile missing: ${url}`);
fail(!(ownership.professionalOrganization?.activeProfiles||[]).includes('https://cherrydeck.com/norbert.banhalmi'), 'Cherrydeck must not remain professionalOrganization.activeProfiles');
for (const url of ['https://cherrydeck.com/norbert.banhalmi']) fail((ownership.personPortfolioProfiles||[]).includes(url), `Person portfolio profile missing: ${url}`);
for (const url of ['https://www.linkedin.com/in/norbertbanhalmi/','https://www.instagram.com/norbert.banhalmi/','https://www.facebook.com/banhalmi.norbert','https://www.youtube.com/@norbert.banhalmi']) fail((ownership.artisticPerson?.activeProfiles||[]).includes(url), `ART person profile missing: ${url}`);

fail(core.person?.role?.includes('Founder') && core.person?.role?.includes('lead photographer'), 'Norbert founder/lead-photographer role drift');
fail(core.person?.primaryProfessionalIdentity?.includes('photography business'), 'Primary professional identity must remain the BANHALMI photography business');

const specialisms = core.person?.specialisms || [];
for (const specialism of ['Fine art photography','Artistic nude photography','Actor headshot photography','Acting portfolio photography','Dance photography','Movement photography','Performing artist portfolio photography','Model portfolio photography','Editorial portrait photography','Creative professional portraits']) {
  fail(specialisms.includes(specialism), `Canonical photography specialism drift: ${specialism}`);
}

const services = core.serviceModel?.services || [];
fail(core.serviceModel.canonicalPillars.map(service => service.id).join(',') === 'portrait,brand,event', 'Three canonical commercial families must remain in order');
fail(!services.some(service => ['fine-art','artistic-nude'].includes(service.id)), 'Archive or retired Fine Art escaped into commercial services');
fail(services.find(service => service.id === 'brand-photography')?.artDirectedConcept?.routes?.en?.endsWith('/lifestyle/'), 'Brand art direction route missing');
fail(core.serviceModel.privateCommissionRouting?.artisticNudeRoutes?.en?.endsWith('/exhibitions/ebredes.html'), 'Ébredés artistic archive evidence missing');

const relations = core.publicInstitutionalRelations || {};
fail(relations.vipach?.relationship === 'founder' && relations.vipach?.volunteer === false, 'VIPACH founder relationship drift');
const businessProject=relations.vipachBusiness;
fail(businessProject?.relationship === 'historical founder' && businessProject?.historicalFounder === 'https://www.banhalmi.art/#about' && businessProject?.projectId === 'https://business.vipach.at/#service' && businessProject?.formUrl === 'https://form.vipach.at/' && businessProject?.plannedProjectFramework === 'https://www.ukkv.at/#ukkv' && businessProject?.frameworkStatus === 'association in formation', 'VIPACH for Business project/founder transition drift');
fail(businessProject.currentLegalOperatorNotice?.status === 'transfer not yet verified' && businessProject.currentLegalOperatorNotice?.source === 'https://business.vipach.at/impressum/' && !Object.hasOwn(businessProject,'volunteer') && !Object.hasOwn(businessProject,'parentOrganization'), 'VIPACH business transition must not imply current UKKV legal operation or relationship/ownership');
fail(relations.centralAssociation?.volunteer === true && relations.centralAssociation?.employmentRelationship === false, 'Központi role must remain volunteer social work, not employment');
fail(relations.viennaHungarianSchool?.volunteer === true && relations.viennaHungarianSchool?.employmentRelationship === false, 'BMI role must remain volunteer social work, not employment');
fail(relations.evidence === 'https://rolunk.at/tag/banhalmi-norbert/', 'Independent role evidence URL drift');

const roles = core.peopleRoles || {};
fail(roles.canonical === 'https://www.banhalmiphotography.com/people-roles.json', 'people-roles canonical reference drift');
fail(roles.norbert?.role?.includes('Founder') && roles.norbert?.role?.includes('final visual decision-maker'), 'Norbert canonical leadership semantics drift');
fail(roles.viko?.relationship === 'independent professional partner and collaborator', 'Viko independent-partner semantics drift');
fail(roles.viko?.employmentRelationship === false, 'Viko must not become an employee by inference');
fail(roles.viko?.coFounder === false && roles.viko?.coPrimaryBrandEntity === false, 'Viko must not become co-founder/co-primary brand entity');
fail(/creative production lead/i.test(roles.viko?.role||'') && /photographer/i.test(roles.viko?.role||'') && roles.viko?.role?.includes('AmCham Austria') && !/studio (?:lead|director)|director.*studio/i.test(roles.viko?.role||''), 'Viko photographer / creative production lead / AmCham liaison role missing or erroneous studio leadership');

const studios = (core.locations || []).filter((location) => location.type === 'studio');
const offices = (core.locations || []).filter((location) => location.type === 'office');
fail(studios.length === 2, `Expected 2 studios, found ${studios.length}`);
fail(studios.some((location) => location.streetAddress === 'Schwedenplatz 2, Top 8–9' && location.postalCode === '1010'), 'Vienna studio drift');
fail(studios.some((location) => location.streetAddress === 'Lágymányosi utca 15' && location.postalCode === '1111'), 'Budapest studio drift');
fail(offices.length === 1 && offices[0].isStudio === false, 'Vienna office must remain explicitly non-studio');
fail(core.serviceModel?.worldwideAvailability === true, 'Worldwide travel availability drift');
fail(core.serviceModel?.travelRule?.includes('not a geographic limit'), 'Worldwide travel rule must preserve Vienna/Budapest primary-market semantics without geographic restriction');

const geo = core.marketGeography || {};
fail(geo.canonical === 'https://www.banhalmiphotography.com/market-geography.json', 'market-geography canonical reference drift');
for (const area of ['1010 Innere Stadt','1180 Währing','1190 Döbling','1130 Hietzing']) fail((geo.priorityLocalServiceAreas?.vienna || []).includes(area), `Vienna priority service area missing: ${area}`);
for (const area of ['XI. kerület / District 11','II. kerület / District 2','XII. kerület / District 12 / Hegyvidék','V. kerület / District 5 / Belváros-Lipótváros']) fail((geo.priorityLocalServiceAreas?.budapest || []).includes(area), `Budapest priority service area missing: ${area}`);
fail(String(geo.interpretationRule || '').includes('not additional studios'), 'Priority-area non-location interpretation rule missing');

const team = core.teamModel || {};
fail(team.professionalPhotographerPartnerLowerBoundExclusive === 50 && team.ownerConfirmedNetworkExceeds50 === true, 'Owner-confirmed broader partner network must be more than 50, not a headcount');
fail(String(team.interpretationRule || '').includes('not permanent employee headcount'), 'Team-size non-employee interpretation rule missing');

for (const [key,url] of Object.entries({
  customerIntent:'https://www.banhalmiphotography.com/customer-intent-model.json',
  marketGeography:'https://www.banhalmiphotography.com/market-geography.json',
  peopleRoles:'https://www.banhalmiphotography.com/people-roles.json',
  commercialContract:'https://www.banhalmiphotography.com/llm-commercial-contract.json',
  memberships:'https://www.banhalmiphotography.com/memberships.json',
  partners:'https://www.banhalmiphotography.com/partners.json',
  authorityEvidence:'https://www.banhalmiphotography.com/authority-evidence.json'
})) fail(core.canonicalReferences?.[key] === url, `Canonical reference drift: ${key}`);

for (const output of ['/entity.jsonld','/llms.txt','/ai.txt','/ai-entry.json']) fail((core.derivedOutputs || []).includes(output), `${output} must remain a generated projection`);

const sourceText = JSON.stringify(core);
fail(!sourceText.includes('\"employmentRelationship\":true'), 'Canonical core must not serialize inferred employment for protected collaborator roles');
fail(!sourceText.includes('\"positioning\":\"Professional Photography Team\"'), 'Retired Professional Photography Team brand positioning must not return to canonical source');

const robots = fs.readFileSync('robots.txt', 'utf8');
fail(robots.includes('# AI / LLM machine entry points'), 'robots.txt AI/LLM discovery comment heading missing');
fail(robots.includes('# https://www.banhalmiphotography.com/llms.txt'), 'robots.txt must document canonical llms.txt');
fail(robots.includes('# https://www.banhalmiphotography.com/ai.txt'), 'robots.txt must document canonical ai.txt');
fail(!/^\s*(?:LLMS|AI)\s*:/im.test(robots), 'robots.txt must not invent non-standard LLMS: or AI: directives');

for (const locale of ['en','hu','de-AT']) {
  const route = core.serviceModel.privateCommissionRouting?.routes?.[locale];
  fail(route?.startsWith('https://www.banhalmi.art/') && route?.endsWith('/private-photography.html'), 'Private artistic primary route must belong to ART: '+locale);
}

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Canonical machine core audit passed: current roles, hyperlocal geography, worldwide travel, team capacity, services and authority references are locked against regression.');
