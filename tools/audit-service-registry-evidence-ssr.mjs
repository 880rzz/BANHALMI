#!/usr/bin/env node
import {referenceEvidenceCard} from './integrated-reference-evidence.mjs';
import fs from 'node:fs';

const failures = [];
const storefronts = [
  ['portrait/index.html', '/event-references/'], ['lifestyle/index.html', '/event-references/'],
  ['hu/portre/index.html', '/hu/rendezvenyreferenciak/'], ['hu/brand/index.html', '/hu/rendezvenyreferenciak/'],
  ['de-at/portrait/index.html', '/de-at/eventreferenzen/'], ['de-at/brand/index.html', '/de-at/eventreferenzen/'],
];
for (const [file, archive] of storefronts) {
  const html = fs.readFileSync(file, 'utf8');
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || '';
  const sources = fs.readFileSync(archive.slice(1)+'index.html','utf8');
  if (main.split('href="'+archive+'"').length !== 2 || /7503011271332773888|7388473288043225088|data-service-evidence=/.test(main)) {
    failures.push(file+': independent publication evidence is accessible via the full archive only');
  }
  if (!['7503011271332773888', '7388473288043225088'].every(id => sources.includes(id))) {
    failures.push(archive+': existing independently verified sources are retained');
  }
}
for (const [file, ...needles] of [
  ['event-references/index.html', '7388473288043225088', '7440773944644853760'],
  ['hu/rendezvenyreferenciak/index.html', '7388473288043225088', '7440773944644853760'],
  ['de-at/eventreferenzen/index.html', '7388473288043225088', '7440773944644853760'],
]) {
  const main = (fs.readFileSync(file, 'utf8').match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [])[1] || '';
  if (!main.includes('data-service-evidence="event-registry"')) failures.push(`${file}: missing event-registry SSR section`);
  for (const n of needles) if (!main.includes(n)) failures.push(`${file}: main missing ${n}`);
}

const ste = JSON.parse(fs.readFileSync('service-trust-evidence.json', 'utf8'));
const eventReg = ste.services?.event?.professionalRegistryEvidence || [];
for (const id of ['linkedin-michael-broenner-7388473288043225088', 'linkedin-amcham-austria-7440773944644853760']) {
  if (!eventReg.includes(id)) failures.push(`service-trust-evidence: event.professionalRegistryEvidence missing ${id}`);
}

const belvedereId = 'turizmus-belvedere-christmas-market-opening-20261127';
const external = JSON.parse(fs.readFileSync('external-photography-evidence.json', 'utf8'));
const belvedere = external.records.find(record => record.id === belvedereId);
if (!belvedere || !ste.services.event.externalEvidenceIds.includes(belvedereId)) {
  failures.push('Belvedere: missing source record or event ownership');
} else {
  for (const file of ['event-references/index.html', 'hu/rendezvenyreferenciak/index.html', 'de-at/eventreferenzen/index.html']) {
    const html = fs.readFileSync(file, 'utf8');
    const reference = referenceEvidenceCard(html,'data-event-evidence',belvedereId);
    if (![belvedere.url, belvedere.eventArchive].every(url => (reference.includes(`href="${url}"`)||reference.includes(`href="${url}/"`)))) {
      failures.push(`${file}: Belvedere must pair press and gallery in visible event evidence`);
    }
    const evidenceJson = html.match(/<script[^>]*data-banhalmi-event-proof="true"[^>]*>(.*?)<\/script>/s)?.[1];
    const matches = evidenceJson ? JSON.parse(evidenceJson).itemListElement.filter(item => item.url === belvedere.url && [item.citation].flat().includes(belvedere.eventArchive)) : [];
    if (matches.length !== 1) failures.push(`${file}: expected exactly one structured Belvedere press/gallery pair`);
  }
}


