import {sourceEvidenceNode} from './helpers/reference-archive-facts.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from "node:fs";
import {renderReferenceCard,referenceSlotOrder,referenceSourceLabel,referencePublicationLine} from '../tools/reference-card-content.mjs';
import {uniqueReferenceLinks} from '../tools/reference-link-identity.mjs';
test('Shared reference card has one cover, visible story/credit, and a single source disclosure',()=>{
 const full=renderReferenceCard({title:'One project',media:['<figure><img alt="Exact photo"><figcaption>Photo by Author <a href="https://example.com/image">Exact file</a> <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="license">License</a></figcaption></figure>','<figure id="second-photo"><img src="/assets/archive.webp" alt="Secondary photo"><figcaption>Separate photo credit</figcaption></figure>'],
  publication:'<p>Publication: Example</p>',meta:'<p>Organisation <time datetime="2026-12-20">20 December</time></p>',summary:'<p>Verified summary</p>',details:'<details><summary>More</summary><p>Verified context</p></details>',primary:['<a href="https://example.com/report">Original report</a>']});
 assert.deepEqual([...full.matchAll(/data-reference-slot="([^"]+)"/g)].map(x=>x[1]),referenceSlotOrder);
 assert.match(full,/<div class="reference-image-credit">Photo by Author Exact file <a .*rel="license">License<\/a><\/div>/);
 assert.doesNotMatch(full,/<figcaption\b/);
 assert.equal([...full.matchAll(/<img\b/g)].length,1);
 assert.equal([...full.matchAll(/<details\b/g)].length,1);
 assert.equal([...full.matchAll(/<summary\b/g)].length,1);
 assert.match(full,/data-reference-slot="sources".*href="https:\/\/example.com\/image"[^>]*data-reference-source-name>Exact file <span class="reference-source-name">\(example\.com\)/);
 assert.match(full,/id="second-photo".*Separate photo credit.*href="\/assets\/archive.webp"/);
 assert.doesNotMatch(full,/undefined|data-repeat-reference/);
 const bare=renderReferenceCard({title:'Archival project',primary:['<a href="https://example.com">Source</a>']});
 assert.deepEqual([...bare.matchAll(/data-reference-slot="([^"]+)"/g)].map(x=>x[1]),['title','sources']);
});
test('Hungarian dates, names and the source count preserve meaningful wrapping; alternate media is preserved by link',()=>{
 let narrative='';
 const appearance=renderReferenceCard({title:'Magyar Péter',label:referenceSourceLabel[2],subordinate:true,
  summary:'<p>Megjelent 2026. március 15. után.</p>',media:'<figure id="alternate"><img src="/archive.webp" alt="Exact photo"><figcaption>Photo credit</figcaption></figure>',
  primary:['<a href="https://youtube.com/watch?v=abcdefghijk">Videó</a>'],onNarrative:(_,text)=>{narrative=text}});
 assert.match(narrative,/2026\.\u00a0március\u00a015\./); assert.match(appearance,/Magyar\u00a0Péter/);
 assert.match(appearance,/<figure data-reference-appearance-visual id="alternate"><img src="\/archive.webp" alt="Exact photo">/);
 assert.doesNotMatch(appearance,/<(?:details|summary)\b/);
 assert.match(appearance,/id="alternate".*src="\/archive.webp"/);
 const group=renderReferenceCard({title:'Projekt',label:referenceSourceLabel[2],count:2,sources:appearance});
 assert.match(group,/források\u00a0<span class="reference-source-count">\(2\)<\/span>/);
 assert.equal([...group.matchAll(/<details\b/g)].length,1);assert.equal([...group.matchAll(/<img\b/g)].length,1);
});
test('Scope verified people and keep one clickable canonical URL even when source chips add spans',()=>{
 const card=renderReferenceCard({title:'Known scope',attributes:'id="published-amcham-empowerus-launch"',
  summary:'<p><strong>Kami Witmer</strong> · Marco Porak · Marco Porak · Unknown Person</p>',
  primary:['<a href="https://at.usembassy.gov/deputy-chief-of-mission-kami-witmer/">Profile copy</a>']});
 const final=uniqueReferenceLinks(card);
 assert.match(final,/<a data-reference-person[^>]*>Kami\u00a0Witmer&#8239;<svg .*?<\/svg><\/a>/);
 assert.match(final,/<strong><a data-reference-person[^>]*>Marco\u00a0Porak&#8239;<svg .*?<\/svg><\/a><\/strong> ·\s<strong>Marco\u00a0Porak<\/strong>/);
 assert.equal([...final.matchAll(/<svg class="reference-person-arrow" aria-hidden="true" focusable="false"/g)].length,2);
 assert.doesNotMatch(final,/<strong><strong>/);
 assert.equal([...final.matchAll(/href="https:\/\/at.usembassy.gov\/deputy-chief-of-mission-kami-witmer\/"/g)].length,1);
 assert.doesNotMatch(final,/data-repeat-reference|<\/span><\/div><\/details>/);
 assert.match(final,/Unknown Person/);
 assert.doesNotMatch(renderReferenceCard({title:'Wrong scope',summary:'<p>Kami Witmer</p>'}),/data-reference-person/);
});

test('A name-only reference heading can carry the verified profile when the story has no such link',()=>{
 const card=renderReferenceCard({title:'Kami Witmer · Interview',attributes:'id="published-amcham-empowerus-launch"',linkTitlePeople:true});
 assert.match(card,/<h3[^>]*><strong><a data-reference-person[^>]*>Kami Witmer&#8239;<svg .*?<\/svg><\/a><\/strong>/);
});

test('Emphasis identifies the main date, publisher and evidence link without bolding surrounding copy',()=>{
 const full=renderReferenceCard({title:'One project',meta:'<p>Published: <time datetime="2026-12-20">20 December</time> · Recorded: <time datetime="2026-11-18">18 November</time></p>',summary:'<p>Plain archived context.</p>',publication:referencePublicationLine('Publisher News','https://example.com/report',0),
  primary:['<a href="https://example.com/report">Original publication</a>','<a href="https://example.com/album">Related album</a>']});
 assert.match(full,/<time datetime="2026-12-20"><strong>20\u00a0December<\/strong><\/time>/);
 assert.match(full,/<time datetime="2026-11-18">18\u00a0November<\/time>/);
 assert.match(full,/Publication: <strong>Publisher News<\/strong> ·\u00a0example\.com/);
 assert.match(full,/<a data-reference-primary href="https:\/\/example\.com\/report" data-reference-source-name><strong>Original publication<\/strong> /);
 assert.match(full,/<a href="https:\/\/example\.com\/album" data-reference-source-name>Related album /);
 assert.match(full,/<p>Plain archived context\.<\/p>/);
});

test('Each edition links the verified people whose names are already in the project descriptions',()=>{
 const locales=['references','hu/referenciak','de-at/referenzen'];
 const checks={
  'reference-entry-d9e8fb6c570c0ac63201':'https://geschichte.univie.ac.at/en/persons/andrea-seidler',
  'reference-entry-8b43d3efa9096a1a7fd5':'https://hu.linkedin.com/in/vikospeier',
  'reference-entry-5b60df86113adc871eb1':'https://hu.linkedin.com/in/vikospeier',
  'reference-entry-76b2eb2ac781761e5b11':'https://mfvsz.com/hu/tagsag/uj-tagok/825',
  'reference-entry-e414ce7f314896a3c5b7':'https://mfvsz.com/hu/tagsag/uj-tagok/825',
 };
 for (const locale of locales) {
  const page=readFileSync(new URL('../'+locale+'/index.html',import.meta.url),'utf8');
  for (const [id,url] of Object.entries(checks)) {
   const start=page.indexOf('id="'+id+'"');
   assert.notEqual(start,-1,locale+': '+id);
   const card=page.slice(start,page.indexOf('</article>',start));
   const summary=card.match(/data-reference-slot="summary"[^>]*>(.*?)<\/div>/)?.[1];
   assert.ok(summary,locale+': '+id+' missing synopsis');
   const links=[...summary.matchAll(/<strong><a data-reference-person [^>]*href="([^"]*)"[^>]*>[^<]+<svg class="reference-person-arrow"/g)];
   assert.deepEqual(links.map(([,profile])=>profile),[url],locale+': '+id);
  }
 }
});

test('The two Vienna Hungarian School charity portrait campaigns remain distinct and source-backed in all three languages',()=>{
 const groups=[['reference-entry-2b5b7bdbd77ad46a3255','https://volksgruppen.orf.at/magyarok/stories/3295966/','https://www.magyariskola.at/tamogatoink','2025-03-06',/90/,/200/,/(?:3[,. ]?500)/],['reference-entry-65e1a7989bb231a5f299','https://rolunk.at/magazin/sokan-mondjak-hogy-a-magyarok-nem-osszetartoak-szeretnem-bebizonyitani-hogy-ez-nem-igy-van/','https://www.magyariskola.at/zongora-projekt','2025-10-27',/24/,/14/,/2025/]];
 const catalog=JSON.parse(readFileSync(new URL('../public-reference-catalog.json',import.meta.url),'utf8'));
 assert.equal(catalog.numberOfItems,287);
 for(const [id,primary,school,date,...facts] of groups){
  const rows=catalog.itemListElement.filter(x=>x.item.url===primary);assert.equal(rows.length,1);assert.equal(rows[0].item.datePublished,date);assert.ok(rows[0].item.citation.includes(school));
  for(const locale of ['references','hu/referenciak','de-at/referenzen']){
   const src=readFileSync(new URL('../'+locale+'/index.html',import.meta.url),'utf8');const cards=[...src.matchAll(new RegExp('<article[^>]+id="'+id+'"[\\s\\S]*?</article>','g'))];assert.equal(cards.length,1);const card=cards[0][0];
   assert.equal([...card.matchAll(/<img\b/g)].length,1);
   const climate=id==='reference-entry-2b5b7bdbd77ad46a3255';
   if(climate){assert.ok(card.includes('verified-photo-bmi.webp')&&card.includes('https://rolunk.at/wp-content/uploads/2025/10/klimaBMi.jpg'));assert.doesNotMatch(card,/data-source-text-excerpt/);assert.match(card,/Bánhalmi Norbert/);}
   else{assert.match(card,/verified-photo-rolunk-bmi-piano-2025.webp/);assert.doesNotMatch(card,/data-source-text-excerpt|verified-photo-bmi.webp/);assert.match(card,/Bánhalmi Norbert/);}
   assert.equal(card.split('href="'+school+'"').length,2);assert.equal(card.split('href="'+primary+'"').length,2);assert.ok(card.includes('Schwedenplatz'));assert.ok(card.includes('datetime="'+date+'"'));
   const nodes=[...src.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(x=>JSON.parse(x[1])['@graph']||[]);const graph=nodes.filter(n=>n['@id']?.endsWith('#'+id));assert.equal(graph.length,1);assert.deepEqual(graph[0].citation,[primary,school,...(climate?['https://rolunk.at/wp-content/uploads/2025/10/klimaBMi.jpg']:['https://rolunk.at/wp-content/uploads/2025/10/bmizongora-e1761662847779.jpg'])]);for(const re of facts)assert.match(graph[0].description,re);
  }
 }
});

test('The Apa lettem historical project retains its separate 2016 source and video upload date',()=>{
 const raw=JSON.parse(readFileSync(new URL('../data/reference-media.json',import.meta.url),'utf8'));
 const video=raw.find(x=>x.url==='https://www.youtube.com/watch?v=dDfbT7JlDi4');
 assert.equal(video.date,'2024-12-27'); assert.equal(video.dateKind,'upload');
 for(const locale of ['references','hu/referenciak','de-at/referenzen']){
  const src=readFileSync(new URL('../'+locale+'/index.html',import.meta.url),'utf8');
  const start=src.indexOf('id="reference-entry-9c7c317a2588afa43155"');assert.notEqual(start,-1);
  const card=src.slice(start,src.indexOf('</article>',start));
  for(const d of ['2016','2016-05-08','2024-12-27'])assert.ok(card.includes('datetime="'+d+'"'),locale+' missing date '+d);
  assert.match(card,/web\.archive\.org\/web\/20160523015155\/http:\/\/csaladhalo\.hu:80\//);
 }
});

test('Selected archived articles preserve publisher, verified person role, and exact original photo provenance',()=>{
 const raw=JSON.parse(readFileSync(new URL('../public-reference-catalog.json',import.meta.url),'utf8'));
 const items=raw.itemListElement.map(x=>x.item);
 const oly=items.find(r=>r.url?.includes('20181107032149'));
 assert.equal(oly.author.name,'Bánhalmi Norbert');assert.equal(oly.author['@id'],'https://www.banhalmi.art/#about');
 assert.equal(oly.publisher.name,'Tripont Problog');assert.equal(oly.datePublished,'2018-08-01');assert.equal(oly.image.isBasedOn,'https://3.bp.blogspot.com/-Y1o072fsSS4/W2DMd3MXfXI/AAAAAAAADro/56HYDl-HRy0JTwJTxWKndKGK2qBjKG4pQCEwYBhgL/s1600/BN170676.jpeg');
 assert.equal(oly.image.license,undefined);assert.equal(oly.image.creator.name,'Bánhalmi Norbert');assert.equal(oly.image.creditText,'Bánhalmi Norbert');
 for(const stamp of ['20160921220309','20160523015155']){const row=items.find(x=>x.url?.includes(stamp));assert.equal(row.about.name,'Bánhalmi Norbert');assert.equal(row.author,undefined);}
 assert.equal(items.filter(x=>x.url?.includes('20180621233214')).length,0);
 for(const locale of ['references','hu/referenciak','de-at/referenzen']){
  const src=readFileSync(new URL('../'+locale+'/index.html',import.meta.url),'utf8');const index=src.indexOf('id="reference-entry-70978c9196179d599814"');const card=src.slice(index,src.indexOf('</article>',index));
  assert.ok(!card.includes('data-source-text-excerpt'));assert.ok(card.includes('verified-photo-tripont-epl7.webp'));assert.match(card,/Tripont Problog ·(?: | )Wayback Machine/);
 }
});

test('Vikó reviewed original images and PDF excerpt retain exact source and locale card provenance',()=>{
 const oldEEAAnchor='reference-entry-64a3b5039fb3bbab617b';
 for(const locale of ['references','hu/referenciak','de-at/referenzen'])assert.match(readFileSync(new URL('../'+locale+'/index.html',import.meta.url),'utf8'),new RegExp('id="'+oldEEAAnchor+'" data-legacy-anchor'),locale+' legacy EEA anchor');
 const groups=[{"url": "https://uniside.hu/service-design-day-uniside-kerekasztal-sziget-vakvarju-elte-szolgaltatas/", "sources": ["https://uniside.hu/service-design-day-uniside-kerekasztal-sziget-vakvarju-elte-szolgaltatas/", "https://uniside.hu/service-design-day-2026-ai-mesterseges-intelligencia-szolgaltatas-konferencia/", "https://uniside.hu/ai-service-design-day-gerendai-sziget-konferencia-beszamolo/"], "path": "/assets/img/events/reference-covers/viko-service-design-day-photo.webp", "basedOn": "https://cms.uniside.hu/wp-content/uploads/2026/10/Photo-2026.-10.-15.-15-19-34-scaled.jpg", "credit": "Speier Vikó", "separate": false}, {"url": "https://www.filharmonikusok.hu/wp-content/uploads/2020/03/nfz_musorfuzet_martonvasar_2020_web.pdf", "sources": ["https://www.filharmonikusok.hu/wp-content/uploads/2020/03/nfz_musorfuzet_martonvasar_2020_web.pdf"], "path": "/assets/img/events/reference-covers/viko-toth-kristof-source-excerpt.webp", "basedOn": "https://www.filharmonikusok.hu/wp-content/uploads/2020/03/nfz_musorfuzet_martonvasar_2020_web.pdf#page=8", "credit": null, "separate": false}, {"url": "https://thepactmusicsociety.wordpress.com/2020/06/14/career-highlights-budapest-based-photographer-viko-speier-takes-on-a-viscerally-artistic-project-for-an-art-based-magazine-after-recording-artist-christones-newest-release/", "sources": ["https://thepactmusicsociety.wordpress.com/2020/06/14/career-highlights-budapest-based-photographer-viko-speier-takes-on-a-viscerally-artistic-project-for-an-art-based-magazine-after-recording-artist-christones-newest-release/"], "path": "/assets/img/events/reference-covers/viko-christone-photo.webp", "basedOn": "https://thepactmusicsociety.wordpress.com/wp-content/uploads/2020/06/img_0313.jpg", "credit": "Viko Speier", "separate": false}, {"url": "https://maltai.hu/cikk/hir/3160", "sources": ["https://maltai.hu/cikk/hir/3160"], "path": "/assets/img/events/reference-covers/viko-balatoni-bormamor-photo.webp", "basedOn": "https://static.wixstatic.com/media/94a708_9d94b7a7689547e885cfb82b7c5440ef~mv2.jpg", "credit": "Speier Vikó", "separate": true}, {"url": "https://www.milcclub.com/post/styled-shoot-tihany", "sources": ["https://www.milcclub.com/post/styled-shoot-tihany"], "path": "/assets/img/events/reference-covers/viko-tihany-styled-photo.webp", "basedOn": "https://static.wixstatic.com/media/b0aee1_a53684bb962442ddb42900fe3ac5b684~mv2.jpg", "credit": "Speier Viktória", "separate": false}, {"url": "https://www.milcclub.com/post/a-sz%C3%B3-amit-keresek", "sources": ["https://www.milcclub.com/post/a-sz%C3%B3-amit-keresek"], "path": "/assets/img/events/reference-covers/viko-medvesi-photo.webp", "basedOn": "https://static.wixstatic.com/media/b0aee1_4dd599d95c424129aadaa7e1e3a79a4e~mv2.jpg", "credit": "Speier Vikó", "separate": false}, {"url": "https://web.archive.org/web/20161102154620/http://www.eea.europa.eu/highlights/milan-uhersky-brod-nicosia-take", "sources": ["https://web.archive.org/web/20161102154620/http://www.eea.europa.eu/highlights/milan-uhersky-brod-nicosia-take"], "path": "/assets/img/events/reference-covers/viko-sunrise-ride-photo.webp", "basedOn": "https://static.wixstatic.com/media/94a708_d763cc8c6891438da2c93a47f2243cfe~mv2.jpg", "credit": "Viktória Speier", "separate": false}];
 const rows=JSON.parse(readFileSync(new URL('../public-reference-catalog.json',import.meta.url),'utf8')).itemListElement.map(x=>x.item);
 for(const g of groups){
  for(const u of g.sources)assert.equal(rows.filter(x=>x.url===u).length,1,u);
  const r=rows.find(x=>x.url===g.url);assert.equal(r.image.isBasedOn,g.basedOn);assert.equal(r.image.creditText,g.credit||undefined);assert.equal(r.image.license,undefined);
  if(g.separate)assert.equal(r.creditText,undefined);
  for(const locale of ['references','hu/referenciak','de-at/referenzen']){
   const html=readFileSync(new URL('../'+locale+'/index.html',import.meta.url),'utf8');
   const i=html.indexOf('src="'+g.path+'"');assert.ok(i>=0);assert.equal(html.indexOf('src="'+g.path+'"',i+1),-1);
   const card=html.slice(html.lastIndexOf('<article',i),html.indexOf('</article>',i));assert.equal([...card.matchAll(/<img\b/g)].length,1);
   assert.equal(card.includes('data-source-text-excerpt'),!g.credit);
   for(const u of g.sources)assert.ok(card.includes(u),locale+' '+u);
   if(g.separate)assert.ok(card.includes(g.credit));
   const graphs=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(x=>JSON.parse(x[1])['@graph']||[]);
   const node=graphs.find(x=>x.image?.contentUrl?.endsWith(g.path));assert.ok(node,locale+' '+g.path);
   assert.equal(node.image.isBasedOn,g.basedOn);assert.equal(node.image.creditText,g.credit||undefined);assert.equal(node.image.license,undefined);
   if(g.sources.length>1)for(const u of g.sources)assert.ok(node.citation.includes(u));
  }
 }
 for(const locale of ['references','hu/referenciak','de-at/referenzen']){
  const html=readFileSync(new URL('../'+locale+'/index.html',import.meta.url),'utf8');
  assert.ok(html.includes('https://mkik.hu/download/160/ue7-ws-2019-szeptember#page=2'));
  assert.ok(html.includes('https://polgarnoemi-oldala.hupont.hu/91/babadivat-babafoto-kiallitas-megnyitoja'));
 }
});

test('Credited We Love Budapest and ELTE publications form two source-backed project cards',()=>{
 const groups=[
  {id:'reference-entry-d5f36054a9da9c7f48a8',dates:['2020-12-14','2021-02-18','2021-07-05'],sources:['https://welovebudapest.com/cikk/2020/12/14/ferjen-bele-a-normalitasba-a-veszteseg-interju-limpar-imre-pszichologussal/','https://welovebudapest.com/cikk/2021/02/18/szabadido-budapesti-programajanlo-02-18-24/','https://elteonline.hu/kozelet/2021/07/05/ismerd-meg-a-szabalyokat-es-jatssz-tudatosan-munkaeropiaci-pokerjatszmak/'],credit:'Speier Viktória',mentions:2},
  {id:'reference-entry-67ae65c45ee310cccc87',dates:['2016-08-19','2017-02-22'],sources:['https://welovebudapest.com/en/article/2016/08/19/photo-essay-sziget-festival-2016-part-3/','https://welovebudapest.com/en/article/2017/02/22/53-performers-already-confirmed-for-the-2017-sziget-festival/'],credit:'Norbert Bánhalmi',mentions:1}
 ];
 const catalog=JSON.parse(readFileSync(new URL('../public-reference-catalog.json',import.meta.url),'utf8'));
 for(const group of groups){
  for(const [i,url] of group.sources.entries()){
   const rows=catalog.itemListElement.filter(x=>x.item.url===url);assert.equal(rows.length,1);const row=rows[0].item;assert.equal(row.datePublished,group.dates[i]);assert.equal(row.creditText,group.credit);if(group.mentions===1&&i===0){assert.match(row.image.contentUrl,/festival-editorial\.svg$/);assert.equal(row.image.encodingFormat,'image/svg+xml');assert.equal(row.image.isBasedOn,undefined);assert.equal(row.image.creator,undefined);}else assert.equal(row.image.isBasedOn,url);assert.ok(!row.image.license,'a source screenshot or independent graphic is not an original licensed photo');
  }
  for(const locale of ['references','hu/referenciak','de-at/referenzen']){
   const src=readFileSync(new URL('../'+locale+'/index.html',import.meta.url),'utf8');const cards=[...src.matchAll(new RegExp('<article[^>]+id="'+group.id+'"[\\s\\S]*?</article>','g'))];assert.equal(cards.length,1);const card=cards[0][0];
   assert.equal([...card.matchAll(/<img\b/g)].length,1);assert.match(card,group.mentions===1?/data-reference-illustration/:/data-source-text-excerpt/);assert.ok(card.includes(group.credit));
   for(const date of group.dates)assert.ok(card.includes('datetime="'+date+'"'));
   for(const url of group.sources)assert.equal(card.split('href="'+url+'"').length,2);
   const nodes=[...src.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(x=>JSON.parse(x[1])['@graph']||[]);const graph=nodes.filter(n=>n['@id']?.endsWith('#'+group.id));assert.equal(graph.length,1);if(group.mentions===1){const contexts=catalog.itemListElement.find(x=>x.item.url===group.sources[0]).item.citation;assert.equal(contexts.length,6);for(const u of contexts)assert.equal(card.split('href=\"'+u+'\"').length,2);assert.deepEqual(graph[0].citation,[group.sources[0],...contexts.slice(0,2)]);assert.match(graph[0].name,/Love Chapel/);assert.equal(graph[0].about.temporalCoverage,'2016-08-10/2016-08-17');const event=sourceEvidenceNode(graph[0]).about;assert.equal(event.startDate,'2016-08-10');assert.equal(event.endDate,'2016-08-17');assert.equal(event.organizer.name,'We Love Budapest');}else assert.deepEqual(graph[0].citation,group.sources);assert.equal(graph[0].mentions.length,group.mentions);assert.ok(!graph[0].image.license);assert.ok(!graph[0].about?.performer);
  }
 }
});


test('The 2012 Miskolc Város Hangja award evidence stays a historical HIPStudio team reference',()=>{
 const id='reference-entry-4103943ff2278fe6e571';
 const primary='https://www.boon.hu/helyi-kozelet/2012/05/boonhetfo-ki-lesz-a-varos-hangja';
 const brochure='https://www.hipstudio.hu/_files/ugd/b0aee1_357ff796b7a145d28d1f8f021ad884d5.pdf#page=21';
 const minap='https://minap.hu/sites/default/files/miskolci-naplo/2025-11/minap201218.pdf#page=10';
 const video='https://www.youtube.com/watch?v=fnQivsllXbA';
 const category='https://web.archive.org/web/20121028023855/http://www.z9consulting.hu/Mm_versenypalyazat';
 const venue='https://web.archive.org/web/20130430060047/http://www.z9consulting.hu/Hirek/midnight_meeting_opening_party_2012_11_24';
 const catalog=JSON.parse(readFileSync(new URL('../public-reference-catalog.json',import.meta.url),'utf8'));
 const rows=catalog.itemListElement.filter(x=>x.item.url===primary);assert.equal(rows.length,1);
 assert.equal(rows[0].item.datePublished,'2012-05-20');assert.deepEqual(rows[0].item.citation,[video,brochure,minap,category,venue]);assert.match(rows[0].item.name,/Varga Zsuzsa/);assert.equal(rows[0].item.image.isBasedOn,'https://i.ytimg.com/vi/fnQivsllXbA/hq1.jpg');assert.equal(rows[0].item.image.license,undefined);
 for(const locale of ['references','hu/referenciak','de-at/referenzen']){
  const src=readFileSync(new URL('../'+locale+'/index.html',import.meta.url),'utf8');const start=src.indexOf('id="'+id+'"');assert.notEqual(start,-1);assert.equal(src.split('id="'+id+'"').length,2);
  const card=src.slice(start,src.indexOf('</article>',start));assert.match(card,/data-reference-source-capture="original-video-frame"/);assert.match(card,/Varga Zsuzsa/);assert.match(card,/Ustream/);assert.match(card,/Miskolc/);assert.match(card,/New Kids on the Block/);assert.match(card,/Midnight Meeting/);assert.match(card,/Symbol Budapest/);assert.match(card,/2012/);assert.match(card,/description of the original HIPStudio awards video|Beschreibung des HIPStudio-Originalvideos|díjátadóvideójának leírása szerint/);assert.doesNotMatch(card,/400.?000|Magyar Marketing Szövetség|<iframe|youtube-nocookie|ytimg/);
  for(const u of [primary,video,brochure,minap,category,venue])assert.equal(card.split('href="'+u+'"').length,2);
  const nodes=[...src.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(x=>JSON.parse(x[1])['@graph']||[]);const graph=nodes.filter(n=>n['@id']?.endsWith('#'+id));assert.equal(graph.length,1);assert.deepEqual(graph[0].citation,[primary,video,brochure]);assert.match(graph[0].description,/Varga Zsuzsa/);assert.equal(graph[0].image.isBasedOn,'https://i.ytimg.com/vi/fnQivsllXbA/hq1.jpg');
 }
});

test('Ten reviewed no-photo exceptions display unique independent illustrations in all three locales, never photographic evidence',()=>{
 const rows=JSON.parse(readFileSync(new URL('../data/reference-editorial-illustrations.json',import.meta.url),'utf8'));
 assert.equal(rows.length,10); assert.equal(new Set(rows.map(r=>r.path)).size,rows.length);
 const routes=['references','de-at/referenzen','hu/referenciak'];
 const labels=['Illustration · original photo unavailable','Illustration · Originalfoto nicht verfügbar','Illusztráció · eredeti fotó nem elérhető'];
 for(const row of rows){
  const svg=readFileSync(new URL('..'+row.path,import.meta.url),'utf8');
  assert.match(svg,/width="960" height="640" viewBox="0 0 960 640"/);
  assert.match(svg,/Original AI-assisted vector illustration/);
  assert.doesNotMatch(svg,/<(?:script|image|foreignObject)\b|(?:href|src)="https?:/i);
 }
 for(const [i,route] of routes.entries()){
  const page=readFileSync(new URL('../'+route+'/index.html',import.meta.url),'utf8');
  assert.equal((page.match(/data-reference-illustration(?=[\s>])/g)||[]).length,10);
  const graph=[...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(x=>JSON.parse(x[1])['@graph']||[]);
  for(const row of rows){
   const start=page.indexOf('id="'+row.id+'"'),card=page.slice(page.lastIndexOf('<article',start),page.indexOf('</article>',start));
   assert.ok(start>0&&card.includes('data-reference-illustration')&&card.includes('src="'+row.path+'"'));
   assert.ok(card.includes(labels[i])&&card.includes('loading="lazy" decoding="async"'));
   assert.equal((card.match(/<img\b/g)||[]).length,1);
   assert.ok(!card.includes(row.oldPath));
   const detail=graph.find(x=>x['@id']?.endsWith('#'+row.id));assert.ok(detail?.image);
   assert.equal(detail.image.contentUrl,'https://www.banhalmiphotography.com'+row.path);
   assert.equal(detail.image.caption,labels[i]);assert.equal(detail.image.encodingFormat,'image/svg+xml');
   assert.equal(detail.image.creditText,row.credit);
   for(const forbidden of ['creator','license','copyrightHolder','isBasedOn','dateCreated'])assert.equal(detail.image[forbidden],undefined,row.id+' '+forbidden);
  }
 }
});


test('Vikó photo references retain exact credited image provenance; leadership and recognition remain distinct',()=>{
 const media=JSON.parse(readFileSync(new URL('../data/reference-media.json',import.meta.url),'utf8'));
 const catalog=JSON.parse(readFileSync(new URL('../public-reference-catalog.json',import.meta.url),'utf8'));
 const expected=[
 ['https://www.glamour.hu/eletmod/kun-zoltan-alvasszakerto-jo-alvas/de4sj6r','2026-12-17','Speier Vikó','viko-kun-glamour.webp','0df1c1a227a6d0021981421b1863e8cb7443afeb498ba2c79c3a599aa071cc66'],
 ['https://www.turizmus.com/cikk/utazas/sarkozi-csilla-nemcsak-a-feladatok-hanem-a-mogottuk-allo-emberek-is-fontosak-szamomra','2026-12-02','Speier Vikó','viko-sarkozi.webp','d1e73f51cdea4e7b72f001bf10fe0e827d732e36a47683c811cab9e674ff0770'],
 ['https://kepmas.hu/hu/veron-es-andras-tokes-veron-kristek-andras-dicseretek-album-lackfi-janos','2022-12-14','Speier Viktória','viko-veron-andras.webp','9d55e7c99e6064f2aaaf48a13ad113a3bd99431447435161c16d80867f46fe42'] ];
 const leadership=media.filter(x=>x.url.includes('silvia-sulciova_megtart'));assert.equal(leadership.length,1);
 assert.equal(leadership[0].related.length,3);assert.ok(leadership[0].related.includes('https://seeandsolveconsulting.com/leadership-is-art-do-it-smart/'));
 assert.ok(leadership[0].related.some(x=>x.includes('az-uzlet-is-muveszet-nem-csupan-teljesitmeny')));
 for(const [url,date,credit,file,sourceSha] of expected){
  const rows=media.filter(x=>x.url===url);assert.equal(rows.length,1);const row=rows[0];assert.equal(row.project,'viko');assert.equal(row.dateKind,'publication');assert.equal(row.date,date);assert.equal(row.credit,credit);assert.equal(row.image.kind,'publication-photo');assert.equal(row.image.source,url);assert.equal(row.image.sourceImageSha256,sourceSha);assert.match(row.image.sourceImageUrl,/^https:\/\//);assert.equal(row.image.path,'/assets/img/references/media/'+file);
  const items=catalog.itemListElement.filter(x=>x.item.url===url);assert.equal(items.length,1);const item=items[0].item;assert.equal(item.datePublished,date);assert.equal(item.creditText,credit);assert.equal(item.image.creator['@id'],'https://www.vikospeier.com/#person');assert.equal(item.image.isBasedOn,url);assert.equal(item.image.license,undefined);assert.equal(item.image.copyrightHolder,undefined);
  for(const locale of ['references','de-at/referenzen','hu/referenciak']){
   const src=readFileSync(new URL('../'+locale+'/index.html',import.meta.url),'utf8');const ix=src.indexOf('src="'+row.image.path+'"');assert.ok(ix>0);const card=src.slice(src.lastIndexOf('<article',ix),src.indexOf('</article>',ix));assert.equal((card.match(/<img\b/g)||[]).length,1);assert.ok(card.includes('href="'+url+'"'));assert.ok(card.includes(credit));assert.match(card,/data-media-project="viko"/);
   assert.doesNotMatch(src,/zolnay-judit-metlife-portre-munkahelyvaltas|71424-atadtak-a-csikszeredai-prisma/);
  }
 }
 const recognition='https://maszol.ro/kultura/71424-atadtak-a-csikszeredai-prisma-fotoklub-iii-ifjusagi-fotobiennalejanak-dijait';
 for(const locale of ['speier-viko','de-at/speier-viko','hu/speier-viko']){
  const src=readFileSync(new URL('../'+locale+'/index.html',import.meta.url),'utf8');assert.equal(src.split('href="'+recognition+'"').length,2);
  const graph=[...src.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(x=>JSON.parse(x[1])['@graph']||[]);const person=graph.find(x=>x['@id']==='https://www.vikospeier.com/#person');assert.ok(person.subjectOf.some(x=>x.url===recognition&&x.datePublished==='2016-10-20'));assert.ok(!JSON.stringify(person.award).includes('Prisma'));
 }
});


test('AZE.US is a dated credited reuse within the existing EUFÓRIA portrait project in all languages',()=>{
 const url='https://aze.us/magyar-vengriya-azerbaijan-sotrudnichestvo-dekabr-2026/';
 const original='https://vestibaku.com/politics/magyar-vengriya-azerbaijan-sotrudnichestvo-dekabr-2026/';
 const feed=JSON.parse(readFileSync(new URL('../peter-magyar-circulation-evidence.json',import.meta.url),'utf8'));
 const rows=feed.dataFeedElement.filter(x=>x.item.url===url);
 assert.equal(rows.length,1);
 assert.equal(rows[0].item.datePublished,'2026-12-28');
 assert.equal(rows[0].item.publisher.name,'AZE.US');
 assert.equal(rows[0].item.isBasedOn,original);
 const origins=feed.dataFeedElement.filter(x=>x.item.url===original);
 assert.equal(origins.length,1);
 assert.equal(origins[0].item.publisher.name,'Vesti Baku');
 assert.equal(origins[0].item.datePublished,'2026-12-28');
 assert.match(origins[0].item.creditText,/Norbert Bánhalmi.*Wikimedia Commons.*CC BY-SA 4\.0/);
 assert.match(rows[0].item.creditText,/Norbert Bánhalmi.*Wikimedia Commons.*CC BY-SA 4\.0/);
 assert.equal(rows[0].item.additionalProperty.find(x=>x.name==='evidenceClass').value,'editorial-reuse');
 const catalog=JSON.parse(readFileSync(new URL('../public-reference-catalog.json',import.meta.url),'utf8'));
 const matches=catalog.itemListElement.filter(x=>x.item.url===url);
 assert.equal(matches.length,1);
 assert.equal(catalog.itemListElement.filter(x=>x.item.url===original).length,1);
 assert.equal(matches[0].item.genre,'Public mention or image use');
 for(const locale of ['references','hu/referenciak','de-at/referenzen']){
  const page=readFileSync(new URL('../'+locale+'/index.html',import.meta.url),'utf8');
  assert.equal(page.split('href="'+url+'"').length,2);
  assert.equal(page.split('href="'+original+'"').length,2);
  const start=page.indexOf('id="project-euforia"');
  assert.ok(start>=0);
  const card=page.slice(start,page.indexOf('</article>',start));
  assert.ok(card.includes(url)&&card.includes(original)&&card.includes('datetime="2026-12-28"'));
  assert.equal((page.match(/id="project-euforia"/g)||[]).length,1);
  assert.ok(card.includes('peter-magyar-commons-reference.webp'));
 }
});

test('Kovács Balázs New Year photo reuse preserves the full published graphic, credit and distinct roles',()=>{
 const source='https://www.linkedin.com/posts/balazs-kovacs-68179243_sixseven-buaezk-prosit2027-share-7544306263224950784-15JU/';
 const profile='https://at.linkedin.com/in/balazs-kovacs-68179243';
 const asset='/assets/img/references/media/kovacs-balazs-new-year-2027.webp';
 const catalog=JSON.parse(readFileSync(new URL('../public-reference-catalog.json',import.meta.url),'utf8'));
 const rows=catalog.itemListElement.filter(x=>x.item.url===source);
 assert.equal(rows.length,1);const item=rows[0].item;
 assert.equal(item.datePublished,'2026-12-31');
 assert.deepEqual(item.publisher,{'@type':'Person',name:'Balázs Kovács',url:profile});
 assert.equal(item.image.contentUrl,'https://www.banhalmiphotography.com'+asset);
 assert.equal(item.image.isBasedOn,source);assert.equal(item.image.creditText,'Bánhalmi Norbert');
 assert.equal(item.image.creator,undefined);assert.equal(item.image.license,undefined);
 assert.ok(item.citation.includes('https://www.good-deal.at/hu/'));
 assert.ok(item.citation.some(x=>x.includes('uni-corvinus.hu')));
 for(const page of ['references','hu/referenciak','de-at/referenzen']){
  const html=readFileSync(new URL('../'+page+'/index.html',import.meta.url),'utf8');
  const cards=[...html.matchAll(/<article[^>]+id="reference-entry-b795ddce195f1a001f51"[\s\S]*?<\/article>/g)];
  assert.equal(cards.length,1,page);
  const card=cards[0][0];assert.match(card,/height="1094"/);assert.match(card,/width="840"/);
  for(const key of [source,profile,asset,'Bánhalmi Norbert','GD Consulting','2026-12-31'])assert.ok(card.includes(key),page+' '+key);
  assert.doesNotMatch(card,/data-owner-commissioning-client/);
 }
});


test('Justice & Paix is a single credited editorial use in the existing portrait story',()=>{
 const url='https://justice-paix.cef.fr/hongrie/leurope-tourne-la-page-orban-avant-la-hongrie/';
 const feed=JSON.parse(readFileSync(new URL('../peter-magyar-circulation-evidence.json',import.meta.url),'utf8'));
 const matches=feed.dataFeedElement.filter(x=>x.item.url===url);
 assert.equal(matches.length,1);
 const item=matches[0].item;
 assert.equal(item.datePublished,'2026-04-28');
 assert.equal(item.publisher.name,'Justice & Paix');
 assert.equal(item.author.name,'Sébastien Maillard');
 assert.equal(item.inLanguage,'fr');
 assert.match(item.creditText,/Norbert Banhalmi.*commons.wikimedia.org/);
 assert.equal(item.additionalProperty.find(x=>x.name==='evidenceClass').value,'editorial-reuse');
 assert.ok(!item.license);
 const catalog=JSON.parse(readFileSync(new URL('../public-reference-catalog.json',import.meta.url),'utf8'));
 assert.equal(catalog.itemListElement.filter(x=>x.item.url===url).length,1);
 for(const locale of ['references','hu/referenciak','de-at/referenzen']){
  const page=readFileSync(new URL('../'+locale+'/index.html',import.meta.url),'utf8');
  assert.equal(page.split('href="'+url+'"').length,2);
  const start=page.indexOf('id="project-euforia"');
  const card=page.slice(start,page.indexOf('</article>',start));
  assert.ok(card.includes(url)&&card.includes('datetime="2026-04-28"')&&card.includes('peter-magyar-commons-reference.webp'));
  assert.equal((page.match(/id="project-euforia"/g)||[]).length,1);
 }
});
