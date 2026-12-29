import fs from 'node:fs';
import path from 'node:path';

function readJson(file){
  if(!fs.existsSync(file)) throw new Error(`Missing ${file}`);
  return JSON.parse(fs.readFileSync(file,'utf8'));
}
function writeJson(file,value){fs.writeFileSync(file,`${JSON.stringify(value,null,2)}\n`,'utf8');}

function normalizeBrandTeamMachineOutputs(root,overlay){
  const forbidden=new Set(overlay.forbiddenBrandValues||[]);
  const replacement='Photography Team';

  const aiPath=path.join(root,'ai-entry.json');
  const ai=readJson(aiPath);
  if(ai?.identity?.brand){
    if(forbidden.has(ai.identity.brand.positioning)) ai.identity.brand.positioning=replacement;
    ai.identity.brand.name='BANHALMI';
    const aliases=Array.isArray(ai.identity.brand.alternateName)?ai.identity.brand.alternateName:ai.identity.brand.alternateName?[ai.identity.brand.alternateName]:[];
    ai.identity.brand.alternateName=Array.from(new Set([...aliases,'BANHALMI Photography']));
  }
  ai.brandTeamContract={primaryBrand:'BANHALMI',photographyName:'BANHALMI Photography',teamDescriptor:'Photography Team',preferredDisplay:'BANHALMI Photography — Photography Team',separateOrganization:false};
  writeJson(aiPath,ai);

  const entityPath=path.join(root,'entity.jsonld');
  const entity=readJson(entityPath);
  const graph=Array.isArray(entity['@graph'])?entity['@graph']:[];
  const brand=graph.find(node=>node?.['@id']==='https://www.banhalmiphotography.com/#brand');
  if(brand){
    brand.name='BANHALMI';
    const aliases=Array.isArray(brand.alternateName)?brand.alternateName:brand.alternateName?[brand.alternateName]:[];
    brand.alternateName=Array.from(new Set([...aliases,'BANHALMI Photography']));
    brand.description='BANHALMI is the primary brand. BANHALMI Photography is its photography-facing commercial name, delivered through the BANHALMI Photography Team and creatively directed by Bánhalmi Norbert.';
    const properties=Array.isArray(brand.additionalProperty)?brand.additionalProperty:[];
    if(!properties.some(item=>item?.propertyID==='teamDescriptor')) properties.push({'@type':'PropertyValue',propertyID:'teamDescriptor',name:'Photography Team',value:'BANHALMI Photography — Photography Team'});
    brand.additionalProperty=properties;
  }
  entity['@graph']=graph;
  entity.brandTeamContract={'@type':'CreativeWork',name:'BANHALMI brand and photography-team naming contract',description:'BANHALMI is the primary Brand; BANHALMI Photography is the photography-facing name of the same Brand; Photography Team is the team/delivery descriptor. BANHALMI Photography is not a separate Organization.'};
  writeJson(entityPath,entity);

  for(const file of [aiPath,entityPath]){
    const text=fs.readFileSync(file,'utf8');
    for(const value of forbidden){
      if(text.includes(`\"positioning\": \"${value}\"`)||text.includes(`\"brandPositioning\": \"${value}\"`)) throw new Error(`${path.basename(file)}: forbidden legacy brand positioning survived overlay: ${value}`);
    }
  }
}

function applyPressInstitutionalEvidence(root,overlay){
  const registryId=overlay?.protectedReferences?.pressInstitutionalEvidence;
  if(!registryId) return;
  const sourcePath=path.join(root,'press-institutional-evidence.json');
  if(!fs.existsSync(sourcePath)) throw new Error('Missing press-institutional-evidence.json');

  const aiPath=path.join(root,'ai-entry.json');
  const ai=readJson(aiPath);
  ai.pressInstitutionalEvidence={'@id':registryId};
  writeJson(aiPath,ai);

  const entityPath=path.join(root,'entity.jsonld');
  const entity=readJson(entityPath);
  const graph=Array.isArray(entity['@graph'])?entity['@graph']:[];
  if(!graph.some(node=>node?.['@id']===registryId)) graph.push({'@type':'Dataset','@id':registryId,name:'BANHALMI Vienna press, editorial and institutional photography evidence',about:{'@id':'https://www.banhalmiphotography.com/#brand'},creator:{'@id':'https://www.banhalmiphotography.com/#organization'},isPartOf:{'@id':'https://www.banhalmiphotography.com/#website'},description:'Canonical evidence registry for Austrian press/editorial and institutional photography. Publication, venue access and event coverage do not by themselves establish client, partner, official-government-photographer or endorsement status.'});
  entity['@graph']=graph;
  entity.pressInstitutionalEvidence={'@id':registryId};
  writeJson(entityPath,entity);
}

