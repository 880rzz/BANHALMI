import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Search/AI structured data must describe user-visible service content.
// The standalone three-language FAQ already publishes full human-visible
// Q&A; measured service landing pages must not manufacture hidden FAQs.
const base = 'https://www.banhalmiphotography.com';
const cases = [
  ['portrait/index.html','/portrait/'],
  ['hu/portre/index.html','/hu/portre/'],
  ['de-at/portrait/index.html','/de-at/portrait/'],
  ['lifestyle/index.html','/lifestyle/'],
  ['hu/brand/index.html','/hu/brand/'],
  ['de-at/brand/index.html','/de-at/brand/']
];

for (const [file, route] of cases) {
  const html = readFileSync(file, 'utf8');
  const scripts = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((m) => JSON.parse(m[1]));
  const nodes = scripts.flatMap((s) => s['@graph'] || [s]);
  assert.equal(nodes.filter((n) => n['@type'] === 'FAQPage').length, 0,
    file + ': unsupported FAQPage with no visible Q&A reintroduced');
  assert.equal(nodes.filter((n) => n['@type'] === 'Service').length, 1,
    file + ': preserve exactly one localized Service node');
  assert.ok(html.includes('href="' + base + route + '" rel="canonical"'),
    file + ': preserve localized self canonical');
  assert.ok(html.includes('<h1'), file + ': preserve human-readable service heading');
  assert.ok(html.includes('Q56391118'), file + ': preserve canonical Person authority');
}

for (const [file, route] of [
  ['faq/index.html','/faq/'],
  ['hu/gyik/index.html','/hu/gyik/'],
  ['de-at/faq/index.html','/de-at/faq/']
]) {
  const html = readFileSync(file, 'utf8');
  assert.ok(html.includes('href="' + base + route + '" rel="canonical"'),
    file + ': standalone FAQ self canonical missing');
  const nodes = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((m) => JSON.parse(m[1])).flatMap((s) => s['@graph'] || [s]);
  const faqNodes = nodes.filter((n) => n['@type'] === 'FAQPage');
  assert.equal(faqNodes.length, 1, file + ': standalone visible FAQ source missing');
  assert.equal(faqNodes[0].mainEntity.length, 41,
    file + ': retain prior answers including client AI-editing and appointment availability answers');
  const editingQuestion = {
    '/faq/': 'May I edit the delivered photographs using AI?',
    '/hu/gyik/': 'Módosíthatom az átadott képeket mesterséges intelligenciával?',
    '/de-at/faq/': 'Darf ich die gelieferten Fotos mit KI bearbeiten?'
  }[route];
  assert.ok(faqNodes[0].mainEntity.some((node) => node.name === editingQuestion),
    file + ': client AI-editing answer missing');
  assert.ok(html.includes('<summary>' + editingQuestion + '</summary><p>'),
    file + ': client AI-editing answer is not visible');
}
console.log('AEO structured-data visibility contract PASS: 6 service pages use Service, 3 FAQ pages publish visible answers.');

for(const [file,oneOff,monthly,question] of [
  ['faq/index.html','/requestaquote/','/monthly-photography/','Is this a one-off shoot or can we work together over time?'],
  ['hu/gyik/index.html','/hu/ajanlatkeres/','/hu/havi-ceges-fotokeret/','Egyszeri fotózásról van szó, vagy hosszabb együttműködésről?'],
  ['de-at/faq/index.html','/de-at/anfrage/','/de-at/fotografie-monatskontingent/','Geht es um einen einzelnen Termin oder um eine längere Zusammenarbeit?']
]){
  const source=readFileSync(file,'utf8');
  const opening='<summary>'+question+'</summary><p>';
  const answer=source.slice(source.indexOf(opening)+opening.length,source.indexOf('</p>',source.indexOf(opening)));
  assert.ok(answer.includes('href="'+oneOff+'"')&&answer.includes('href="'+monthly+'"'),file+': localized choice links missing');
  assert.match(answer,/150/);
  assert.match(answer,/200/);
  assert.match(answer,/20%/);
  assert.match(answer,/3, 6/);
  assert.match(answer,/no minimum|without a minimum|minimum óraszám nélkül|ohne Mindeststunden/);
}
