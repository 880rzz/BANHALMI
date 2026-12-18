import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const cases = [
  { file: 'requestaquote/index.html', label: 'From estimate to written proposal.', keywords: ['deliverables', 'retouching', 'usage rights', 'timing', 'location', 'VAT'] },
  { file: 'hu/ajanlatkeres/index.html', label: 'A becsléstől az írásos ajánlatig.', keywords: ['retusálás', 'felhasználási jogokat', 'időzítést', 'helyszínt', 'áfával'] },
  { file: 'de-at/anfrage/index.html', label: 'Von der Schätzung zum schriftlichen Angebot.', keywords: ['Retusche', 'Nutzungsrechte', 'Termin', 'Ort', 'USt.'] }
];
for (const { file, label, keywords } of cases) {
  const html = readFileSync(file, 'utf8');
  const section = html.match(/<section[^>]*data-quote-next-steps[\s\S]*?<\/section>/)?.[0];
  assert.ok(section, file + ': proposal explanation must exist');
  assert.equal((section.match(/data-quote-proposal/g) || []).length, 1);
  assert.ok(section.includes(label.slice(0, -1)));
  for (const word of keywords) assert.ok(section.includes(word), file + ': missing quote detail ' + word);
  assert.match(html, /<details class="quote-calculator-disclosure" id="quote-calculator" open>/);
  assert.doesNotMatch(html, /\bplan-picker\b|\bquote-price-cards\b|\blocation-cards\b/);
  assert.equal((html.match(/data-monthly-alternative/g)||[]).length, 1);
}
console.log('Written quote clarity PASS: EN/HU/DE, visible calculator, no duplicate formats, packages or location cards.');
