#!/usr/bin/env node
// Generate image-only TDMRep rules from reviewed rights data and shipped picture markup.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const json = name => JSON.parse(read(name));
const publicOrigin = 'https://www.banhalmiphotography.com';
const license = publicOrigin + '/terms-conditions/';
const rights = json('data/image-rights-owner-policy.json');
const owner = rights.copyrightHolder.personId;
const catalog = json('data/image-catalog.json').dataFeedElement.map(x => x.item);
const archive = json('data/fine-art-archive.json').associatedMedia;
const historical = json('docs/ecosystem-closure-20261027/image-rights-20261027/PROFESSIONAL_IMAGE_INVENTORY.json');
const images = /^\/assets\/img\/(?:[a-zA-Z0-9_-]+\/)+[a-zA-Z0-9_.-]+\.(?:avif|webp|jpe?g|png)$/;
const stem = p => p.replace(/\.[^.\/]+$/, '');
const isRenditionOf = (candidate, original) => {
  const a = stem(candidate), b = stem(original);
  return a === b || (a.startsWith(b) && /^-\d+w?$/.test(a.slice(b.length)));
};
const deny = new Set([...historical.catalog, ...historical.fineArtArchive]
  .filter(row => /creativecommons\.org|\bcc[ -]by\b|public domain/i.test([row.license, row.copyrightNotice].join(' ')))
  .map(row => new URL(row.contentUrl, publicOrigin).pathname));
const excluded = p => [...deny].some(original => isRenditionOf(p, original)) || /(?:peter-magyar|magyar-peter|official-wikimedia)/i.test(p);
const asset = p => images.test(p) && fs.existsSync(path.join(root, p.slice(1)));
function local(value) {
  const url = new URL(value, publicOrigin);
  return url.origin === publicOrigin && images.test(url.pathname) ? url.pathname : null;
}
function owned(record) {
  return record.creator?.['@id'] === owner &&
    record.copyrightHolder?.['@id'] === owner && record.license === license &&
    /All rights reserved\.$/.test(record.copyrightNotice ?? '');
}
const qualified = new Set();
for (const record of [...catalog, ...archive]) {
  const p = local(record.contentUrl ?? record.file);
  if (p && !owned(record)) deny.add(p);
}
for (const record of [...catalog, ...archive]) {
  const p = local(record.contentUrl ?? record.file);
  if (p && owned(record) && !excluded(p)) {
    assert(asset(p), 'Selected original does not exist: ' + p);
    qualified.add(p);
    if (record.legacyRightsReservedPreview) {
      // Reclassification changes visibility, not protection of the still-shipped old preview and its audited renditions.
      const legacy = local(record.legacyRightsReservedPreview);
      const expected = '/assets/img/fine-art/age-preview/' + path.posix.basename(stem(p)) + '-18-preview.webp';
      assert.equal(legacy, expected, 'Legacy preview must correspond to this exact owned original');
      assert(asset(legacy) && !excluded(legacy), 'Reviewed legacy preview is missing or excluded: ' + legacy);
      qualified.add(legacy);
    }
  }
}

