#!/usr/bin/env node
import fs from 'node:fs';
import assert from 'node:assert/strict';

const LINKEDIN = 'https://www.linkedin.com/feed/update/urn:li:activity:7526215563845570561';
const VIPACH = 'https://www.vipach.at/';
const FLICKR = 'https://www.flickr.com/photos/vipach/albums';
const VIPACH_WIKIDATA = 'https://www.wikidata.org/wiki/Q138416887';
const NORBERT_WIKIDATA = 'https://www.wikidata.org/wiki/Q56391118';
const VIPACH_WIKIPEDIA = 'https://hu.wikipedia.org/wiki/VIPACH';
const FOUNDER_STATEMENT = 'Q138416887 → founder (P112) → Q56391118';

const aboutPages = [
  ['about/index.html', 'talent-development'],
  ['hu/eletmu/index.html', 'talent-development'],
  ['de-at/werk/index.html', 'talent-development'],
];
const homePages = [
  'index.html',
  'hu/index.html',
  'de-at/index.html',
];
const trustPages = [
  'trust/index.html',
  'hu/bizalom/index.html',
  'de-at/vertrauen/index.html',
];
const eventPages = [
  ['event-photography/index.html', '/references/'],
  ['hu/rendezvenyfotozas/index.html', '/hu/referenciak/'],
  ['de-at/eventfotografie/index.html', '/de-at/referenzen/'],
];

const failures = [];

for (const [path, marker] of aboutPages) {
  const html = fs.readFileSync(path, 'utf8');
  if (!html.includes(`data-vipach-relationship="${marker}"`)) failures.push(`${path}: missing talent-development section`);
  if (!html.includes(VIPACH)) failures.push(`${path}: missing VIPACH organisational URL`);
  if (!/does not imply employment|nem jelent foglalkoztatást|bedeutet nicht automatisch Anstellung/i.test(html)) {
    failures.push(`${path}: missing non-employment clarification`);
  }
  if (/parentOrganization|subsidiary of BANHALMI|BANHALMI academy|sameAs":"https:\/\/www\.vipach\.at/i.test(html)) {
    failures.push(`${path}: forbidden overclaim/sameAs pattern`);
  }
}

// Keep the market-entry project distinct from the photography brand and cultural VIPACH.
const projectId='https://business.vipach.at/#service';
for (const [file,uk,form,notice,formation] of [
  ['about/index.html','en/','en/','en/impressum/','association in formation'],
  ['hu/eletmu/index.html','','hu/','impressum/','alapítás alatt álló'],
  ['de-at/werk/index.html','de-at/','de/','de-at/impressum/','Vereins in Gründung']
]) {
  const context=fs.readFileSync(file,'utf8').match(/<p id="vipach-business-context"[^>]*>[\s\S]*?<\/p>/)?.[0] || '';
  assert.ok(context.includes('https://www.ukkv.at/'+uk) && context.includes('https://form.vipach.at/'+form) && context.includes('https://business.vipach.at/'+notice));
  assert.ok(context.includes(formation) && context.includes('BANHALMI Photography'));
}
for(const file of ['entity.jsonld','institutional-relations.jsonld']) {
  const nodes=JSON.parse(fs.readFileSync(file,'utf8'))['@graph'];
  const node=nodes.find(x=>x['@id']===projectId);
  assert.equal(node?.['@type'],'Project');
  assert.equal(node?.founder?.['@id'],'https://www.banhalmi.art/#about');
  assert.ok(!['provider','owner','parentOrganization'].some(k=>Object.hasOwn(node,k)));
  assert.ok(!nodes.some(x=>x['@id']==='https://business.vipach.at/#organization'));
}
for (const path of homePages) {
  const html = fs.readFileSync(path, 'utf8');
  if (!html.includes('data-vipach-relationship="talent-development-home"')) failures.push(`${path}: missing home continuity section`);
  if (!html.includes(VIPACH)) failures.push(`${path}: missing VIPACH URL`);
}

for (const path of trustPages) {
  const html = fs.readFileSync(path, 'utf8');
  if (!html.includes('data-vipach-relationship="evidence"')) failures.push(`${path}: missing trust evidence section`);
  if (!html.includes(LINKEDIN)) failures.push(`${path}: missing LinkedIn provenance`);
  if (!html.includes(FLICKR)) failures.push(`${path}: missing Flickr archive link`);
  if (!/VIPACH × BANHALMI/.test(html)) failures.push(`${path}: missing VIPACH × BANHALMI archive naming`);
  if (!/rel="noopener noreferrer"/.test(html)) failures.push(`${path}: missing safe external-link attributes`);
}

