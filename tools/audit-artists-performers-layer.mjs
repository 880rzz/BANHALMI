import fs from 'node:fs';
import assert from 'node:assert/strict';
import {assertRetiredCreativeBridges,readRoute,retiredCreativeRoutes} from './retired-creative-routes.mjs';

const read=p=>fs.readFileSync(p,'utf8');
const json=p=>JSON.parse(read(p));
assertRetiredCreativeBridges();
const core=json('data/machine-core.json');
const intent=json('customer-intent-model.json');
const needs=json('customer-needs.json');
const pricing=json('pricing.json');
assert.deepEqual(new Set(core.serviceModel.services.map(s=>s.id)),new Set(['executive-portrait','professional-headshot','brand-photography','c-level-event']));
for(const token of ['Actor headshot photography','Dance photography','Performing artist portfolio photography','Model portfolio photography','Editorial portrait photography']){
  assert.ok(core.person.specialisms.includes(token),'preserve a verified speciality, not a fourth product: '+token);
}
for(const [id,dest] of [
  ['actor-casting-portfolio','portrait'],
  ['dance-performing-artist-portfolio','portrait'],
  ['model-editorial-portfolio','brand']
]){
  for(const rows of [intent.intents,needs.needs]){
    const record=rows.find(x=>x.id===id);
    assert.equal(record?.serviceContext,dest,id+': map to established service');
    const entries=Object.values(record.visibleEntryPoints||{});
    assert.equal(entries.length,3,id+': preserve three localized destinations');
    for(const entry of entries){
      const url=new URL(entry);
      assert.equal(url.origin,'https://www.banhalmiphotography.com');
      assert.ok(retiredCreativeRoutes.some(row=>row[dest]===url.pathname),id+': canonical service not a legacy page');
    }
    assert.ok(!JSON.stringify(record.quoteEntryPoints||{}).includes('fine-art'),id+': stale price handoff');
  }
}
assert.ok(!pricing.services.some(s=>s.id==='fine-art'));
assert.ok(!Object.keys(pricing.priceComponentsGrossEUR).some(key=>/^fineArt|FineArt$/.test(key)));
for(const {portrait,brand,old} of retiredCreativeRoutes){
  assert.match(readRoute(portrait),/actor|színész|Schauspiel/i,portrait+': professional artist portrait intent remains visible');
  assert.match(readRoute(brand),/visual concept|képi koncepció|Bildkonzept/i,brand+': creative concept remains visible as Brand');
  assert.doesNotMatch(readRoute(old),/OfferCatalog|data-fine-art-pricing|data-professional-package-inclusions/);
}
assert.ok(read('tools/generate-machine-projections.mjs').includes('core.serviceModel.services.map'));
assert.ok(read('tools/harden-production-artifact.mjs').includes('generateMachineProjections(root)'));
console.log('Retired Artists & Performers package: distinct audience routing, archived ART and canonical machine projections verified.');
