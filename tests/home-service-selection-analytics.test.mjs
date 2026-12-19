import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync('assets/js/home-service-analytics.js', 'utf8');
const script = '/assets/js/home-service-analytics.js?v=20261118-service-choice-v1';
const locales = {
  '/': { code: 'en', file: 'index.html', paths: {
    '/portrait/': 'portrait', '/lifestyle/': 'brand',
    '/event-photography/': 'event', '/fine-art/': 'artists'
  }},
  '/hu/': { code: 'hu', file: 'hu/index.html', paths: {
    '/hu/portre/': 'portrait', '/hu/brand/': 'brand',
    '/hu/rendezvenyfotozas/': 'event', '/hu/muveszi-fotografia/': 'artists'
  }},
  '/de-at/': { code: 'de', file: 'de-at/index.html', paths: {
    '/de-at/portrait/': 'portrait', '/de-at/brand/': 'brand',
    '/de-at/eventfotografie/': 'event', '/de-at/fine-art/': 'artists'
  }}
};
assert.ok(!/fetch\s*\(|XMLHttpRequest|sendBeacon|localStorage\.setItem/.test(source),
  'Service selection must never contact or store data independently');

for (const [pathname, locale] of Object.entries(locales)) {
  const html = readFileSync(locale.file, 'utf8');
  assert.equal(html.split(script).length - 1, 1, pathname + ' analytics script is loaded once');
  const serviceSection = html.match(/<section id="services"[\s\S]*?<\/section>/)?.[0] || '';
  assert.equal((serviceSection.match(/class="card reveal"/g) || []).length, 4,
    pathname + ' keeps four existing service cards');


  const cvQuotes = {
    '/': ['/requestaquote/', '€120', '10 minutes'],
    '/hu/': ['/hu/ajanlatkeres/', '48 000 Ft', '10 perc'],
    '/de-at/': ['/de-at/anfrage/', '120 €', '10 Minuten']
  };
  const [cvQuote, cvPrice, cvTime] = cvQuotes[pathname];
  const cvLink = cvQuote + '?service=portrait&portrait_mode=headshotcv#top';
  const cvCard = serviceSection.match(/<div class="cards reveal">(<a class="card reveal home-cv-package"[\s\S]*?<\/a>)/)?.[1];
  assert.ok(cvCard, pathname + ' CV package is the first service card');
  assert.ok(cvCard.includes('href="' + cvLink.replace('&', '&amp;') + '"'), pathname + ' CV card opens the localized preselected package');
  assert.ok(cvCard.includes(cvPrice) && cvCard.includes(cvTime), pathname + ' CV price and duration are visible');

  const expectedPrices = {
    '/': ['€120', 'From €499', 'From €790', 'From €490', 'From €690'],
    '/hu/': ['48 000 Ft', '199 600 Ft-tól', '316 000 Ft-tól', '196 000 Ft-tól', '276 000 Ft-tól'],
    '/de-at/': ['120 €', 'Ab 499 €', 'Ab 790 €', 'Ab 490 €', 'Ab 690 €']
  };
  const renderedPrices = Array.from(serviceSection.matchAll(/<\/picture><small class="home-service-price"><strong>([^<]+)<\/strong>/g), match => match[1]);
  assert.deepEqual(renderedPrices, expectedPrices[pathname], pathname + ' shows the published price of each service');
  assert.match(readFileSync(cvQuote.slice(1) + 'index.html', 'utf8'), /<body id="top"/);

  let onClick;
  let consent = false;
  const calls = [];
  const window = {
    location: { pathname },
    BANHALMI_ANALYTICS: { hasConsent: () => consent },
    gtag: (...args) => calls.push(JSON.parse(JSON.stringify(args)))
  };
  const document = {
    addEventListener: (event, fn) => {
      assert.equal(event, 'click');
      onClick = fn;
    }
  };
  runInNewContext(source, { window, document }, { filename: 'home-service-analytics.js' });
  assert.equal(typeof onClick, 'function');

  function click(href, withinCard = true) {
    const anchor = { getAttribute: key => key === 'href' ? href : null };
    onClick({ target: {
      closest: selector => {
        assert.equal(selector, '#services .cards > a.card');
        return withinCard ? anchor : null;
      }
    }});
  }

  for (const [href, service] of Object.entries(locale.paths)) {
    assert.ok(serviceSection.includes('href="' + href + '"'), pathname + ' page contains the mapped card');
    click(href);
    assert.equal(calls.length, 0, 'no measurement before explicit consent');
    consent = true;
    click(href);
    assert.equal(calls.length, 1, 'one event per consented click');
    const [command, event, params] = calls.pop();
    assert.equal(command, 'event');
    assert.equal(event, 'select_content');
    assert.deepEqual(params, {
      content_type: 'service',
      item_id: service,
      event_category: 'homepage_service',
      event_label: locale.code + '_' + service
    });
    consent = false;
  }
  consent = true;
  click('/requestaquote/');
  click(cvLink); // The quote route is not a service landing-page analytics target.
  click('/portrait/', false);
  assert.equal(calls.length, 0, 'only the exact four cards can be counted');
  window.BANHALMI_ANALYTICS = null;
  click(Object.keys(locale.paths)[0]);
  assert.equal(calls.length, 0, 'no event without loaded consent API');
}

let outsideHomeListeners = 0;
runInNewContext(source, {
  window: { location: { pathname: '/portrait/' } },
  document: { addEventListener: () => { outsideHomeListeners++; } }
});
assert.equal(outsideHomeListeners, 0, 'service tracker does not bind on non-homepage routes');

console.log('Homepage service selection analytics PASS: all 12 paths, consent deny/grant/revoke, allowlisted labels, no PII and no off-homepage listeners.');