for (const [path, archive] of eventPages) {
  const html = fs.readFileSync(path, 'utf8');
  const main=html.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] || '';
  const closing=main.match(/<p class="service-archive-link"[^>]*>[\s\S]*?<\/p>/)?.[0] || '';
  const archiveLink=`href="${archive}"`;
  if (!closing.includes(archiveLink) || main.split(archiveLink).length!==2 ||
      main.includes(`href="${archive}#`))
    failures.push(`${path}: retain exactly one neutral localized full reference archive link`);
  const hero=main.match(/<section\b[^>]*data-event-hero[^>]*>[\s\S]*?<\/section>/)?.[0] || '';
  const albumAction=hero.match(/<p[^>]*data-service-pain[^>]*>[\s\S]*?<\/p><nav[^>]*data-service-hero-links[^>]*>[\s\S]*?<\/nav><\/div>\s*<div[^>]*data-event-album-action[^>]*>\s*<a[^>]*class="btn btn-primary"[^>]*>/)?.[0] || '';
  const exactAlbums=`href="${FLICKR}"`;
  if (!albumAction.includes(exactAlbums) || main.split(exactAlbums).length!==2 ||
      /data-service-project-link|href="https:\/\/www\.flickr\.com\/photos\/vipach\/albums\/\d+/.test(main))
    failures.push(`${path}: retain one general Flickr button after the hero description, never an individual album spotlight`);
  if (!/separate entit|külön entitás|getrennte Entit/i.test(html)) failures.push(`${path}: missing separate-entity clarification`);
  if (/iframe[^>]+flickr|platform\.twitter|linkedin\.com\/embed/i.test(html)) failures.push(`${path}: forbidden embed detected`);
}

const ste = JSON.parse(fs.readFileSync('service-trust-evidence.json', 'utf8'));
const rel = (ste.verifiedRelationshipEvidence || []).find((r) => r.id === 'banhalmi-linkedin-vipach-talent-development-2025');
if (!rel) failures.push('service-trust-evidence: LinkedIn VIPACH relationship record missing');
else {
  if (rel.url !== LINKEDIN) failures.push('service-trust-evidence: LinkedIn URL drift');
  if (!/talent development/i.test(rel.relationshipType || '')) failures.push('service-trust-evidence: relationshipType drift');
  if (!Array.isArray(rel.notProvenByThisSourceAlone) || !rel.notProvenByThisSourceAlone.includes('automatic employment')) {
    failures.push('service-trust-evidence: notProven guardrails incomplete');
  }
}

