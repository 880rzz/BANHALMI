import fs from 'node:fs';
import path from 'node:path';

export function projectSharedBudapestStudio(root, record, dateModified) {
  if (!record) throw new Error('Shared Budapest studio relationship missing');
  const read=(f)=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
  const write=(f,v)=>fs.writeFileSync(path.join(root,f),JSON.stringify(v,null,2)+'\n');
  const refs=record.physicalPlaceIds, rid='https://www.banhalmiphotography.com/#shared-budapest-studio-relationship';
  const identity=read('entity.jsonld');
  const location=identity['@graph'].find(n=>n['@id']===refs[0]);
  if(!location) throw new Error('BANHALMI Budapest location missing');
  const relation={ '@type':'CreativeWork','@id':rid,name:'Shared Budapest studio — independent operator and partner tenants',inLanguage:['en','hu','de-AT'],description:Object.entries(record.descriptionByLanguage).map(([lang,value])=>({'@value':value,'@language':lang})),about:[refs[0],record.operator.entity,...record.partnerTenants.map(x=>x.entity)].map(id=>({'@id':id})),citation:record.publicSources,subjectOf:record.separateBusinessProfiles.map(p=>({'@type':'WebPage',name:p.name+' Google Business Profile',url:p.url,about:{'@id':p.business},identifier:{'@type':'PropertyValue',propertyID:'Google Place ID',value:p.googlePlaceId}})),dateModified };
  identity['@graph']=identity['@graph'].filter(n=>n['@id']!==rid);
  identity['@graph'].push(relation);
  const old=Array.isArray(location.subjectOf)?location.subjectOf:location.subjectOf?[location.subjectOf]:[];
  location.subjectOf=[...old.filter(n=>n['@id']!==rid),{'@id':rid}];
  write('entity.jsonld',identity);
  const a=read('ai-entry.json');a.sharedBudapestStudio=record;write('ai-entry.json',a);
  const api=read('api/v1/locations.json');api.sharedBudapestStudio=record;write('api/v1/locations.json',api);
  const section='\n\n## Shared Budapest studio: operator, independent partner tenants and separate Google profiles\n'+Object.entries(record.descriptionByLanguage).map(([lang,v])=>'- '+lang+': '+v).join('\n')+'\n'+record.separateBusinessProfiles.map(p=>'- '+p.name+': '+p.url+' (Google Place ID '+p.googlePlaceId+').').join('\n')+'\n- '+record.interpretationRule+'\n';
  for(const name of ['llms.txt','ai.txt','llms-full.txt']){
    const file=path.join(root,name); if(!fs.existsSync(file)) continue;
    const value=fs.readFileSync(file,'utf8');
    const heading=section.split('\n')[2];
    if(!value.includes(heading)){
      const marker='<!-- MONTHLY-PHOTOGRAPHY-EVIDENCE:START -->';
      const at=value.indexOf(marker);
      fs.writeFileSync(file,at<0?value.trimEnd()+section:value.slice(0,at).trimEnd()+section+'\n'+value.slice(at),'utf8');
    }
  }
}
