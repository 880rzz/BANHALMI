
import fs from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {referenceRecordAnchor} from '../tools/reference-entry-identity.mjs';
import {referenceElement} from '../tools/reference-entry-schema.mjs';
import {referenceLinkKey} from '../tools/reference-link-identity.mjs';

const base='https://www.banhalmiphotography.com';
const paths=['/event-references/','/de-at/eventreferenzen/','/hu/rendezvenyreferenciak/'];
const locale=['en','de-AT','hu-HU'];
const json=JSON.parse(fs.readFileSync('public-reference-catalog.json','utf8'));
const getId=url=>new URL(url).hash.slice(1);
test('guest gala is only a personal header note; the Belvedere working reference keeps verified people',()=>{
 const guest='reference-entry-29a64634706cb382bdde';
 const raw=JSON.stringify(json);
 assert.ok(!raw.includes(guest)&&!raw.includes('7539208761354256385')&&!raw.includes('amcham-jahresausklang-vereinte'));
 for(const path of paths){
  const html=fs.readFileSync(path.slice(1)+'index.html','utf8');
  assert.equal(html.split('id="'+guest+'"').length,2,'one compatible fragment');
  assert.match(html,new RegExp('<section[^>]*event-reference-site-hero[^>]*>[\\s\\S]*?<aside[^>]*id="'+guest+'"[^>]*aria-labelledby="reference-year-end-title"'));
  for(const entry of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g))assert.ok(!entry[1].includes(guest));
  const guestNote=html.match(/<aside[^>]*id="reference-entry-29a64634706cb382bdde"[^>]*>[\s\S]*?<\/aside>/)?.[0];
  assert.ok(guestNote);
  assert.match(guestNote, /<a class="reference-year-end-link" href="https:\/\/www\.linkedin\.com\/posts\/vikospeier_[^"]*7539208761354256385-iJFY\/" target="_blank" rel="noopener noreferrer">/);
  assert.equal(guestNote.split('amcham-christmas-gala-2026.webp').length,2);
  assert.doesNotMatch(html.replace(guestNote,''),/7539208761354256385|amcham-jahresausklang-vereinte|id="latest-reference-title"/);
  const card=html.match(/<article[^>]*id="reference-entry-9eaf46acf580d49a33db"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(card);
  assert.match(card,/<time datetime="2026-11-27">[\s\S]*?<time datetime="2026-11-30">/);
  assert.match(card,/data-reference-slot="summary"[\s\S]*?<strong><a data-reference-person[^>]*karlvonhabsburg\.at[\s\S]*?<strong><a data-reference-person[^>]*rolunk\.at/);
  assert.equal(card.split('becsiszelet.at/de/post/advent-belvedere-wien-2026-eroeffnung').length,2);
  assert.match(html,/id="published-amcham-empowerus-launch"/);
 }
});

const same=content=>[...content.matchAll(/<article\b[^>]*\bdata-reference-card="([^"]*)"([^>]*)>/g)]
 .filter(m=>m[1]!=='wiki-index'&&!m[2].includes('data-reference-appearance'))
 .map(m=>m[2].match(/(?:^|\s)id="([^"]+)"/)?.[1]);
