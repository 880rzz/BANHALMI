import assert from 'node:assert/strict';
import fs from 'node:fs';

const origin='https://www.banhalmiphotography.com';
export const retiredCreativeRoutes=[
  {locale:'en',old:'/fine-art/',portrait:'/portrait/',brand:'/lifestyle/',art:'https://www.banhalmi.art/#works',quote:'/requestaquote/'},
  {locale:'hu-HU',old:'/hu/muveszi-fotografia/',portrait:'/hu/portre/',brand:'/hu/brand/',art:'https://www.banhalmi.art/hu/#works',quote:'/hu/ajanlatkeres/'},
  {locale:'de-AT',old:'/de-at/fine-art/',portrait:'/de-at/portrait/',brand:'/de-at/brand/',art:'https://www.banhalmi.art/de-at/#works',quote:'/de-at/anfrage/'}
];
export const readRoute=path=>fs.readFileSync(path.slice(1)+'index.html','utf8');

export function assertRetiredCreativeBridges(){
  const sitemap=fs.readFileSync('sitemap.xml','utf8');
  for(const {locale,old,portrait,brand,art,quote} of retiredCreativeRoutes){
    const bridge=readRoute(old), target=origin+portrait;
    assert.ok(bridge.includes('lang="'+locale+'"'),old+': locale is retained');
    const refresh=bridge.match(/<meta http-equiv="refresh" content="0;url=([^"]+)">/)?.[1];
    assert.ok(refresh,old+': discoverable static transfer');
    assert.equal(new URL(refresh,origin+old).href,target,old+': transfer to the same-language portrait');
    assert.ok(bridge.includes('rel="canonical" href="'+target+'"'),old+': use the same canonical as the transfer');
    assert.ok(!sitemap.includes('<loc>'+origin+old+'</loc>'),old+': retired route absent from sitemap');
    for(const href of [portrait,brand,art])assert.ok(bridge.includes('href="'+href+'"'),old+': visible fallback for '+href);
    assert.doesNotMatch(bridge,/<form\b|OfferCatalog|data-pricing-disclosure|[€]|\b(?:690|990|1290)\s+(?:EUR|gross)|service=fine-art/,old+': old page makes no sale or quote promise');
    const portraitPage=readRoute(portrait),brandPage=readRoute(brand);
    assert.ok(portraitPage.includes('id="professional-portfolio"'),portrait+': professional portrait landing');
    assert.ok(brandPage.includes('id="art-directed-concept"'),brand+': brand concept landing');
    assert.ok(portraitPage.includes(quote+'?service=portrait#quote-calculator'),portrait+': ordinary Portrait handoff');
  }
}
