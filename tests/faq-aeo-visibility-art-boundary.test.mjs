import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// AEO / GEO: every FAQ structured answer must match the answer that
// a human can actually read. Keep career portfolios on Professional;
// personal, intimate and nude historical works belong to BANHALMI ART.
const locales = [
  { code: 'en', file: 'faq/index.html',
    q: 'What is the difference between an artist portfolio and BANHALMI ART?',
    personalBoundary: 'Private intimate or nude photography is not offered as a Professional service.' },
  { code: 'hu', file: 'hu/gyik/index.html',
    q: 'Mi a különbség az előadóművész-portfólió és a BANHALMI ART között?',
    personalBoundary: 'Személyes intim vagy aktfotózás nem rendelhető Professional szolgáltatásként.' },
  { code: 'de-at', file: 'de-at/faq/index.html',
    q: 'Was unterscheidet ein Künstler:innen-Portfolio vom BANHALMI ART Archiv?',
    personalBoundary: 'Private intime oder Aktfotografie wird hier nicht als Professional-Leistung angeboten.' }
];

function parseFaqSchema(html, file) {
  const scripts = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => JSON.parse(match[1]));
  const nodes = scripts.flatMap((node) => node['@graph'] || [node]);
  const faqs = nodes.filter((node) => node['@type'] === 'FAQPage');
  assert.equal(faqs.length, 1, file + ': expected one FAQPage');
  return faqs[0];
}
function normalize(value) {
  return value.replace(/<[^>]+>/g, '').replaceAll('&amp;', '&').replaceAll('&nbsp;', ' ').trim();
}

