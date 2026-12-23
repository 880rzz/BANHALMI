import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const data=JSON.parse(readFileSync('data/wiki-portrait-biographies.json','utf8'));
const records=JSON.parse(readFileSync('data/wiki-portrait-uses.json','utf8'));
const individual=JSON.parse(readFileSync('data/reference-individual-portrait-profiles.json','utf8'));
const pages=['event-references/index.html','de-at/eventreferenzen/index.html','hu/rendezvenyreferenciak/index.html'];
const escaped=url=>url.replaceAll('&','&amp;');
for(const [i,page] of pages.entries())test(page+' shows seven verified portrait profiles without relabelling credit',()=>{
 const html=readFileSync(page,'utf8');
 const start=html.indexOf('id="wikipedia-uses"'),end=html.indexOf('</section>',start);
 assert.ok(start>=0&&end>start);
 const index=html.slice(start,end);
 const titles=[...index.matchAll(/<h3\b[^>]*>(.*?)<\/h3>/g)];
 assert.equal(titles.length,7);
 assert.equal((index.match(/href="#reference-menu"/g)||[]).length,2);
 for(const person of data){
  assert.match(person.id,/^[a-z-]+$/);
  const primary=person.interviews[person.localeInterview[i]];
  assert.match(primary.url,/^https:\/\//);
  assert.equal(titles.filter(x=>x[1].includes('href="'+escaped(primary.url)+'"')&&x[1].includes('reference-person-arrow')).length,1,person.id);
  const biography=new RegExp('<p[^>]* data-portrait-biography="'+person.id+'">([\\s\\S]*?)<\\/p>','g');
  const blocks=[...html.matchAll(biography)];
  assert.equal(blocks.length,1,person.id+' biography appears once in the owning project');
  assert.ok(blocks[0][1].includes('href="'+escaped(primary.url)+'"'),person.id+' description link');
  const imageRecord=records.find(x=>x.id===person.id);
  assert.ok(html.includes('href="'+escaped(imageRecord.source)+'"')&&html.includes('href="'+imageRecord.photoLicense+'"'),person.id+' still credits its Commons record and licence');
  assert.ok(html.includes('id="wikipedia-'+person.id+'"'),person.id+' stable reference anchor');
  const preview=imageRecord.original.preview, photo=readFileSync(preview.path.slice(1));
  assert.equal(createHash('sha256').update(photo).digest('hex'),preview.sha256);
  assert.ok(photo.includes(Buffer.from(imageRecord.photoLicense)),'Original license embedded in WebP');
  assert.equal((index.match(new RegExp('<img[^>]*src="'+preview.path+'"','g'))||[]).length,1,person.id+' only one image in portrait index');
  for(const capture of imageRecord.captures)assert.ok(!html.includes('src="'+capture.path+'"'),person.id+' no article screenshot presented as portrait');
 }
});

for(const page of pages)test(page+' attaches each new public company post to its existing project once',()=>{
 const html=readFileSync(page,'utf8');
 for(const [id,post] of [
  ['featured-vfn-charity-portraits','7539812619952484352'],
  ['featured-vfn-charity-portraits','7539810957833940992'],
  ['published-golin-ketchum-christmas-2026','7539722447365808128'],
  ['reference-entry-5e8bde67b117ea1385a1','7453134700480479232'],
  ['reference-entry-6be9ea35ca2ed08b859f','two-years-vipach-from-photography-workshop-international-creative-eztge'],
 ]){
  const cards=[...html.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g)];
  const linked=cards.filter(x=>new RegExp('<a\\b[^>]+href="[^"]*'+post+'[^"]*"').test(x[0]));
  assert.equal(linked.length,1,post+' visible reference occurrence');
  assert.match(linked[0][0],new RegExp('id="'+id+'"'));
  assert.equal([...linked[0][0].matchAll(new RegExp('<a\\b[^>]+href="[^"]*'+post+'[^"]*"','g'))].length,1);
 }
});

for(const [i,page] of pages.entries())test(page+' describes each verified individual portrait once without adding a card',()=>{
 const html=readFileSync(page,'utf8');
 for(const row of individual){
  const blocks=[...html.matchAll(new RegExp('<p[^>]*data-individual-portrait-biography="'+row.id+'"[^>]*>([\\s\\S]*?)<\\/p>','g'))];
  assert.equal(blocks.length,1,row.id+' visible biography');
  const url=escaped(row.localizedUrls?.[i]||row.primary.url);
  assert.ok(blocks[0][1].includes('href="'+url+'"')&&blocks[0][1].includes('data-reference-person'),row.id+' individual name links to the best verified public profile');
  assert.equal((html.match(new RegExp('id="'+row.id+'"','g'))||[]).length,1,row.id+' pre-existing project anchor remains unique');
 }
});
