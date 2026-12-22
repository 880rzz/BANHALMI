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
