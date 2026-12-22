import fs from 'node:fs';
import assert from 'node:assert/strict';
import {assertRetiredCreativeBridges,readRoute,retiredCreativeRoutes} from '../tools/retired-creative-routes.mjs';

assertRetiredCreativeBridges();
for(const {quote} of retiredCreativeRoutes){
  const html=readRoute(quote);
  assert.doesNotMatch(html,/<input\b[^>]*\bvalue=["']fine-art["']/i,quote+': no fourth commercial choice');
  for(const [,raw] of html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)){
    const data=JSON.parse(raw);
    if(data['@type']==='OfferCatalog'){
      assert.ok(data.itemListElement?.length>0,quote+': other quote components remain public');
      assert.doesNotMatch(JSON.stringify(data),/professional artist portfolio|művészek és előadók szakmai portfóliócsomagja|professionelle fotografie für kunstschaffende|artistic nude/i,quote+': no price for retired offers or archival works');
    }
  }
}
for(const file of ['pricing.json','pricing-huf.json']){
  const pricing=JSON.parse(fs.readFileSync(file,'utf8'));
  assert.ok(pricing.services.length>0,file+': ordinary price data remains');
  assert.ok(!pricing.services.some(s=>s.id==='fine-art'),file+': no fourth price list');
}
console.log('Retired Fine Art: three localized transfers, ordinary portrait and brand options, independent ART and no retired calculator pricing.');
