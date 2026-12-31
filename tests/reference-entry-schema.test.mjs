import {sourceEvidenceNode} from './helpers/reference-archive-facts.mjs';

import fs from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {referenceRecordAnchor} from '../tools/reference-entry-identity.mjs';
import {referenceElement} from '../tools/reference-entry-schema.mjs';
import {referenceLinkKey} from '../tools/reference-link-identity.mjs';
import {buildPhotoAttribution} from '../tools/reference-image-attribution.mjs';

const base='https://www.banhalmiphotography.com';
const exactPhotoAuthors=buildPhotoAttribution(p=>JSON.parse(fs.readFileSync(p,'utf8')),base);
const paths=['/references/','/de-at/referenzen/','/hu/referenciak/'];
const locale=['en','de-AT','hu-HU'];
const json=JSON.parse(fs.readFileSync('public-reference-catalog.json','utf8'));
const getId=url=>new URL(url).hash.slice(1);
const reviewedCoverURLs=new Set([
 '/assets/img/events/gallery/vienna-stephansdom-1956-memorial-interior.webp',
 '/assets/img/events/gallery/vienna-indigo-denim-conversation.webp',
 '/assets/img/events/gallery/vienna-collegium-hungaricum-remembrance-audience.webp',
 '/assets/img/events/gallery/balaton-tekerj-a-sereggel-cyclists.webp',
 '/assets/img/events/gallery/vienna-hungarian-delegation-greeting.webp'
].map(path=>base+path));
const wikiRights=new Map(JSON.parse(fs.readFileSync('data/wiki-portrait-uses.json','utf8')).map(r=>[base+r.original.preview.path,r]));
const bookFacts=new Map(JSON.parse(fs.readFileSync('data/reference-book-bibliography.json','utf8')).map(b=>[b.anchor,b]));
const verifiedFacts=new Map(JSON.parse(fs.readFileSync('data/reference-verified-public-facts.json','utf8')).map(f=>[f.id,f]));
const commissionedPortraits=JSON.parse(fs.readFileSync('data/reference-commissioned-portraits.json','utf8'));
const commissionIds=new Set(commissionedPortraits.map(x=>x.id));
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
    const {about,subjectOf,image,...unqualified}=detail;
    if(image){
     const {creator,copyrightHolder,...imageFacts}=image;
     assert.doesNotMatch(JSON.stringify(imageFacts),/"(?:author|publisher|datePublished|startDate|endDate|location)"/);
     if(copyrightHolder)assert.ok(reviewedCoverURLs.has(image.contentUrl)||wikiRights.has(image.contentUrl), 'No generic image ownership assertions on unmapped reference cards');
     if(creator&&!reviewedCoverURLs.has(image.contentUrl)&&!wikiRights.has(image.contentUrl)){const exact=exactPhotoAuthors.get(image.contentUrl);assert.ok(exact, 'No generic creator assertions on unmapped reference photos');assert.equal(creator.name,exact.creator.name);assert.equal(copyrightHolder,undefined);}
     if(wikiRights.has(image.contentUrl)){const r=wikiRights.get(image.contentUrl);assert.equal(id,'wikipedia-'+r.id);assert.equal(image.license,r.photoLicense);assert.equal(image.creator.name,r.credits);assert.equal(image.copyrightHolder.name,r.credits);assert.equal(image.isBasedOn.url,r.source);assert.equal(image.acquireLicensePage,r.source);}
    }
    assert.doesNotMatch(JSON.stringify(unqualified),/"(?:author|creator|publisher|datePublished|startDate|endDate|copyrightHolder|location)"/);
    if(!verifiedFacts.has(id)&&!commissionIds.has(id)&&!bookFacts.has(id))assert.ok(!about&&!subjectOf,'fallback must not invent an event or publisher: '+id);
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
 const archive=new Map(JSON.parse(fs.readFileSync('data/reference-media.json','utf8')).filter(x=>x.archiveUploadDate).map(x=>[x.url,x]));
 for(const source of uploads){
  assert.ok(!source.datePublished,source.url);
  const known=archive.get(source.url);
  if(known&&source.temporalCoverage){assert.equal(source.uploadDate,known.archiveUploadDate);assert.equal(source.temporalCoverage,known.date);}
  else assert.ok(!source.temporalCoverage,source.url);
 }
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

