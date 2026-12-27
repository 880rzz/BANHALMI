import assert from 'node:assert/strict';
import fs from 'node:fs';

const evidence = JSON.parse(fs.readFileSync('external-photography-evidence.json', 'utf8'));
const trust = JSON.parse(fs.readFileSync('service-trust-evidence.json', 'utf8'));
const id = 'facebook-magyar-nemzeti-muzeum-vetesszolos-20250930';
const url = 'https://www.facebook.com/share/p/1Cei4JkWjZ/?mibextid=wwXIfr';
const record = evidence.records.find((item) => item.id === id);
assert.ok(record, 'Museum event photo-credit record is missing');
assert.equal(record.url, url, 'Museum Facebook source URL drift');
assert.equal(record.publicationDate, '2025-09-30', 'Post date must remain the publication date');
assert.equal(record.eventDateStatus, 'Not stated in the screenshot; independently verified by the museum’s official event programme.');
assert.equal(record.eventDate,'2025-09-27');
assert.equal(record.eventDateSource,'https://mnmkk.hu/esemenyek/nosztalgiabuszos-regeszeti-asataslatogatas-vertesszolos');
assert.equal(record.evidenceStatus, 'owner-confirmed-screenshot-publication-credit');
assert.equal(record.screenshotEvidence?.fileName, 'IMG_6358.jpeg');
assert.equal(record.screenshotEvidence?.directPublicReadback, false);
assert.match(record.creditContext, /A fotókat Bánhalmi Norbert készítette/);
assert.match(record.interpretationRule, /Do not infer the event date from the screenshot, a testimonial, endorsement, recommendation, client contract, ongoing relationship, partnership, exclusivity or official-photographer status/i);
assert.ok(trust.services.event.externalEvidenceIds.includes(id), 'Museum credit must be attached to event service evidence');
assert.ok(!(trust.pendingEvidenceCandidates || []).some((item) => item.id === 'facebook-event-feedback-1ce4jkwjz'), 'Promoted screenshot-backed evidence must not remain an unbound candidate');
const pages = [
  ['references/index.html', '27 September 2025','Its post of 30 September credited the photographs to Bánhalmi Norbert','not asserted to be the exact frame published' ],
  ['hu/referenciak/index.html', '2025. szeptember 27-én','szeptember 30-án megjelent bejegyzés','nem állítjuk, hogy a Facebook-bejegyzésben pontosan ez a képkocka jelent meg'],
  ['de-at/referenzen/index.html', '27. September 2025','Im Beitrag vom 30. September','es wird nicht behauptet, dass genau dieses Bild']
];
for (const [path, ...requiredText] of pages) {
  const html = fs.readFileSync(path, 'utf8');
  assert.ok(html.includes(url), path + ': source URL missing from visible block / ItemList');
  for (const text of requiredText) assert.ok(html.includes(text), path + ': visible evidence text mismatch: ' + text);
  assert.ok(html.includes('vertesszolos-nosztalgiabusz-20250927.webp'));
  assert.ok(html.includes(record.eventDateSource));
  assert.ok(html.includes('datetime="2025-09-27"')&&html.includes('datetime="2025-09-30"'));
  const marker = html.indexOf('data-banhalmi-event-proof="true"');
  assert.ok(marker >= 0, path + ': ItemList marker missing');
  const bodyStart = html.indexOf('>', marker) + 1;
  const bodyEnd = html.indexOf('</script>', bodyStart);
  assert.ok(bodyEnd > bodyStart, path + ': ItemList script is malformed');
  const itemList = JSON.parse(html.slice(bodyStart, bodyEnd));
  const item = itemList.itemListElement.find((entry) => entry.url === url);
  assert.ok(item, path + ': ItemList source missing');
  assert.equal(item.position, 6, path + ': ItemList position drift');
}
console.log('Museum event photo-credit evidence audit passed: screenshot provenance, publication date, guardrails, service binding, 3-language visible copy and ItemList parity.');
