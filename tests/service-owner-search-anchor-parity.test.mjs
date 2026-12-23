import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Evidence-limited internal-link test, not a claim of Google or AI ranking gains.
// GSC 2026-10-22..2026-11-18: target commercial queries were shown on
// homepages. This preserves owners while clarifying anchor phrases.
const sites = [
  { path: 'index.html', labels: [
    ['/portrait/', 'Portrait Photography'],
    ['/lifestyle/', 'Brand Photography'],
    ['/event-photography/', 'Event Photography']
  ]},
  { path: 'hu/index.html', labels: [
    ['/hu/portre/', 'Portréfotózás'],
    ['/hu/brand/', 'Brandfotózás'],
    ['/hu/rendezvenyfotozas/', 'Rendezvényfotózás']
  ]},
  { path: 'de-at/index.html', labels: [
    ['/de-at/portrait/', 'Porträtfotografie'],
    ['/de-at/brand/', 'Brandfotografie'],
    ['/de-at/eventfotografie/', 'Eventfotografie']
  ]}
];
const protectedTitles = {
  'index.html':'BANHALMI | Visual positioning & photography | Vienna–Budapest',
  'hu/index.html':'BANHALMI | Vizuális pozicionálás és fotózás | Bécs–Budapest',
  'de-at/index.html':'BANHALMI | Visuelle Positionierung & Fotografie | Wien–Budapest'
};
for(const site of sites) {
  const html=readFileSync(site.path,'utf8');
  const block=html.match(/<section id="services"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(block,site.path+': service cards missing');
  assert.doesNotMatch(html,/<p[^>]+data-service-owner-links\b/,site.path+': removed quick links must not return');
  const links=[...block.matchAll(/<a class="card reveal" href="([^"]+)"><h3>([^<]+)<\/h3>/g)];
  assert.equal(links.length,3,site.path+': must preserve three accessible service owners');
  assert.deepEqual(links.map(m=>[m[1],m[2]]),site.labels,site.path+': wrong localized semantic owner');
  assert.match(html,/<h1\b[^>]*>[\s\S]*?<\/h1>/i,site.path+': hero missing');
  assert.ok(html.includes('<title>'+protectedTitles[site.path]+'</title>'),site.path+': protected title changed');
  assert.ok(html.includes('rel="canonical"'),site.path+': canonical missing');
  for(const [url] of site.labels) {
    const target=readFileSync('.'+url+'index.html','utf8');
    assert.ok(target.includes('https://www.banhalmiphotography.com'+url),url+': target canonical source missing');
  }
}
console.log('Search-intent link anchor parity PASS: 9 localized owners, unchanged protected homepage titles.');
