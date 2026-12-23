import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {addVisibleRelationships,buildPublicRelationships,checkVisibleRelationships,ownerCommissioningClaim,relationshipRoute} from '../tools/reference-public-relationships.mjs';

import {referenceElement} from '../tools/reference-entry-schema.mjs';
import {referenceLinkKey} from '../tools/reference-link-identity.mjs';

const read=path=>JSON.parse(readFileSync(path,'utf8'));
const base='https://www.banhalmiphotography.com';
const paths=['/event-references/','/de-at/eventreferenzen/','/hu/rendezvenyreferenciak/'];
const languages=['en','de-AT','hu-HU'];
const data=()=>read('data/reference-public-relationship-evidence.json');
const approvals=()=>read('data/reference-public-commissioning-approvals.json');
const build=(d,g=approvals())=>buildPublicRelationships(d,base,paths,languages,g);
const hits=(s,p)=>s.split(p).length-1;

test('Public relationship registry rejects unsupported clients, wrong types, duplicates, nonpublic URLs and hidden extra data',()=>{
 for(const bad of [
  d=>{d.cards[0].relations[0].role='commissioning-client';},
  d=>{d.entities['ken-walsh'].type='organization';},
  d=>{d.cards[0].relations.push(d.cards[0].relations[0]);},
  d=>{d.cards[0].relations[0].evidence[0].url='https://drive.google.com/private';},
  d=>{d.cards[0].relations[0].evidence[0].url+='?secret=scoped-token';},
  d=>{d.cards[0].relations[0].privateNote='unpublished communications';}
 ]){
  const d=data();bad(d);assert.throws(()=>build(d),/Invalid, duplicate or unproven|Invalid public relationship record/);
 }
});

