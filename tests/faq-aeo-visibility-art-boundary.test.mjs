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
  assert.equal(faq.mainEntity.length, 39, locale.file + ': preserve FAQ answers');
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
  const photoPolicy = ({"en":["How do you retouch client photographs?","May I edit the delivered photographs using AI?","The final files are original camera photographs delivered under a clearly defined usage licence. Our standard hand-retouched files contain no embedded markers of AI generation or AI retouching. If we agree to use AI-assisted retouching, we disclose it and preserve applicable provenance markings.","Yes. Unless the written offer says otherwise, you may use AI to edit the delivered final photographs within the scope of your image licence. This permission does not cover AI model training, extend the agreed uses, or replace permission from other rights holders where needed.","trust/index.html","terms-conditions/index.html","Unless the written offer states otherwise, the agreed usage licence permits the client to edit the delivered final photographs using AI within its scope. It does not grant permission for AI model training or waive applicable third-party rights."],"hu":["Hogyan retusálják az ügyfélfotókat?","Módosíthatom az átadott képeket mesterséges intelligenciával?","Az átadott végleges képek eredeti fényképfelvételek, egyértelmű felhasználási licenccel. A kézzel retusált, szokásos átadási fájlokban nincs AI-képgenerálást vagy AI-retust jelző beágyazott adat. Ha AI-val támogatott retusban állapodunk meg, ezt jelezzük, és a vonatkozó eredetjelöléseket megőrizzük.","Igen. Ha az írásos ajánlat másként nem rendelkezik, az átadott végleges képeket AI-jal is szerkesztheti a képlicenc keretein belül. Ez nem ad engedélyt AI-modellek betanítására, nem bővíti az egyeztetett felhasználási kört, és nem helyettesíti más jogosultak esetleg szükséges engedélyét.","hu/bizalom/index.html","hu/aszf/index.html","Eltérő írásos ajánlat hiányában az egyeztetett képlicenc keretein belül a megrendelő AI-jal is szerkesztheti az átadott végleges képeket. Ez nem ad engedélyt AI-modellek betanítására, és nem érinti harmadik felek alkalmazandó jogait."],"de-at":["Wie werden Auftragsfotos retuschiert?","Darf ich die gelieferten Fotos mit KI bearbeiten?","Die finalen Dateien sind Originalaufnahmen aus der Kamera und werden mit klar vereinbarten Nutzungsrechten geliefert. Unsere standardmäßig manuell retuschierten Dateien enthalten keine eingebetteten Kennzeichnungen für KI-Bildgenerierung oder KI-Retusche. Vereinbaren wir eine KI-gestützte Retusche, legen wir sie offen und erhalten einschlägige Herkunftskennzeichnungen.","Ja. Sofern im schriftlichen Angebot nichts anderes vereinbart ist, dürfen Sie die gelieferten finalen Fotos im Rahmen Ihrer Bildlizenz mit KI bearbeiten. Diese Erlaubnis gilt nicht für das Training von KI-Modellen, erweitert den vereinbarten Nutzungsumfang nicht und ersetzt keine gegebenenfalls erforderliche Zustimmung anderer Rechteinhaber.","de-at/vertrauen/index.html","de-at/agb/index.html","Sofern im schriftlichen Angebot nichts anderes vereinbart ist, darf der Auftraggeber die gelieferten finalen Fotos im Rahmen der vereinbarten Bildlizenz mit KI bearbeiten. Dies erlaubt kein Training von KI-Modellen und lässt Rechte Dritter unberührt."]})[locale.code];
  const [retouchQuestion, editingQuestion, origin, rights, trustFile, termsFile, licence] = photoPolicy;
  assert.ok(faq.mainEntity.find((q) => q.name === retouchQuestion)?.acceptedAnswer.text.endsWith(origin), locale.file + ': delivered-file provenance');
  assert.equal(faq.mainEntity.find((q) => q.name === editingQuestion)?.acceptedAnswer.text, rights, locale.file + ': scoped editing rights');
  assert.ok(readFileSync(trustFile, 'utf8').includes(origin), trustFile + ': provenance missing');
  assert.ok(readFileSync(termsFile, 'utf8').includes(licence), termsFile + ': standard AI editing clause missing');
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
