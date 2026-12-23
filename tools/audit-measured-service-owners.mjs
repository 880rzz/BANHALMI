import fs from 'node:fs';
import assert from 'node:assert/strict';
const routing=JSON.parse(fs.readFileSync('service-owner-routing.json','utf8'));
assert.deepEqual(routing.measurementWindow,['2026-08-24','2026-10-22']);
assert.match(routing.rules.method,/never.*redirect/i);
const read=p=>fs.readFileSync(p,'utf8');
const clean=s=>s.replace(/<[^>]+>/g,'').replaceAll('&amp;','&');
for(const [locale,home] of [['en','index.html'],['hu','hu/index.html'],['de','de-at/index.html']]){
 const html=read(home);
 const block=html.match(/<section id="services"[^>]*>([\s\S]*?)<\/section>/)?.[1];
 assert.ok(block,`${home}: service cards missing`);
 assert.doesNotMatch(html,/<p[^>]+data-service-owner-links\b/,`${home}: repeated quick links must stay removed`);
 const links=[...block.matchAll(/<a class="card reveal" href="([^"]+)"><h3>/g)].map(m=>m[1]);
 assert.equal(links.length,3);
 for(const owner of routing.owners){
  const route=owner.routes[locale];assert.ok(links.includes(route),`${home}: missing ${owner.service}`);
  const target=read(route.slice(1)+'index.html');
  assert.ok(target.includes(`href="https://www.banhalmiphotography.com${route}" rel="canonical"`));
  const scripts=[...target.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
  if(owner.service==='portrait'||owner.service==='brand'){
   const heading=clean(target.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)[1]);
   const web=scripts.find(x=>x['@type']==='WebPage');assert.equal(web.headline,heading,`${route}: headline mismatch`);
   if(owner.service==='portrait'){
    const approved={en:'Personal portraits, headshots and executive portraits',hu:'Személyes, üzleti és executive portréfotózás',de:'Persönliche Porträts, Headshots und Executive-Porträts'};
    assert.equal(heading,approved[locale],`${route}: buyer-facing portrait H1 must match the approved first-fold wording`);
    assert.match(target.match(/<title>(.*?)<\/title>/)?.[1]||'',/portr|headshot/i,`${route}: portrait intent must remain in title`);
   }else assert.match(heading,/brand/i);
  }
  if(owner.service!=='event'){
   const service=scripts.find(x=>x['@type']==='Service');assert.ok(service.alternateName.length>=3,`${route}: localized aliases missing`);
  }
 }
}
assert.ok(read('llms.txt').includes('https://www.banhalmiphotography.com/service-owner-routing.json'));
console.log('Measured service-owner audit PASS: localized service-card links, live targets, self-canonicals, six explicit H1/headline pairs and six Service alias sets.');