test('Dated new roles use exact evidence without manufacturing a commission',()=>{
 for (const [id,date,dateKind] of [["flickr-public-72177720337623409","2026-12-17","event-date"],["reference-entry-5c23999b3e712bea6901","2026-11-27","event-date"],["reference-entry-b4352411ba8c91223040","2026-10-22","event-date"],["nemanja-lazendic-references","2026-11-04","publication-date"]]){
  const project=data().cards.find(card=>card.cardId===id);
  assert.ok(project.relations.every(relation=>relation.role!=='commissioning-client'));
  const html=readFileSync('event-references/index.html','utf8');
  const at=html.indexOf('id="'+id+'"');
  assert.ok(at>=0,id);
  const card=html.slice(at,html.indexOf('</article>',at));
  const eventDate=new Date(date+'T12:00:00Z');
  const rendered=new Intl.DateTimeFormat('en',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'}).format(eventDate);
  assert.ok(card.includes(date)||card.includes(rendered),id+' '+dateKind+' evidence');
 }
 for(const mutate of [(r)=>r.evidence[0].url+='?ref=unreviewed',(r)=>r.evidence[0].scope='secondary-reuse']){
  const d=data(); mutate(d.cards.at(-1).relations[0]);
  assert.throws(()=>build(d),/unproven public relationship/);
 }
});

test('Each relationship must have exact per-card visible evidence; every locale must include every reviewed card',()=>{
 const index=build(data()), card=index.document.references[0], opts={id:card.cardId,visibleSourceURLs:[]};
 const visited=new Set(), url=base+paths[0];
 assert.throws(()=>addVisibleRelationships('<article></article>',opts,index,'en',url,x=>x,visited,x=>x),/missing a visible evidence source/);
 assert.throws(()=>checkVisibleRelationships(index,visited,'en'),/Missing public relationship card/);
});

test('Generated relationship facts and discovery URLs agree with all three server-rendered locale pages',()=>{
 const index=build(data()), pub=read(relationshipRoute.slice(1));
 assert.equal(pub.references.length,data().cards.length);
 assert.deepEqual(pub,index.document);
 for(const [i,lang] of languages.entries()){
  const html=readFileSync(paths[i].slice(1)+'index.html','utf8');
  assert.match(html,/<link rel="alternate" href="\/public-reference-relationships\.json" type="application\/json"/);
  assert.equal(hits(html,'data-public-relationship-card="'),pub.references.length);
  // Editorial policy remains in the machine-readable register, not visitor-facing copy.
  assert.ok(pub.scope[lang]);
  assert.equal(hits(html,pub.scope[lang]),0);
  for(const entry of pub.references){
   assert.equal(entry.cardUrls[lang],base+paths[i]+'#'+entry.cardId);
   const id=html.indexOf('id="'+entry.cardId+'"');
   assert.ok(id>=0,entry.cardId);
   const card=html.slice(id,html.indexOf('</article>',id));
   assert.equal(hits(card,'data-public-relationship-card="'+entry.cardId+'"'),1);
   assert.equal(hits(card,'reference-source-disclosure'),1);
   assert.ok(card.indexOf('reference-source-disclosure')<card.indexOf('data-public-relationship-card='));
   assert.doesNotMatch(card.match(/<div class="reference-relationship-notes"[\s\S]*?<\/div>/)?.[0]||'',/<a\b/);
   for(const rel of entry.relations){
    assert.equal(hits(card,'data-public-relationship-edge="'+rel.id+'"'),1);
    assert.ok(card.includes(rel.roleLabel[lang]),rel.id);
    assert.ok(card.includes(rel.entity.name[lang]),rel.id);
    const canonical=base+paths[i];
    const hrefs=[...card.matchAll(/\bhref="([^"]+)"/g)].map(([,href])=>referenceLinkKey(href.replaceAll('&amp;','&'),canonical));
    for(const ev of rel.evidence){
     if(ev.scope==='owner-confirmed-portfolio-reference'){
      assert.equal(ev.url,entry.cardUrls.en,rel.id);
      assert.equal(rel.role,'commissioning-client',rel.id);
      assert.ok(card.includes(ownerCommissioningClaim(index,entry.cardId,lang,x=>x)),rel.id);
      assert.ok(card.indexOf('data-owner-commissioning-client=')<card.indexOf('reference-source-disclosure'),rel.id);
     }else assert.ok(hrefs.includes(referenceLinkKey(ev.url,canonical)),rel.id);
    }
   }
  }
 }
 for(const source of ['ai.txt','llms.txt','llms-full.txt'])
  assert.ok(readFileSync(source,'utf8').includes(base+relationshipRoute),source);
});

test('Commissioning edges require reviewed tuple, a separate first-party claim, visible disclosure and exact contextual links',()=>{
 const d=data(), cardId='bonafarm-executive-portraits', entityId='bonafarm-zrt';
 // Build a deliberately isolated owner-claim fixture independently of the live approved rows.
 d.cards=d.cards.filter(c=>!c.relations.some(r=>r.role==='commissioning-client'));
 const referenced=new Set(d.cards.flatMap(c=>c.relations.map(r=>r.entityId)));
 for(const id of Object.keys(d.entities))if(!referenced.has(id))delete d.entities[id];
 const publicContext='https://bonafarmcsoport.hu/tagvallalataink/bonafarm-zrt/';
 const canonical=base+paths[0], ownerClaim=canonical+'#'+cardId;
 d.entities[entityId]={type:'organization',name:'Bonafarm Zrt.'};
 d.cards.push({cardId,relations:[{role:'commissioning-client',entityId,evidence:[
  {url:ownerClaim,scope:'owner-confirmed-portfolio-reference'},
  {url:publicContext,scope:'public-context-only'}
 ]}]});
 const grants=[{cardId,entityId,contextUrls:[publicContext]}];
 assert.throws(()=>build(d,[]),/unproven public commissioning relationship/);
 assert.throws(()=>build(d,[{...grants[0],cardId:'different-project'}]),/unproven public commissioning relationship/);
 assert.throws(()=>build(d,[{...grants[0],entityId:'golin-ketchum-austria'}]),/unproven public commissioning relationship/);
 const last=x=>x.cards.at(-1).relations[0];
 for(const invalidSource of [
  {url:publicContext,scope:'public-context-only'},
  {url:'https://www.report.at/markt/amerikanische-handelskammer-start-von-talente-programm',scope:'independent-publication'},
  {url:'https://hu.wikipedia.org/wiki/Seidler_Andrea',scope:'secondary-reuse'}
 ]){
  const copy=JSON.parse(JSON.stringify(d));
  last(copy).evidence=[invalidSource];
  assert.throws(()=>build(copy,grants),/unproven public commissioning relationship/);
 }
 const index=build(d,grants), claim=ownerCommissioningClaim(index,cardId,'en',x=>x);
 assert.match(claim,/Bonafarm Zrt\. commissioned this portrait project/);
 const card=(paragraph,href=publicContext)=>'<article data-reference-card="illustrated" id="'+cardId+'"><h3 data-reference-slot="title">A portrait</h3>'+
  '<div data-reference-slot="summary">'+paragraph+'</div><div data-reference-slot="sources"><details class="reference-publication-links reference-source-disclosure">'+
  '<summary>Sources</summary><a data-reference-source-name="reference" href="'+href+'">Public context</a></details></div></article>';
 const apply=html=>{
  const parsed=referenceElement(html,canonical,'en',{referenceLinkKey,ignoreIds:new Set([cardId])});
  return addVisibleRelationships(html,parsed,index,'en',canonical,referenceLinkKey,new Set(),x=>x);
 };
 assert.throws(()=>apply(card('')),/claim must already be visible/);
 assert.throws(()=>apply(card('<div hidden>'+claim+'</div>')),/claim must already be visible/);
 assert.throws(()=>apply(card(claim,'https://www.report.at/markt/amerikanische-handelskammer-start-von-talente-programm')),/missing a visible evidence source/);
 assert.match(apply(card(claim)),/data-public-relationship-edge="bonafarm-executive-portraits:commissioning-client:bonafarm-zrt"/);
});