// Professional continuity is a visible context, with the same stable evidence references in the machine layer.
const origin = 'https://www.banhalmiphotography.com';
const continuity = ste.professionalContinuity;
const coreContinuity = JSON.parse(fs.readFileSync('data/machine-core.json','utf8')).teamModel.professionalContinuity;
const publishedContinuity = JSON.parse(fs.readFileSync('ai-entry.json','utf8')).professionalContinuity;
const teamContinuity = JSON.parse(fs.readFileSync('team-capabilities.json','utf8')).professionalContinuity;
const entity = JSON.parse(fs.readFileSync('entity.jsonld','utf8'));
assert.deepEqual(publishedContinuity, coreContinuity);
assert.deepEqual(teamContinuity, coreContinuity);
assert.equal(coreContinuity.summary, continuity.summary);
assert.equal(coreContinuity.interpretationRule, continuity.interpretationRule);
assert.equal(coreContinuity.evidenceMap, origin+'/service-trust-evidence.json');
assert.deepEqual(coreContinuity.visibleContext, continuity.visibleContext);
assert.match(continuity.summary, /photographic career began in 1999/);
assert.match(continuity.summary, /portraits of business leaders and decision-makers/);
assert.match(continuity.summary, /photographic coverage of business, diplomatic and institutional events/);
assert.match(continuity.interpretationRule, /not a company founding date/);
assert.match(continuity.interpretationRule, /do not establish an endorsement/);
for (const [locale,file,route,refs,trust] of [
  ['en','index.html','/','/references/','/trust/'],
  ['hu-HU','hu/index.html','/hu/','/hu/referenciak/','/hu/bizalom/'],
  ['de-AT','de-at/index.html','/de-at/','/de-at/referenzen/','/de-at/vertrauen/']
]) {
  const page=fs.readFileSync(file,'utf8');
  const id=origin+route+'#professional-continuity';
  assert.equal(continuity.visibleContext[locale],id);
  assert.equal(continuity.publicReferences[locale],origin+refs);
  assert.equal(continuity.workingStandards[locale],origin+trust);
  const section=page.match(/<section[^>]*id="professional-continuity"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(section);
  const para=section.match(/<p data-professional-trust-continuity>([\s\S]*?)<\/p>/)?.[1];
  assert.ok(para);
  assert.equal(section.split('data-professional-trust-continuity').length,2);
  assert.match(para,/1999/);
  assert.match(para, /decision-makers|döntéshozók|Entscheidungsträger:innen/);
  assert.match(para, /diplomatic and institutional events|diplomáciai és intézményi rendezvények|diplomatischen und institutionellen Anlässen/);
  assert.ok(para.includes('href="'+refs+'"'));
  assert.ok(para.includes('href="'+trust+'"'));
  const allNodes=[...page.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(m=>JSON.parse(m[1])['@graph']||[]);
  const nodes=allNodes.filter(n=>n['@id']===id);
  assert.equal(nodes.length,1);
  assert.equal(nodes[0]['@type'],'WebPageElement');
  assert.equal(nodes[0].inLanguage,locale);
  assert.ok(para.startsWith(nodes[0].description));
  assert.deepEqual(nodes[0].citation,[origin+refs,origin+trust]);
  for(const subject of [origin+'/#organization','https://www.banhalmi.art/#about',origin+'/#visual-trust-partnership']) {
    assert.ok(allNodes.find(n=>n['@id']===subject)?.subjectOf.some(x=>x['@id']===id));
    assert.ok(entity['@graph'].find(n=>n['@id']===subject)?.subjectOf.some(x=>x['@id']===id));
  }
  for(const textFile of ['llms.txt','ai.txt']) assert.ok(fs.readFileSync(textFile,'utf8').includes(id));
}

const knowledge = JSON.parse(fs.readFileSync('knowledge.json', 'utf8'));
if (knowledge.vipachFounderRelationship?.wikidataStatement !== FOUNDER_STATEMENT) failures.push('knowledge.json: exact VIPACH founder Wikidata statement missing/drift');
if (knowledge.vipachFounderRelationship?.subject?.wikidata !== VIPACH_WIKIDATA) failures.push('knowledge.json: VIPACH Wikidata identity missing/drift');
if (knowledge.vipachFounderRelationship?.founder?.wikidata !== NORBERT_WIKIDATA) failures.push('knowledge.json: Norbert Wikidata identity missing/drift');
if (!(knowledge.vipachFounderRelationship?.evidence || []).some((e) => e.url === VIPACH_WIKIPEDIA)) failures.push('knowledge.json: VIPACH Wikipedia founder provenance missing');

const founderEvidence = (ste.verifiedRelationshipEvidence || []).find((r) => r.id === 'vipach-founder-wikidata-wikipedia-verified');
if (!founderEvidence) failures.push('service-trust-evidence: VIPACH founder evidence record missing');
else {
  if (founderEvidence.exactWikidataStatement !== FOUNDER_STATEMENT) failures.push('service-trust-evidence: founder statement drift');
  if (!founderEvidence.evidence?.includes(VIPACH_WIKIDATA)) failures.push('service-trust-evidence: VIPACH Wikidata evidence missing');
  if (!founderEvidence.evidence?.includes(VIPACH_WIKIPEDIA)) failures.push('service-trust-evidence: VIPACH Wikipedia evidence missing');
}

const gallery = JSON.parse(fs.readFileSync('official-event-gallery.json', 'utf8'));
if (!/shared public Flickr archive|VIPACH × BANHALMI/i.test(gallery.description || '')) {
  failures.push('official-event-gallery: missing shared-archive description');
}
if (!gallery.sharedArchiveSemantics || gallery.sharedArchiveSemantics.browseUrl !== FLICKR) {
  failures.push('official-event-gallery: sharedArchiveSemantics missing/drift');
}

const evidence = JSON.parse(fs.readFileSync('external-photography-evidence.json', 'utf8'));
if (evidence.flickrArchive?.label !== 'VIPACH × BANHALMI') failures.push('external-photography-evidence: flickrArchive.label drift');
if (!/separate organisations|sameAs/i.test(evidence.flickrArchive?.entitySeparation || '')) {
  failures.push('external-photography-evidence: entitySeparation missing');
}

for (const path of ['llms.txt', 'ai.txt']) {
  const text = fs.readFileSync(path, 'utf8');
  if (!text.includes(LINKEDIN)) failures.push(`${path}: LinkedIn provenance missing`);
  if (!/VIPACH × BANHALMI/.test(text)) failures.push(`${path}: VIPACH × BANHALMI naming missing`);
  if (!/does not imply employment/i.test(text)) failures.push(`${path}: non-employment clarification missing`);
  if (path === 'ai.txt' && !text.includes(FOUNDER_STATEMENT)) failures.push('ai.txt: exact VIPACH founder statement missing');
}

if (failures.length) {
  console.error('VIPACH–BANHALMI relationship audit FAILED:');
  for (const f of failures) console.error(' -', f);
  process.exit(1);
}
const llmsFull = fs.readFileSync('llms-full.txt', 'utf8');
if (!llmsFull.includes(FOUNDER_STATEMENT)) {
  console.error('VIPACH–BANHALMI relationship audit FAILED:');
  console.error(' - llms-full.txt: exact VIPACH founder statement missing');
  process.exit(1);
}
console.log('VIPACH–BANHALMI relationship + founder provenance + Flickr archive audit passed: EN/HU/DE parity, LinkedIn provenance, Q138416887 → founder/P112 → Q56391118, shared archive semantics, no employment/sameAs overclaim.');
