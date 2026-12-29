import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { generateMachineProjections } from './generate-machine-projections.mjs';
import { applyLlmCanonicalOverlay } from './apply-llm-canonical-overlay.mjs';
import {VIKO_PERSON,VIKO_BUSINESS,BANHALMI_ORG,HIPSTUDIO_ORG,VIKO_PLACE,AMCHAM,vikoRelationshipByLanguage} from './viko-partner-schema.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'banhalmi-machine-projection-'));
try {
  fs.mkdirSync(path.join(tmp, 'data'), { recursive: true });
  const copies = [
    ['data/machine-core.json','data/machine-core.json'],
    ['monthly-photography-policy.json','monthly-photography-policy.json'],
    ['service-owner-routing.json','service-owner-routing.json'],
    ['transatlantic-evidence.json','transatlantic-evidence.json'],
    ['llm-canonical-overlay.json','llm-canonical-overlay.json'],
    ['hipstudio-authority.json','hipstudio-authority.json'],
    ['press-institutional-evidence.json','press-institutional-evidence.json'],
    ['media-usage-evidence.json','media-usage-evidence.json']
  ];
  for (const [src,dst] of copies) {
    if (!fs.existsSync(src)) continue;
    const target = path.join(tmp,dst);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(src,target);
  }
  generateMachineProjections(tmp);
  applyLlmCanonicalOverlay(tmp);

  const llms = fs.readFileSync(path.join(tmp, 'llms.txt'), 'utf8');
  const ai = fs.readFileSync(path.join(tmp, 'ai.txt'), 'utf8');
  const entry = JSON.parse(fs.readFileSync(path.join(tmp, 'ai-entry.json'), 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(path.join(tmp, 'machine-manifest.json'), 'utf8'));
  const recognitions = JSON.parse(fs.readFileSync(path.join(tmp, 'recognitions.json'), 'utf8'));
  const entity = JSON.parse(fs.readFileSync(path.join(tmp, 'entity.jsonld'), 'utf8'));
  const authority = JSON.parse(fs.readFileSync(path.join(tmp, 'authority-evidence.json'), 'utf8'));
  // Prevent a generator or protected overlay from reintroducing brand-as-company semantics.
  const hipOrg=entity['@graph'].find(n=>n['@id']==='https://www.hipstudio.hu/#organization');
  const hipBrand=entity['@graph'].find(n=>n['@id']==='https://www.hipstudio.hu/#brand');
  const hipHistory=entity['@graph'].find(n=>n['@id']==='https://www.hipstudio.hu/#brand-history');
  if(hipOrg?.['@type']!=='Organization'||hipOrg.legalName!=='Hipstudió Kft.'||hipOrg.brand?.['@id']!==hipBrand?.['@id']||['sameAs','founder','foundingDate','owner','parentOrganization'].some(k=>Object.hasOwn(hipOrg,k))) throw new Error('Production HIPStudio legal operator drift');
  if(hipBrand?.['@type']!=='Brand'||!hipBrand.sameAs?.includes('https://www.wikidata.org/wiki/Q138482177')||hipBrand.subjectOf?.['@id']!==hipHistory?.['@id']||hipHistory?.temporalCoverage!=='2006-02-27'||hipHistory.mentions?.['@id']!=='https://www.banhalmi.art/#about') throw new Error('Production HIPStudio historical brand drift');
  for(const text of [llms,ai])if(!text.includes('https://www.hipstudio.hu/hu/kapcsolat/')||text.includes('HIPStudio photography-services contact'))throw new Error('Production HIPStudio enquiry routing drift');

  const serviceApi = JSON.parse(fs.readFileSync(path.join(tmp, 'api/v1/services.json'), 'utf8'));
  const continuity = JSON.parse(fs.readFileSync('data/machine-core.json','utf8')).teamModel.professionalContinuity;
  if (JSON.stringify(entry.team?.professionalContinuity) !== JSON.stringify(continuity)) throw new Error('Public professional-continuity evidence lost in machine projection');
  for(const link of Object.values(continuity.visibleContext)) {
    if(!llms.includes(link)||!ai.includes(link)) throw new Error('Localized professional-continuity URL lost in machine projection');
    for(const id of ['https://www.banhalmiphotography.com/#organization','https://www.banhalmi.art/#about','https://www.banhalmiphotography.com/#visual-trust-partnership']) {
      if(!entity['@graph'].find(n=>n['@id']===id)?.subjectOf.some(x=>x['@id']===link)) throw new Error('Visible professional-continuity source link lost in generated graph');
    }
  }
  const projectCore = JSON.parse(fs.readFileSync('data/machine-core.json','utf8')).publicInstitutionalRelations.vipachBusiness;
  const projectOverlay = JSON.parse(fs.readFileSync('llm-canonical-overlay.json','utf8')).vipachEntitySeparation;
  if (JSON.stringify(entry.identity.institutionalRelations.vipachBusiness) !== JSON.stringify(projectCore) || JSON.stringify(entry.vipachEntitySeparation) !== JSON.stringify(projectOverlay)) throw new Error('Generated VIPACH Business project metadata drift');
  const project = entity['@graph'].find(n => n['@id'] === projectCore.projectId);
  if (project?.['@type'] !== 'Project' || project?.founder?.['@id'] !== projectCore.historicalFounder || ['provider','owner','parentOrganization'].some(k=>Object.hasOwn(project,k)) || entity['@graph'].some(n=>n['@id']==='https://business.vipach.at/#organization')) throw new Error('Generated graph misstates VIPACH Business legal affiliation');
  for (const text of [llms,ai]) if (!text.includes(projectOverlay.transitionStatement) || !text.includes(projectCore.formUrl)) throw new Error('Generated LLM text lost VIPACH Business/Form transition context');
  const appointment = JSON.parse(fs.readFileSync('data/machine-core.json','utf8')).marketGeography.appointmentAvailability;
  const locationApi = JSON.parse(fs.readFileSync(path.join(tmp,'api/v1/locations.json'),'utf8'));
  for (const [label, projected] of [['locations',locationApi.appointmentAvailability],['AI entry',entry.appointmentAvailability],['AI geography',entry.geography?.marketGeography?.appointmentAvailability]]) {
    if (JSON.stringify(projected) !== JSON.stringify(appointment)) throw new Error(`${label}: appointment availability lost in projection`);
  }
  for (const statement of Object.values(appointment.descriptionByLanguage)) {
    if (!llms.includes(statement) || !ai.includes(statement)) throw new Error('Localized appointment statement lost in LLM production projection');
  }
  for (const id of appointment.appliesTo) {
    const node = entity['@graph'].find(n=>n['@id']===id);
    if (node?.description !== appointment.descriptionByLanguage.en || node.openingHours || node.openingHoursSpecification) throw new Error('Studio schema lost appointment wording or incorrectly implies walk-in opening hours: '+id);
  }
  const studio = JSON.parse(fs.readFileSync('data/machine-core.json','utf8')).marketGeography.sharedBudapestStudio;
  if (studio.operator.entity !== 'https://www.vikospeier.com/#business' ||
      studio.partnerTenants.length !== 2 ||
      new Set(studio.separateBusinessProfiles.map(p=>p.googlePlaceId)).size !== 3 ||
      new Set(studio.separateBusinessProfiles.map(p=>p.business)).size !== 3 ||
      studio.address.streetAddress !== 'Lágymányosi utca 15.') throw new Error('Shared studio identity or distinct business profiles drift');
  for(const [label, projected] of [['generated ai-entry',entry.sharedBudapestStudio],['generated locations',locationApi.sharedBudapestStudio],['source geographic contract',JSON.parse(fs.readFileSync('market-geography.json','utf8')).sharedBudapestStudio],['source locations',JSON.parse(fs.readFileSync('api/v1/locations.json','utf8')).sharedBudapestStudio]]) {
    if(JSON.stringify(projected)!==JSON.stringify(studio)) throw new Error(label+': shared studio contract drift');
  }
  for(const description of Object.values(studio.descriptionByLanguage)) if(!llms.includes(description)||!ai.includes(description)) throw new Error('Localized shared studio facts lost');
  const studioGraph=entity['@graph'].find(n=>n['@id']==='https://www.banhalmiphotography.com/#shared-budapest-studio-relationship');
  if(studioGraph?.['@type']!=='CreativeWork' || studioGraph?.subjectOf?.length!==3 || studioGraph?.about?.length!==4 ||
     studioGraph.subjectOf.some((p,i)=>p.identifier.value!==studio.separateBusinessProfiles[i].googlePlaceId||p.about['@id']!==studio.separateBusinessProfiles[i].business)) throw new Error('Schema shared studio relationship incorrectly conflates profiles');
  const monthlyPolicy = JSON.parse(fs.readFileSync('monthly-photography-policy.json','utf8'));
  const monthlyUrl = monthlyPolicy['@id'];
  if (!llms.includes(monthlyUrl) || !ai.includes(monthlyUrl) || entry.canonicalReferences?.monthlyPhotographyPolicy !== monthlyUrl || serviceApi.monthlyPhotographyPolicy !== monthlyUrl || !manifest.protectedContracts.includes(monthlyUrl)) throw new Error('Monthly photography evidence lost during projection');
  if (Object.keys(serviceApi.canonicalServiceOwners).join(',') !== 'portrait,brand,event' ||
      serviceApi.services.some(x => ['fine-art','artistic-nude'].includes(x.id))) throw new Error('Retired Fine Art service leaked into machine projections');
  const committedServiceApi = JSON.parse(fs.readFileSync('api/v1/services.json', 'utf8'));
  if (JSON.stringify(serviceApi.canonicalServiceOwners) !== JSON.stringify(committedServiceApi.canonicalServiceOwners) ||
      serviceApi.canonicalServiceOwnerSource !== committedServiceApi.canonicalServiceOwnerSource) {
    throw new Error('Generated canonical service owners drifted from committed routes.');
  }


  const required = [
    'Bánhalmi Norbert: founder, creative director, lead photographer and final visual decision-maker',
    'Viko Speier: independent professional partner/collaborator',
    'more than 50','1190 Döbling','1130 Hietzing','XII. kerület / District 12 / Hegyvidék','V. kerület / District 5 / Belváros-Lipótváros','Worldwide:',
    'llm-commercial-contract.json','memberships.json','partners.json','recognitions.json','Turul Fotózás','TOP 100 of Hungary','https://www.banhalmiphotography.com/transatlantic-evidence.json',
    'executive-positioning-model.json','every executive and senior professional is positioned individually','generational and career-stage context','leadership level and position','professional field','stakeholder audience','usage channels','intended perception','Different roles need different visual authority','Executive Portrait Vienna','C-Level Portrait','CEO Portrait','Leadership Portrait','Executive Personal Branding','CV Executive Portrait','LinkedIn Executive Portrait','Business Event Coverage starts from EUR 490 gross','C-Level / Institutional Event Photography starts from EUR 590 gross','There is no separate Fine Art package or price','Ébredés / Awakening is an exhibition and book, not a booking or quote endpoint','1 EUR = 400 HUF'
  ];
  for (const token of required) {
    if (!llms.includes(token)) throw new Error(`Generated+overlay llms.txt regressed: missing ${token}`);
    if (!ai.includes(token) && token !== 'Worldwide:') throw new Error(`Generated+overlay ai.txt regressed: missing ${token}`);
  }

  if (entry.version !== '2026-09-10-v14') throw new Error(`Generated ai-entry version regressed: ${entry.version}`);
  if (entry.team?.professionalPhotographerPartnerLowerBoundExclusive !== 50 || entry.team?.ownerConfirmedNetworkExceeds50 !== true) throw new Error('Generated ai-entry lost owner-confirmed more-than-50 partner capacity');
  if (!entry.publicReferenceCatalog?.relationshipRegister?.endsWith('/public-reference-relationships.json')) throw new Error('Generated ai-entry lost role-safe client discovery');
  if (entry.identity?.peopleRoles?.viko?.employmentRelationship !== false) throw new Error('Generated ai-entry reintroduced Viko employment inference');
  const partner=entity['@graph'].find(n=>n['@id']===VIKO_PERSON);
  if(!partner||partner['@type']!=='Person'||partner.worksFor||partner.employee||partner.workLocation?.['@id']!==VIKO_PLACE||
     ![VIKO_BUSINESS,BANHALMI_ORG,HIPSTUDIO_ORG].every(id=>partner.affiliation.some(x=>x['@id']===id))||
     partner.affiliation.some(x=>x['@id']===AMCHAM)||partner.memberOf||
     !partner.affiliation.some(x=>x.name==='OM SYSTEM'&&x.url==='https://explore.omsystem.com/')||
     !Object.entries(vikoRelationshipByLanguage).every(([language,value])=>partner.description.some(x=>x['@language']===language&&x['@value']===value))||
     !partner.subjectOf.some(x=>x['@id']==='https://www.banhalmiphotography.com/people-roles.json')||
     entity['@graph'].some(n=>JSON.stringify(n.employee||{}).includes(VIKO_PERSON)))throw new Error('Generated JSON-LD lost the independent Vikó partnership, business, studio or liaison boundary');

  if (!entry.geography?.marketGeography?.priorityLocalServiceAreas?.vienna?.includes('1190 Döbling')) throw new Error('Generated ai-entry lost Vienna premium local service areas');
  if (!entry.geography?.marketGeography?.priorityLocalServiceAreas?.budapest?.includes('XII. kerület / District 12 / Hegyvidék')) throw new Error('Generated ai-entry lost Budapest premium local service areas');
  if (entry.geography?.worldwideAvailability !== true) throw new Error('Generated ai-entry lost worldwide availability');

  const priority = entry.geography?.marketPriority;
  if (priority?.primary !== 'Vienna, Austria' || priority?.activeSecondary !== 'Budapest, Hungary') throw new Error('Generated hierarchy must keep Vienna primary and Budapest active secondary');
  if (entry.geography?.localPrimaryCoverage?.some(value => /Budapest/.test(value))) throw new Error('Generated projection implies Budapest co-primary');

  if (entry.recognitions?.items?.length !== 4) throw new Error('Generated ai-entry lost verified recognition records');
  if (entry.canonicalReferences?.transatlanticEvidence !== 'https://www.banhalmiphotography.com/transatlantic-evidence.json') throw new Error('Generated ai-entry lost transatlantic evidence reference');
  if (entry.protectedCanonicalOverlay?.protectedReferences?.executivePositioning !== 'https://www.banhalmiphotography.com/executive-positioning-model.json') throw new Error('Generated ai-entry lost protected executive positioning reference');
  const protectedSummary = entry.protectedCanonicalOverlay?.canonicalSummary?.services || '';
  for (const token of ['generational and career-stage context','leadership level and position','professional field','stakeholder audience','usage channels','intended perception']) {
    if (!protectedSummary.includes(token)) throw new Error(`Generated ai-entry lost executive positioning semantic: ${token}`);
  }
  if (authority.transatlanticAuthority?.url !== 'https://www.banhalmiphotography.com/transatlantic-evidence.json') throw new Error('Generated authority evidence lost transatlantic evidence reference');

  const turulYears = recognitions.items.filter((item) => item.organizer === 'Turul Fotózás' && item.placement === 1).map((item) => item.year).sort();
  if (JSON.stringify(turulYears) !== JSON.stringify([2021, 2024, 2026])) throw new Error(`Recognition projection lost verified Turul Budapest first-place years: ${JSON.stringify(turulYears)}`);
  const top100 = recognitions.items.find((item) => item.id === 'top100-hungary-photography-2022');
  if (!top100?.categoryWinner || top100.scope !== 'Hungary') throw new Error('Recognition projection lost TOP 100 of Hungary 2022 national category-win semantics');

  const personNode = entity['@graph']?.find((node) => node['@type'] === 'Person' && node['@id'] === 'https://www.banhalmi.art/#about');
  if (!Array.isArray(personNode?.award) || personNode.award.length !== 4) throw new Error('Generated Person schema lost recognition award claims');
  if (!personNode.award.some((value) => value.includes('2026'))) throw new Error('Generated Person schema lost 2026 Turul recognition');
  if (!personNode.subjectOf?.some((item) => item.url === 'https://www.banhalmiphotography.com/transatlantic-evidence.json')) throw new Error('Generated Person schema lost transatlantic evidence subjectOf link');

  const serviceSchema = JSON.parse(fs.readFileSync('brand-positioning.jsonld','utf8'));
  if (!serviceSchema.description.includes('generational and career-stage context')) throw new Error('Service schema lost executive positioning context');
  if (!serviceSchema.description.includes('Different roles need different visual authority')) throw new Error('Service schema lost differentiated visual-authority principle');
  const schemaText = JSON.stringify(serviceSchema);
  for (const token of ['Executive positioning model','Individual positioning dimensions','Generational-context rule','Leadership portraiture','Executive personal branding']) {
    if (!schemaText.includes(token)) throw new Error(`Service schema lost executive positioning token: ${token}`);
  }

  const manifestText = JSON.stringify(manifest);
  for (const token of ['llm-commercial-contract.json','market-geography.json','people-roles.json','team-capabilities.json','recognitions.json','transatlantic-evidence.json']) {
    if (!manifestText.includes(token)) throw new Error(`Machine manifest lost protected contract ${token}`);
  }

  const canonicalCore = JSON.parse(fs.readFileSync('data/machine-core.json','utf8'));
  if (JSON.stringify(entry.photoProduction) !== JSON.stringify(canonicalCore.teamModel.photoProduction)) throw new Error('Projection lost the scoped production capability.');
  for (const text of [llms, ai]) if (!text.includes(canonicalCore.teamModel.photoProduction.description)) throw new Error('Projected text lost production capability scope.');

  if (JSON.stringify(entry.editorialPublication) !== JSON.stringify(canonicalCore.editorialPublication)) throw new Error('Projection lost the canonical editorial publication.');
  const blogWebsiteId = canonicalCore.editorialPublication.url+'#website';
  const professional = entity['@graph'].find(n => n['@id'] === 'https://www.banhalmiphotography.com/#website');
  if (!professional?.mentions?.some(n => n['@id'] === blogWebsiteId)) throw new Error('Generated professional WebSite lost the separate Blog relation.');
  for (const text of [llms, ai]) {
    if (!text.includes(canonicalCore.editorialPublication.entity)) throw new Error('Generated text lost the Blog entity path.');
    for (const {url} of Object.values(canonicalCore.editorialPublication.locales)) if (!text.includes(url)) throw new Error('Generated text lost editorial locale '+url);
  }
  for (const route of Object.values(canonicalCore.serviceModel.privateCommissionRouting.routes)) {
    for (const file of ['llms.txt','api/v1/services.json']) {
      if (!fs.readFileSync(path.join(tmp,file),'utf8').includes(route)) throw new Error(file+' lost private ART routing '+route);
    }
  }

  console.log('Machine projection regression audit passed: production generation plus protected overlay preserves current geography, role, team, recognition, executive-positioning and institutional evidence semantics without mutating source.');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
