import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import test from 'node:test';
import {monthlyGuide,schemaFor,POLICY_PATH} from '../tools/monthly-photography-evidence.mjs';

const read = file => fs.readFileSync(file,'utf8');
const readJson = file => JSON.parse(read(file));
const policy = readJson(POLICY_PATH);
const visibleTerms = {
  en: [/For companies based in Vienna/,/outside Vienna\? Ask for an individual quote/,/no minimum monthly commitment/,/3, 6 or 12 months/,/do not carry over/,/One photographer/,/shared selection/,/Each started half-hour/,/Request dates at least 14 days ahead/,/less than 48 hours before the confirmed start uses the booked hours/,/separately approved one-off quote/,/this is a non-binding enquiry/,/No renewal or payment is triggered/,/written agreement governs/],
  'hu-HU': [/Bécsi székhelyű cégeknek/,/Bécsen kívüli helyszín\? Kérjen egyedi ajánlatot/,/Nincs havi minimum/,/3, 6 vagy 12 hónapra/,/nem vihetők át/,/Egy fotós/,/közös válogatás/,/Minden megkezdett félórát/,/Legalább 14 nappal/,/kevesebb mint 48 órával mondja le, a lefoglalt idő levonódik/,/külön jóváhagyott alkalmi ajánlattal/,/nem foglalás, nem indít fizetést és nem hosszabbít/,/Az írásban aláírt megállapodás az irányadó/],
  'de-AT': [/Für Unternehmen mit Sitz in Wien/,/Termin außerhalb Wiens/,/keine monatliche Mindestabnahme/,/3, 6 oder 12 Monaten/,/nicht übertragbar/,/Eine Fotografin oder ein Fotograf/,/gemeinsame Bildauswahl/,/Jede angefangene halbe Stunde/,/mindestens 14 Tage/,/weniger als 48 Stunden vor dem bestätigten Beginn ab, werden die gebuchten Stunden angerechnet/,/getrennten, schriftlich freigegebenen Einzelangebots/,/löst keine Buchung, Zahlung oder Verlängerung aus/,/Maßgeblich ist die schriftliche Vereinbarung/]
};
const rateText = {en:rate=>`€${rate}/hour`,'hu-HU':rate=>`${rate} €/óra`,'de-AT':rate=>`${rate} €/Std.`};

for(const [locale,entry] of Object.entries(policy.locales)) {
  test(locale+': canonical route, genuine visible terms and matching service markup',() => {
    const file = new URL(entry.page).pathname.slice(1)+'index.html';
    const html = read(file);
    const main = html.slice(html.indexOf('<main'),html.indexOf('</main>'));
    const visible = main.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
    for(const pattern of visibleTerms[locale]) assert.match(visible,pattern);
    const json = html.match(/<script type="application\/ld\+json" data-monthly-photography-evidence>\s*([^]*?)<\/script>/)?.[1];
    const schema = JSON.parse(json);
    assert.deepEqual(schema,schemaFor(policy,locale));
    assert.equal(schema['@graph'][0].inLanguage,locale);
    assert.equal(schema['@graph'][0].name,html.match(/<title>([^<]+)<\/title>/)[1]);
    assert.equal(schema['@graph'][1].areaServed.name,entry.city);
    assert.equal(schema['@graph'][1].provider['@id'],readJson('data/machine-core.json').organization.id);
    for(const rate of Object.values(policy.pricing.grossPerHour)) assert(main.includes(rateText[locale](rate)));
    assert(visible.includes('('+policy.pricing.vatPercent+(locale==='de-AT'?' %':'%')+')'));
    const input=main.match(/<input [^>]+name="hours"[^>]+>/)?.[0];
    assert(input?.includes('min="0"'));
    assert.equal(policy.minimumHoursPerMonth,null);
    assert(!schema['@graph'][1].offers.some(offer => 'eligibleQuantity' in offer.priceSpecification));
    const hero=main.slice(0,main.indexOf('monthly-quote-workbench'));
    assert.doesNotMatch(hero,/€|(?:1[., ]950|2[., ]000)/);
    assert(input?.includes(`step="${policy.purchaseIncrementHours}"`));
    const term=main.match(/<select [^>]*name="term"[^>]*>([^]*?)<\/select>/)?.[1];
    assert.deepEqual([...term.matchAll(/<option[^>]*>(\d+)<\/option>/g)].map(m=>Number(m[1])),policy.termMonths);
    for(const [code,{page}] of Object.entries(policy.locales)) assert(html.includes('hreflang="'+code+'" href="'+page+'"'));
    assert(read('sitemap.xml').includes('<loc>'+entry.page+'</loc>'));
    assert(!/FAQPage|AggregateRating|BuyAction|InStock/.test(json));
  });
}
test('Public discovery and calculator agree without changing one-off terms', () => {
  execFileSync(process.execPath,['tools/monthly-photography-evidence.mjs']);
  for(const file of ['llms.txt','llms-full.txt','ai.txt']) assert(read(file).includes(monthlyGuide(policy)));
  assert.equal(readJson('llm-commercial-contract.json').services.monthlyPhotographyPolicy,policy['@id']);
  assert.equal(readJson('api/v1/services.json').monthlyPhotographyPolicy,policy['@id']);
  assert(read('ai-entry.json').includes(policy['@id']));
  assert(read('machine-manifest.json').includes(policy['@id']));
  const calculator = read('assets/js/monthly-photography.js');
  const {standard,verifiedAmChamAustriaMember} = policy.pricing.grossPerHour;
  assert(calculator.includes(`fields.membership.value === 'member' ? ${verifiedAmChamAustriaMember} : ${standard}`));
  assert(calculator.includes('gross / '+(1+policy.pricing.vatPercent/100)));
  assert(calculator.includes("get('/pricing.json')"),'one-off reference still reads its own pricing');
  assert(calculator.includes("const names = ['people','images','events','brand'];"), 'monthly comparisons and enquiry drafts use only active services');
  assert(!calculator.includes('fineArtOneHour'), 'retired pricing must not block live one-off comparison');
  for(const {page} of Object.values(policy.locales)) {
    const source = read(new URL(page).pathname.slice(1)+'index.html');
    assert(!/name="art"|for="art"/.test(source), 'retired art service is not selectable in any locale');
    assert(source.includes('monthly-photography.js?v=20261222-three-service-comparison-v1'), 'calculator asset refresh is versioned per locale');
  }

  assert.equal(policy.delivery.timeUsedIncrementMinutes,30);
  assert.equal(policy.delivery.photographersIncluded,1);
  assert.equal(policy.scheduling.requestAtLeastDaysAhead,14);
  assert.equal(policy.scheduling.clientCancellationLessThanHoursBeforeConfirmedStart,48);
  assert.equal(policy.enquiry.initiatesPayment,false);
  assert.equal(policy.enquiry.initiatesRenewal,false);
  assert.equal(policy.enquiry.initiatesBooking,false);
});
