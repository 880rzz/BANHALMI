import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildPhotoAttribution,addExactPhotoAttribution} from '../tools/reference-image-attribution.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const base='https://www.banhalmiphotography.com';
const map=buildPhotoAttribution(read,base);
const at=path=>map.get(base+'/assets/img/events/reference-covers/'+path+'.webp');
test('Exact single named photo provenance, no mixed or third-party graphic inference',()=>{
 assert.equal(at('owner-selected-padel-budapest-2026').creator.name,'Halász-Kovács Kevin');
 assert.equal(at('viko-service-design-day-photo').creator.name,'Vikó Speier');
 assert.equal(at('rolunk-schneider-erzsebet').creator.name,'Bánhalmi Norbert');
 assert.equal(at('owner-selected-michael-lackner-empowerus-keynote-2026'),undefined);
 assert.equal(at('menopauza-szexi-publisher-front-cover'),undefined);
 assert.equal(at('legacy-gramofon-zadory'),undefined);
 assert.equal(at('owner-selected-vienna-family-network-team-2026'),undefined);
 for(const x of map.values())assert.deepEqual(Object.keys(x).sort(),['creator','creditText']);
});
test('Enrichment preserves existing credit, creator and rights; unknown source unchanged',()=>{
 const url=base+'/assets/img/events/reference-covers/owner-selected-padel-budapest-2026.webp';
 const node={'@type':'ImageObject',contentUrl:url,creditText:'Existing exact credit',license:'https://example.test/rights'};
 const x=addExactPhotoAttribution(node,map);
 assert.equal(x.creator.name,'Halász-Kovács Kevin');
 assert.equal(x.creditText,node.creditText);
 assert.equal(x.license,node.license);
 assert.equal(x.acquireLicensePage,undefined);
 assert.equal(x.copyrightHolder,undefined);
 const unknown={'@type':'ImageObject',contentUrl:'https://example.test/screenshot.webp',creditText:'Bánhalmi Norbert'};
 assert.deepEqual(addExactPhotoAttribution(unknown,map),unknown);
 const own={...node,creator:{'@type':'Person',name:'Existing exact author'}};
 assert.deepEqual(addExactPhotoAttribution(own,map),own);
});


test('Reviewed original replacement covers preserve exact source and photographer and never infer licence',()=>{
 const photos=read('data/reference-priority-covers.json').filter(x=>x.photoEvidence);
 assert.equal(photos.length,15);
 const catalog=read('public-reference-catalog.json').itemListElement.map(x=>x.item);
 for(const row of photos){
  const evidence=row.photoEvidence;
  assert.match(evidence.sourceSha256,/^[a-f0-9]{64}$/);
  assert.equal(evidence.credit,row.credit);assert.ok(row.width>=250&&row.height>=250);
  assert.ok(fs.statSync(row.path.slice(1)).size>5000);
  const c=catalog.find(x=>x.url===row.url);
  assert.equal(c.image.contentUrl,base+row.path);assert.equal(c.image.isBasedOn,row.photoSource);
  assert.equal(c.image.license,undefined);assert.equal(c.image.copyrightHolder,undefined);
  assert.equal(c.image.creditText,evidence.credit);
  assert.equal(c.image.creator?.name,evidence.author||undefined);
  for(const path of ['references/index.html','de-at/referenzen/index.html','hu/referenciak/index.html']){
   const html=fs.readFileSync(path,'utf8');const index=html.indexOf('src="'+row.path+'"');assert.ok(index>=0);
   const card=html.slice(html.lastIndexOf('<article',index),html.indexOf('</article>',index));
   assert.ok(card.includes(evidence.credit));assert.doesNotMatch(card,/data-source-text-excerpt/);
   assert.equal((card.match(/<img\b/g)||[]).length,1);
  }
 }
});
test('Selected exact publisher video frames identify their own video and never claim a still-photo author',()=>{
 const films=read('data/reference-historical-films.json').flatMap(x=>x.videos.map(v=>({id:v.id,image:v.thumb})));
 const media=read('data/reference-media.json').filter(v=>v.videoId).map(v=>({id:v.videoId,image:v.image}));
 const selected=[...films,...media].filter(r=>r.image.frameSelection);
 assert.equal(new Set(selected.map(r=>r.id)).size,42);
 for(const {id,image} of selected){
  assert.match(image.frameSourceSha256,/^[a-f0-9]{64}$/);
  assert.ok(['hq1.jpg','hq2.jpg','hq3.jpg'].some(n=>image.source==='https://i.ytimg.com/vi/'+id+'/'+n));
  assert.equal(image.credit,undefined);assert.equal(image.license,undefined);
  assert.ok(fs.statSync(image.path.slice(1)).size>1000);
 }
});


