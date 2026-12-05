import fs from 'node:fs';
const failures=[]; const assert=(ok,message)=>{if(!ok)failures.push(message)}; const read=file=>fs.readFileSync(file,'utf8');
const pages={'trust/index.html':['https://www.banhalmiphotography.com/trust/','en'],'de-at/vertrauen/index.html':['https://www.banhalmiphotography.com/de-at/vertrauen/','de-AT'],'hu/bizalom/index.html':['https://www.banhalmiphotography.com/hu/bizalom/','hu-HU']};
for(const [file,[canonical,language]] of Object.entries(pages)){assert(fs.existsSync(file),`${file}: missing`);if(!fs.existsSync(file))continue;const html=read(file);assert(html.includes(`rel="canonical" href="${canonical}"`),`${file}: canonical mismatch`);for(const [lang,url] of [['en','/trust/'],['de-AT','/de-at/vertrauen/'],['hu-HU','/hu/bizalom/'],['x-default','/trust/']])assert(html.includes(`hreflang="${lang}"`)&&html.includes(`https://www.banhalmiphotography.com${url}`),`${file}: missing hreflang ${lang}`);const blocks=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];assert(blocks.length===1,`${file}: expected one JSON-LD block`);for(const block of blocks){try{const schema=JSON.parse(block[1]);assert(schema.inLanguage===language,`${file}: schema language mismatch`)}catch(error){failures.push(`${file}: invalid JSON-LD: ${error.message}`)}}}
const css=read('assets/css/site.css');for(const selector of ['.wrap{','.card-grid{','.trust-grid{','.trust-hero'])assert(css.includes(selector),`site.css missing ${selector}`);const sitemap=read('sitemap.xml');for(const route of ['/trust/','/de-at/vertrauen/','/hu/bizalom/'])assert(sitemap.includes(`https://www.banhalmiphotography.com${route}`),`sitemap missing ${route}`);const machine=JSON.parse(read('trust-center.json'));assert(machine['@type']==='DigitalDocument','trust-center.json type mismatch');assert(machine.policySources.length>=7,'trust-center.json policy index incomplete');for(const file of ['llms.txt','llms-full.txt','ai.txt'])assert(read(file).includes('https://www.banhalmiphotography.com/trust/'),`${file}: Trust Center missing`);if(failures.length){console.error(failures.map(x=>`✗ ${x}`).join('\n'));process.exit(1)}console.log('Trust Center and layout normalization audit passed.');

// Navigation and page identity come before the optional continuity explanation.
const continuityPages = new Set([
  ...Object.keys(pages),
  'privacy-policy/index.html', 'de-at/datenschutz/index.html', 'hu/adatvedelem/index.html'
]);
for (const [, url] of sitemap.matchAll(/<loc>https:\/\/www\.banhalmiphotography\.com(\/[^<]*)<\/loc>/g)) {
  const file = url === '/' ? 'index.html' : url.slice(1) + (url.endsWith('/') ? 'index.html' : '');
  const html = read(file);
  const header = html.search(/<header\b[^>]*\bclass=["'][^"']*\bsite-header\b/i);
  const main = html.search(/<main\b/i);
  if (header >= 0 && main >= 0) {
    const beforeHeader = html.slice(html.search(/<body\b/i), header);
    if (/<(?:main|section|article|h[1-6]|p)\b/i.test(beforeHeader)) throw Error(file+': visible content escapes ahead of the fixed header');
  }
  if (!continuityPages.has(file)) continue;
  const heading = html.indexOf('<h1', main);
  const note = html.indexOf('class="section-band policy-note domain-continuity"');
  if (header < 0 || main <= header || heading <= main || note <= heading || note >= html.indexOf('</main>', main)) {
    throw Error(file+': the domain continuity note must follow the page heading inside main');
  }
}
console.log('Fixed-header content order verified on sitemap routes; domain notes follow the page heading in EN/DE-AT/HU.');
