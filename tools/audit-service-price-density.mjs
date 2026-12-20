import fs from 'node:fs';
import assert from 'node:assert/strict';

const pages = [
  'portrait/index.html', 'lifestyle/index.html', 'event-photography/index.html', 'fine-art/index.html',
  'hu/portre/index.html', 'hu/brand/index.html', 'hu/rendezvenyfotozas/index.html', 'hu/muveszi-fotografia/index.html',
  'de-at/portrait/index.html', 'de-at/brand/index.html', 'de-at/eventfotografie/index.html', 'de-at/fine-art/index.html',
];

const pricing = JSON.parse(fs.readFileSync('pricing.json', 'utf8'));
const packages = new Map(pricing.services.flatMap(s => s.packages ?? []).map(p => [p.code,p.grossEUR]));
packages.set('eventBusiness',pricing.priceComponentsGrossEUR.businessEventEntry);
function text(html) {
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&#8364;|&euro;/gi, '€');
}
function uniqueAmounts(visible,file) {
  const values = (visible.match(/€[\s\u00a0]?\d[\d., ]*|\d[\d., ]*[\s\u00a0]?(?:€|Ft|HUF)/g) || [])
    .map(v => [v.replace(/[^\d]/g,''),v.includes('€')?'EUR':'HUF'].join(' '));
  assert.equal(new Set(values).size,values.length,
    `${file}: a price repeats in the same view (${values.filter((v,i)=>values.indexOf(v)!==i)})`);
  assert.ok(values.length > 0, `${file}: no reference prices found`);
}
function omitClosedDetails(html) {
  const tokens = html.matchAll(/<\/?details\b[^>]*>/gi);
  let stop=0, depth=0, output='';
  for (const token of tokens) {
    if (!depth) output += html.slice(stop,token.index);
    if (token[0].startsWith('</')) depth--;
    else depth++;
    stop=token.index+token[0].length;
  }
  return output + html.slice(stop);
}
for (const file of pages) {
  const html = fs.readFileSync(file, 'utf8');
  // Keep the new opening reference accurate and the default screen free of
  // repeats. A later native package disclosure remains a separate detail view.
  uniqueAmounts(text(omitClosedDetails(html)), file+' default view');
  const starting = [...html.matchAll(/data-decision-price="([^"]+)">([^<]+)<\/strong>/g)];
  const required = /(?:portre|portrait)\//.test(file)?['headshotcv','brand60']
    : /(?:lifestyle|brand)\//.test(file)?['brand120']
    : /(?:event-photography|rendezvenyfotozas|eventfotografie)\//.test(file)?['eventBusiness','event60']:['art60'];
  assert.deepEqual(starting.map(m=>m[1]),required,file+' opening price keys must match the service');
  for (const [,key,value] of starting) {
    assert.equal(Number(value.replace(/[^\d]/g,'')), packages.get(key), file+' wrong authoritative price for '+key);
  }
  const disclosure = html.match(/<details\b[^>]*data-pricing-disclosure="service"[^>]*>[\s\S]*?<\/details>/)?.[0];
  assert.ok(disclosure,file+' detailed prices are missing');
  uniqueAmounts(text(disclosure), file+' package detail');
}
console.log(`Service price density and authoritative opening price checks passed for ${pages.length} HU/EN/DE pages.`);
