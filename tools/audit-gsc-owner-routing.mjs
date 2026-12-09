import fs from 'node:fs';

const errors = [];
const read = path => fs.readFileSync(path, 'utf8');

const matrix = JSON.parse(read('data/search-authority-master-matrix.json'));
if (matrix.version !== '2026-10-24-v11-wizard-structure') errors.push('GSC authority matrix version is stale');
if (matrix.latestWizardSnapshot?.settledThrough !== '2026-10-22') errors.push('GSC Wizard settled-through date must be 2026-10-22');
if (JSON.stringify(matrix.latestWizardSnapshot?.baseline28d) !== JSON.stringify(['2026-09-24','2026-10-22'])) errors.push('GSC Wizard 28d window drifted');

const protectedQueries = new Set((matrix.latestWizardSnapshot?.protectedHomepageQueries || []).map(row => row.query));
for (const query of ['fényképész budapest','fotós budapest','budapest fotós','profi fotós']) {
  if (!protectedQueries.has(query)) errors.push(`Protected homepage winner missing: ${query}`);
}
const gapOwners = new Map((matrix.latestWizardSnapshot?.canonicalOwnerGaps || []).map(row => [row.query, row.expectedOwner]));
for (const [query, owner] of [
  ['portré fotózás budapest','/hu/portre/'],
  ['portréfotózás budapest','/hu/portre/'],
  ['portraitfotografie wien','/de-at/portrait/'],
  ['brand fotograf','/de-at/brand/'],
  ['brand photographer','/lifestyle/'],
  ['event photography','/event-photography/'],
  ['fine art fotografie','/de-at/fine-art/'],
  ['aktfotózás','https://www.banhalmi.art/hu/exhibitions/ebredes.html'],
  ['akt','https://www.banhalmi.art/hu/exhibitions/ebredes.html'],
  ['akt foto','https://www.banhalmi.art/hu/exhibitions/ebredes.html'],
  ['akt fotozás','https://www.banhalmi.art/hu/exhibitions/ebredes.html'],
  ['boudoir photography','https://www.banhalmi.art/private-photography.html'],
  ['boudoir shoot','https://www.banhalmi.art/private-photography.html']
]) {
  if (gapOwners.get(query) !== owner) errors.push(`Canonical owner gap mismatch for ${query}`);
}

const homes = [
  {
    path: 'index.html',
    title: 'BANHALMI | Portrait & brand photography | Vienna–Budapest',
    routes: ["/portrait/","/lifestyle/","/event-photography/","/fine-art/"],
    anchors: [
      'Portrait photography for leaders in Vienna &amp; Budapest ›',
      'Personal branding in Vienna &amp; Budapest ›',
      'Event photography in Vienna &amp; Budapest ›',
      'Artist portfolio photography ›'
    ]
  },
  {
    path: 'hu/index.html',
    title: 'BANHALMI | Portréfotózás és brandfotózás | Bécs–Budapest',
    routes: ["/hu/portre/","/hu/brand/","/hu/rendezvenyfotozas/","/hu/muveszi-fotografia/"],
    anchors: [
      'Portréfotózás vezetőknek Bécsben és Budapesten ›',
      'Personal branding fotózás Bécsben és Budapesten ›',
      'Rendezvényfotózás Bécsben és Budapesten ›',
      'Portfóliófotózás művészeknek ›'
    ]
  },
  {
    path: 'de-at/index.html',
    title: 'BANHALMI | Porträt- & Brandfotografie | Wien–Budapest',
    routes: ["/de-at/portrait/","/de-at/brand/","/de-at/eventfotografie/","/de-at/fine-art/"],
    anchors: [
      'Portraitfotografie in Wien &amp; Budapest ›',
      'Personal Branding in Wien &amp; Budapest ›',
      'Eventfotografie &amp; Reportage in Wien &amp; Budapest ›',
      'Portfoliofotografie für Kunstschaffende ›'
    ]
  }
];
for (const home of homes) {
  const html = read(home.path);
  if (!html.includes(`<title>${home.title}</title>`)) errors.push(`${home.path}: protected homepage title changed`);
  const cards = [...html.matchAll(/<a class="card reveal" href="([^"]+)">([\s\S]*?)<\/a>/g)];
  for (const [i, anchor] of home.anchors.entries()) {
    const matches = cards.filter(card => card[1] === home.routes[i] && card[2].includes('<span class="more">' + anchor + '</span>'));
    if (matches.length !== 1) errors.push(`${home.path}: missing or duplicate contextual service anchor ${anchor} for ${home.routes[i]}`);
  }
}