test('Primary reference cards project only the same visibly linked people, not roles or event attendance',()=>{
 for(const path of paths){
  const html=fs.readFileSync(path.slice(1)+'index.html','utf8'), canonical=base+path;
  const graph=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(([,raw])=>{
   const node=JSON.parse(raw);
   return node['@graph']||[node];
  });
  const primary=new Set(same(html));
  let checked=0;
  for(const [,attributes,body] of html.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/g)){
   const id=attributes.match(/(?:^|\s)id="([^"]+)"/)?.[1];
   if(!primary.has(id))continue;
   const node=graph.find(x=>x['@id']===canonical+'#'+id);
   const fromMarkup=Array.from(new Map([...body.matchAll(/<a\b[^>]*\bdata-reference-person\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(([,href,inside])=>{
    const url=new URL(href.replaceAll('&amp;','&')).href;
    const name=inside.replace(/<span\b[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/span>/g,'').replace(/<[^>]+>/g,'').replaceAll('&amp;','&').replaceAll('&#39;',"'").replaceAll('&quot;','"').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/\s+/gu,' ').trim().normalize('NFC');
    return [JSON.stringify([name,url]),{'@type':'Person',name,subjectOf:{'@type':'WebPage',url}}];
   })).values());
   assert.deepEqual(node?.mentions||[],fromMarkup,id);
   checked+=fromMarkup.length;
  }
  assert.equal(checked,254+commissionedPortraits.length,path+' expected verified profile mentions');
 }
});

test('Mention parser ignores decorative text, hidden and unsafe person links and de-duplicates equivalent links',()=>{
 const card=referenceElement('<article data-reference-card="event" id="sample"><h3 data-reference-slot="title">Sample</h3><a data-reference-person href="https://example.test/interview?a=1&amp;b=2">Test&nbsp;Name<span aria-hidden="true">↗</span></a><a href="https://example.test/interview?a=1&amp;b=2" data-reference-person>Test Name</a><a data-reference-person href="https://name:password@example.test/">Do not include</a><div hidden><a data-reference-person href="https://outside.test/">Hide this</a></div><article data-reference-card="entry" id="child"><a data-reference-person href="https://outside.test/">Another card</a></article><a href="https://outside.test/">Unmarked</a></article>',base+paths[0],locale[0],{referenceLinkKey});
 assert.deepEqual(card.schema.mentions,[{'@type':'Person',name:'Test Name',subjectOf:{'@type':'WebPage',url:'https://example.test/interview?a=1&b=2'}}]);
});

