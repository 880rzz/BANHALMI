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
});