const pressLinks = ["https://www.kisalfold.hu/helyi-kozelet/2026/11/adventi-vasar-becs-2026", "https://www.kisalfold.hu/galeria/adventi-vasar-becs-2026/1", "https://turizmusonline.hu/cikkek/gasztro/barokk-pompa-balatoni-izek--adventi-vasar-nyilt-a-becsi-belvederenel.html", "https://www.becsiszelet.at/de/post/advent-belvedere-wien-2026-eroeffnung"];
const culturalPairs = [["becsiszelet-leopold-museum-neu-sachlich-202611", "https://www.becsiszelet.at/de/post/neu-sachlich-fotografie-leopold-museum-wien-2026"], ["citygalleryvienna-spontan-exhibition-20261115", "https://publicartists.online/event/vipach-151126/", "https://www.flickr.com/photos/vipach/albums/72177720336906215"]];
for (const file of ['event-references/index.html','hu/rendezvenyreferenciak/index.html','de-at/eventreferenzen/index.html']) {
  const html = fs.readFileSync(file, 'utf8');
  const snippet = id => referenceEvidenceCard(html,'data-event-evidence',id);
  const proof = JSON.parse(html.match(/<script[^>]*data-banhalmi-event-proof="true"[^>]*>(.*?)<\/script>/s)[1]).itemListElement;
  const citations = proof.find(item => item.url === belvedere?.url)?.citation || [];
  if (!pressLinks.every(link => snippet(belvedereId).includes(link) && citations.includes(link))) failures.push(`${file}: missing Belvedere source parity`);
  for (const [id, url, archive] of culturalPairs) {
    const record = external.records.find(row => row.id === id);
    if (record?.url !== url || !snippet(id).includes(url) || !proof.some(item => item.url === url && (!archive || item.citation === archive))) failures.push(`${file}: missing cultural source parity: ${id}`);
    if (archive && (record?.eventArchive !== archive || !snippet(id).includes(archive) || ste.services.event.externalEvidenceIds.includes(id))) failures.push(`${file}: missing gallery or venue/press boundary`);
  }
}

const andreaCredit = external.records.find(r => r.id === 'facebook-andrea-seidler-1956-elmeselve-20261128');
const adventCredit = external.records.find(r => r.id === 'facebook-balazs-kovacs-advent-20261128');
if (!andreaCredit?.photographyCredit?.includes('Andrea Seidler') || !andreaCredit?.photographyCredit?.includes('Bánhalmi Norbert') || !ste.services.event.externalEvidenceIds.includes(andreaCredit?.id)) failures.push('Andrea Seidler shared photo credit missing');
if (!adventCredit?.url || adventCredit.location || adventCredit.event || ste.services.event.externalEvidenceIds.includes(adventCredit?.id)) failures.push('Advent photo credit must not be attached to an unverified location/service event');
for (const file of ['event-references/index.html','hu/rendezvenyreferenciak/index.html','de-at/eventreferenzen/index.html']) {
  const html = fs.readFileSync(file, 'utf8');
  if (![andreaCredit,adventCredit].every(r => r && html.includes(`href="${r.url}"`))) failures.push(`${file}: external social credit links missing`);
  if (html.includes('facebook.com/plugins/post.php')) failures.push(`${file}: unexpected Facebook embed`);
}