const knownFirstPartyHero = new Set([
  '/assets/img/portraits/hero/portrait-hero.webp',
  '/assets/img/brand/hero/brand-hero.webp',
  '/assets/img/events/hero/events-hero.webp'
]);
const heroFallbackToOriginal = new Map([...knownFirstPartyHero].map(p => [p, p]));
const heroBases = new Set();
const heroRenditions = new Set();
const derived = new Set();
const tracked = execFileSync('git', ['ls-files', '-z', '--', '*.html'], {cwd: root, encoding: 'utf8'}).split('\0').filter(Boolean);
const fromMarkup = (tag, attribute) => {
  const m = tag.match(new RegExp('\\s' + attribute + '="([^"]+)"', 'i'));
  return m ? m[1].split(',').map(value => value.trim().split(/\s+/)[0]).filter(Boolean) : [];
};
const variantsIn = (markup, p) => {
  const renditions = new Set();
  for (const tag of markup.matchAll(/<(?:img|source)\b[^>]+>/gi)) {
    for (const attr of ['src', 'srcset', 'data-src', 'data-srcset']) {
      for (const value of fromMarkup(tag[0], attr)) {
        const candidate = local(value);
        if (!candidate || candidate === p || excluded(candidate)) continue;
        if (isRenditionOf(candidate, p)) {
          assert(asset(candidate), 'Selected responsive rendition does not exist: ' + candidate);
          renditions.add(candidate);
        }
      }
    }
  }
  return renditions;
};
for (const file of tracked) {
  const markup = read(file);
  for (const group of markup.matchAll(/<picture\b[^>]*>[\s\S]*?<\/picture>|<img\b[^>]+>/gi)) {
    const fallback = group[0].match(/<img\b[^>]+>/i)?.[0] ?? '';
    const value = fromMarkup(fallback, 'src')[0];
    if (!value) continue;
    const p = local(value);
    if (!p || excluded(p)) continue;
    if (qualified.has(p)) {
      for (const rendition of variantsIn(group[0], p)) derived.add(rendition);
    }
    const heroBase = heroFallbackToOriginal.get(p);
    if (heroBase) {
      // The existing source and Pages rights gate require this XMP to be present.
      const xmp = fs.readFileSync(path.join(root, p.slice(1))).toString('utf8');
      assert(xmp.includes('<xmpRights:WebStatement>' + license + '</xmpRights:WebStatement>') &&
             xmp.includes('<rdf:li>Bánhalmi Norbert</rdf:li>'), 'Missing first-party hero rights: ' + p);
      assert(asset(heroBase), 'Reviewed hero original is missing: ' + heroBase);
      heroBases.add(heroBase);
      if (p !== heroBase) heroRenditions.add(p);
      for (const rendition of variantsIn(group[0], heroBase)) heroRenditions.add(rendition);
    }
  }
}
assert.deepEqual(heroBases, knownFirstPartyHero, 'Reviewed hero fallback missing from current markup');
// Retirement removes the old HTML owners, not the rights on their shipped URLs.
const retiredHero = '/assets/img/fine-art/hero/fine-art-hero.webp';
const retiredHeroRenditions = [640,960,1440,1900].flatMap(width =>
  ['webp','avif'].map(ext => `/assets/img/fine-art/hero/fine-art-hero-${width}.${ext}`));
