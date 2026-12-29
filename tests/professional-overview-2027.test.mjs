import assert from 'node:assert/strict';
import fs from 'node:fs';
const get = (p) => fs.readFileSync(p, 'utf8');
const origin = 'https://www.banhalmiphotography.com';
const map = JSON.parse(get('data/machine-core.json')).serviceOverview2027;
const homes = { en:'index.html', 'de-AT':'de-at/index.html', 'hu-HU':'hu/index.html' };
for (const [locale, url] of Object.entries(map)) {
  const path = new URL(url).pathname;
  const src = get('.' + path + 'index.html');
  assert.match(src, new RegExp(`<html lang="${locale}">`));
  assert.equal((src.match(/<h1(?: |>|\s)/g) || []).length, 1);
  assert(src.includes(`rel="canonical" href="${url}"`));
  assert(get(homes[locale]).includes(`href="${path}"`));
  assert(get('sitemap.xml').includes(`<loc>${url}</loc>`));
  for (const [lang, peer] of [...Object.entries(map), ['x-default', map.en]]) {
    assert(src.includes(`hreflang="${lang}" href="${peer}"`));
  }
  for (const key of ['services','production','references','team']) {
    assert(src.includes(`href="#${key}"`) && src.includes(`id="${key}"`));
  }
  const graph = JSON.parse(src.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph'];
  assert.equal(graph[0]['@type'], 'CollectionPage');
  const mentions = graph[0].mentions;
  assert.deepEqual(mentions.filter((x) => x['@id']).map((x) => x['@id']), ['https://www.banhalmi.art/#about', 'https://www.vikospeier.com/#person']);
  assert.deepEqual(mentions.filter((x) => x.url).map(({ url }) => url), [origin + '/references/portfolio.pdf', 'https://www.flickr.com/photos/vipach/albums/']);
  assert(src.includes('>' + mentions[3].name + '</a>'), 'Use the same visible and schema reference label');
  assert.equal(graph[0].publisher['@id'], origin+'/#organization');
  assert.equal(graph[1].itemListElement.length, 3);
  for (const item of graph[1].itemListElement) {
    const target = new URL(item.url);
    assert.equal(target.origin, origin);
    assert(fs.existsSync('.'+target.pathname+'index.html'));
    assert(src.includes(`href="${target.pathname}"`));
  }
  const references = src.match(/<section\b[^>]+id="references"[\s\S]+?<\/section>/)?.[0];
  assert(references, 'Keep a reference section');
  assert.equal((references.match(/<article>/g) ?? []).length, 2);
  assert(references.includes('href="/references/portfolio.pdf"'));
  assert.equal((references.match(/href="https:\/\/www\.flickr\.com\/photos\/vipach\/albums\//g) ?? []).length, 1);
  assert(references.includes('href="https://www.flickr.com/photos/vipach/albums/"'));
  assert(references.includes('/#budapest-institutional-references"'));
  const production = src.match(/<section\b[^>]+id="production"[\s\S]+?<\/section>/)?.[0];
  const team = src.match(/<section\b[^>]+id="team"[\s\S]+?<\/section>/)?.[0];
  const principle = production?.match(/<p data-production-principle="">((?:[^<]|<\/?strong(?: data-editorial-emphasis="")?>)+)<\/p>/)?.[1]?.replace(/<\/?strong(?: data-editorial-emphasis="")?>/g, '');
  assert(principle && principle.includes('?'), 'Start with the intended outcome');
  const model = team?.match(/<div class="prose" data-team-model="">([\s\S]+?)<\/div>/)?.[1];
  assert(model && model.includes('href="https://vipach.at/"'));
  assert(model.includes('href="https://www.milcclub.com/ambassadors"'));
  assert(!/mailto:|tel:|drive\.google|dropbox|@norbertbanhalmi/i.test(model), 'Team summary contains only public evidence links');
  for (const m of ['llms.txt', 'llms-full.txt', 'ai.txt']) assert(get(m).includes(url));
}
console.log('2027 professional client overview: three reachable editions, registered service owners, local navigation, schema, discoverability and portfolio parity.');
