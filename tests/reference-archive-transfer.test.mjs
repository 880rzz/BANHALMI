import {sourceEvidenceNode,sourceEvidenceGraph} from './helpers/reference-archive-facts.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {referenceLinkKey} from '../tools/reference-link-identity.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const f=read('tests/reference-archive-transfer-fixture.json');
const transfer=read('data/reference-archive-transfer.json');
const files={'en':'references/index.html','de-AT':'de-at/referenzen/index.html','hu':'hu/referenciak/index.html'};
const aliases=new Map(Object.entries(transfer.sameSourceAliases));
const decoded=s=>s.replaceAll('&amp;','&');
const key=s=>referenceLinkKey(decoded(s),'https://www.banhalmiphotography.com/');
const links=s=>[...s.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(m=>decoded(m[1]));
const attributes=s=>[...s.matchAll(/(?:^|\s)id="([^"]+)"/g)].map(m=>m[1]);
function around(html,id){
 const where=html.indexOf('id="'+id+'"');
 assert.notEqual(where,-1,id);
 const start=html.lastIndexOf('<article ',where);
 const stop=html.indexOf('</article>',where);
 assert.ok(start>=0&&stop>=where,id);
 return html.slice(start,stop);
}
for(const [locale,file] of Object.entries(files))test(`All old archive evidence has a single valid destination: ${locale}`,()=>{
 const html=fs.readFileSync(file,'utf8');
 const catalog=html.split('<section class="public-reference-catalog section')[1]?.split('</section>')[0]||'';
 const hrefs=links(catalog);
 const counts=hrefs.reduce((count,u)=>count.set(key(u),(count.get(key(u))||0)+1),new Map());
 assert.ok(catalog);
 assert.doesNotMatch(html,/class="reference-supplement\b|class="reference-source-index\b|BEGIN supplementary reference sources/);
 for(const id of f.ids)assert.equal(attributes(html).filter(x=>x===id).length,1,id+' legacy arrival');
 for(const url of f[locale])assert.ok(counts.has(key(aliases.get(url)||url)),url+' no longer reachable in good scope');
 for(const [retired,v] of aliases){
  assert.equal(counts.get(key(retired))||0,0,'equivalent Embassy permalink should not be shown again');
  assert.equal(counts.get(key(v)),1,'exact Oct20 canonical Embassy permalink is shown once');
 }
 for(const album of f.albums){
  const card=around(catalog,'reference-album-'+album.id);
  const cKeys=links(card).map(key);
  assert.equal(cKeys.filter(x=>x===key(album.url)).length,1,'date-specific album within its card '+album.id);
  assert.equal(cKeys.filter(x=>x===key(album.photo)).length,1,'exact photo provenance within its card '+album.id);
 }
 for(const {url,members} of f.films){
  assert.equal(counts.get(key(url)),1,'preserved playlist, one actual link '+url);
  for(const id of members)assert.equal(counts.get(key('https://www.youtube.com/watch?v='+id)),1,'preserved film, one actual watch link '+id);
 }
 const dutch=around(catalog,'dutch-national-team-budapest-euro-2020');
 assert.match(dutch,/budapest-oranje-laser-2021\.webp/);
 assert.match(dutch,/datetime="2021-06"/);
 assert.match(dutch,/datetime="2021-06-27"/);
 assert.ok(dutch.includes(transfer.newCase.asset.source));
 for(const source of ['https://sms-bridges.com/reveal-your-artistic-side/','https://hirado.hu/kultura-eletmod/muveszet-design/cikk/2021/07/30/percenkent-valtozo-kiallitas-nyilik-a-balatonnal']) {
  assert.equal(links(dutch).filter(u=>u===source).length,1,'role coverage belongs to Dutch card once');
  const row=JSON.parse(fs.readFileSync('public-reference-catalog.json','utf8')).itemListElement.find(x=>x.item.url===transfer.newCase.url).item;
  assert.ok(row.citation.includes(source));
 }
 assert.equal((dutch.match(/<img\b/g)||[]).length,1,'one existing actual project image');

 assert.ok(!around(catalog,'published-vienna-1956-wreath-laying').includes('1581539664012951'));

 const museumAt=catalog.indexOf('vertesszolos-nosztalgiabusz-20250927.webp');
 assert.ok(museumAt>0);
 const museum=catalog.slice(catalog.lastIndexOf('<article ',museumAt),catalog.indexOf('</article>',museumAt));
 assert.doesNotMatch(museum,/data-source-text-excerpt/);
 assert.match(museum,/datetime="2025-09-27"/);
 assert.ok(links(museum).includes(transfer.cases[26].eventDateSource));
 assert.match(museum,/Bánhalmi Norbert/);
 assert.equal((museum.match(/<img\b/g)||[]).length,1);
 assert.match(museum,/datetime="2025-09-30"/);
 assert.ok(links(museum).some(u=>u.includes('1Cei4JkWjZ')));
 const museumFacts=sourceEvidenceNode([...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  .flatMap(x=>JSON.parse(x[1])['@graph']||[]).find(x=>x['@id']?.endsWith('#transferred-reference-27')));
 assert.equal(museumFacts.about.startDate,'2025-09-27');
 assert.equal(museumFacts.image.dateCreated,'2025-09-27');
 assert.equal(museumFacts.image.creditText,'Bánhalmi Norbert / BANHALMI Photography');
 assert.equal(museumFacts.image.creator.name,'Bánhalmi Norbert');
 assert.equal(museumFacts.image.width,1200);assert.equal(museumFacts.image.height,800);
 assert.equal(museumFacts.image.license,undefined,'no public reuse licence is asserted');
 assert.ok(museumFacts.isBasedOn.includes(transfer.cases[26].eventDateSource));
 assert.doesNotMatch(JSON.stringify(museumFacts),/drive\.google\.com|mail\.google\.com/);
 const dance=around(catalog,'vienna-hungarian-folk-dance-20261107');
 assert.match(dance,/vienna-folk-dance-meeting-20261107\.webp/);
 assert.match(dance,/datetime="2026-11-07"/);
 assert.match(dance,/datetime="2026-10-23"/);
 assert.ok(links(dance).some(x=>x.endsWith('/55642472812/')));
 assert.ok(links(dance).some(x=>x.endsWith('/72177720336826772/')));
 assert.equal(links(catalog).filter(x=>x==='https://www.becsinaplo.at/post/xxvii-becsi-magyar-tanchaztalalkozo').length,1);
 const studioAt=catalog.indexOf('data-media-project="artineris"');
 const studio=catalog.slice(catalog.lastIndexOf('<article ',studioAt),catalog.indexOf('</article>',studioAt));
 assert.match(studio,/owner-selected-artineris-banhalmi-selection-2026\.webp/);
 assert.equal((studio.match(/<img\b/g)||[]).length,1);
 assert.ok(links(studio).includes('https://www.instagram.com/artineris/p/Ddg0li7AEKt/'));
 assert.match(catalog,/vfn-instagram-thanks-source-excerpt\.webp/);
 assert.equal((catalog.match(/<img[^>]+vfn-instagram-thanks-source-excerpt\.webp/g)||[]).length,1);
 assert.doesNotMatch(catalog,/undefined<\/figcaption/);
 assert.doesNotMatch(studio,/artineris-banhalmi-archive\.webp|budapest\.artineris\.com\/[^"]*codice=/);
 assert.ok(links(studio).some(x=>x.endsWith('/artineris-evidence.json')));
 assert.ok(links(studio).some(x=>x==='https://www.banhalmi.art'+({'en':'','de-AT':'/de-at','hu':'/hu'}[locale])+'/writing.html#budapest-artineris'));
});

test('verified AmCham posts are catalog citations on their existing album projects',()=>{
 const catalog=read('public-reference-catalog.json');
 const registry=read('data/reference-amcham-post-tags.json');
 const cases=[
  ['72177720335829969','7509254328193298432'],
  ['72177720336290536','7519388327616131072'],
 ];
 const routeItems=catalog.itemListElement.map(row=>row.item);
 assert.equal(catalog.numberOfItems,routeItems.length);
 for(const [album,post] of cases){
  const albumKey=key('https://www.flickr.com/photos/vipach/albums/'+album);
  const postKey='linkedin-post:'+post;
  const source=registry.filter(x=>key(x.url)===postKey);
  const albumRows=routeItems.filter(x=>key(x.url)===albumKey);
  assert.equal(source.length,1,post+' has one verified source entry');
  assert.equal(albumRows.length,1,album+' remains a single project');
  assert.equal(routeItems.filter(x=>key(x.url)===postKey).length,0,post+' is not a separate project');
  assert.equal(albumRows[0].citation.filter(u=>key(u)===postKey).length,1,post+' is one catalog citation');
  for(const [locale,file] of Object.entries(files)){
   const card=around(fs.readFileSync(file,'utf8'),source[0].card);
   const cited=links(card).map(key);
   assert.equal(cited.filter(k=>k===postKey).length,1,locale+' cites its own publisher source once');
   assert.equal(cited.filter(k=>k===albumKey).length,1,locale+' retains its exact album');
  }
 }
});

for(const [locale,file] of Object.entries(files))test('Paul van Dyk artist republication is one source of the existing 2011 film: '+locale,()=>{
 const html=fs.readFileSync(file,'utf8');
 const project='reference-film-GMDKsYn_sPM';
 const original='https://www.youtube.com/watch?v=GMDKsYn_sPM';
 const artist='https://www.youtube.com/watch?v=wkg598KAGw8';
 const profile='https://www.grammy.com/news/paul-van-dyks-new-era-of-remixing/';
 const context='https://www.prae.hu/news/11789-paul-van-dyk-es-a-drum-amp-piano-a-coke-clubban/';
 const card=around(html,project);
 assert.match(html,/<li class="historical-film-card" data-archive-film="GMDKsYn_sPM" data-timeline-date="2011-07-22">/);
 assert.equal(attributes(html).filter(id=>id===project).length,1);
 assert.doesNotMatch(html,/(?:id="reference-film-|data-archive-film=")wkg598KAGw8/);
 assert.equal((card.match(/<img\b/g)||[]).length,1);
 assert.match(card,/film-archive\/yt-GMDKsYn_sPM\.webp/);
 assert.equal(links(html).filter(url=>url===artist).length,1);
 const sources=card.slice(card.indexOf('<details class="reference-publication-links reference-source-disclosure"'));
 assert.deepEqual(links(sources).filter(url=>[original,artist,context].includes(url)),[original,artist,context]);
 assert.match(sources,/datetime="2011-12-14"/);
 const visible=card.slice(0,card.indexOf('<details '));
 assert.ok(visible.includes('href="'+profile+'"'));
 assert.match(visible,/<strong><a data-reference-person [^>]+>Paul van Dyk[^<]*<svg[^>]+class="reference-person-arrow"/);
 assert.match(visible,{'en':/Grammy-nominated producer/,'de-AT':/Grammy-nominierter Produzent/,'hu':/Grammy-jelölt producer/}[locale]);
 const schema=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  .flatMap(x=>JSON.parse(x[1])['@graph']||[]).find(x=>x['@id']?.endsWith('#'+project));
 assert.deepEqual(schema.citation,[original,artist,context]);
 assert.deepEqual(schema.mentions.map(x=>[x.name,x.subjectOf.url]),[['Paul van Dyk',profile]]);
 assert.equal(schema.license,undefined);
});

for(const [locale,file] of Object.entries(files))test('Snowattack 2011 has one project, one cover, nine preserved video links and source-backed performers: '+locale,()=>{
 const html=fs.readFileSync(file,'utf8');
 const id='reference-film-gfE5Nrh5dGg', card=around(html,id);
 const project=read('data/reference-historical-films.json').find(x=>x.id==='snow');
 assert.match(card,/Fundango Snowattack 2011/);
 assert.equal((card.match(/<img\b/g)||[]).length,1);
 for(const video of project.videos){
  assert.equal(links(card).filter(url=>url==='https://www.youtube.com/watch?v='+video.id).length,1);
  assert.equal(attributes(html).filter(x=>x==='reference-film-'+video.id).length,1);
 }
 assert.equal(links(card).filter(url=>url===project.url).length,1);
 const visible=card.slice(0,card.indexOf('<details '));
 for(const name of ['Afrojack','Krafty','Pendulum','MEEX','Red Bull','Puy Saint Vincent'])assert.ok(visible.includes(name),name);
 const node=sourceEvidenceNode([...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  .flatMap(x=>JSON.parse(x[1])['@graph']||[]).find(x=>x['@id']?.endsWith('#'+id)));
 assert.equal(node.about.startDate,'2011-01-29');
 assert.equal(node.about.endDate,'2011-02-05');
 assert.equal(node.about.organizer.name,'MEEX');
 assert.deepEqual(node.about.performer.map(x=>[x.name,x['@type']]),[['Afrojack','Person'],['Pendulum','MusicGroup'],['Krafty Kuts','Person']]);
 assert.equal(node.about.attendee,undefined);
 assert.equal(node.image.license,undefined);
});

for (const [locale,file] of Object.entries(files)) test('Seven historical music and event projects retain distinct original films, one cover, and sourced context: '+locale,()=>{
 const html=fs.readFileSync(file,'utf8');
 const archive=read('data/reference-historical-films.json').flatMap(c=>c.videos).filter(v=>v.historicalContext);
 assert.equal(archive.length,7);
 const graph=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(x=>JSON.parse(x[1])['@graph']||[]);
 for(const v of archive){
  const id='reference-film-'+v.id, card=around(html,id);
  assert.equal(attributes(html).filter(x=>x===id).length,1,id+' existing card');
  assert.equal((card.match(/<img\b/g)||[]).length,1);
  assert.equal(links(card).filter(url=>url==='https://www.youtube.com/watch?v='+v.id).length,1,id+' original');
  assert.equal(links(card).filter(url=>url===v.eventDateSource).length,1,id+' independent context, one link');
  const schema=sourceEvidenceNode(graph.find(x=>x['@id']?.endsWith('#'+id)));
  assert.equal(schema.about.startDate,v.eventDate);
  assert.equal(schema.about.location.name,v.historicalContext.venue||v.historicalContext.city[0]);
  assert.equal(schema.image.license,undefined);
  assert.deepEqual((schema.mentions||[]).map(m=>[m.name,m.subjectOf.url]),v.historicalContext.people.map(p=>[p.name,p.url]));
  if(v.id==='ZQrHprdDgyo'){
   assert.match(card,/datetime="2011-08-20"/);
   assert.match(card,/datetime="2011-08-21"/);
  }
 }
});

for (const [locale,file] of Object.entries(files)) test('Starbucks and Olympus 2021 charity exhibition keeps one project with distinct publishers and artist credits: '+locale,()=>{
 const html=fs.readFileSync(file,'utf8'),id='reference-entry-1ce182932772e8ac0e0b',card=around(html,id);
 assert.equal(attributes(html).filter(x=>x===id).length,1);
 assert.equal((card.match(/<img\b/g)||[]).length,1);
 for(const source of ['https://www.lakaskultura.hu/egyeb/starbucks-muveszet-elvitelre/','https://www.linkedin.com/posts/vikospeier_m%C5%B1v%C3%A9szetelvitelre-activity-6874060944188698624-M28L','https://www.milcclub.com/post/a-nagy-mentoakcio','https://www.milcclub.com/muveszet-elvitelre','https://infoneked.hu/eleteket-menthet-az-uj-muveszeti-projekt/','https://voilamode.blog.hu/2021/10/01/most_egy_foto_megvasarlasaval_te_is_beleadhatsz_egy_uj_mentoautoba','https://www.keruletiujsag.hu/budapest-te-draga/hirek/eleteket-menthet-az-uj-muveszeti-projekt','https://82nullanulla.hu/cikkek/2021/11/23/eletmentes-a-muveszet-erejevel-te-is-hozzajarulhatsz-egy-uj-gyermekmento-autohoz.html'])assert.equal(links(card).filter(url=>url===source).length,1);
 const graph=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(x=>JSON.parse(x[1])['@graph']||[]);
 const node=sourceEvidenceNode(graph.find(x=>x['@id']?.endsWith('#'+id)));
 assert.equal(node.about.startDate,'2021-09-20');assert.equal(node.about.endDate,'2021-12-21');assert.deepEqual(node.about.organizer.map(x=>x.name),['Olympus','Starbucks Magyarország','HPIX Kft.']);
 assert.equal(node.about.location.address.addressLocality,'Budapest');assert.equal(node.mentions.length,6);assert.equal(node.image.license,undefined);
});

for(const [locale,file] of Object.entries(files))test('Official HIPStudio event-photography archive keeps Burn Yard and Fridge in the correct years: '+locale,()=>{
 const html=fs.readFileSync(file,'utf8');
 const cases=[
  ['nuH93Lys9vo','2013-07-26','https://www.webwire.com/ViewPressRel.asp?aId=175826'],
  ['NYlOTbqBZbI','2011-11-10','https://www.mozgasvilag.hu/si-snowboard/hirek/kinyitottak-a-hutot---megnyitott-a-fridge']
 ];
 const graph=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(([,s])=>JSON.parse(s)['@graph']||[]);
 for(const [id,date,source] of cases){
  const anchor='reference-film-'+id,card=around(html,anchor);
  assert.equal(attributes(html).filter(x=>x===anchor).length,1);
  assert.ok(html.includes('data-archive-film="'+id+'" data-timeline-date="'+date+'"'));
  const section=html.split('id="public-reference-'+date.slice(0,4)+'"')[1].split('id="public-reference-')[0];
  assert.ok(section.includes('id="'+anchor+'"'));
  assert.ok(card.includes('src="/assets/img/references/film-archive/yt-'+id+'.webp"'));
  assert.equal((card.match(/<img\b/g)||[]).length,1);
  assert.equal(links(card).filter(u=>key(u)===key('https://www.youtube.com/watch?v='+id)).length,1);
  assert.equal(links(card).filter(u=>key(u)===key(source)).length,1);
  assert.match(card,{'en':/official (event photography team|photographers)/,'de-AT':/offizielles Fototeam/,'hu':/hivatalos (rendezvényfotósa|fotósa)/}[locale]);
  const node=graph.find(x=>x['@id']?.endsWith('#'+anchor));
  assert.ok(node.citation.includes(source),anchor);
  assert.doesNotMatch(JSON.stringify(node),/"(?:license|copyrightHolder)"/);
  if(id==='nuH93Lys9vo'){
   assert.match(card,/datetime="2019-01-20"/);
   assert.match(card,/<strong><a data-reference-person [^>]+>Kimi Räikkönen[^<]*<svg[^>]+class="reference-person-arrow"/);
   assert.match(card,/<strong><a data-reference-person [^>]+>Avicii[^<]*<svg[^>]+class="reference-person-arrow"/);
   assert.deepEqual(node.mentions.map(m=>m.name),['Kimi Räikkönen','Avicii']);
  }else{
   assert.match(card,/datetime="2011-11-13"/);
   assert.match(card,/Városligeti Műjégpálya|Városligeti Műjégpálya/);
   assert.match(card,/FridgeTVofficial/);
   assert.deepEqual(node.mentions.map(m=>m.name),['Steve Aoki','Parov Stelar','H.P. Baxxter','Dub FX']);
   assert.doesNotMatch(around(html,'reference-film-m-6ZLfC6I7U'),/official photographers|offizielles Fototeam|hivatalos fotósa/);
  }
 }
});


for(const [locale,file] of Object.entries(files))test('Historical channel films preserve original thumbnails, publication dates, context and unique project links: '+locale,()=>{
 const html=fs.readFileSync(file,'utf8');
 const graph=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(x=>JSON.parse(x[1])['@graph']||[]);
 const films=read('data/reference-media.json').filter(x=>x.archiveUploadDate);
 assert.equal(films.length,9);
 for(const film of films){
  const node=sourceEvidenceNode(graph.find(x=>x.subjectOf?.some?.(s=>s.url===film.url)));
  assert.ok(node,film.url);
  const card=around(html,node['@id'].split('#')[1]);
  assert.equal(links(card).filter(url=>url===film.url).length,1);
  assert.equal(node.about.startDate,film.date);
  assert.equal(node.subjectOf.find(x=>x.url===film.url).uploadDate,film.archiveUploadDate);
  assert.ok(card.includes('datetime="'+film.archiveUploadDate+'"'));
  assert.equal(node.image.isBasedOn,film.image.source);
  assert.equal(node.image.license,undefined);
  for(const url of film.related)assert.equal(links(card).filter(x=>x===url).length,1,url);
 }
 for(const v of read('data/reference-historical-films.json').flatMap(c=>c.videos).filter(x=>x.archivalSources)){
  const card=around(html,'reference-film-'+v.id);
  for(const source of v.archivalSources)assert.equal(links(card).filter(x=>x===source.url).length,1);
 }
});