const serviceOwners = [
  ['portrait/index.html','https://www.banhalmiphotography.com/portrait/','Portrait photography in Vienna and Budapest'],
  ['hu/portre/index.html','https://www.banhalmiphotography.com/hu/portre/','Portréfotózás Bécsben és Budapesten'],
  ['de-at/portrait/index.html','https://www.banhalmiphotography.com/de-at/portrait/','Portraitfotografie in Wien und Budapest'],
  ['lifestyle/index.html','https://www.banhalmiphotography.com/lifestyle/','Brand photography in Vienna and Budapest'],
  ['hu/brand/index.html','https://www.banhalmiphotography.com/hu/brand/','Brandfotózás Bécsben és Budapesten'],
  ['de-at/brand/index.html','https://www.banhalmiphotography.com/de-at/brand/','Brandfotografie in Wien und Budapest'],
  ['event-photography/index.html','https://www.banhalmiphotography.com/event-photography/','Event photography in Vienna and Budapest'],
  ['hu/rendezvenyfotozas/index.html','https://www.banhalmiphotography.com/hu/rendezvenyfotozas/','Rendezvényfotózás Bécsben és Budapesten'],
  ['de-at/eventfotografie/index.html','https://www.banhalmiphotography.com/de-at/eventfotografie/','Eventfotografie in Wien und Budapest'],
  ['fine-art/index.html','https://www.banhalmiphotography.com/fine-art/','Fine Art photography in Vienna and Budapest'],
  ['hu/muveszi-fotografia/index.html','https://www.banhalmiphotography.com/hu/muveszi-fotografia/','Művészi fotózás Bécsben és Budapesten'],
  ['de-at/fine-art/index.html','https://www.banhalmiphotography.com/de-at/fine-art/','Fine-Art-Fotografie in Wien und Budapest']
];
for (const [path, canonical, phrase] of serviceOwners) {
  const html = read(path);
  if (!html.includes(`href="${canonical}" rel="canonical"`)) errors.push(`${path}: canonical owner changed`);
  if (!html.includes(`class="service-search-context"`)) errors.push(`${path}: service-search-context missing`);
  if (!html.includes(phrase)) errors.push(`${path}: localized service-language owner signal missing`);
}

const intents = JSON.parse(read('customer-intent-model.json'));
if (intents.schemaVersion !== '2026-10-07-v5-search-owner-routing') errors.push('Customer intent model search-owner version is stale');
const machineOwners = new Map((intents.searchOwnerAliases?.owners || []).map(row => [row.service, row.routes]));
for (const [service, routes] of [
  ['portrait',{en:'/portrait/',hu:'/hu/portre/',de:'/de-at/portrait/'}],
  ['brand',{en:'/lifestyle/',hu:'/hu/brand/',de:'/de-at/brand/'}],
  ['event',{en:'/event-photography/',hu:'/hu/rendezvenyfotozas/',de:'/de-at/eventfotografie/'}],
  ['fine-art',{en:'/fine-art/',hu:'/hu/muveszi-fotografia/',de:'/de-at/fine-art/'}]
]) {
  if (JSON.stringify(machineOwners.get(service)) !== JSON.stringify(routes)) errors.push(`Machine route mismatch for ${service}`);
}
const fineArt = (intents.searchOwnerAliases?.owners || []).find(row => row.service === 'fine-art');
if (!/not synonymous with nudity/i.test(fineArt?.guardrail || '')) errors.push('Fine Art/nudity guardrail missing');

for (const term of ['produktfotos wien','fotós tanfolyam','fényképész tanfolyam']) {
  if (!(matrix.latestWizardSnapshot?.remediation?.excludedFromTargeting || []).includes(term)) errors.push(`Non-service query exclusion missing: ${term}`);
}

// A portfolio enquiry is a photography intent, not the name of the homepage.
// Artist/performer sessions and brand image libraries must stay distinct.
for (const [home, artist, brand, label] of [
  ['index.html','/fine-art/','/lifestyle/','Artist portfolio photography'],
  ['hu/index.html','/hu/muveszi-fotografia/','/hu/brand/','Portfóliófotózás művészeknek'],
  ['de-at/index.html','/de-at/fine-art/','/de-at/brand/','Portfoliofotografie für Kunstschaffende']
]) {
  const matchContext = url => read(url.slice(1)+'index.html').match(/<p class="service-search-context">([^]*?)<\/p>/)?.[1] || '';
  if (!matchContext(artist).includes('href="'+brand+'"') || !matchContext(brand).includes('href="'+artist+'"')) {
    errors.push(home+': local portfolio/brand intent must link in both directions');
  }
  if (!read(home).includes(label) || /<h[12][^>]*>[^<]*\bportf[oó]lio\b/i.test(read(home))) {
    errors.push(home+': homepage cannot target bare portfolio in prominent headlines');
  }
}
if (errors.length) {
  console.error('GSC owner-routing audit FAILED:\n' + errors.map(x => ' - ' + x).join('\n'));
  process.exit(1);
}
console.log('GSC owner-routing audit passed: protected homepage winners are locked; 12 localized canonical service owners, current Wizard evidence and machine routing are aligned.');
