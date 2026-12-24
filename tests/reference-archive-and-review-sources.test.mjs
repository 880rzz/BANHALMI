import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const site="https://www.banhalmiphotography.com", archives=["/references/","/de-at/referenzen/","/hu/referenciak/"], services=[["/portrait/","/lifestyle/","/event-photography/"],["/de-at/portrait/","/de-at/brand/","/de-at/eventfotografie/"],["/hu/portre/","/hu/brand/","/hu/rendezvenyfotozas/"]], cta=["References","Referenzen","Referenciák"], homes=["index.html","de-at/index.html","hu/index.html"], maps=["https://maps.app.goo.gl/QsMeDA8Bgq5yKxAo8","https://maps.app.goo.gl/nEvcjbCA1wmgQtXJA","https://www.google.com/maps?cid=2272502483364985043"], labels=["Customer reviews","Kundenbewertungen","Ügyfélértékelések"];
const read=f=>readFileSync(f,'utf8');
const nodes=html=>[...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].flatMap(([,raw])=>{const d=JSON.parse(raw);return d["@graph"]||[d];});
for(const [i,group] of services.entries()){
 const archive=site+archives[i];
 const page=read(archives[i].slice(1)+"index.html");
 const controls=page.match(/<h2 id="public-reference-title">[\s\S]*?<label class="reference-year-picker"/)?.[0];
 assert.ok(controls,archives[i]);
 assert.doesNotMatch(controls,/reference-service-navigation|reference-preview-note|public-reference-relationships\.json|\(JSON\)/);
 assert.ok(controls.includes('class="public-reference-intro"'),archives[i]);
 assert.match(page,/<link rel="alternate" href="\/public-reference-relationships\.json" type="application\/json"/);

 const pageSchema=nodes(page).find(x=>x["@id"]===archive+"#webpage");
 assert.equal(pageSchema["@type"],"CollectionPage");
 assert.equal(pageSchema.mainEntity["@id"],archive+"#public-reference-catalog");
 assert.deepEqual(pageSchema.relatedLink,group.map(p=>site+p));
 const feed=JSON.parse(read("public-reference-catalog.json"));
 assert.deepEqual(feed.subjectOf[i].relatedLink,pageSchema.relatedLink);
 for(const [j,route] of group.entries()){
  const html=read(route.slice(1)+"index.html"), main=html.match(/<main\b[^>]*>[\s\S]*?<\/main>/)[0];
  assert.equal(main.split('href="'+archives[i]+'"').length,2,route);
  const hero=main.match(/<section[^>]*data-service-first-fold[\s\S]*?<\/section>/)?.[0]||"";
  const nav=hero.match(/<nav class="service-hero-links"[^>]*>[\s\S]*?<\/nav>/)?.[0]||"";
  assert.ok(nav.includes('<a href="'+archives[i]+'">'+cta[i]+'</a>'),route);
  assert.ok(!main.includes('class="wrap service-closing"'),route);
  assert.ok(nav.includes('data-service-hero-monthly')&&nav.includes('data-service-hero-occasional')&&!nav.includes('class="btn'),route);
  assert.ok(!main.includes('href="'+archives[i]+'#')&&!main.includes("data-public-relationship-edge"));
  const graph=nodes(html), web=graph.find(x=>x["@id"]===site+route+"#webpage"), service=graph.find(x=>x["@id"]===site+route+"#service");
  assert.equal(web.relatedLink,archive); assert.equal(web.mainEntity["@id"],service["@id"]);
  assert.deepEqual([service.subjectOf].flat().map(x=>x["@id"]),j===2?[archive+"#webpage"]:[site+"/references/portfolio.pdf#document",archive+"#webpage"]);
 }
 const home=read(homes[i]), review=home.match(/<section class="trustindex-evidence"[^>]*>[\s\S]*?<\/section>/)[0];
 assert.ok(review.includes('aria-label="'+labels[i]+'"')&&review.includes('datetime="2026-12-23"'));
 assert.deepEqual([...review.matchAll(/href="([^"]+)"/g)].map(m=>m[1]).slice(0,3),maps);
 const numbers=[...review.matchAll(/<\/a><span> · 5[.,]0\/5 · (\d+)/g)].map(m=>Number(m[1]));
 assert.deepEqual(numbers,[122,738,9]); assert.match(review,/\b861\b/); assert.match(review,/\b860\b/);
 assert.doesNotMatch(review,/ratingValue|ratingCount|reviewCount|aggregateRating|itemprop/i);
 assert.ok(nodes(home).every(x=>!["Review","AggregateRating"].includes(x["@type"])&&!x.aggregateRating));
}
console.log("Nine localized service archive links, publication-first archive and machine discovery, and three dated review profiles verified.");

// Preserve historic public reference links, including arbitrary query and project fragment.
for (const [oldRoute,newRoute] of [['/event-references/','/references/'],['/hu/rendezvenyreferenciak/','/hu/referenciak/'],['/de-at/eventreferenzen/','/de-at/referenzen/']]) {
  const alias=readFileSync('.'+oldRoute+'index.html','utf8');
  assert.ok(alias.includes('window.location.replace("'+newRoute+'"+window.location.search+window.location.hash)'));
  assert.ok(alias.includes('content="0;url='+newRoute+'"'));
  assert.ok(alias.includes('https://www.banhalmiphotography.com'+newRoute+'"'));
  const dest=readFileSync('.'+newRoute+'index.html','utf8');
  assert.ok(dest.includes('id="event-references"'));
  assert.ok(dest.includes('https://www.banhalmiphotography.com'+newRoute+'"'));
  const sitemap=readFileSync('sitemap.xml','utf8');
  assert.ok(!sitemap.includes('https://www.banhalmiphotography.com'+oldRoute+'<'));
  assert.ok(sitemap.includes('https://www.banhalmiphotography.com'+newRoute+'<'));
}
