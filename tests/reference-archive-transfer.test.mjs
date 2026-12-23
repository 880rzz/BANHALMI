import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {referenceLinkKey} from '../tools/reference-link-identity.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const f=read('tests/reference-archive-transfer-fixture.json');
const transfer=read('data/reference-archive-transfer.json');
const files={'en':'event-references/index.html','de-AT':'de-at/eventreferenzen/index.html','hu':'hu/rendezvenyreferenciak/index.html'};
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
 assert.ok(!around(catalog,'published-vienna-1956-wreath-laying').includes('1581539664012951'));

 const museumAt=catalog.indexOf('vertesszolos-museum-source-title.webp');
 assert.ok(museumAt>0);
 const museum=catalog.slice(catalog.lastIndexOf('<article ',museumAt),catalog.indexOf('</article>',museumAt));
 assert.match(museum,/data-source-text-excerpt/);
 assert.match(museum,/datetime="2025-09-30"/);
 assert.ok(links(museum).some(u=>u.includes('1Cei4JkWjZ')));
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
 const node=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  .flatMap(x=>JSON.parse(x[1])['@graph']||[]).find(x=>x['@id']?.endsWith('#'+id));
 assert.equal(node.about.startDate,'2011-01-29');
 assert.equal(node.about.endDate,'2011-02-05');
 assert.equal(node.about.organizer.name,'MEEX');
 assert.deepEqual(node.about.performer.map(x=>[x.name,x['@type']]),[['Afrojack','Person'],['Pendulum','MusicGroup'],['Krafty Kuts','Person']]);
 assert.equal(node.about.attendee,undefined);
 assert.equal(node.image.license,undefined);
});