for (const locale of locales) {
  const html = readFileSync(locale.file, 'utf8');
  const faq = parseFaqSchema(html, locale.file);
  assert.equal(faq.mainEntity.length, 41, locale.file + ': preserve FAQ answers');
  const seen = new Set();
  for (const question of faq.mainEntity) {
    assert.equal(question['@type'], 'Question');
    assert.equal(question.acceptedAnswer['@type'], 'Answer');
    assert.ok(question.name && question.acceptedAnswer.text);
    assert.ok(!seen.has(question.name), locale.file + ': repeated FAQ question ' + question.name);
    seen.add(question.name);
    const opening = '<summary>' + question.name + '</summary><p>';
    const start = html.indexOf(opening);
    assert.ok(start >= 0, locale.file + ': structured question missing from visible HTML: ' + question.name);
    const answerStart = start + opening.length;
    const answerEnd = html.indexOf('</p>', answerStart);
    assert.ok(answerEnd > answerStart, locale.file + ': missing answer for ' + question.name);
    const visibleText = normalize(html.slice(answerStart, answerEnd));
    const structuredText = normalize(question.acceptedAnswer.text);
    assert.equal(structuredText, visibleText,
      locale.file + ': structured FAQ does not match visible answer to ' + question.name);
  }
  const photoPolicy = ({"en":["How do you retouch client photographs?","May I edit the delivered photographs using AI?","We deliver original camera photographs with clearly agreed usage rights. For new deliveries, we assign each delivered photograph a unique image reference linking it to the agreed licence. That reference makes the rights traceable; it is not a certificate of authenticity.","Client-side AI editing requires a separate written agreement and must stay within the agreed licence. It does not authorise AI model training or waive third-party rights.","trust/index.html","terms-conditions/index.html","Client-side AI editing requires a separate written agreement and must stay within the agreed licence. It does not authorise AI model training or waive third-party rights."],"hu":["Hogyan retusálják az ügyfélfotókat?","Módosíthatom az átadott képeket mesterséges intelligenciával?","Eredeti fényképfelvételeket adunk át, egyértelműen rögzített felhasználási jogokkal. Új átadásoknál minden átadott fotó egyedi képazonosítót kap, amely az egyeztetett licenchez kapcsolja. Az azonosító a felhasználási jogok visszakeresését segíti, nem eredetiségi tanúsítvány.","A megrendelő csak külön írásbeli megállapodás alapján, az egyeztetett licenc keretein belül módosíthatja a képeket mesterséges intelligenciával. Ez nem ad engedélyt AI-modellek betanítására, és nem érinti harmadik felek jogait.","hu/bizalom/index.html","hu/aszf/index.html","A megrendelő csak külön írásbeli megállapodás alapján, az egyeztetett licenc keretein belül módosíthatja a képeket mesterséges intelligenciával. Ez nem ad engedélyt AI-modellek betanítására, és nem érinti harmadik felek jogait."],"de-at":["Wie werden Auftragsfotos retuschiert?","Darf ich die gelieferten Fotos mit KI bearbeiten?","Wir liefern Originalaufnahmen mit klar vereinbarten Nutzungsrechten. Bei neuen Lieferungen erhält jedes gelieferte Foto eine eindeutige Bildreferenz, die es der vereinbarten Lizenz zuordnet. Die Referenz macht die Nutzungsrechte nachvollziehbar und ist kein Echtheitszertifikat.","Auftraggeber dürfen Fotos nur nach gesonderter schriftlicher Vereinbarung und im Rahmen der vereinbarten Lizenz mit KI bearbeiten. Das erlaubt kein Training von KI-Modellen und lässt Rechte Dritter unberührt.","de-at/vertrauen/index.html","de-at/agb/index.html","Auftraggeber dürfen Fotos nur nach gesonderter schriftlicher Vereinbarung und im Rahmen der vereinbarten Lizenz mit KI bearbeiten. Das erlaubt kein Training von KI-Modellen und lässt Rechte Dritter unberührt."]})[locale.code];
  const [retouchQuestion, editingQuestion, origin, rights, trustFile, termsFile, licence] = photoPolicy;
  assert.ok(faq.mainEntity.find((q) => q.name === retouchQuestion)?.acceptedAnswer.text.endsWith(origin), locale.file + ': delivered-file provenance');
  assert.equal(faq.mainEntity.find((q) => q.name === editingQuestion)?.acceptedAnswer.text, rights, locale.file + ': scoped editing rights');
  assert.ok(readFileSync(trustFile, 'utf8').includes(origin), trustFile + ': provenance missing');
  const termsText = readFileSync(termsFile, 'utf8');
  const scopeMarker = { 'en': 'For new commissions', 'de-at': 'Bei neuen Aufträgen', 'hu': 'Új megrendeléseknél' }[locale.code];
  const rightsMarker = { 'en': 'requires a separate written agreement', 'de-at': 'nach gesonderter schriftlicher Vereinbarung', 'hu': 'csak külön írásbeli megállapodás alapján' }[locale.code];
  assert.ok(termsText.includes(scopeMarker) && termsText.includes(rightsMarker), termsFile + ': prospective separate written AI editing agreement missing');
  for (const file of ['llms.txt', 'llms-full.txt', 'ai.txt']) {
    const text = readFileSync(file, 'utf8');
    assert.ok(text.includes(origin) && text.includes(licence), file + ': localized origin or licence missing');
  }
  const entry = faq.mainEntity.find((q) => q.name === locale.q);
  assert.ok(entry, locale.file + ': career/ART routing question missing');
  assert.ok(entry.acceptedAnswer.text.includes(locale.personalBoundary),
    locale.file + ': missing explicit non-bookable private-art boundary');
  assert.ok(html.includes('href="https://www.banhalmi.art/"'),
    locale.file + ': missing accessible external ART archive citation');
  const combined = faq.mainEntity.map((q) => q.name + ' ' + q.acceptedAnswer.text).join('\n');
  assert.doesNotMatch(combined, /Adult men and women can commission artistic nude|Felnőtt férfiak és nők is kérhetnek művészi akt|Erwachsene Männer und Frauen können künstlerische Akt/i,
    locale.file + ': retired Professional nude-booking promise reintroduced');
  assert.match(combined, /(?:Ébredés)/, locale.file + ': preserve the historical art source');
  // Restrict edit scope: only the FAQ, not the measured service or homepage titles.
  assert.ok(html.includes('rel="canonical"'), locale.file + ': canonical link must be retained');
}
console.log('Three-language Professional FAQ AEO boundary + visible/JSON-LD parity: PASS');