const budapestTeamPortfolio = [
  ['flickr-budapest-hungarian-serbian-generals-football-20261127', '72177720336965411', '2026-11-27', 'honvedelem.hu/'],
  ['flickr-budapest-military-sports-awards-20261201', '72177720337197802', '2026-12-01', 'www.hososz.hu/'],
];
for (const [id, album, date, contextSite] of budapestTeamPortfolio) {
  const record = external.records.find(row => row.id === id);
  const albumURL = `https://www.flickr.com/photos/vipach/albums/${album}`;
  if (record?.url !== albumURL || record?.photographer !== 'Halász Kevin' || record?.eventDate !== date || record?.sourceRelationship !== 'team-portfolio' || !record?.eventContextSource?.includes(contextSite) || !record?.location?.includes('Budapest') || !ste.services.event.externalEvidenceIds.includes(id)) {
    failures.push(`Budapest event evidence or credit drift: ${id}`);
  }
  for (const [file, lang] of [
    ['event-references/index.html', 'en'],
    ['hu/rendezvenyreferenciak/index.html', 'hu'],
    ['de-at/eventreferenzen/index.html', 'de-AT'],
  ]) {
    const html = fs.readFileSync(file, 'utf8');
    const visible = referenceEvidenceCard(html,'data-event-evidence',id);
    const list = JSON.parse(html.match(/<script[^>]*data-banhalmi-event-proof="true"[^>]*>(.*?)<\/script>/s)[1]).itemListElement;
    const matches = list.filter(entry => entry.url === albumURL);
    if (!((/Halász(?:-Kovács)? Kevin/.test(visible))&&visible.includes('BANHALMI Photography')) || !visible.includes(albumURL) || !visible.includes(record?.eventContextSource)) failures.push(`${file}: wrong visible Budapest evidence for ${id}`);
    const item = matches[0]?.item;
    if (matches.length !== 1 || item?.creator?.name !== 'Halász Kevin' || item?.contentLocation?.name !== 'Budapest' || item?.inLanguage !== 'en' || item?.citation !== record?.eventContextSource) failures.push(`${file}: wrong structured Budapest evidence for ${id}`);
  }
  for (const doc of ['llms.txt', 'llms-full.txt', 'ai.txt']) {
    const line = fs.readFileSync(doc, 'utf8').split('\n').find(row => row.includes(albumURL)) || '';
    if (!line.includes('Halász Kevin | BANHALMI Photography') || !line.includes('#budapest-institutional-references')) failures.push(`${doc}: missing Budapest photo credit or local service pointer`);
  }
}


const viennaPresidentialId = 'flickr-vienna-hungarian-presidential-reception-20261203';
const viennaPresidentialAlbum = 'https://www.flickr.com/photos/vipach/albums/72177720337226963';
const viennaPresidential = external.records.find(row => row.id === viennaPresidentialId);
if (viennaPresidential?.url !== viennaPresidentialAlbum || viennaPresidential?.sourceRelationship !== 'team-portfolio' ||
    viennaPresidential?.photographer !== 'Bánhalmi Norbert' || viennaPresidential?.eventDate !== '2026-12-03' ||
    !viennaPresidential?.interpretationRule?.includes('not an independent') || !ste.services.event.externalEvidenceIds.includes(viennaPresidentialId)) {
  failures.push('Vienna presidential reception portfolio attribution or service routing drift');
}
for (const file of ['event-references/index.html', 'de-at/eventreferenzen/index.html', 'hu/rendezvenyreferenciak/index.html']) {
  const page = fs.readFileSync(file, 'utf8');
  const gallery = referenceEvidenceCard(page,'data-event-evidence',viennaPresidentialId);
  const proof = JSON.parse(page.match(/<script[^>]*data-banhalmi-event-proof="true"[^>]*>(.*?)<\/script>/s)[1]);
  const matches = proof.itemListElement.filter(entry => entry.url === viennaPresidentialAlbum);
  const item = matches[0]?.item;
  if (!gallery.includes(`href="${viennaPresidentialAlbum}"`) || !/Norbert Bánhalmi|Bánhalmi Norbert/.test(gallery) || gallery.includes('<iframe')) failures.push(`${file}: Vienna evidence is not a visible credited gallery link`);
  if (matches.length !== 1 || item?.['@type'] !== 'CreativeWork' || item?.creator?.['@id'] !== 'https://www.banhalmi.art/#about' ||
      item?.temporalCoverage !== '2026-12-03' || item?.contentLocation?.name !== 'Vienna' ||
      item?.contentLocation?.containedInPlace?.name !== 'Austria' || !/2026-12-03/.test(gallery) || !gallery.includes('data-reference-slot="details"')) failures.push(`${file}: Vienna structured proof disagrees with visible evidence`);
}
for (const doc of ['llms.txt', 'llms-full.txt', 'ai.txt']) {
  const line = fs.readFileSync(doc, 'utf8').split('\n').find(row => row.includes(viennaPresidentialAlbum)) || '';
  const locators = ['event-references/', 'de-at/eventreferenzen/', 'hu/rendezvenyreferenciak/'];
  if (!line.includes('Norbert Bánhalmi / BANHALMI Photography') || !line.includes('not an official appointment') || !locators.every(route => line.includes(`/${route}#vienna-diplomatic-references`))) failures.push(`${doc}: missing Vienna reference boundary or language routes`);
}