for (const legacy of [retiredHero,...retiredHeroRenditions]) {
  assert(asset(legacy) && !excluded(legacy), 'Previously reviewed retained hero is missing: ' + legacy);
  if (legacy === retiredHero) {
    // The audited original predates embedded XMP; verify its exact reviewed bytes.
    assert.equal(createHash('sha256').update(fs.readFileSync(path.join(root,legacy.slice(1)))).digest('hex'), '80b3b5a1d54587f77172ac929ce1a924c48fbf156594ebc1134639cf125a9db4');
  } else if (legacy.endsWith('.webp')) {
    const xmp=fs.readFileSync(path.join(root,legacy.slice(1))).toString('utf8');
    assert(xmp.includes('<xmpRights:WebStatement>' + license + '</xmpRights:WebStatement>') &&
           xmp.includes('<rdf:li>Bánhalmi Norbert</rdf:li>'), 'Retained hero rights missing: ' + legacy);
  }
}
heroBases.add(retiredHero);
for (const legacy of retiredHeroRenditions) heroRenditions.add(legacy);
// These previously shipped, reviewed responsive renditions remain public bytes
// after their old HTML references disappeared; preserve their exact TDM rules.
const retainedGalleryRenditions = [
  "/assets/img/fine-art/service-gallery/banhalmi-fine-art-backlit-profile-portrait-480w.webp",
  "/assets/img/fine-art/service-gallery/banhalmi-fine-art-backlit-profile-portrait-800w.webp",
  "/assets/img/fine-art/service-gallery/banhalmi-fine-art-closed-eyes-portrait-480w.webp",
  "/assets/img/fine-art/service-gallery/banhalmi-fine-art-curve-of-light-portrait-480w.webp",
  "/assets/img/fine-art/service-gallery/banhalmi-fine-art-curve-of-light-portrait-800w.webp",
  "/assets/img/fine-art/service-gallery/banhalmi-fine-art-fence-fashion-portrait-480w.webp",
  "/assets/img/fine-art/service-gallery/banhalmi-fine-art-fence-fashion-portrait-800w.webp",
  "/assets/img/fine-art/service-gallery/banhalmi-fine-art-fractured-reflection-portrait-480w.webp",
  "/assets/img/fine-art/service-gallery/banhalmi-fine-art-fractured-reflection-portrait-800w.webp",
  "/assets/img/fine-art/service-gallery/banhalmi-fine-art-open-hoodie-studio-portrait-480w.webp",
  "/assets/img/fine-art/service-gallery/banhalmi-fine-art-open-hoodie-studio-portrait-800w.webp",
  "/assets/img/fine-art/service-gallery/banhalmi-fine-art-violet-eyewear-portrait-480w.webp",
  "/assets/img/fine-art/service-gallery/banhalmi-fine-art-violet-eyewear-portrait-800w.webp",
  "/assets/img/fine-art/service-gallery/banhalmi-fine-art-waterfront-dance-480w.webp",
  "/assets/img/fine-art/service-gallery/banhalmi-fine-art-waterfront-dance-800w.webp"
];
for (const rendition of retainedGalleryRenditions) {
  const original = rendition.replace(/-\d+w(?=\.webp$)/, '');
  assert(qualified.has(original) && asset(rendition) && !excluded(rendition) && isRenditionOf(rendition, original),
    'Retained gallery rendition no longer matches an owned original: ' + rendition);
  derived.add(rendition);
}


const sha256 = p => createHash('sha256').update(fs.readFileSync(path.join(root, p.slice(1)))).digest('hex');
for (const record of json('docs/image-tdm-verified-renditions.json').records) {
  const {original, rendition, originalSha256, renditionSha256} = record;
  if (!qualified.has(original) || excluded(rendition)) continue;
  assert(asset(rendition) && isRenditionOf(rendition, original), 'Invalid audited rendition: ' + rendition);
  assert(sha256(original) === originalSha256 && sha256(rendition) === renditionSha256,
    'Reviewed image changed; reverify rights and visual match: ' + rendition);
  derived.add(rendition);
}
for (const p of [...qualified, ...heroBases]) derived.delete(p);
assert(qualified.size > 150 && derived.size > 250 && heroRenditions.size >= 27, 'Unexpectedly small photo scope');
const paths = [...new Set([...qualified, ...derived, ...heroBases, ...heroRenditions])].sort();
assert(paths.every(p => !excluded(p)));

// Exact pathname, plus the same pathname followed by the literal query
// delimiter. The wildcard never spans any byte of the actual path.
// A parser operating on pathname only uses the first rule.
const rules = paths.flatMap(p => [p + '$', p + '?*$'].map(location => ({location, 'tdm-reservation': 1})));
const output = '[\n' + rules.map(rule => '  ' + JSON.stringify(rule)).join(',\n') + '\n]\n';
const file = '.well-known/tdmrep.json';
if (process.argv.includes('--write')) fs.writeFileSync(path.join(root, file), output);
else assert(read(file) === output, 'Stale TDMRep rules; review the sources, then run ' +
  'node tools/build-image-tdm-reservations.mjs --write');
console.log('TDMRep:', paths.length, 'exact owned image paths;',
  qualified.size, 'catalog/archived works,', derived.size, 'catalog/archived responsive renditions,',
  heroBases.size, 'service heroes,', heroRenditions.size, 'hero renditions.');
