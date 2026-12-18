import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const variations = [
  ['index.html','/contact/','/portrait/','/lifestyle/','/event-photography/','/fine-art/'],
  ['hu/index.html','/hu/kapcsolat/','/hu/portre/','/hu/brand/','/hu/rendezvenyfotozas/','/hu/muveszi-fotografia/'],
  ['de-at/index.html','/de-at/kontakt/','/de-at/portrait/','/de-at/brand/','/de-at/eventfotografie/','/de-at/fine-art/']
];

for (const [file,contact,...services] of variations) test(file+' Atelier layout uses the real SSR choice links', () => {
  const page=fs.readFileSync(file,'utf8');
  const sheet=page.match(/<section id="services"[^>]+data-bn-atelier="decision-sheet"[\s\S]*?<\/section>/)?.[0];
  assert.ok(sheet);
  const links=[...sheet.matchAll(/<a class="card reveal(?: home-cv-package)?" href="([^"]+)">[\s\S]*?<\/a>/g)];
  assert.equal(links.length,5);
  assert.deepEqual(links.slice(1).map(m=>m[1]),services);
  assert.match(links[0][1],/portrait_mode=headshotcv#quote-calculator$/);
  for (const [i,link] of links.entries()) {
    assert.ok(link[0].includes('<span class="atelier-frame-number" aria-hidden="true">0'+(i+1)+'</span>'));
    assert.match(link[0],/<h3>[^<]+<\/h3>/);
    assert.ok(link[0].includes('<span class="more">'));
  }
  assert.ok(sheet.includes('<div class="atelier-choice-help">'));
  assert.ok(sheet.includes('href="'+contact+'"'));
  assert.equal((sheet.match(/<form\b/g)||[]).length,0);
});

test('one CSS chapter owns the paint and grid without calculator or photo overrides', () => {
  const css=fs.readFileSync('assets/css/site.css','utf8');
  const chapter=css.slice(css.indexOf('/* BANHALMI ATELIER —'));
  assert.ok(chapter.startsWith('/* BANHALMI ATELIER —'));
  for (const token of ['--bn-atelier-paper','--bn-atelier-ink','--bn-atelier-focus','min-block-size:44px',
    'min-width:650px','min-width:1080px','forced-colors:none','forced-colors:active','print']) assert.ok(chapter.includes(token),token);
  assert.doesNotMatch(chapter,/!important|object-fit|data-smart-quote|data-monthly-plan|\burl\(/);
});