const curated = JSON.parse(fs.readFileSync('event-portfolio-index.json', 'utf8'));
const receptionPress = 'https://nszo.hu/2026/12/03/belfold/baka-andras-becsbe-utazik-az-osztrak-elnokkel-es-a-kancellarral-is-targyal/';
const reception = external.records.find(row => row.id === 'flickr-vienna-hungarian-presidential-reception-20261203');
if (reception?.pressContextSource !== receptionPress || !reception?.pressContextSourceRole?.includes('Flajsz Péter') ||
    reception?.sourceRelationship !== 'team-portfolio') failures.push('Presidential visit press is context only, separate from the portfolio credit');
if (curated.hasPart.length !== 15 || new Set(curated.hasPart.map(x => x.url)).size !== 15) failures.push('Curated event album count or uniqueness error');
const scientific = curated.hasPart.find(x => x.url.endsWith('72177720333274853'));
if (!scientific || scientific.contentLocation || scientific.temporalCoverage) failures.push('MET gallery has no verified date or city');
for (const file of ['event-references/index.html', 'de-at/eventreferenzen/index.html', 'hu/rendezvenyreferenciak/index.html']) {
  const page = fs.readFileSync(file, 'utf8');
  const diplo = referenceEvidenceCard(page,'data-event-evidence',viennaPresidentialId);
  const proof = JSON.parse(page.match(/<script[^>]*data-banhalmi-event-proof="true"[^>]*>(.*?)<\/script>/s)[1]);
  if (!diplo.includes(receptionPress) || proof.itemListElement.find(x => x.url === viennaPresidentialAlbum)?.item?.citation !== receptionPress)
    failures.push(`${file}: reception press-context parity gap`);
  if (!page.includes('href="/event-portfolio-index.json"') || /class="reference-supplement\b/.test(page) || !page.includes('id="curated-event-albums"')) failures.push(`${file}: portfolio index discovery or presentation problem`);
  for (const album of curated.hasPart) {
    const card=referenceEvidenceCard(page,'id','reference-album-'+album.url.split('/').filter(Boolean).at(-1));
    const matches = proof.itemListElement.filter(x => x.url === album.url);
    if (!(card.includes(`href="${album.url}"`)||card.includes(`href="${album.url}/"`)) || matches.length !== 1 || matches[0].item?.creditText !== album.creditText ||
        matches[0].item?.contentLocation?.name !== album.contentLocation?.name) failures.push(`${file}: album evidence mismatch ${album.url}`);
  }
}
for (const file of ['ai.txt','llms.txt','llms-full.txt']) {
  const doc = fs.readFileSync(file, 'utf8');
  if (!doc.includes('/event-portfolio-index.json') || !doc.includes(receptionPress)) failures.push(`${file}: missing curated index or press context`);
}

if (failures.length) {
  console.error('audit-service-registry-evidence-ssr FAILED');
  for (const f of failures) console.error(' -', f);
  process.exit(1);
}
console.log('audit-service-registry-evidence-ssr passed');

const sync = await import('node:child_process');
sync.execFileSync(process.execPath, ['tools/sync-event-publications.mjs', '--check'], {stdio:'inherit'});
for (const file of ['event-photography/index.html', 'de-at/eventfotografie/index.html', 'hu/rendezvenyfotozas/index.html']) {
  const page = fs.readFileSync(file, 'utf8');
  const hero = page.match(/<section\b[^>]*data-event-hero[^>]*>[\s\S]*?<\/section>/)?.[0] || '';
  const gallery = page.match(/<section\b[^>]*data-service-gallery[^>]*>[\s\S]*?<\/section>/)?.[0] || '';
  const poster='/assets/img/video/banhalmi-event-showreel-poster.webp';
  const source='/assets/video/banhalmi-event-showreel.mp4';
  const players=[...hero.matchAll(/<video\b([^>]*)>([\s\S]*?)<\/video>/g)];
  if (!hero.includes('id="event-film"') || !hero.includes('data-event-hero-showreel') ||
      players.length!==1 || /<iframe/i.test(hero) || hero.includes('service-hero-image') || gallery.includes('id="event-film"'))
    throw Error(file+': one native video must occupy the existing hero media slot');
  const [,attrs,body]=players[0];
  if (!/\bcontrols\b/.test(attrs) || !/\bplaysinline\b/.test(attrs) ||
      !attrs.includes('preload="none"') || !attrs.includes('poster="'+poster+'"') ||
      !attrs.includes('aria-labelledby="event-film-title"') ||
      /\b(?:autoplay|nofullscreen)\b/.test(attrs) ||
      !body.includes('<source src="'+source+'" type="video/mp4">') || !body.includes('<a href="'+source+'">'))
    throw Error(file+': use the uploaded poster and MP4, native fullscreen controls and a local fallback');
  if(/WtcqlkGnmmY|event-showreel-dialog|event-showreel\.js/.test(page))
    throw Error(file+': the superseded event YouTube popup must not be mounted');
  if (!/<p[^>]*data-service-pain[^>]*>[\s\S]*?<\/p><nav[^>]*data-service-hero-links[^>]*>[\s\S]*?<\/nav><\/div><div[^>]*data-event-album-action[^>]*><a[^>]*class="btn btn-primary"[^>]*href="https:\/\/www\.flickr\.com\/photos\/vipach\/albums"/.test(hero) ||
      [...hero.matchAll(/href="https:\/\/www\.flickr\.com\/photos\/vipach\/albums"/g)].length!==1)
    throw Error(file+': the one Flickr album action must follow the service description and its three text links');
  const ids = [...page.matchAll(/\bid="event-film"/g)];
  const video = [...page.matchAll(/<script[^>]*data-banhalmi-event-film[^>]*>([\s\S]*?)<\/script>/g)];
  if (ids.length!==1 || video.length!==1 || [...page.matchAll(/\bdata-event-native-player\b/g)].length!==1)
    throw Error(file+': retain one stable event-film fragment, player and VideoObject');
  const schema=JSON.parse(video[0][1]);
  const root='https://www.banhalmiphotography.com';
  if(schema['@type']!=='VideoObject' || schema['@id']!==root+'/'+file.replace(/index\.html$/,'')+'#event-film' ||
      schema.url!==schema['@id'] || schema.contentUrl!==root+source || schema.thumbnailUrl!==root+poster || schema.embedUrl)
    throw Error(file+': VideoObject must describe the uploaded localized hero film');
  if (/<(?:script|iframe|img)[^>]+src="https:\/\/(?:[^/"]*\.)?(?:youtube(?:-nocookie)?\.com|ytimg\.com|linkedin\.com|facebook\.com|flickr\.com)\//i.test(page))
    throw Error(file+': no third-party media auto-load for film or reference publications');
}

const migrated = [
  ['event-photography/index.html', '/event-references/'],
  ['hu/rendezvenyfotozas/index.html', '/hu/rendezvenyreferenciak/'],
  ['de-at/eventfotografie/index.html', '/de-at/eventreferenzen/'],
];
for (const [service, destination] of migrated) {
  const html = fs.readFileSync(service,'utf8');
  const references = fs.readFileSync(destination.slice(1)+'index.html','utf8');
  if(!html.includes('href="'+destination+'"') || html.includes('href="'+destination+'#event-references"') || html.includes('data-banhalmi-event-proof') || html.includes('event-publication-timeline'))
    throw Error(service+': reference navigation must lead to the dedicated page without duplicating the archive');
  if(!references.includes('rel="canonical" href="https://www.banhalmiphotography.com'+destination+'"') || !references.includes('data-banhalmi-event-publications="true"'))
    throw Error(destination+': missing canonical partner reference collection and public structured data');
}