test('Opt-in event facts and press references preserve visible evidence and separate dates and roles',()=>{
 assert.equal(verifiedFacts.size,23);
 for(const [i,path] of paths.entries()){
  const canonical=base+path,html=fs.readFileSync(path.slice(1)+'index.html','utf8');
  const graph=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(([,raw])=>{
   const node=JSON.parse(raw);
   return node['@graph']||[node];
  });
  for(const [id,fact] of verifiedFacts){
   const projected=graph.find(n=>n['@id']===canonical+'#'+id);
   const pageNode=sourceEvidenceNode(projected);
   assert.equal(projected.about['@type'],'CreativeWork');
   assert.equal(projected.about.temporalCoverage,fact.endDate?fact.eventDate+'/'+fact.endDate:fact.eventDate);
   assert.deepEqual(projected.about.contentLocation,pageNode.about.location);
   const attrs=html.match(new RegExp('<article\\b[^>]*\\bid="'+id+'"[^>]*>[\\s\\S]*?<\\/article>'))?.[0];
   assert.ok(attrs?.includes(fact.source),id+' checked source remains visible');
   if(fact.visibleIntro)assert.ok(attrs.includes(fact.venue)&&pageNode.description.includes(fact.venue));
   const event=pageNode.about;
   assert.deepEqual(event,{
    '@type':'Event','@id':canonical+'#'+id+'-event',name:fact.eventName[i],startDate:fact.eventDate,
    ...(fact.endDate?{endDate:fact.endDate}:{}),
    ...(fact.performers?{performer:fact.performers.map(p=>({'@type':p.type,name:p.name,url:p.url}))}:{}),
    location:{'@type':'Place',name:fact.venue,address:{'@type':'PostalAddress',addressLocality:fact.city[i],addressCountry:fact.country}},
    ...(fact.organizers?{organizer:fact.organizers.map(name=>({'@type':'Organization',name}))}:fact.organizer?{organizer:{'@type':'Organization',name:fact.organizer}}:{}),citation:fact.source
   });
   assert.equal(pageNode.organizer,undefined);
   assert.equal(pageNode.publisher,undefined);
   if(fact.press){
    assert.notEqual(fact.press.datePublished,fact.eventDate,id+' publication is a separate date');
    assert.deepEqual(pageNode.subjectOf,{
     '@type':'Article',url:fact.source,...(fact.press.title?{name:fact.press.title}:{}),
     datePublished:fact.press.datePublished,inLanguage:fact.press.inLanguage,publisher:{'@type':'Organization',name:fact.press.publisher},about:{'@id':event['@id']}
    });
   }else if(pageNode.subjectOf){
    const archived=JSON.parse(fs.readFileSync('data/reference-media.json','utf8')).find(x=>x.archiveUploadDate&&pageNode.subjectOf.some(v=>v.url===x.url));
    assert.ok(archived,id+' only reviewed archive films have video metadata');
    assert.equal(pageNode.subjectOf.length,1);assert.equal(pageNode.subjectOf[0].uploadDate,archived.archiveUploadDate);
   }else assert.equal(pageNode.subjectOf,undefined);
  }
 }
});

test('Reference covers use exact catalog rights or verified original Wikimedia rights only',()=>{
 const catalog=JSON.parse(fs.readFileSync('data/image-catalog.json','utf8'));
 const fields=['creator','copyrightHolder','creditText','copyrightNotice','license','acquireLicensePage'];
 for(const path of paths){
  const html=fs.readFileSync(path.slice(1)+'index.html','utf8'), canonical=base+path;
  const primary=new Set(same(html));
  const graph=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(([,raw])=>{
   const node=JSON.parse(raw);
   return node['@graph']||[node];
  });
  const primaryImages=graph.filter(n=>n['@id']?.startsWith(canonical+'#')&&primary.has(n['@id'].split('#')[1])&&n.image).map(n=>n.image);
  const mapped=primaryImages.filter(image=>reviewedCoverURLs.has(image.contentUrl));
  assert.deepEqual(new Set(mapped.map(x=>x.contentUrl)),reviewedCoverURLs);
  assert.equal(mapped.length,5);
  for(const image of mapped){
   const record=catalog.dataFeedElement.find(({item})=>item.contentUrl===image.contentUrl).item;
   for(const field of fields){
    assert.ok(record[field],image.contentUrl+' '+field);
    assert.deepEqual(image[field],record[field],image.contentUrl+' '+field);
   }
  }
  const wikimedia=primaryImages.filter(x=>wikiRights.has(x.contentUrl));
  assert.equal(wikimedia.length,6,'six standalone Wiki portraits; Magyar remains subordinate to his existing project');
  for(const image of wikimedia){const r=wikiRights.get(image.contentUrl);assert.equal(image.license,r.photoLicense);assert.equal(image.acquireLicensePage,r.source);assert.equal(image.creator.name,r.credits);assert.equal(image.copyrightHolder.name,r.credits);assert.equal(image.isBasedOn.contentUrl,r.original.url);}
  for(const image of primaryImages.filter(x=>x.acquireLicensePage&&!reviewedCoverURLs.has(x.contentUrl)&&!wikiRights.has(x.contentUrl))){assert.match(image.acquireLicensePage,/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);assert.ok(image.license.startsWith('https://creativecommons.org/licenses/'));assert.ok([image.isBasedOn].flat().includes(image.acquireLicensePage));}
 }
});

