import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {referenceLinkKey} from '../tools/reference-link-identity.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const records=read('data/flickr-public-album-references.json');
const selected=new Map(read('data/reference-owner-selected-covers.json').map(x=>[x.url,x]));
const catalog=read('public-reference-catalog.json').itemListElement.map(x=>x.item);
test('Public portfolio albums need no external publication and attachments do not create duplicate cards',()=>{
 for(const r of records){
  const href='https://www.flickr.com/photos/vipach/albums/'+r.id+'/';
  const matches=catalog.filter(x=>x.url===href);
  if(r.attachTo||r.wikiPortrait||r.attachProject) assert.equal(matches.length,0);
  else {
   assert.equal(matches.length,1);
   assert.equal(matches[0].genre,'Portfolio archive');
   const custom=selected.get(href);
   if(custom){
    assert.equal(matches[0].image.isBasedOn,custom.source);
    assert.equal(matches[0].image.creditText,custom.credit);
    assert.ok(matches[0].image.contentUrl.endsWith(custom.path));
   }else if(r.photo){
    assert.equal(matches[0].image.creditText,r.photo.credit);
    assert.equal(matches[0].image.isBasedOn,'https://www.flickr.com/photos/vipach/'+r.photo.id+'/');
   }else{
    assert.equal(matches[0].image.isBasedOn,href);
    assert.equal(matches[0].image.dateCreated,r.sourceExcerpt.capturedOn);
    assert.ok(!matches[0].image.creditText);
   }
   if(!custom)assert.match(matches[0].image.contentUrl,new RegExp('flickr-album-'+r.id+'\\.webp$'));
  }
  for(const p of ['event-references','de-at/eventreferenzen','hu/rendezvenyreferenciak']){
   const doc=fs.readFileSync(p+'/index.html','utf8');
   assert.equal(doc.split('href="'+href+'"').length-1,1,p+' '+r.id);
   assert.equal(doc.includes('id="flickr-public-'+r.id+'"'),!(r.attachTo||r.wikiPortrait||r.attachProject));
  }
 }
});

test('Every album in the verified public collection appears exactly once in each localized chronology',()=>{
 const snapshot=read('data/flickr-public-collection-snapshot.json');
 assert.equal(new Set(snapshot.albumIds).size,snapshot.albumIds.length);
 assert.ok(snapshot.albumIds.length>=40&&snapshot.albumIds.includes('72177720337673039'));
 for(const p of ['event-references','de-at/eventreferenzen','hu/rendezvenyreferenciak']){
  const doc=fs.readFileSync(p+'/index.html','utf8').split('id="public-reference-catalog"')[1].split('</section>')[0];
  const refs=[...doc.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(x=>referenceLinkKey(x[1]));
  for(const id of snapshot.albumIds)assert.equal(refs.filter(key=>key==='flickr-album:'+id).length,1,p+' '+id);
 }
});

test('ConnectUs keeps the credited AmCham post under the existing album in each language',()=>{
 const r=records.find(x=>x.id==='72177720337623409');
 const url=r.publication.url;
 const album=catalog.find(x=>x.url==='https://www.flickr.com/photos/vipach/albums/'+r.id+'/');
 assert.deepEqual(album.citation,[url]);
 assert.equal(album.temporalCoverage,'2026-12-17');
 assert.equal(catalog.filter(x=>x.url===url).length,0);
 for(const p of ['event-references','de-at/eventreferenzen','hu/rendezvenyreferenciak']){
  const doc=fs.readFileSync(p+'/index.html','utf8');
  const card=doc.split('id="flickr-public-'+r.id+'"')[1].split('</article>')[0];
  assert.equal(doc.split('href="'+url+'"').length-1,1,p);
  assert.match(card,/<time datetime="2026-12-17">/);
  assert.match(card,/data-reference-slot="publication"[^>]*>.*AmCham Austria.*LinkedIn/);
  assert.match(card,/data-reference-person[^>]*href="https:\/\/at.linkedin.com\/in\/christianwinkelhofer"/);
  assert.match(card,/data-reference-person[^>]*href="https:\/\/at.linkedin.com\/in\/saskia-wallner-a3599640"/);
  assert.equal((card.match(/<img\b/g)||[]).length,1);
 }
});

test('reviewed AmCham photo publications add tagged people on the existing cards only',()=>{
 const rows=read('data/reference-amcham-post-tags.json');
 assert.equal(rows.length,10);
 for(const p of ['event-references','de-at/eventreferenzen','hu/rendezvenyreferenciak']){
  const doc=fs.readFileSync(p+'/index.html','utf8');
  assert.equal(doc.split('data-amcham-tagged-people').length-1,rows.length);
  for(const row of rows){
   const card=doc.split('id="'+row.card+'"')[1]?.split('</article>')[0];
   assert.ok(card,p+' missing '+row.card);
   assert.equal((card.match(/<img\b/g)||[]).length,1);
   assert.equal(card.split('href="'+row.url+'"').length-1,1);
   const tags=card.split('data-amcham-tagged-people>')[1].split('</div>')[0];
   assert.equal((tags.match(/data-reference-person\b/g)||[]).length,row.people.length);
   for(const person of row.people)assert.ok(tags.includes('href="'+(person.profile||person.tagged)+'"'));
  }
  assert.ok(!doc.split('id="reference-entry-dbc31cd8ce85b38c8421"')[1].split('</article>')[0].includes('Samuel R. Schubert'));
  assert.ok(!doc.split('id="reference-entry-40a530e51b337ef79ce1"')[1].split('</article>')[0].includes('Stöferle'));
 }
});