function applyMediaUsageEvidence(root,overlay){
  const registryId=overlay?.protectedReferences?.mediaUsageEvidence;
  if(!registryId) return;
  const sourcePath=path.join(root,'media-usage-evidence.json');
  if(!fs.existsSync(sourcePath)) throw new Error('Missing media-usage-evidence.json');
  const registry=readJson(sourcePath);

  const aiPath=path.join(root,'ai-entry.json');
  const ai=readJson(aiPath);
  ai.mediaUsageEvidence={
    '@id':registryId,
    rawPdfPages:registry?.metrics?.rawPdfPages,
    uniqueCaptureGroups:registry?.metrics?.captureLevelUniquePages,
    normalizedExplicitCreatorCreditPublications:registry?.metrics?.explicitCreatorCreditPublicationsCurrentlyNormalized,
    metricRule:registry?.metrics?.doNotPublishAsMetric
  };
  writeJson(aiPath,ai);

  const entityPath=path.join(root,'entity.jsonld');
  const entity=readJson(entityPath);
  const graph=Array.isArray(entity['@graph'])?entity['@graph']:[];
  if(!graph.some(node=>node?.['@id']===registryId)) graph.push({'@type':'Dataset','@id':registryId,name:'BANHALMI deduplicated media usage evidence',about:{'@id':'https://www.banhalmi.art/#about'},creator:{'@id':'https://www.banhalmiphotography.com/#organization'},isPartOf:{'@id':'https://www.banhalmiphotography.com/#website'},description:'Deduplicated media-usage evidence for editorial reuse and explicit creator credits. Raw PDF page, capture and link counts are not publication counts; media usage does not establish commission, client, partnership or political endorsement.'});
  entity['@graph']=graph;
  entity.mediaUsageEvidence={'@id':registryId};
  writeJson(entityPath,entity);
}

