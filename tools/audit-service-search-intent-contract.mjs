import fs from 'node:fs';

const errors = [];
const checks = [
  {
    path: 'portrait/index.html',
    title: [/Executive Portrait/i, /Headshot/i, /Vienna/i, /Budapest/i],
    body: [/leaders|executives|leadership/i, /LinkedIn|press|web/i]
  },
  {
    path: 'hu/portre/index.html',
    title: [/portré|portrait/i, /Bécs|Vienna/i, /Budapest/i],
    body: [/vezető|executive/i, /LinkedIn|sajtó|web/i]
  },
  {
    path: 'de-at/portrait/index.html',
    title: [/Porträt|Portrait|Headshot/i, /Wien|Vienna/i, /Budapest/i],
    body: [/Führung|Executive|Unternehmer/i, /LinkedIn|Presse|Web/i]
  },
  {
    path: 'lifestyle/index.html',
    title: [/Brand Photography/i, /Vienna/i, /Budapest/i],
    body: [/personal brand|executive|entrepreneur|artist/i, /website|LinkedIn|social|press/i]
  },
  {
    path: 'hu/brand/index.html',
    title: [/brand/i, /Bécs|Vienna/i, /Budapest/i],
    body: [/személyes márka|vizuális pozicionálás|vezető|vállalkoz/i, /web|LinkedIn|social|sajtó/i]
  },
  {
    path: 'de-at/brand/index.html',
    title: [/Brand/i, /Wien|Vienna/i, /Budapest/i],
    body: [/Personal Brand|Positionierung|Führung|Unternehmer/i, /Website|LinkedIn|Social|Presse/i]
  },
  {
    path: 'event-photography/index.html',
    title: [/C-Level Event Photography/i, /Vienna/i, /Budapest/i],
    body: [/photographer team|team/i, /press|communication|archive/i]
  },
  {
    path: 'hu/rendezvenyfotozas/index.html',
    title: [/rendezvény|event/i, /Bécs|Vienna/i, /Budapest/i],
    body: [/fotós csapat|csapat|C-Level|vezető/i, /sajtó|kommunikáció|archív/i]
  },
  {
    path: 'de-at/eventfotografie/index.html',
    title: [/Event|Veranstaltung/i, /Wien|Vienna/i, /Budapest/i],
    body: [/Fotografenteam|Team|C-Level|Führung/i, /Presse|Kommunikation|Archiv/i]
  }
];

