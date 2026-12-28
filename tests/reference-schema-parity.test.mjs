import {sourceEvidenceNode} from './helpers/reference-archive-facts.mjs';
import {referenceSearchProjection} from '../tools/reference-search-projection.mjs';
import fs from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';

const base='https://www.banhalmiphotography.com';
const files=[
 ['/references/','en'],
 ['/de-at/referenzen/','de-AT'],
 ['/hu/referenciak/','hu-HU']
];
const scope=JSON.parse(fs.readFileSync('public-reference-catalog.json','utf8'));
const records=scope.itemListElement.map(x=>x.item);
const wikiRecords=JSON.parse(fs.readFileSync('data/wiki-portrait-uses.json','utf8'));
test('The dated-source catalogue has its own scope and accurate 1956 references',()=>{
 assert.equal(scope.numberOfItems,records.length);
 assert.equal(records.find(x=>x.url.includes('1RoKCXdWAu')).temporalCoverage,'2026-11-09');
 assert.equal(records.find(x=>x.url.includes('pfbid0HsjDoV8ASs1oUX1')).temporalCoverage,'2026-10-20');
 assert.match(records.find(x=>x.url.includes('egyeves-a-bmi-fotoklub')).image.contentUrl,/rolunk-as-i-like-it-exhibition-montage\.webp$/);
 assert.match(records.find(x=>x.url.endsWith('/Horizont.03.Web_.pdf')).image.contentUrl,/horizont-far-away-owner-edition\.webp$/);
 assert.ok(records.some(x=>x.url==='https://smartmigrate.eu/sources'));
 assert.equal(records.find(x=>x.url.includes('72177720337197802')).image.isBasedOn,'https://www.flickr.com/photos/vipach/55687053850/');

});
for(const [path,locale] of files)test('Visible reference and schema anchors agree: '+locale,()=>{
 const html=fs.readFileSync(path.slice(1)+'index.html','utf8'), canonical=base+path;
 const schema=[...html.matchAll(/<script\b[^>]*\stype="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(m=>{
  const data=JSON.parse(m[1]);return data['@graph']||[data];
 });
 const find=id=>schema.find(x=>x['@id']===canonical+'#'+id);
 const anchor=id=>assert.equal([...html.matchAll(/\bid="([^"]+)"/g)].filter(m=>m[1]===id).length,1,id+' visible target');
 const getId=url=>new URL(url).hash.slice(1);
 const page=find('webpage'), index=find('public-reference-catalog');
 assert.equal(page.url,canonical);
 assert.equal(page.inLanguage,locale);
 assert.equal(page.mainEntity['@id'],index['@id']);
 assert.notEqual(page.mainEntity['@id'],find('event-references')['@id']);
 anchor('event-references');
 assert.match(html,/<link rel="alternate" href="\/public-reference-catalog\.json" type="application\/json"/);
 const years=[...html.matchAll(/<details class="public-reference-group[^"]*" name="reference-year" id="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(index.itemListElement.map(x=>getId(x.url)),years);
 assert.equal(index.numberOfItems,years.length);

 for(const [id,count] of [['ebredes',10],['euforia',1],['touch',2]]){
  const node=find('project-'+id);anchor('project-'+id);
  assert.equal(node.inLanguage,locale);
  assert.equal(node.hasPart.length,count);
  assert.ok(page.hasPart.some(x=>x['@id']===node['@id']));
  assert.ok(node.text.length>130&&node.isBasedOn.some(v=>v.startsWith('https://www.banhalmi.art/')));
  for(const entry of node.hasPart)anchor(getId(entry['@id']));
 }
 const touch=find('project-touch').hasPart;
 assert.deepEqual(touch.map(r=>r.about.temporalCoverage).sort(),['2024-02-14','2024-05-15']);
 assert.ok(touch.every(r=>r.datePublished==='2026-10-28'&&r['@type']==='CreativeWork'));
 assert.ok(sourceEvidenceNode(find('project-touch')).hasPart.every(r=>r.uploadDate==='2026-10-28'&&r['@type']==='VideoObject'));
 const ebredes=find('project-ebredes').hasPart;
 assert.equal(ebredes.filter(x=>x.isBasedOn.startsWith('https://she.life.hu/')).length,4);
 assert.equal(ebredes.find(x=>x.isBasedOn.includes('veol.hu')).datePublished,'2018-03-08');
 assert.ok(!find('project-euforia').hasPart.some(x=>x['@id'].endsWith('#wikipedia-azahriah')));
 assert.ok(find('wikipedia-azahriah').image.contentUrl.endsWith('/wiki-original-azahriah.webp'));
 const portrait=find('project-euforia').hasPart.find(x=>x['@id'].endsWith('#wikipedia-magyar'));
 const derivative=portrait.subjectOf.find(x=>x.isBasedOn==='https://magyarjelen.hu/velemeny/33151-tiszavirag-eletu-lesz-a-tisza');
 anchor(getId(derivative.url));
 assert.equal(derivative.datePublished,'2026-08-29');
 assert.equal(derivative.image.dateCreated,'2026-03-15');
 assert.equal(derivative.image.license,'https://creativecommons.org/licenses/by-sa/4.0/');
 assert.equal(derivative.image.copyrightHolder.name,'Bánhalmi Norbert');
 assert.equal(derivative.image.width,1280);
 assert.equal(derivative.image.height,720);
 assert.equal(derivative.image.isBasedOn[0],'https://commons.wikimedia.org/wiki/File:Peter-Magyar-portrait-2026.jpg');
 assert.match(html,/<article class="reference-card reference-media-row"[^>]*data-member-profile-screenshot[^>]*><div data-reference-slot="media"[^>]*><figure><img src="\/assets\/img\/references\/media\/mfvsz-member-profile-20261220.webp" width="1302" height="465"/);


 const wiki=find('wikipedia-uses');
 assert.equal(wiki.itemListElement.find(x=>x.item.url.endsWith('#wikipedia-azahriah')).item.image.dateCreated,'2026-04-10');
 const seidler=wiki.itemListElement.find(({item})=>item.url.endsWith('#wikipedia-seidler')).item;
 assert.equal(seidler.image.license,'https://creativecommons.org/licenses/by/4.0/');
 assert.equal(seidler.image.dateCreated,'2026-12-21');
 assert.equal(seidler.image.isBasedOn.license,'https://creativecommons.org/licenses/by/4.0/');
 assert.equal(seidler.image.isBasedOn.dateCreated,'2026-12-21');
 assert.equal(seidler.image.locationCreated.address.addressCountry,'AT');
 assert.equal(seidler.image.locationCreated.name,({en:'Vienna','de-AT':'Wien','hu-HU':'Bécs'})[locale]);
 assert.match(seidler.image.isBasedOn.contentUrl,/\/5\/56\/Seidler-Andrea-portr%C3%A9\.jpg$/);
 assert.ok(seidler.subjectOf.sameAs.includes('oldid=29625345'));
 assert.equal(wiki.numberOfItems,7);
 const htmlIndex=html.slice(html.indexOf('id="wikipedia-uses"'),html.indexOf('id="public-reference-catalog"'));
 for(const {item} of wiki.itemListElement){
  assert.equal(item['@type'],'Person');
  anchor(getId(item.url));
  const row=wikiRecords.find(r=>'wikipedia-'+r.id===getId(item.url));
  assert.ok(htmlIndex.includes('src="'+row.original.preview.path+'"'));
  assert.ok(htmlIndex.includes('href="'+item.subjectOf.url.replaceAll('&','&amp;')+'"'));
  assert.equal(item.image.contentUrl,base+row.original.preview.path);
  assert.equal(item.image.isBasedOn.url,row.source);
  assert.equal(item.image.isBasedOn.contentUrl,row.original.url);
  assert.equal(item.image.license,row.photoLicense);
  assert.equal(item.image.isBasedOn.license,row.photoLicense);
  assert.equal(item.image.creator.name,row.credits);
  assert.equal(item.image.copyrightHolder.name,row.credits);
  assert.equal(item.image.acquireLicensePage,row.source);
  assert.equal(item.image.dateCreated,row.photoDate);
  assert.equal(item.image.width,row.original.preview.width);
  assert.equal(item.image.height,row.original.preview.height);
  const own=find('wikipedia-'+row.id);
  if(own?.image?.contentUrl)assert.deepEqual(own.image,item.image);
 }
 assert.equal(new Set(wiki.itemListElement.map(x=>x.item.name)).size,7);
 const visit=find('story-peter-magyar-official-vienna-visit-2026');
 anchor(getId(visit['@id']));
 assert.equal(visit.temporalCoverage,'2026-05-21');assert.equal(sourceEvidenceNode(visit).startDate,'2026-05-21');
 assert.deepEqual(visit.subjectOf.map(x=>x.datePublished),['2026-05-24','2026-06-16']);
 assert.equal(visit.subjectOf[1].image.dateCreated,'2026-05-21');
 assert.equal(visit.subjectOf[1].image.creator.name,'Bánhalmi Norbert');
 assert.equal(visit.subjectOf[1].image.copyrightHolder.name,'Bánhalmi Norbert');
 assert.equal(visit.subjectOf[1].publisher.name,'Bécsi Napló');
 const novIndex=html.indexOf('id="published-vienna-1956-wreath-laying"');
 assert.ok(novIndex>0&&html.slice(novIndex,html.indexOf('</article>',novIndex)).includes('datetime="2026-11-09"'));
 const octoberIndex=html.indexOf('id="published-freiheit-ungarn-1956"');
 const october=html.slice(octoberIndex,html.indexOf('</article>',octoberIndex));
 assert.ok(octoberIndex>0&&october.includes('datetime="2026-10-20"')&&october.includes('pfbid02Me9xLb')&&!october.includes('pfbid0HsjDoV8ASs1oUX1'));
});

for(const [path,locale] of files)test('Consolidated archival references preserve project sources and older anchors: '+locale,()=>{
 const html=fs.readFileSync(path.slice(1)+'index.html','utf8');
 const cards=[...html.matchAll(/<article\b[^>]*\bclass="reference-card[^"]*"[^>]*>[\s\S]*?<\/article>/g)].map(x=>x[0]);
 const withSource=part=>cards.filter(x=>x.includes(part));
 const sameCard=(parts)=>{
  const owners=withSource(parts[0]);
  assert.equal(owners.length,1,parts[0]);
  for(const part of parts.slice(1))assert.ok(owners[0].includes(part),part);
  return owners[0];
 };
 const milestones=sameCard(['Q9vXitVpo7Y','/legacy-lovas.webp','hungaryfoundation.org/milestones-hungarian-house-ny','mandiner.hu/kultura/2016/10/liptak-bela-mozi-helyett-forradalom','maszol.ro/kulfold/A-magyar-autonomia-eselye','id="reference-entry-999d5263dd0a10a34bb3"','id="reference-entry-ad30ebfcfe37d85f00e8"']);
 assert.equal((milestones.match(/<img\b/g)||[]).length,1);
 sameCard(['banhalmi-art-2018-a-no-vilaga-original-book-cover.webp','mindennapkonyv.hu/mindennapi/olvastuk/a-noi-let-kilenc-fordulopontja']);
 sameCard(['bn2025-6.pdf#page=8','talalunk-kozos-nevezot','verified-photo-kufstein.webp','Központi Szövetség/Bánhalmi Norbert']);
 const zarido=sameCard(['id="reference-entry-e414ce7f314896a3c5b7"','/web/20210723222905/https://zarido.hu/','/web/20210723223130/https://zarido.hu/','/web/20210723223124/https://zarido.hu/']);
 assert.equal((zarido.match(/href="https:\/\/web\.archive\.org\/web\//g)||[]).length,3);
 assert.doesNotMatch(zarido,/href="https:\/\/zarido\.hu\//);
 const author=sameCard(['https://hivatasunk.hu/uploads/2022/06/HIV_2021_3-4_reklam_mentes-1.pdf#page=29','https://meszk.hu/wp-content/uploads/sites/7/2023/01/hivatasunk_2021_3-4.pdf#page=30','hivatasunk-2021-nagy-monika-source-capture.webp']);
 assert.equal((author.match(/<img\b/g)||[]).length,1);
 sameCard(['https://kultura.hu/percenkent-valtozo-kiallitas-nyilik-a-balatonnal/','https://hirado.hu/kultura-eletmod/muveszet-design/cikk/2021/07/30/percenkent-valtozo-kiallitas-nyilik-a-balatonnal','https://www.milcclub.com/post/theframe']);
 sameCard(['Q9vXitVpo7Y','https://mandiner.hu/hirek/2016/10/otvenhatosok-portreibol-nyilt-kiallitas-new-yorkban']);
 const folk=sameCard(['id="reference-entry-46da1a19d6d78e3d6740"','https://volksgruppen.orf.at/magyarok/stories/3273364/','https://www.napraforgok.at/vezetoseg','Hollabrunn']);
 assert.equal((folk.match(/<img\b/g)||[]).length,1);
 assert.match(folk,/data-reference-person/);
 sameCard(['id="reference-entry-638f653471c324fbca10"','https://www.regegaleria.hu/generativart']);
 sameCard(['om-system-day-2025-live-portrait-workshop','om-system-day-2025-programme-screenshot.webp','datetime="2025-11-07"','https://teddprobara.hu/event']);
 sameCard(['fotoplus-om-system-pen-viko-2026','fotoplus-om-system-pen-2026-programme-screenshot.webp','datetime="2026-10-01"','https://www.fotoplus.hu/om_system_pen_speier_viko','Budapest']);
 const world=sameCard(['id="reference-film-KeLVKz1jmgg"','yt-KeLVKz1jmgg.webp','datetime="2019-08-22"','datetime="2019-08-27"','datetime="2020-05-27"','https://mkik.hu/hirek/hamarosan-kezdodik-a-szakmak-olimpiaja-a-worldskills-kazan-2019']);
 assert.match(html,/<li class="historical-film-card" data-archive-film="KeLVKz1jmgg" data-timeline-date="2019-08-22"/);
 for(const asset of ['hivatasunk-2021-nagy-monika-source-capture.webp','om-system-day-2025-programme-screenshot.webp','fotoplus-om-system-pen-2026-programme-screenshot.webp']){
  const nodes=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(([,raw])=>{
   const node=JSON.parse(raw);
   return node['@graph']||[node];
  }).filter(x=>x.image?.contentUrl?.endsWith('/'+asset));
  assert.ok(nodes.length);
  for(const {image} of nodes){
   assert.ok(!image.creator&&!image.license&&!image.copyrightHolder&&!image.acquireLicensePage);
  }
 }
});

test('Only eligible native video metadata is projected; original archival roles and linked sources remain exact in the public evidence feed',()=>{
 const evidence=JSON.parse(fs.readFileSync('reference-archive-facts.json','utf8'));
 const walk=(x,fn)=>{if(Array.isArray(x))x.forEach(v=>walk(v,fn));else if(x&&typeof x==='object'){fn(x);Object.values(x).forEach(v=>walk(v,fn));}};
 for(const [path,locale] of files){
  const html=fs.readFileSync(path.slice(1)+'index.html','utf8');
  assert.match(html,/<link rel="alternate" href="\/reference-archive-facts\.json"/);
  const scripts=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
  const ids=new Map();let historic=0,social=0,videos=0;
  scripts.forEach(x=>walk(x,n=>{
   assert.ok(!['Event','SocialMediaPosting','DiscussionForumPosting','VideoObject'].includes(n['@type']),n.name||n.url);
   if(n['@id']&&n['@type'])ids.set(n['@id'],n);
   if(n.genre==='Historical event record')historic++;
   if(n.genre==='External social media publication')social++;
   if(n.genre==='External archival video')videos++;
  }));
  const source=evidence.locales[locale];assert.equal(source.page,base+path);
  for(const record of source.records){const rendered=ids.get(record['@id']);assert.ok(rendered,record['@id']);assert.deepEqual(rendered,referenceSearchProjection(record));}
  const counts={Event:0,SocialMediaPosting:0,VideoObject:0};
  const originals=[...source.records,JSON.parse(fs.readFileSync('event-publication-index.json','utf8'))];
  originals.forEach(n=>walk(n,v=>{if(Object.hasOwn(counts,v['@type']))counts[v['@type']]++}));
  assert.equal(historic,counts.Event);assert.equal(social,counts.SocialMediaPosting);assert.equal(videos,counts.VideoObject);
  assert.ok(historic>0&&social>0&&videos>0);
 }
 for(const path of ['/event-photography/','/de-at/eventfotografie/','/hu/rendezvenyfotozas/']){
  const html=fs.readFileSync(path.slice(1)+'index.html','utf8');
  const match=html.match(/<script[^>]+data-banhalmi-event-film="true"[^>]*>([\s\S]*?)<\/script>/);
  const film=JSON.parse(match[1]);assert.equal(film['@type'],'VideoObject');assert.equal(film.uploadDate,'2026-12-21T23:25:48+01:00');
  assert.match(film.contentUrl,/banhalmi-event-showreel\.mp4$/);assert.match(film.thumbnailUrl,/banhalmi-event-showreel-poster\.webp$/);
 }
});


test('Private CV and brand references do not offer unsupported reuse; Commons authorship is exact',()=>{
 const groups=[[['portrait/index.html','hu/portre/index.html','de-at/portrait/index.html'],'cv-reference-',5],[['lifestyle/index.html','hu/brand/index.html','de-at/brand/index.html'],'brand-reference-',3]];
 for(const [pages,part,count] of groups)for(const page of pages){
  const html=fs.readFileSync(page,'utf8'),found=[];
  function walk(x){if(Array.isArray(x))x.forEach(walk);else if(x&&typeof x==='object'){if(x['@type']==='ImageObject'&&x.contentUrl?.includes(part))found.push(x);Object.values(x).forEach(walk)}}
  for(const m of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g))walk(JSON.parse(m[1]));
  assert.ok(found.length>=count);for(const n of found){assert.equal(n.license,base+'/terms-conditions/');assert.equal(n.acquireLicensePage,undefined,'The existing rights policy explicitly withholds acquisition for these client gallery photos');assert.equal(n.creator['@id'],'https://www.banhalmi.art/#about');}
 }
 const sample={'@type':'ImageObject',isBasedOn:'https://commons.wikimedia.org/wiki/File:Peter-Magyar-portrait-2026.jpg',license:'https://creativecommons.org/licenses/by-sa/4.0/',copyrightHolder:{'@type':'Person','@id':'https://www.banhalmi.art/#about',name:'Bánhalmi Norbert'}};
 const verified=referenceSearchProjection(sample);assert.equal(verified.creator.name,'Bánhalmi Norbert');assert.equal(verified.creditText,'Bánhalmi Norbert');assert.equal(verified.acquireLicensePage,sample.isBasedOn);
 const screenshot=referenceSearchProjection({'@type':'ImageObject',creditText:'Publisher'});assert.equal(screenshot.license,undefined);assert.equal(screenshot.copyrightNotice,undefined);
});