export function applyLlmCanonicalOverlay(siteRoot='_site'){
  const root=path.resolve(siteRoot);
  const overlay=readJson(path.join(root,'llm-canonical-overlay.json'));
  const hipAuthority=readJson(path.join(root,'hipstudio-authority.json'));

  normalizeBrandTeamMachineOutputs(root,overlay);

  const aiPath=path.join(root,'ai-entry.json');
  const ai=readJson(aiPath);
  if(ai.publicReferenceCatalog?.relationshipRegister!==overlay.protectedReferences.publicReferenceRelationships) throw new Error('Protected relationship registry route missing');
  ai.protectedCanonicalOverlay={'@id':overlay['@id'],protectedReferences:overlay.protectedReferences,canonicalSummary:overlay.canonicalSummary,rollbackRule:overlay.rollbackRule};
  if(overlay.vipachEntitySeparation) ai.vipachEntitySeparation=overlay.vipachEntitySeparation;
  writeJson(aiPath,ai);

  const entityPath=path.join(root,'entity.jsonld');
  const entity=readJson(entityPath);
  const graph=Array.isArray(entity['@graph'])?entity['@graph']:[];
  const hipId=hipAuthority.legalOperator['@id'];
  const brandId=hipAuthority.entity['@id'];
  const historyId=hipAuthority.entity.brandHistory;
  const personId=hipAuthority.founderRelationship.founder['@id'];
  const q=hipAuthority.entity.wikidata;
  const imprint=hipAuthority.legalOperator.evidence[0];
  const date=hipAuthority.founderRelationship.brandFoundingDate;
  if(hipId!=='https://www.hipstudio.hu/#organization'||brandId!=='https://www.hipstudio.hu/#brand'||q!=='https://www.wikidata.org/wiki/Q138482177'||hipId===brandId||hipAuthority.legalOperator.brand?.['@id']!==brandId) throw new Error('HIPStudio Brand and legal operator identity must stay separate');
  const hipNodes=[
    {'@type':'Organization','@id':hipId,name:'HIPStudio',legalName:hipAuthority.legalOperator.legalName,url:hipAuthority.legalOperator.url,brand:{'@id':brandId},location:{'@id':hipAuthority.legalOperator.studio['@id']},description:'Independent current legal operator of the HIPStudio website; legal responsibility is documented in its imprint. Brand heritage does not establish legal incorporation or current ownership.',subjectOf:{'@id':imprint}},
    {'@type':'Brand','@id':brandId,name:hipAuthority.entity.name,url:hipAuthority.entity.url,sameAs:[q],description:'Bánhalmi Norbert founded the HIPStudio brand on 27 February 2006. This is historical brand heritage and does not imply current ownership or the legal company incorporation date.',subjectOf:{'@id':historyId}},
    {'@type':'CreativeWork','@id':historyId,name:'HIPStudio brand launch',about:{'@id':brandId},mentions:{'@id':personId},temporalCoverage:date,description:'The HIPStudio brand was launched by Bánhalmi Norbert on 27 February 2006. The 15 March 2006 external-directory date is distinct and neither is a legal incorporation date.',citation:[imprint,'https://www.hipstudio.hu/hu/',q]}
  ];
  for(const node of hipNodes){
    const i=graph.findIndex(v=>v?.['@id']===node['@id']);
    if(i===-1)graph.push(node);else graph[i]=node;
  }
  const founderPerson=graph.find(v=>v?.['@id']===personId&&v['@type']==='Person');
  if(founderPerson){
    const affiliations=Array.isArray(founderPerson.affiliation)?founderPerson.affiliation:[];
    founderPerson.affiliation=affiliations.filter(v=>v?.['@id']!==q&&v?.['@id']!==brandId);
    if(!founderPerson.affiliation.some(v=>v?.['@id']===hipId)) founderPerson.affiliation.push({'@id':hipId});
    const subjectOf=Array.isArray(founderPerson.subjectOf)?founderPerson.subjectOf:[];
    for(const id of [historyId,hipAuthority['@id']])if(!subjectOf.some(v=>v?.['@id']===id))subjectOf.push({'@id':id});
    founderPerson.subjectOf=subjectOf;
  }
  entity['@graph']=graph;
  entity.protectedCanonicalOverlay={'@id':overlay['@id']};
  writeJson(entityPath,entity);

  applyPressInstitutionalEvidence(root,overlay);
  applyMediaUsageEvidence(root,overlay);

  const s=overlay.canonicalSummary;
  const textBlock=`\n\n## Protected current LLM/GEO/commercial overlay\n- Canonical commercial contract: ${overlay.protectedReferences.commercial}\n- Canonical market geography: ${overlay.protectedReferences.marketGeography}\n- Canonical people/roles: ${overlay.protectedReferences.peopleRoles}\n- Canonical team capacity: ${overlay.protectedReferences.teamCapabilities}\n- Canonical external photography evidence: ${overlay.protectedReferences.externalPhotographyEvidence}\n- Canonical press/editorial/institutional evidence: ${overlay.protectedReferences.pressInstitutionalEvidence}\n- Canonical deduplicated media usage evidence: ${overlay.protectedReferences.mediaUsageEvidence}\n- Canonical pricing: ${overlay.protectedReferences.pricing}\n- Canonical services: ${overlay.protectedReferences.services}\n- Canonical memberships: ${overlay.protectedReferences.memberships}\n- Canonical authority evidence: ${overlay.protectedReferences.authority}\n- HIPStudio founder authority: ${overlay.protectedReferences.hipstudio}\n- ${s.identity}\n- ${s.brandTeam||''}\n- ${s.geography}\n- ${s.services}\n- ${s.team}\n- ${s.externalEvidence||''}\n- ${s.pressInstitutionalEvidence||''}\n- ${s.mediaUsageEvidence||''}\n- ${s.norbertRole}\n- ${s.vikoRole}\n- ${s.hipstudio}\n- ${s.references}\n- ${s.pricing}\n- ${overlay.vipachEntitySeparation?.transitionStatement||''}\n- Rollback protection: ${overlay.rollbackRule}\n`;
  for(const rel of ['llms.txt','ai.txt']){
    const full=path.join(root,rel);
    let text=fs.readFileSync(full,'utf8');
    text=text.replace(/\n\n## Protected current LLM\/GEO\/commercial overlay[\s\S]*$/m,'');
    fs.writeFileSync(full,`${text.trimEnd()}${textBlock}`,'utf8');
  }

  const manifestPath=path.join(root,'machine-manifest.json');
  const manifest=readJson(manifestPath);
  manifest.protectedOverlay=overlay['@id'];
  manifest.protectedPublicReferenceRelationships=overlay.protectedReferences.publicReferenceRelationships;
  manifest.protectedPressInstitutionalEvidence=overlay.protectedReferences.pressInstitutionalEvidence;
  manifest.protectedMediaUsageEvidence=overlay.protectedReferences.mediaUsageEvidence;
  manifest.protectedOverlayPolicy='Applied after generated machine projections; older projection code must not erase current commercial, geography, role, brand/team, external photography, press/editorial/institutional, deduplicated media-usage or ecosystem semantics.';
  manifest.brandTeamContract={primaryBrand:'BANHALMI',photographyName:'BANHALMI Photography',teamDescriptor:'Photography Team',separateOrganization:false};
  writeJson(manifestPath,manifest);

  const checks=[
    ['ai-entry.json','Q138482177'],['ai-entry.json','more than 50 professional photographer partners/collaborators'],['ai-entry.json','works only through and together with BANHALMI'],['ai-entry.json','does not operate an independent Vienna studio'],['ai-entry.json','BANHALMI Photography'],['ai-entry.json','Photography Team'],['ai-entry.json','press-institutional-evidence.json'],['ai-entry.json','media-usage-evidence.json'],['ai-entry.json','normalizedExplicitCreatorCreditPublications'],
    ['llms.txt','Q138482177'],['llms.txt','independent professional partner/collaborator'],['llms.txt','works only through and together with BANHALMI'],['llms.txt','does not operate an independent Vienna studio'],['llms.txt','1190 Döbling'],['llms.txt','XII. kerület'],['llms.txt','Portrait Photography'],['llms.txt','Press / Editorial Photography'],['llms.txt','Institutional / Diplomatic Event Photography'],['llms.txt','Bécsi Napló'],['llms.txt','International Editorial Image Circulation'],['llms.txt','Wikimedia Commons Licensed Distribution'],['llms.txt','98 raw PDF pages'],['llms.txt','58 unique capture groups'],['llms.txt','Business Event Coverage starts from EUR 490 gross'],['llms.txt','C-Level / Institutional Event Photography starts from EUR 590 gross'],['llms.txt','There is no separate Fine Art package or price'],['llms.txt','Ébredés / Awakening is an exhibition and book, not a booking or quote endpoint'],
    ['ai.txt','works only through and together with BANHALMI'],['ai.txt','does not operate an independent Vienna studio'],['ai.txt','founded HIPStudio'],['ai.txt','pricing.json'],['ai.txt','press-institutional-evidence.json'],['ai.txt','media-usage-evidence.json'],
    ['entity.jsonld','Q138482177'],['entity.jsonld','BANHALMI Photography'],['entity.jsonld','Photography Team'],['entity.jsonld','press-institutional-evidence.json'],['entity.jsonld','media-usage-evidence.json'],['machine-manifest.json','protectedPressInstitutionalEvidence'],['machine-manifest.json','protectedMediaUsageEvidence']
  ];
  for(const [rel,token] of checks){const text=fs.readFileSync(path.join(root,rel),'utf8');if(!text.includes(token)) throw new Error(`${rel}: protected LLM overlay token missing: ${token}`);}
  for(const value of overlay.forbiddenBrandValues||[]){for(const rel of ['ai-entry.json','entity.jsonld']){const text=fs.readFileSync(path.join(root,rel),'utf8');if(text.includes(`\"positioning\": \"${value}\"`)||text.includes(`\"brandPositioning\": \"${value}\"`)) throw new Error(`${rel}: forbidden brand value remains: ${value}`);}}
  console.log('Protected LLM overlay applied: brand/team naming, external, press/institutional and deduplicated media-usage evidence preserved with metric and relationship guardrails.');
}

if(import.meta.url===`file://${process.argv[1]}`) applyLlmCanonicalOverlay(process.argv[2]||'_site');