function extractTitle(html) {
  return html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.replace(/&amp;/g, '&') || '';
}
function extractDescription(html) {
  return html.match(/<meta\b[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i)?.[1]
    || html.match(/<meta\b[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*>/i)?.[1]
    || '';
}

const titles = new Map();
for (const check of checks) {
  const html = fs.readFileSync(check.path, 'utf8');
  const title = extractTitle(html);
  const description = extractDescription(html);
  titles.set(check.path, title);
  for (const rx of check.title) if (!rx.test(title)) errors.push(`${check.path}: title intent/locality missing ${rx}`);
  const semanticSurface = title + '\n' + description + '\n' + html;
  for (const rx of check.body) if (!rx.test(semanticSurface)) errors.push(`${check.path}: service audience/use-case signal missing ${rx}`);
  if (!/https:\/\/www\.banhalmi\.art\/#about/.test(html)) errors.push(`${check.path}: canonical Person missing`);
  if (!/Q56391118/.test(html)) errors.push(`${check.path}: Wikidata Person evidence missing`);
}

const measuredOwnerChecks = [
  ['hu/portre/index.html', /Portréfotózás (?:Bécsben és )?Budapest/i],
  ['de-at/portrait/index.html', /Portraitfotografie Wien/i],
  // Artistic-nude intent is owned by Ébredés on ART — the Professional Artists & Performers pages use one neutral ART archive link
  // instead of highlighting an individual work; they must hand off, not re-claim aktfotózás as a commercial GSC owner signal.
  ['hu/muveszi-fotografia/index.html', /https:\/\/www\.banhalmi\.art\/hu\/private-photography\.html/i],
  ['fine-art/index.html', /https:\/\/www\.banhalmi\.art\/private-photography\.html/i],
  ['de-at/fine-art/index.html', /https:\/\/www\.banhalmi\.art\/de-at\/private-photography\.html/i],
  ['lifestyle/index.html', /Personal Brand Photography/i],
  ['de-at/brand/index.html', /Personal Brand Fotografie Wien/i],
  ['event-photography/index.html', /<title>[^<]*Event Photographer Vienna\s*(?:&amp;|&)\s*Budapest[^<]*<\/title>/i]
];
for (const [path, rx] of measuredOwnerChecks) {
  const html = fs.readFileSync(path, 'utf8');
  if (!rx.test(html)) errors.push(`${path}: measured GSC owner signal missing ${rx}`);
}
for (const path of ['fine-art/index.html', 'hu/muveszi-fotografia/index.html', 'de-at/fine-art/index.html']) {
  const html = fs.readFileSync(path, 'utf8');
  const serviceBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((m) => m[1])
    .filter((raw) => /"@type"\s*:\s*"Service"/.test(raw));
  for (const raw of serviceBlocks) {
    if (/(Nude Art|Artistic nude photography|Művészi akt|Művészi aktfotózás|Künstlerischer Akt|Künstlerische Aktfotografie)/i.test(raw)) {
      errors.push(`${path}: Service JSON-LD must not claim artistic-nude commercial ownership`);
    }
  }
}

// Every commercial service page must explicitly identify both primary markets in
// Service.areaServed. Country-only schema loses the intended city-level entity link.
const commercialServicePages = [
  'portrait/index.html',
  'lifestyle/index.html',
  'event-photography/index.html',
  'fine-art/index.html',
  'hu/portre/index.html',
  'hu/brand/index.html',
  'hu/rendezvenyfotozas/index.html',
  'hu/muveszi-fotografia/index.html',
  'de-at/portrait/index.html',
  'de-at/brand/index.html',
  'de-at/eventfotografie/index.html',
  'de-at/fine-art/index.html'
];
for (const path of commercialServicePages) {
  const html = fs.readFileSync(path, 'utf8');
  const blocks = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const serviceNodes = [];
  for (const block of blocks) {
    let data;
    try { data = JSON.parse(block[1]); } catch { continue; }
    if (data?.['@type'] === 'Service') serviceNodes.push(data);
    for (const node of data?.['@graph'] || []) if (node?.['@type'] === 'Service') serviceNodes.push(node);
  }
  if (serviceNodes.length !== 1) {
    errors.push(path + ': expected exactly one commercial Service JSON-LD node');
    continue;
  }
  const served = serviceNodes[0].areaServed || [];
  for (const id of ['Q1741', 'Q1781']) {
    if (!served.some((place) => place?.['@type'] === 'City' &&
        [place['@id'], place.sameAs].some((link) => typeof link === 'string' && link.endsWith('/' + id)))) {
      errors.push(path + ': Service.areaServed missing primary city Wikidata ' + id);
    }
  }
}

// Keep the editorial distinction between one-time event reportage and ongoing
// brand photography actionable; this is a contextual link, not extra CTA clutter.
const eventBrandIntentBridges = [
  { path: 'event-photography/index.html', brandRoute: '/lifestyle/', narrative: /Event coverage documents a particular occasion/ },
  { path: 'hu/rendezvenyfotozas/index.html', brandRoute: '/hu/brand/', narrative: /A rendezvényriport egy konkrét alkalmat dokumentál/ },
  { path: 'de-at/eventfotografie/index.html', brandRoute: '/de-at/brand/', narrative: /Eine Eventreportage dokumentiert einen konkreten Anlass/ }
];
for (const { path, brandRoute, narrative } of eventBrandIntentBridges) {
  const html = fs.readFileSync(path, 'utf8');
  const start = html.indexOf('id="selected-work"');
  const gallery = html.indexOf('class="collage-gallery', start);
  if (start < 0 || gallery < 0) {
    errors.push(path + ': selected work / gallery section missing');
    continue;
  }
  const editorialIntro = html.slice(start, gallery);
  if (!narrative.test(editorialIntro)) errors.push(path + ': event-reportage service distinction missing');
  if (!editorialIntro.includes('href="' + brandRoute + '"')) {
    errors.push(path + ': contextual Brand cross-link missing or wrong locale');
  }
}

// Give visitors a human, locale-correct choice between a focused portrait
// and a longer-term Brand image library. Keep these links within editorial prose,
// not only repeated navigation or another prominent CTA.
const portraitBrandBridges = [
  {
    portrait: 'portrait/index.html', brand: 'lifestyle/index.html',
    brandRoute: '/lifestyle/', portraitRoute: '/portrait/',
    portraitNarrative: /For a broader multi-channel personal-branding library/,
    brandNarrative: /If you only need one portrait for LinkedIn/
  },
  {
    portrait: 'hu/portre/index.html', brand: 'hu/brand/index.html',
    brandRoute: '/hu/brand/', portraitRoute: '/hu/portre/',
    portraitNarrative: /Szélesebb, többfelületes personal branding képanyaghoz/,
    brandNarrative: /Ha elsősorban egyetlen portréra van szüksége/
  },
  {
    portrait: 'de-at/portrait/index.html', brand: 'de-at/brand/index.html',
    brandRoute: '/de-at/brand/', portraitRoute: '/de-at/portrait/',
    portraitNarrative: /Für eine breitere Personal-Branding-Bildbibliothek/,
    brandNarrative: /Wenn Sie vor allem ein einzelnes Porträt/
  }
];
for (const bridge of portraitBrandBridges) {
  const portraitHtml = fs.readFileSync(bridge.portrait, 'utf8');
  const proof = portraitHtml.match(/<details\b[^>]*data-service-decision="2"[^>]*>[\s\S]*?<\/details>/)?.[0] || '';
  const choice = proof.match(/<p class="service-search-context">([\s\S]*?)<\/p>/)?.[1] || '';
  if (!bridge.portraitNarrative.test(choice) || !choice.includes('href="' + bridge.brandRoute + '"')) {
    errors.push(bridge.portrait + ': localized Portrait-to-Brand choice missing inside the photo-format decision');
  }

  const brandHtml = fs.readFileSync(bridge.brand, 'utf8');
  const selectedStart = brandHtml.indexOf('id="selected-work"');
  const galleryStart = brandHtml.indexOf('class="collage-gallery', selectedStart);
  if (selectedStart < 0 || galleryStart < 0) {
    errors.push(bridge.brand + ': selected-work editorial intro missing');
  } else {
    const intro = brandHtml.slice(selectedStart, galleryStart);
    if (!bridge.brandNarrative.test(intro) || !intro.includes('href="' + bridge.portraitRoute + '"')) {
      errors.push(bridge.brand + ': localised contextual Portrait choice missing from gallery prose');
    }
  }
}

// Every service offers exactly one localized full archive, without named
// showcases. Published project anchors remain protected on the archive.
const proofServices = [
  ['portrait', ['portrait', 'hu/portre', 'de-at/portrait'], ['nemanja-lazendic-references', 'featured-vfn-charity-portraits']],
  ['brand', ['lifestyle', 'hu/brand', 'de-at/brand'], ['reference-entry-b4352411ba8c91223040', 'reference-entry-9eaf46acf580d49a33db']],
  ['event', ['event-photography', 'hu/rendezvenyfotozas', 'de-at/eventfotografie'], ['published-golin-ketchum-christmas-2026', 'reference-entry-dbc31cd8ce85b38c8421']],
  ['artist', ['fine-art', 'hu/muveszi-fotografia', 'de-at/fine-art'], ['reference-entry-c4a6c078fe629a15af1c', 'wikipedia-peter-bence']]
];
const archives = ['/event-references/', '/hu/rendezvenyreferenciak/', '/de-at/eventreferenzen/'];
const gallerySources = ['55548217073', '55547083552'];
for (const [service, routes, anchors] of proofServices) for (const [i, route] of routes.entries()) {
  const page = fs.readFileSync(route + '/index.html', 'utf8');
  const archive = fs.readFileSync(archives[i].slice(1) + 'index.html', 'utf8');
  const main = page.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] || '';
  const rowTags = [...main.matchAll(/<details\b[^>]*>/g)].map(m => m[0]);
  const order = ['data-service-pain', 'data-service-approach', 'data-service-decisions', 'data-service-gallery'].map(id => main.indexOf(id));
  if (order.some((x, j) => x < 0 || (j > 0 && x <= order[j-1])) ||
      rowTags.length !== 5 || rowTags.some((tag, j) => !tag.includes('data-service-decision="' + (j + 1) + '"') || /\bopen(?:[\s=>])/.test(tag))) {
    errors.push(route + ': first fold and five closed service decisions must precede the gallery');
  }
  if (main.split('href="' + archives[i] + '"').length !== 2 ||
      main.includes('href="' + archives[i] + '#') ||
      /data-service-project-link|data-service-evidence=|data-service-editorial=|featured-historic-portrait/.test(main) ||
      anchors.some(id => archive.split('id="' + id + '"').length !== 2)) {
    errors.push(route + ': preserve one localized full archive link and no individual showcase');
  }
  if (service === 'portrait' && !['service=portrait&amp;portrait_mode=headshotcv#quote-calculator','service=brand&amp;brand_duration=brand60#quote-calculator'].every(s => main.includes(s))) {
    errors.push(route + ': distinct CV and Executive calculator presets are required');
  }
  if (service === 'event') {
    const neutralImage = [...main.matchAll(/<button[^>]*data-lightbox-src="[^"]*(?:vienna-amcham-(?:breakfast|empowerus)|vienna-hungarian-embassy-reception)[^"]*"[^>]*>/g)];
    if (neutralImage.length!==5 || neutralImage.some(([button]) => /AmCham|EmpowerUs|Microsoft|Hilton|Embassy|Botschaft|nagykövetség|data-lightbox-link-/i.test(button.replace(/data-lightbox-src="[^"]+"/g,'')))) {
      errors.push(route + ': preserve all five documentary images without showing client names or optional detail links');
    }
    const rights = page.match(/<aside\b[^>]*class="service-photo-sources"[^>]*>[\s\S]*?<\/aside>/)?.[0] || '';
    if (gallerySources.some(id => !rights.includes('/photos/vipach/' + id + '/')) ||
        (rights.match(/data-banhalmi-link-arrow/g) || []).length !== 2 ||
        gallerySources.some(id => page.split('href="https://www.flickr.com/photos/vipach/' + id + '/"').length !== 2)) {
      errors.push(route + ': keep each Wiesn usage link once, in its labelled gallery sources');
    }
  }
}

// Keep new service-decision links recognisable inside paragraphs (WCAG 1.4.1).
const serviceLinkCss = fs.readFileSync('assets/css/site.css', 'utf8');
if (!serviceLinkCss.includes(String.raw`content:"\2060\202f\203a" / ""`) ||
    !serviceLinkCss.includes('[data-banhalmi-link-arrow],:has(img,picture,svg,video)')) {
  errors.push('Service prose links must retain a non-colour directional cue without decorating media');
}

const protectedHomepageTitles = new Map([
  ['index.html', 'BANHALMI | Portrait & brand photography | Vienna–Budapest'],
  ['hu/index.html', 'BANHALMI | Portréfotózás és brandfotózás | Bécs–Budapest'],
  ['de-at/index.html', 'BANHALMI | Porträt- & Brandfotografie | Wien–Budapest']
]);
for (const [path, expected] of protectedHomepageTitles) {
  const actual = extractTitle(fs.readFileSync(path, 'utf8'));
  if (actual !== expected) errors.push(`${path}: protected homepage title changed; expected "${expected}", got "${actual}"`);
}

const enTitles = ['portrait/index.html','lifestyle/index.html','event-photography/index.html'].map(p => titles.get(p));
if (new Set(enTitles).size !== enTitles.length) errors.push('EN primary service titles collapsed into overlapping intent');

const requiredMachineFiles = [
  'customer-intent-model.json',
  'customer-needs.json',
  'executive-editorial-intent.json',
  'personal-branding-intent.json',
  'authority-evidence.json',
  'market-geography.json'
];
for (const file of requiredMachineFiles) if (!fs.existsSync(file)) errors.push(`${file}: required intent/evidence model missing`);

if (errors.length) {
  for (const error of errors) console.error('FAIL ' + error);
  process.exit(1);
}
console.log('BANHALMI service-search contract passed: Portrait, Brand and C-Level Event remain distinct, localised, audience-led and evidence-linked.');