test('Verőcei Tükör capture is the original complete printed source page, not an unlicensed portrait attribution',()=>{
 const row=read('data/reference-priority-covers.json').find(x=>x.captureEvidence?.publisher==='Verőcei Tükör');
 assert.equal(row.captureEvidence.kind,'original-pdf-page');assert.equal(row.captureEvidence.publisher,'Verőcei Tükör');
 assert.equal(row.captureEvidence.photoAuthor,'unverified');assert.equal(row.captureEvidence.page,10);
 assert.equal(row.sourcePage,row.url+'#page=10');assert.ok(row.width>=900&&row.height>=1200);
 const catalog=read('public-reference-catalog.json').itemListElement.find(x=>x.item.url===row.url).item;
 assert.equal(catalog.image.isBasedOn,row.sourcePage);assert.equal(catalog.image.creator,undefined);assert.equal(catalog.image.license,undefined);
 for(const path of ['references/index.html','de-at/referenzen/index.html','hu/referenciak/index.html']){
  const html=fs.readFileSync(path,'utf8');const index=html.indexOf('src="'+row.path+'"');assert.ok(index>=0);
  const card=html.slice(html.lastIndexOf('<article',index),html.indexOf('</article>',index));
  assert.match(card,/data-reference-source-capture="original-pdf-page"/);assert.match(card,/Verőcei Tükör/);
  assert.doesNotMatch(card,/data-source-text-excerpt/);assert.equal((card.match(/<img\b/g)||[]).length,1);
 }
});

test('Reviewed complete source captures retain original publisher and exact source without invented authorship',()=>{
 const rows=read('data/reference-priority-covers.json').filter(x=>x.captureEvidence);
 assert.equal(rows.length,27);
 const catalog=read('public-reference-catalog.json').itemListElement.map(x=>x.item);
 for(const row of rows){
  const c=catalog.find(x=>x.url===row.url);
  assert.ok(c);assert.equal(c.image.contentUrl,base+row.path);
  assert.equal(c.image.isBasedOn,row.captureEvidence.frameSource||row.sourcePage||row.url);
  assert.equal(c.image.creator,undefined);assert.equal(c.image.license,undefined);
  assert.equal(c.image.copyrightHolder,undefined);
  assert.match(row.captureEvidence.sourceSha256,/^[a-f0-9]{64}$/);
  assert.ok(row.captureEvidence.kind==='original-video-frame'?row.width>=480&&row.height>=360:row.width>=900&&row.height>=650);
  for(const path of ['references/index.html','de-at/referenzen/index.html','hu/referenciak/index.html']){
   const html=fs.readFileSync(path,'utf8');const index=html.indexOf('src="'+row.path+'"');assert.ok(index>=0);
   const card=html.slice(html.lastIndexOf('<article',index),html.indexOf('</article>',index));
   assert.ok(card.includes('data-reference-source-capture="'+row.captureEvidence.kind+'"'));
   assert.ok(card.replace(/\u00a0/g," ").includes(row.captureEvidence.publisher));if(row.captureEvidence.photoCredit)assert.ok(card.replace(/\u00a0/g," ").includes(row.captureEvidence.photoCredit));
   assert.doesNotMatch(card,/data-source-text-excerpt/);assert.equal((card.match(/<img\b/g)||[]).length,1);
  }
 }
});

test('2025 Fotósviadal full organiser source capture does not infer a photographer or claim jury portrait',()=>{
 const row=read('data/reference-archive-transfer.json').cases.find(x=>x.url==='https://bevasarloutca.hu/cikkek/ix-fotosviadal-2025');
 const m=row.sourceCapture;assert.equal(m.kind,'original-desktop-view');assert.equal(m.photoAuthor,'unverified');
 assert.equal(m.source,'https://fenykepeszkor.hu/cikkek/ez-tortent-tavasszal/');assert.equal(m.publisher,'Pannon Fényképészkör');
 const item=read('public-reference-catalog.json').itemListElement.find(x=>x.item.url===row.url).item;
 assert.equal(item.image.isBasedOn,m.source);assert.equal(item.image.creator,undefined);assert.equal(item.image.license,undefined);
 for(const path of ['references/index.html','de-at/referenzen/index.html','hu/referenciak/index.html']){
  const html=fs.readFileSync(path,'utf8'), index=html.indexOf('src="'+m.path+'"');assert.ok(index>=0);
  const card=html.slice(html.lastIndexOf('<article',index),html.indexOf('</article>',index));assert.match(card,/data-reference-source-capture="original-desktop-view"/);assert.match(card,/Pannon Fényképészkör/);assert.doesNotMatch(card,/data-source-text-excerpt/);
 }
});

test('New complete documentary source capture preserves evidence and does not infer a licence',()=>{
 const row=read('data/reference-archive-transfer.json').cases.find(x=>x.url==="https://volksgruppen.orf.at/magyarok/stories/3354195/");
 const m=row.sourceCapture;assert.equal(m.kind,'original-desktop-view');assert.equal(m.photoAuthor,'unverified');
 const item=read('public-reference-catalog.json').itemListElement.find(x=>x.item.url===row.url).item;
 assert.equal(item.image.isBasedOn,m.source);assert.equal(item.image.creator,undefined);assert.equal(item.image.license,undefined);
});
