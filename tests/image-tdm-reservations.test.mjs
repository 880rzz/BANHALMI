import assert from 'node:assert/strict';
import fs from 'node:fs';

const file = name => new URL('../' + name, import.meta.url);
const rules = JSON.parse(fs.readFileSync(file('.well-known/tdmrep.json'), 'utf8'));
const known = new Set();
for (const rule of rules) {
  assert.deepEqual(Object.keys(rule), ['location', 'tdm-reservation']);
  assert.equal(rule['tdm-reservation'], 1);
  assert.match(rule.location, /^\/assets\/img\/(?:[\w-]+\/)+[\w.-]+\.(?:avif|webp|jpe?g|png)(?:\?\*)?\$$/);
  assert(!known.has(rule.location), 'Duplicate rule: ' + rule.location);
  known.add(rule.location);
}

const reserve = uri => rules.find(rule => {
  const literal = rule.location.slice(0, -1);
  return literal.endsWith('?*') ? uri.startsWith(literal.slice(0, -1)) : uri === literal;
})?.['tdm-reservation'];
for (const positive of [
  '/assets/img/portraits/hero/portrait-hero-640.avif',
  '/assets/img/brand/gallery/brand-gallery-01-800w.webp',
  '/assets/img/fine-art/archive-extended/banhalmi-art-archive-02-times-square-night-480w.webp',
  ...["beach-dance","black-dress-stone-window","waterfront-dance","fence-fashion-portrait","tree-side-portrait","low-key-eyewear-portrait","flat-cap-portrait","seated-eyewear-portrait","pink-haired-street-portrait","branches-portrait","knit-hat-and-cup-portrait","straw-hat-portrait","colourful-night-portrait","open-hoodie-studio-portrait","closed-eyes-portrait","fractured-reflection-portrait","warm-sunglasses-portrait","violet-eyewear-portrait","table-violin-portrait","curve-of-light-portrait","backlit-profile-portrait","red-umbrella-portrait"].flatMap(name=>
    (name==='closed-eyes-portrait'?['','-480w']:['','-480w','-800w']).map(rendition=>'/assets/img/fine-art/service-gallery/banhalmi-fine-art-'+name+rendition+'.webp')),
  '/assets/img/fine-art/archive-extended/banhalmi-art-archive-19-monochrome-intimate-portrait.webp',
  '/assets/img/fine-art/service-gallery/banhalmi-fine-art-study-08-vertical-balanced-480w.webp',
  '/assets/img/fine-art/service-gallery/banhalmi-fine-art-study-08-vertical-balanced-800w.webp',
  '/assets/img/fine-art/age-preview/banhalmi-art-archive-19-monochrome-intimate-portrait-18-preview.webp',
  '/assets/img/fine-art/age-preview/banhalmi-art-archive-19-monochrome-intimate-portrait-18-preview-480w.webp',
  '/assets/img/fine-art/age-preview/banhalmi-art-archive-19-monochrome-intimate-portrait-18-preview-800w.webp',
]) {
  assert.equal(reserve(positive), 1, positive);
  assert.equal(reserve(positive + '?version=4'), 1);
  assert.equal(reserve(positive + '.backup?version=4'), undefined);
  assert.equal(reserve(positive + '/other.jpg'), undefined);
  assert.equal(reserve(positive + '%3Fversion=4'), undefined);
  assert(fs.existsSync(file(positive.slice(1))));
}
for (const negative of [
  '/assets/img/portraits/service-gallery/peter-magyar-portrait-2026-by-norbert-banhalmi.webp',
  '/assets/img/fine-art/service-gallery/banhalmi-fine-art-study-01-horizontal-light.webp',
  '/assets/img/fine-art/service-gallery/banhalmi-fine-art-woman-and-child-portrait.webp',
  '/assets/img/portraits/service-gallery/peter-magyar-portrait-2026-by-norbert-banhalmi-480w.webp',
  '/assets/img/curated/official-wikimedia-portrait-960.webp',
  '/assets/img/partners/om-system.png',
  '/assets/img/team/speier-viko-profile-800.webp',
  '/index.html',
  '/robots.txt',
  '/llms.txt',
  '/assets/img/portraits/hero/',
]) {
  assert.equal(reserve(negative), undefined, negative);
  assert.equal(reserve(negative + '?version=4'), undefined, negative);
}
for (const {location} of rules) {
  if (!location.endsWith('?*$')) assert(known.has(location.slice(0, -1) + '?*$'));
  else assert(known.has(location.slice(0, -3) + '$'));
}
console.log('Image-only TDMRep: positive, query alias, neighboring paths, prior licenses, and search entrypoints verified.');
