import fs from 'node:fs';
import assert from 'node:assert/strict';
export const serviceRoutes=['portrait','lifestyle','event-photography','fine-art','hu/portre','hu/brand','hu/rendezvenyfotozas','hu/muveszi-fotografia','de-at/portrait','de-at/brand','de-at/eventfotografie','de-at/fine-art'];
export const quoteRoutes=['requestaquote','hu/ajanlatkeres','de-at/anfrage'];
for(const route of [...serviceRoutes,...quoteRoutes]){
 const html=fs.readFileSync(`${route}/index.html`,'utf8');
 const match=serviceRoutes.includes(route)?html.match(/<details\b[^>]*data-pricing-disclosure="service"[^>]*>[\s\S]*?<\/details>/):null;
 if(serviceRoutes.includes(route)){
  assert.ok(match,`${route}: missing pricing disclosure`);
  assert.ok(!/\bopen(?:\s|=|>)/.test(match[0].split('>')[0]+'>'),`${route}: pricing must start closed`);
  const summary=match[0].match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/)?.[1];
  assert.ok(summary && !/€|\bFt\b|\bHUF\b/.test(summary),`${route}: summary must introduce options without a price anchor`);
  assert.ok(/€|\bFt\b/.test(match[0]),`${route}: preserve prices in source HTML`);
  const priceBlocks=[...html.matchAll(/<div class="(?:service-price-examples|executive-investment-note)"/g)];
  assert.ok(priceBlocks.length>0);
  for(const block of priceBlocks)assert.ok(block.index>match.index && block.index<match.index+match[0].length,`${route}: prices escaped disclosure`);
  const main=html.indexOf('<main id="main">');
  const heroEnd=html.indexOf('</section>',main)+'</section>'.length;
  assert.ok(main>=0 && heroEnd>main,`${route}: service hero must exist`);
  // Pricing belongs to the single closed disclosure at the bottom of the service page.
  // It must follow the hero and remain structurally contained in that section;
  // it is not required to sit immediately below the hero.
  assert.ok(match.index>heroEnd,`${route}: pricing cannot interrupt hero`);
  assert.ok(match[0].startsWith('<details'),`${route}: pricing disclosure must remain native and closed`);
  assert.equal((html.match(/data-pricing-disclosure="service"/g)||[]).length,1,`${route}: only one service pricing disclosure allowed`);
 }else{
  const main=html.indexOf('<main id="main">');
  const heroEnd=html.indexOf('</section>',html.indexOf('class="quote-hero"'))+'</section>'.length;
  const overview=html.indexOf('<section class="quote-pricing-overview"');
  const calculator=html.match(/<details class="quote-calculator-disclosure" id="quote-calculator">/);
  assert.ok(main>=0&&overview>heroEnd,`${route}: clear price overview must follow the hero`);
  assert.ok(calculator,`${route}: optional calculator disclosure missing`);
  assert.ok(calculator.index>heroEnd&&calculator.index<overview,`${route}: closed calculator must be between intro and popular packages`);
  const overviewHTML=html.slice(overview,html.indexOf('</section>',overview)+'</section>'.length);
  const opening=html.slice(calculator.index,html.indexOf('>',calculator.index)+1);
  assert.ok(!/\bopen(?:\s|=|>)/.test(opening),`${route}: calculator must start closed`);
  assert.ok(/<div class="quote-price-cards">[\s\S]*?<(?:a|article) class="quote-price-card"[\s\S]*?<\/(?:a|article)>[\s\S]*?<(?:a|article) class="quote-price-card"[\s\S]*?<\/(?:a|article)>[\s\S]*?<(?:a|article) class="quote-price-card"[\s\S]*?<\/(?:a|article)>[\s\S]*?<(?:a|article) class="quote-price-card"/.test(overviewHTML),`${route}: four simple prices must remain visible outside the calculator`);
  assert.ok((html.match(/<a class="quote-price-card" href="[^"]+\?service=/g)||[]).length===4,`${route}: overview cards must deep-link into the calculator with service context`);
  assert.ok(!/Personal Fine Art|artistic nude/i.test(overviewHTML),`${route}: private commission price leaked into professional overview`);
  assert.ok(html.indexOf('</form>')>calculator.index && html.indexOf('</form>')<overview,`${route}: form must remain in the optional calculator`);
  for(const marker of ['data-smart-quote','data-estimate-gross','data-download-quote-pdf'])assert.ok(html.includes(marker));
 }
 for(const script of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g))JSON.parse(script[1]);
}
console.log('Pricing disclosure audit passed: 15 localized pages, closed native panels, pricing at the service-page end, retained calculator and JSON-LD.');

// On Brand only, the concise scope choice is always visible; the existing
// closed disclosure still owns the focused portrait price and tax details.
const brandContract = JSON.parse(fs.readFileSync('personal-branding-intent.json', 'utf8'));
const grossPricing = JSON.parse(fs.readFileSync('pricing.json', 'utf8'));
const brandService = grossPricing.services.find(service => service.id === 'brand-visual-positioning');
const startingPackage = brandService.packages.find(pkg => pkg.code === 'brand120');
const [positioning, library] = brandContract.recommendedPackagesAustria;
assert.equal(positioning.durationMinutes, startingPackage.durationMinutes);
assert.equal(positioning.orientationPriceEURFrom, startingPackage.grossEUR);
assert.equal(positioning.includedRetouchedImagesTotalPerProject, brandService.includedRetouchedImages);
assert.equal(library.publicFixedPrice, false);
for (const [route, quote, contact, price, retouch] of [
  ['lifestyle', '/requestaquote/', '/contact/#contact-form', '€790', 'three retouched photographs'],
  ['hu/brand', '/hu/ajanlatkeres/', '/hu/kapcsolat/#message', '316 000 Ft-tól (€790)', 'három retusált képet'],
  ['de-at/brand', '/de-at/anfrage/', '/de-at/kontakt/#kontaktformular', '€790', 'drei retuschierte Fotos'],
]) {
  const html = fs.readFileSync(route + '/index.html', 'utf8');
  const scope = html.match(/<div class="prose" data-brand-scope-comparison="true"[\s\S]*?<\/div>/);
  assert.ok(scope && scope.index < html.indexOf('<details class="quote-decision-guide" data-pricing-disclosure="service">'), route + ': scope must be visible before the pricing disclosure');
  const standard = scope[0].match(/<p[^>]*data-brand-positioning="brand120">[\s\S]*?<\/p>/)?.[0];
  const bespoke = scope[0].match(/<p[^>]*data-brand-visual-library="custom">[\s\S]*?<\/p>/)?.[0];
  assert.ok(standard && standard.includes(price) && standard.includes(retouch) && standard.includes('120'), route + ': match the source package');
  assert.ok(bespoke && bespoke.includes('Executive Visual Library') && !/€|\bFt\b/.test(bespoke), route + ': never assign the base price to the custom library');
  assert.ok(scope[0].includes(quote + '?service=brand&amp;brand_duration=brand120#quote-calculator'));
  assert.ok(scope[0].includes(contact));
}