function inspect(path,i){
 const html=fs.readFileSync(path.slice(1)+'index.html','utf8'),canonical=base+path;
 const graph=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(m=>{
  const j=JSON.parse(m[1]);return j['@graph']||[j];
 });
 const find=id=>graph.find(x=>x['@id']===canonical+'#'+id);
 const yearIndex=find('public-reference-catalog');
 const graphIDs=new Set(graph.filter(x=>x['@id']).map(x=>x['@id']));
 assert.equal(graphIDs.size,graph.filter(x=>x['@id']).length,'no duplicate graph definition');
 const ids=same(html);
 assert.ok(ids.length>200);
 assert.ok(ids.every(Boolean));
 const allIDs=[...html.matchAll(/(?:\s)id="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(allIDs).size,allIDs.length);
 assert.equal(new Set(ids).size,ids.length);
 const pointer=x=>[x['@id'],x.numberOfItems,x.itemListElement.map(y=>[y.position,y.item['@id']])];
 assert.deepEqual(json.subjectOf[i].mainEntity.itemListElement.map(x=>pointer(x.item)),yearIndex.itemListElement.map(x=>pointer(find(getId(x.item['@id'])))));
 const expected=yearIndex.itemListElement.flatMap(({item})=>{
  const node=find(getId(item['@id']));
  assert.equal(node.inLanguage,locale[i]);
  assert.equal(node.numberOfItems,node.itemListElement.length);
  return node.itemListElement.map((x,k)=>{
   assert.equal(x.position,k+1);
   const id=getId(x.item['@id']);
   const detail=find(id);
   assert.ok(detail?.name);
   assert.equal(detail.inLanguage,locale[i]);
   if(detail['@type']==='WebPageElement'){
    assert.equal(detail.isPartOf['@id'],canonical+'#webpage');
    assert.doesNotMatch(JSON.stringify(detail),/"(?:author|creator|publisher|datePublished|startDate|endDate|copyrightHolder|location)"/);
    if(detail.image){
     assert.ok(detail.image.contentUrl.startsWith(base+'/assets/'));
     assert.ok(detail.image.height>0&&detail.image.width>0&&detail.image.name);
    }
   }
   return id;
  });
 });
 assert.deepEqual(expected,ids);
 return ids;
}
test('Every real timeline card has one stable public identity and one locale-specific graph record',()=>{
 const results=paths.map(inspect);
 assert.deepEqual(results[0],results[1]);
 assert.deepEqual(results[0],results[2]);
});
test('Stable anchor keys ignore tracking but do not collapse different sources',()=>{
 const source='https://x.com/organization/status/123';
 assert.equal(referenceRecordAnchor(referenceLinkKey(source)),referenceRecordAnchor(referenceLinkKey(source+'?utm_campaign=x')));
 assert.notEqual(referenceRecordAnchor(referenceLinkKey(source)),referenceRecordAnchor(referenceLinkKey(source+'4')));
});
test('Project fallback uses rendered role-safe locations, human copy, exact visual and visible citations only',()=>{
 const html='<li><article id="reference-entry-a" data-reference-card="event"><div data-reference-slot="media"><figure><img src="/assets/example.webp" alt="Matching &amp; real" width="300" height="200"></figure></div><div><h3 data-reference-slot="title">True <strong>name</strong></h3><div data-reference-slot="summary"><p>Visible story.</p></div><div data-reference-slot="details"><p>Visible longer note.</p></div></div><div data-reference-slot="sources"><a data-reference-source-name="Outlet" href="https://outlet.org/event">Outlet</a><a data-reference-source-name="CC" href="https://creativecommons.org/licenses/by-sa/4.0/" rel="license">License</a><a href="https://outlet.org/person" data-reference-person>Person</a></div></article></li>';
 const card=referenceElement(html,base+paths[0],locale[0],{referenceLinkKey});
 assert.equal(card.schema['@type'],'WebPageElement');
 assert.equal(card.name,'True name');
 assert.equal(card.schema.description,'Visible story. Visible longer note.');
 assert.equal(card.schema.image.name,'Matching & real');
 assert.deepEqual(card.schema.citation,['https://outlet.org/event']);
 assert.ok(!card.schema.publisher&&!card.schema.author&&!card.schema.startDate);
});


test('A verified upload is not an event or publication date',()=>{
 const uploads=json.itemListElement.map(x=>x.item).filter(x=>x.uploadDate);
 assert.ok(uploads.length>0);
 for(const source of uploads)assert.ok(!source.datePublished&&!source.temporalCoverage,source.url);
});

test('The 39 Flickr albums are first-party evidence and not new publications or photographic claims',()=>{
 const snapshot=JSON.parse(fs.readFileSync('data/flickr-public-collection-snapshot.json','utf8'));
 const records=JSON.parse(fs.readFileSync('data/flickr-public-album-references.json','utf8'));
 const selected=new Map(JSON.parse(fs.readFileSync('data/reference-owner-selected-covers.json','utf8')).map(x=>[x.url,x]));
 const ids=snapshot.albumIds.map(id=>'flickr-album:'+id).sort();
 for(const path of paths){
  const html=fs.readFileSync(path.slice(1)+'index.html','utf8'),canonical=base+path;
  const graph=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(m=>{
   const j=JSON.parse(m[1]);return j['@graph']||[j];
  });
  const firstParty=graph.flatMap(node=>(Array.isArray(node.citation)?node.citation:[]).filter(src=>src?.['@type']==='Collection').map(src=>({src,node})));
  assert.deepEqual(firstParty.map(({src})=>referenceLinkKey(src.url)).sort(),ids, path+' exact unique album evidence');
  for(const {src} of firstParty){
   assert.ok(src.name.includes('Flickr'));
   assert.ok(!src.publisher&&!src.author&&!src.datePublished&&!src.startDate);
  }
  for(const record of records){
   const evidence=firstParty.find(({src})=>referenceLinkKey(src.url)==='flickr-album:'+record.id);
   assert.ok(evidence,record.id);
   const id=evidence.node['@id'];
   const fixed=record.wikiPortrait?'wikipedia-'+record.wikiPortrait:record.attachProject?'project-'+record.attachProject:null;
   if(fixed&&id!==canonical+'#'+fixed){
    const row=html.indexOf('id="'+getId(id)+'"'), sub=html.indexOf('id="'+fixed+'"');
    assert.ok(row>0&&sub>row&&sub<html.indexOf('</details>',row), 'attached figure remains inside the containing project');
   }
   const custom=selected.get(evidence.src.url);
   if(custom){
    assert.equal(evidence.node.image.isBasedOn,custom.source);
    assert.equal(evidence.node.image.creditText,custom.credit);
    assert.equal(evidence.node.image.name,custom.alt[paths.indexOf(path)]);
    assert.ok(!evidence.node.image.dateCreated);
   }else if(record.sourceExcerpt){
    const {image}=evidence.node;
    assert.equal(id,canonical+'#flickr-public-'+record.id);
    assert.equal(image.name,record.sourceExcerpt.labels[paths.indexOf(path)]);
    assert.equal(image.dateCreated,record.sourceExcerpt.capturedOn,'screenshot date only');
    assert.equal(image.isBasedOn,evidence.src.url);
    assert.ok(!image.creditText&&!image.creator&&!image.copyrightHolder);
   }
   if(record.photo){
    const {image}=evidence.node;
    assert.equal(image.creditText,record.photo.credit);
    assert.equal(image.isBasedOn,'https://www.flickr.com/photos/vipach/'+record.photo.id+'/');
   }
  }
 }
});
