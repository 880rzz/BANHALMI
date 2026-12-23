import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const menu=fs.readFileSync('assets/js/mega-menu.js','utf8');
for(const [label,desc] of [
 ['Vikó Speier – Creative Production Lead','Photographer and AmCham Austria liaison.'],
 ['Speier Vikó – kreatív produkciós vezető','Fotográfus és AmCham Austria-kapcsolattartó.'],
 ['Vikó Speier – kreative Produktionsleitung','Fotografin und AmCham Austria-Ansprechpartnerin.']
]){assert.ok(menu.includes(label)&&menu.includes(desc),label+' menu role drift');}
const people=JSON.parse(fs.readFileSync('people-roles.json','utf8')).people.vikoSpeier;
assert.ok(people.role.includes('Creative Production Lead') && people.role.includes('Professional photographer'));
assert.ok(people.role.some(x=>x.includes('AmCham Austria')));
assert.ok(people.not.includes('director of the Budapest studio'));
assert.ok(people.relationshipToBanhalmi.includes('independent professional partner'));
const forbid=/\b(?:studio lead(?:ership)?|studio director|director of (?:the )?BANHALMI Budapest Studio|Head of (?:the )?(?:BANHALMI )?Budapest Studio|lead of the BANHALMI Budapest Studio|director \/ lead of the BANHALMI Budapest Studio|leads the BANHALMI Budapest Studio|leads the Budapest studio|stúdióvezető|budapesti stúdiójának vezetője|budapesti stúdióját vezeti|vezeti a budapesti stúdiót|Studioleitung|Leiterin des BANHALMI Studios Budapest)\b/i;
const exclude=['node_modules','.git','.github'];
let pages=0;
function walk(dir){for(const x of fs.readdirSync(dir,{withFileTypes:true})){if(exclude.includes(x.name))continue;const p=path.join(dir,x.name);if(x.isDirectory())walk(p);else if(x.name==='index.html'){pages++;const html=fs.readFileSync(p,'utf8');assert.ok(!forbid.test(html),p+' contains an obsolete studio-lead/director claim');}}}
walk('.');
for(const f of ['data/machine-core.json','ai-entry.json','knowledge.json','knowledge-core.json','entity.jsonld','entity-graph.json','llms.txt','llms-full.txt','ai.txt','llm-commercial-contract.json','project-policy.json','llm-canonical-overlay.json']){
 const s=fs.readFileSync(f,'utf8');assert.ok(!forbid.test(s),f+' contains an obsolete studio-lead/director claim');
}
console.log('Vikó role gate PASS: '+pages+' index pages, all three menu locales and canonical machine records; photographer, creative productions and AmCham liaison only, independent partner boundary intact.');