// Current workflow must not revive the defunct provider-side AI exception or turn metadata into certification.
const providerAiException = /AI-assisted retouching only|If we agree to use AI-assisted retouching|KI-gestützte Retusche setzen wir nur|Erfordert Ihr Auftrag KI-gestützte Retusche|AI-val támogatott retust csak|Ha a feladat AI-val támogatott retust igényel|embedded AI markers|no embedded markers of AI generation/;
for (const file of ["trust-center.json","trust/index.html","llms.txt","llms-full.txt","de-at/faq/index.html","de-at/agb/index.html","hu/index.html","index.html","faq/index.html","hu/gyik/index.html","terms-conditions/index.html","hu/aszf/index.html","de-at/index.html","portrait/index.html","event-photography/index.html","lifestyle/index.html","hu/rendezvenyfotozas/index.html","hu/brand/index.html","fine-art/index.html","hu/portre/index.html","hu/muveszi-fotografia/index.html","de-at/eventfotografie/index.html","de-at/brand/index.html","de-at/portrait/index.html","de-at/fine-art/index.html","hu/bizalom/index.html","de-at/vertrauen/index.html","project-policy.json","de-at/datenschutz/index.html","privacy-policy/index.html","hu/adatvedelem/index.html","project-policy.jsonld","ai.txt","de-at/anfrage/index.html","requestaquote/index.html","hu/ajanlatkeres/index.html"]) {
  assert.ok(!providerAiException.test(readFileSync(file, 'utf8')), file + ': obsolete photo policy');
}

// The two studios offer scheduled photography, not walk-in opening hours.
const availability = JSON.parse(readFileSync('data/machine-core.json','utf8')).marketGeography.appointmentAvailability;
assert.deepEqual(availability.days, ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']);
assert.equal(availability.appointmentRequired,true);
assert.equal(availability.walkInAvailable,false);
assert.equal(availability.startLocalTime,'09:00');
assert.equal(availability.endLocalTime,'21:00');
assert.equal(availability.nightPhotographyBySeparateAgreement,true);
assert.equal(availability.publicHolidaysExcludedFromRegularAvailability,true);
assert.equal(availability.appliesTo.length,2);
assert.ok(!availability.appliesTo.some(id=>id.includes('gersthofer')));
const localeContacts={"en":["contact/index.html","faq/index.html","Can I book photography at the weekend or at night in Vienna and Budapest?"],"hu":["hu/kapcsolat/index.html","hu/gyik/index.html","Hétvégén és éjszaka is kérhető fotózás Bécsben és Budapesten?"],"de-AT":["de-at/kontakt/index.html","de-at/faq/index.html","Sind Fotoshootings am Wochenende oder nachts in Wien und Budapest möglich?"]};
for(const [locale,[contact,faq,question]] of Object.entries(localeContacts)){
 const answer=availability.descriptionByLanguage[locale];
 const contactHtml=readFileSync(contact,'utf8');
 assert.ok(normalize(contactHtml).includes(answer));
 assert.equal(parseFaqSchema(readFileSync(faq,'utf8'),faq).mainEntity.find(e=>e.name===question)?.acceptedAnswer.text,answer);
 for(const source of ['llms.txt','llms-full.txt','ai.txt'])assert.ok(readFileSync(source,'utf8').includes(answer),source);
}

const localizedTeam={en:['faq/index.html','Can you provide more than one photographer?','more than 50 partner photographers','excluding public holidays'],hu:['hu/gyik/index.html','Biztosítható több fotós?','több mint 50 partnerfotós','ünnepnapok kivételével'],'de-AT':['de-at/faq/index.html','Kann ein Team aus mehreren Fotograf:innen eingesetzt werden?','mehr als 50 Partnerfotograf:innen','außer an gesetzlichen Feiertagen']};
for(const [locale,[file,question,network,holiday]] of Object.entries(localizedTeam)){
 const faq=parseFaqSchema(readFileSync(file,'utf8'),file);
 const answer=faq.mainEntity.find(e=>e.name===question)?.acceptedAnswer.text;
 assert.ok(answer?.includes(network)&&answer.includes('VIPACH')&&answer.includes('OM SYSTEM'),file+': missing partner network or talent sources');
 assert.ok(availability.descriptionByLanguage[locale].includes(holiday),file+': holiday exception absent');
}
