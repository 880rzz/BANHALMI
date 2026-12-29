import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {VIKO_PERSON,BANHALMI_ORG,VIKO_BUSINESS,HIPSTUDIO_ORG,VIKO_PLACE,AMCHAM,vikoRelationshipByLanguage} from './viko-partner-schema.mjs';
const menu=fs.readFileSync('assets/js/mega-menu.js','utf8');
for(const [label,desc] of [
 ['Vikó Speier – Creative Production Lead','Photographer and AmCham Austria liaison.'],
 ['Speier Vikó – kreatív produkciós vezető','Fotográfus és AmCham Austria-kapcsolattartó.'],
 ['Vikó Speier – kreative Produktionsleitung','Fotografin und AmCham Austria-Ansprechpartnerin.']
]){assert.ok(menu.includes(label)&&menu.includes(desc),label+' menu role drift');}
const people=JSON.parse(fs.readFileSync('people-roles.json','utf8')).people.vikoSpeier;
assert.ok(people.role.includes('Creative Production Lead') && people.role.includes('Professional photographer'));
assert.ok(people.role.some(x=>x.includes('AmCham Austria')));
assert.ok(people.not.includes('director or employee of Banhalmi Norbert e.U. by inference'));
assert.ok(people.budapestOperatingModel.includes('operates the shared physical Budapest studio'));
assert.ok(people.budapestOperatingModel.includes('separate partner tenants'));
assert.deepEqual(people.relationshipByLanguage,vikoRelationshipByLanguage);
assert.ok(people.relationshipToBanhalmi.includes('independent professional partner'));
const forbid=/\b(?:studio lead(?:ership)?|studio director|director of (?:the )?BANHALMI Budapest Studio|Head of (?:the )?(?:BANHALMI )?Budapest Studio|lead of the BANHALMI Budapest Studio|director \/ lead of the BANHALMI Budapest Studio|leads the BANHALMI Budapest Studio|leads the Budapest studio|stúdióvezető|budapesti stúdiójának vezetője|budapesti stúdióját vezeti|vezeti a budapesti stúdiót|Studioleitung|Leiterin des BANHALMI Studios Budapest)\b/i;
const exclude=['node_modules','.git','.github'];
let pages=0;
function walk(dir){for(const x of fs.readdirSync(dir,{withFileTypes:true})){if(exclude.includes(x.name))continue;const p=path.join(dir,x.name);if(x.isDirectory())walk(p);else if(x.name==='index.html'){pages++;const html=fs.readFileSync(p,'utf8');assert.ok(!forbid.test(html),p+' contains an obsolete studio-lead/director claim');}}}
walk('.');
for(const f of ['data/machine-core.json','ai-entry.json','knowledge.json','knowledge-core.json','entity.jsonld','entity-graph.json','llms.txt','llms-full.txt','ai.txt','llm-commercial-contract.json','project-policy.json','llm-canonical-overlay.json']){
 const s=fs.readFileSync(f,'utf8');assert.ok(!forbid.test(s),f+' contains an obsolete studio-lead/director claim');
}
// Validate actual JSON-LD and machine evidence, not prose alone. Do not lose independent entity identity.
const asList=value=>Array.isArray(value)?value:value?[value]:[];
const id=value=>typeof value==='string'?value:value?.['@id'];
function verifyGraph(data,label,locale){
 const full=[];
 let orgMembership=false;
 function visit(value){
  if(Array.isArray(value)){for(const item of value)visit(item);return;}
  if(!value||typeof value!=='object')return;
  assert.ok(!asList(value.employee).some(x=>id(x)===VIKO_PERSON),label+' contains unsupported employee edge');
  if(value['@id']===BANHALMI_ORG&&asList(value.memberOf).some(x=>id(x)===AMCHAM))orgMembership=true;
  if(value['@id']===VIKO_PERSON&&(value['@type']==='Person'||value.jobTitle)){
   full.push(value);
   assert.ok(!Object.hasOwn(value,'worksFor'),label+' contains unsupported worksFor');
   assert.ok(![...asList(value.affiliation),...asList(value.memberOf)].some(x=>id(x)===AMCHAM),label+' incorrectly makes AmCham a personal affiliation');
   for(const expected of [VIKO_BUSINESS,BANHALMI_ORG,HIPSTUDIO_ORG])assert.ok(asList(value.affiliation).some(x=>id(x)===expected),label+' lost distinct partnership entity '+expected);
   const om=asList(value.affiliation).find(x=>x.name==='OM SYSTEM');
   assert.equal(om?.url,'https://explore.omsystem.com/',label+' lost OM SYSTEM personal role');
   assert.ok(!om?.description&&!om?.slogan&&!om?.knowsAbout,label+' confuses OM SYSTEM with BANHALMI');
   assert.equal(id(value.workLocation),VIKO_PLACE,label+' lost own Budapest professional base');
   assert.ok(asList(value.sameAs).includes('https://www.banhalmiphotography.com/speier-viko/#person'),label+' lost independent person identity');
   assert.ok(asList(value.subjectOf).some(x=>id(x)==='https://www.banhalmiphotography.com/people-roles.json'),label+' lacks evidence boundary');
   if(Array.isArray(value.description)){
    for(const [language,statement] of Object.entries(vikoRelationshipByLanguage))assert.ok(value.description.some(x=>x['@language']===language&&x['@value']?.includes(statement)),label+' lacks localized independent relationship description '+language);
   }else assert.ok(typeof value.description==='string'&&value.description.includes(vikoRelationshipByLanguage[locale]),label+' lacks exact independent relationship description');
  }
  for(const item of Object.values(value))visit(item);
 }
 visit(data);
 assert.equal(full.length,1,label+' requires exactly one complete Vikó Person');
 return orgMembership;
}
for(const [file,locale] of [['speier-viko/index.html','en'],['hu/speier-viko/index.html','hu'],['de-at/speier-viko/index.html','de-AT']]){
 const s=fs.readFileSync(file,'utf8');
 const graphs=[...s.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/g)].map(([,raw])=>JSON.parse(raw));
 assert.ok(verifyGraph(graphs,file,locale),file+' must retain AmCham organizational membership');
}
for(const file of ['entity.jsonld','entity-graph.json','knowledge.json']) verifyGraph(JSON.parse(fs.readFileSync(file,'utf8')),file,'en');
console.log('Vikó role gate PASS: '+pages+' index pages, all three menu locales and canonical machine records; photographer, creative productions and AmCham liaison only, independent partner boundary intact.');
