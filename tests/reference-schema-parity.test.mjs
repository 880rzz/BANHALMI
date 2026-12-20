import fs from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';

const base='https://www.banhalmiphotography.com';
const files=[
 ['/event-references/','en'],
 ['/de-at/eventreferenzen/','de-AT'],
 ['/hu/rendezvenyreferenciak/','hu-HU']
];
const scope=JSON.parse(fs.readFileSync('public-reference-catalog.json','utf8'));
const records=scope.itemListElement.map(x=>x.item);
test('The dated-source catalogue has its own scope and accurate 1956 references',()=>{
 assert.equal(scope.numberOfItems,records.length);
 assert.equal(records.find(x=>x.url.includes('1RoKCXdWAu')).temporalCoverage,'2026-11-09');
 assert.equal(records.find(x=>x.url.includes('pfbid0HsjDoV8ASs1oUX1')).temporalCoverage,'2026-10-20');
 assert.match(records.find(x=>x.url.includes('egyeves-a-bmi-fotoklub')).image.contentUrl,/rolunk-as-i-like-it-exhibition-montage\.webp$/);
 assert.match(records.find(x=>x.url.endsWith('/Horizont.03.Web_.pdf')).image.contentUrl,/horizont-far-away-owner-edition\.webp$/);
 assert.ok(records.some(x=>x.url==='https://smartmigrate.eu/sources'));
 assert.ok(!records.find(x=>x.url.includes('72177720337197802')).image);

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

 for(const [id,count] of [['ebredes',10],['euforia',2],['touch',2]]){
  const node=find('project-'+id);anchor('project-'+id);
  assert.equal(node.inLanguage,locale);
  assert.equal(node.hasPart.length,count);
  assert.ok(page.hasPart.some(x=>x['@id']===node['@id']));
  assert.ok(node.text.length>130&&node.isBasedOn.some(v=>v.startsWith('https://www.banhalmi.art/')));
  for(const entry of node.hasPart)anchor(getId(entry['@id']));
 }
 const touch=find('project-touch').hasPart;
 assert.deepEqual(touch.map(r=>r.about.startDate).sort(),['2024-02-14','2024-05-15']);
 assert.ok(touch.every(r=>r.uploadDate==='2026-10-28'));
 const ebredes=find('project-ebredes').hasPart;
 assert.equal(ebredes.filter(x=>x.isBasedOn.startsWith('https://she.life.hu/')).length,4);
 assert.equal(ebredes.find(x=>x.isBasedOn.includes('veol.hu')).datePublished,'2018-03-08');
 assert.equal(find('project-euforia').hasPart.find(x=>x['@id'].endsWith('#wikipedia-azahriah')).image.dateCreated,'2026-04-10');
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
 assert.equal(wiki.numberOfItems,6);
 const htmlIndex=html.slice(html.indexOf('id="wikipedia-uses"'),html.indexOf('id="public-reference-catalog"'));
 for(const {item} of wiki.itemListElement){
  assert.equal(item['@type'],'Person');
  anchor(getId(item.url));
  assert.ok(htmlIndex.includes('src="'+new URL(item.image.contentUrl).pathname+'"'));
  assert.ok(htmlIndex.includes('href="'+item.subjectOf.url.replaceAll('&','&amp;')+'"'));
  assert.ok(item.image.about.url.startsWith('https://commons.wikimedia.org/wiki/File:'));
  assert.equal(item.image.license,'https://creativecommons.org/licenses/by-sa/4.0/');
  assert.ok(item.image.about.creator.name.length>6);
  assert.equal(item.image.copyrightHolder[1].name,'Wikipedia contributors');
  assert.equal(item.image.about.copyrightHolder.name,item.image.about.creator.name);
 }
 assert.equal(new Set(wiki.itemListElement.map(x=>x.item.name)).size,6);
 const visit=find('story-peter-magyar-official-vienna-visit-2026');
 anchor(getId(visit['@id']));
 assert.equal(visit.startDate,'2026-05-21');
 assert.deepEqual(visit.subjectOf.map(x=>x.datePublished),['2026-05-24','2026-06-16']);
 assert.equal(visit.subjectOf[1].image.dateCreated,'2026-05-21');
 assert.equal(visit.subjectOf[1].image.creator.name,'Bánhalmi Norbert');
 assert.equal(visit.subjectOf[1].image.copyrightHolder.name,'Bánhalmi Norbert');
 assert.equal(visit.subjectOf[1].publisher.name,'Bécsi Napló');
 const novIndex=html.indexOf('id="published-vienna-1956-wreath-laying"');
 assert.ok(novIndex>0&&html.slice(novIndex,html.indexOf('</article>',novIndex)).includes('datetime="2026-11-09"'));
 const octoberIndex=html.indexOf('href="https://www.facebook.com/HunEmbassy.Becs/posts/pfbid0HsjDoV8ASs1oUX1',html.indexOf('id="public-reference-catalog"'));
 const octoberStart=html.lastIndexOf('<li class="public-reference-row"',octoberIndex);
 assert.ok(octoberIndex>0&&octoberStart>0&&html.slice(octoberStart,html.indexOf('</li>',octoberIndex)).includes('datetime="2026-10-20"'));
});