test('Executive commission retains one 2024 card, a 2025 follow-on, and a distinct non-licensed source screenshot',()=>{
 const p=commissionedPortraits.find(x=>x.id==='bonafarm-executive-portraits');
 assert.ok(p);
 const asset=fs.readFileSync(p.cover.path.slice(1));
 assert.equal(asset.toString('ascii',8,12),'WEBP');
 const candidates=json.itemListElement.map(x=>x.item).filter(x=>x['@id']?.endsWith('#'+p.id+'-project'));
 assert.equal(candidates.length,1);
 for(const [i,path] of paths.entries()){
  const canonical=base+path, html=fs.readFileSync(path.slice(1)+'index.html','utf8');
  const graph=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(([,raw])=>{
   const node=JSON.parse(raw);
   return node['@graph']||[node];
  });
  const locate=id=>graph.find(x=>x['@id']===canonical+'#'+id);
  const hits=[...html.matchAll(new RegExp('<article[^>]*id="'+p.id+'"[^>]*>[\\s\\S]*?<\\/article>','g'))];
  assert.equal(hits.length,1);
  const card=hits[0][0], node=locate(p.id);
  assert.match(card,/<time datetime="2024">(?:<strong>)?2024(?:<\/strong>)?<\/time>/);
  assert.ok(card.includes('2025')&&card.includes('Budapest')&&card.includes(p.subject.profile)&&card.includes(p.source));
  assert.equal((card.match(/<img\b/g)||[]).length,1);
  assert.ok(card.includes('data-reference-source-capture="company-profile"')&&card.includes(p.cover.labels[i]));
  assert.ok(locate('public-reference-2024').itemListElement.some(x=>x.item['@id']===node['@id']));
  assert.ok(!locate('public-reference-2025').itemListElement.some(x=>x.item['@id']===node['@id']));
  assert.equal(node.about['@type'],'CreativeWork');
  assert.equal(node.about.about.worksFor.name,'Bonafarm Zrt.');
  assert.equal(node.about.about.jobTitle,p.subject.roles[i]);
  assert.equal(node.about.locationCreated.address.addressLocality,'Budapest');
  assert.equal(node.about.temporalCoverage,'2024/2025');
  for(const image of [node.image,candidates[0].image]){
   assert.equal(image.isBasedOn,p.source);
   assert.equal(image.width,693);
   assert.equal(image.height,649);
   assert.ok(!image.creator&&!image.license&&!image.copyrightHolder&&!image.creditText&&!image.acquireLicensePage);
  }
  assert.ok(!node.publisher&&!node.subjectOf&&!node.about.publisher&&!node.about.startDate&&!node.about.datePublished);
 }
});

