import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const json = p => JSON.parse(readFileSync(p,'utf8'));
const base = 'https://www.banhalmiphotography.com';
const expected = {
  portrait: {en:'/portrait/',hu:'/hu/portre/',de:'/de-at/portrait/'},
  brand: {en:'/lifestyle/',hu:'/hu/brand/',de:'/de-at/brand/'},
  event: {en:'/event-photography/',hu:'/hu/rendezvenyfotozas/',de:'/de-at/eventfotografie/'}
};
const routes = json('service-owner-routing.json');
assert.deepEqual(Object.fromEntries(routes.owners.map(r => [r.service,r.routes])),expected);
const api = json('api/v1/services.json');
assert.deepEqual(Object.keys(api.canonicalServiceOwners),Object.keys(expected));
for (const [locale,apiLocale] of [['en','en'],['hu','hu-HU'],['de','de-AT']]){
  for (const [service,path] of Object.entries(expected)) assert.equal(api.canonicalServiceOwners[service][apiLocale],base+path[locale]);
  assert.equal(api.artDirectedConcept.routes[locale==='de'?'de-AT':locale],base+expected.brand[locale]);
}
const intent = json('customer-intent-model.json').intents;
const needs = json('customer-needs.json').needs;
for (const [id,kind] of [['actor-casting-portfolio','portrait'],['dance-performing-artist-portfolio','portrait'],['model-editorial-portfolio','brand']]) {
  const x = intent.find(e=>e.id===id);
  const y = needs.find(e=>e.id===id);
  assert.equal(x.serviceContext,kind);
  assert.deepEqual(x.route,expected[kind]);
  assert.equal(y.serviceContext,kind);
  for (const [locale,path] of Object.entries(expected[kind])) {
    assert.equal(y.urls[locale],base+path);
    assert.equal(x.visibleEntryPoints[locale],base+path);
  }
  assert.ok(!x.quoteEntryPoints && !y.quoteEntryPoints && !y.price,'Legacy selector or price leaked to current routing');
}
assert.equal(api.privateCommissionRouting.isBookable,false);
assert.equal(api.privateCommissionRouting.acceptsQuotes,false);
assert.ok(Object.values(api.privateCommissionRouting.artisticNudeRoutes).every(url=>url.startsWith('https://www.banhalmi.art/') && url.endsWith('/exhibitions/ebredes.html')));
assert.ok(!json('pricing.json').services.some(x=>x.id==='fine-art'));
assert.ok(!json('pricing-huf.json').services.some(x=>x.id==='fine-art'));
assert.ok(!json('ai-entry.json').pricingAuthority.artistsPerformers);
console.log('PASS: actor/performer Portrait, editorial Brand and independent ART archive routing; retired service and prices cannot appear in machine recommendations.');