test('Signature 40 publication and headshot commission retain separate dates, entities and image provenance',()=>{
 const p=commissionedPortraits.find(x=>x.id==='hell-energy-executive-portraits-2024');
 assert.ok(p);
 const candidates=json.itemListElement.map(x=>x.item).filter(x=>x['@id']?.endsWith('#'+p.id+'-project'));
 assert.equal(candidates.length,1);
 for(const [i,path] of paths.entries()){
  const canonical=base+path, html=fs.readFileSync(path.slice(1)+'index.html','utf8');
  const graph=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(([,raw])=>{
   const node=JSON.parse(raw);
   return node['@graph']||[node];
  });
  const locate=id=>graph.find(x=>x['@id']===canonical+'#'+id);
  const hits=[...html.matchAll(new RegExp('<article[^>]*id="'+p.id+'"[^>]*>[\\s\\S]*?<\\/article>','g'))];
  assert.equal(hits.length,1);
  const card=hits[0][0], node=locate(p.id);
  assert.match(card,/<time datetime="2024-08-14">/);
  assert.match(card,/<strong><a data-reference-person[^>]*href="https:\/\/www\.linkedin\.com\/in\/bence-borszeki\/"/);
  assert.ok(card.includes('Signature FMCG')&&card.includes('19')&&card.includes(p.award.results)&&card.includes(p.source));
  assert.equal((card.match(/<img\b/g)||[]).length,1);
  assert.ok(card.includes('data-reference-source-capture="award-graphic"')&&card.includes(p.cover.labels[i]));
  assert.ok(locate('public-reference-2024').itemListElement.some(x=>x.item['@id']===node['@id']));
  assert.ok(!locate('public-reference-2025').itemListElement.some(x=>x.item['@id']===node['@id']));
  assert.equal(node.about['@type'],'CreativeWork');
  assert.equal(node.about.about.worksFor.name,'HELL ENERGY Magyarország Kft.');
  assert.equal(node.about.about.worksFor.url,undefined,'the publisher post is not the commissioning company URL');
  assert.equal(node.about.about.jobTitle,p.subject.roles[i]);
  assert.equal(node.about.locationCreated.address.addressLocality,'Budapest');
  assert.equal(node.about.temporalCoverage,'2024-08-14');
  assert.equal(node.about.citation[0]['@type'],'CreativeWork');assert.deepEqual(sourceEvidenceNode(node).about.citation[0],{'@type':'SocialMediaPosting',url:p.source,publisher:{'@type':'Organization',name:'Signature 40'}});
  for(const image of [node.image,candidates[0].image]){
   assert.equal(image.isBasedOn,p.source);
   assert.equal(image.width,749);
   assert.equal(image.height,748);
   assert.ok(!image.creator&&!image.license&&!image.copyrightHolder&&!image.creditText&&!image.acquireLicensePage);
  }
  assert.ok(!node.publisher&&!node.subjectOf&&!node.about.publisher&&!node.about.startDate&&!node.about.datePublished);
 }
});

test('Five books have one stable ISBN-bearing card, localized archive and evidence-specific contributor roles',()=>{
 for(const [i,path] of paths.entries()){
  const canonical=base+path,html=fs.readFileSync(path.slice(1)+'index.html','utf8');
  const graph=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(([,raw])=>{const n=JSON.parse(raw);return n['@graph']||[n];});
  for(const [id,b] of bookFacts){
   const node=graph.find(x=>x['@id']===canonical+'#'+id);
   assert.equal(node.about['@type'],'Book');
   assert.equal(node.about.isbn,b.isbn);
   assert.equal(node.about.datePublished,b.published);
   assert.equal(node.about.url,'https://www.banhalmi.art'+['','/de-at','/hu'][i]+b.art);
   assert.deepEqual((node.about.author||[]).map(x=>x.name),b.authors);
   assert.deepEqual(node.about.contributor.map(x=>x.name),[...b.photographers,...b.contributors]);
   assert.equal(graph.filter(x=>x.about?.isbn===b.isbn).length,1);
   const p=html.indexOf('id="'+id+'"');const card=html.slice(html.lastIndexOf('<article ',p),html.indexOf('</article>',p));
   assert.ok(card.includes(b.isbn)&&card.includes(node.about.url),id);
   assert.equal(node.about.license,undefined);
   if(b.cover){
    assert.equal(node.image.isBasedOn,b.cover.source);
    assert.equal(node.image.creditText,b.cover.credit);
    assert.equal(node.image.license,undefined);
    assert.equal(node.image.acquireLicensePage,undefined);
    assert.equal(node.image.copyrightHolder,undefined);
    assert.equal(node.image.width,556);
    assert.equal(node.image.height,792);
    assert.equal((card.match(/<img\b/g)||[]).length,1);
    assert.ok(card.includes('menopauza-szexi-publisher-front-cover.webp'));
    assert.equal(node.about.subjectOf.contentLocation.address.addressLocality,'Budapest');
    assert.equal(node.about.subjectOf.temporalCoverage,'2026-11-13');
    assert.equal(sourceEvidenceNode(node).about.subjectOf.startDate,'2026-11-13');
   }
   for(const source of b.externalSources||[]){
    const href=source.url.replaceAll('&','&amp;');
    assert.equal(card.split('href="'+href+'"').length-1,1,source.url);
    assert.ok(node.about.citation.some(x=>x.url===source.url&&x.name===source.labels[i]),source.url);
   }
  }
 }
});
