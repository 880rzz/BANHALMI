import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || '_site');
const htmlFiles = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && ['node_modules', '.git', '_site', 'artifacts'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.endsWith('.html')) htmlFiles.push(full);
  }
}

walk(root);

const stylesheetRe = /<link rel="stylesheet" href="(\/assets\/css\/site\.css[^\"]*)"\s*\/>/g;
const mainScriptRe = /<script defer="" src="\/assets\/js\/main\.js\?v=20261023-footer-desktop-hero-still-v1"><\/script>/g;
const mainScriptSrcRe = /(\/assets\/js\/main\.js\?v=)[^\"]+/g;
const quoteMainScriptRe = /<script[^>]*\bsrc="(\/assets\/js\/main\.js\?v=[^\"]+)"[^>]*><\/script>/g;
const megaMenuScriptRe = /<script data-banhalmi-mega-menu="" defer="" src="\/assets\/js\/mega-menu\.js\?v=[^\"]+"><\/script>/g;
const quotePdfScriptRe = /<script([^>]*?)src="(\/assets\/js\/quote-pdf\.js[^\"]*)"([^>]*)><\/script>/g;

const synchronousStyle = '<link rel="stylesheet" href="$1"/>';
const deferredSiteStyleRe = /<link rel="preload" as="style" href="(\/assets\/css\/site\.css[^"]*)"\/><link rel="stylesheet" href="\1" media="print" onload="this\.media='all';this\.onload=null"\/><noscript><link rel="stylesheet" href="\1"\/><\/noscript>/g;
const singleCanonicalStylesheet=/<link\b(?=[^>]*\bhref=(["'])\/assets\/css\/site\.css(?:\?[^"']*)?\1)[^>]*\/?>/gi;

const executivePositioningCopy = {
  'lifestyle/index.html': {
    heading: 'Different roles need different kinds of photographs.',
    body: 'A dancer may need movement images for a portfolio; an actor or a model may need several looks for an agency; an athlete may need a press kit or a sponsor campaign. Musicians, visual artists, speakers, creative professionals, founders and teams bring different briefs. We agree the purpose first, then plan the settings, gestures and formats that make sense for it.'
  },
  'hu/brand/index.html': {
    heading: 'Más szerephez másféle képek kellenek.',
    body: 'Egy táncosnak a mozdulatokat megmutató képekre lehet szüksége; egy színésznek vagy modellnek több karaktert kell megmutatnia az ügynökségnek; egy sportolónak sajtóanyaghoz vagy szponzori kampányhoz kellenek képek. Zenészként, képzőművészként, szakmai előadóként, kreatív szakemberként, vállalkozóként vagy egy csapat képviseletében is fordulhat hozzánk. Először a célt tisztázzuk, aztán ehhez választunk helyszínt, mozdulatot és képkivágást.'
  },
  'de-at/brand/index.html': {
    heading: 'Unterschiedliche Rollen brauchen unterschiedliche Fotos.',
    body: 'Tänzer:innen brauchen für ihr Portfolio vielleicht Bewegungsbilder, Schauspieler:innen oder Models verschiedene Looks für die Agentur, Sportler:innen eine Serie für Presse oder Sponsoren. Musiker:innen, bildende Kunstschaffende, Vortragende, Kreativschaffende, Selbstständige und Teams bringen jeweils andere Anforderungen mit. Zuerst klären wir den Zweck; daraus ergeben sich Orte, Gesten und Bildformate.'
  }
};

function renderExecutivePositioningCopy(rel, html) {
  const copy = executivePositioningCopy[rel];
  if (!copy) return html;
  if (html.includes('data-executive-positioning-copy="v1"')) return html;
  const section = `<section class="section-band executive-positioning-section" data-surface="white" data-executive-positioning-copy="v1"><div class="wrap"><div class="section-head reveal"><span class="eyebrow">BANHALMI</span><h2>${copy.heading}</h2><p>${copy.body}</p></div></div></section>`;
  const out = html.replace(/<\/main>/i, `${section}</main>`);
  if (out === html) throw new Error(`Executive positioning copy could not be rendered in ${rel}`);
  return out;
}

const homeMegaMenuLoader = `<script data-banhalmi-mega-menu="" defer src="/assets/js/mega-menu.js?v=20261224-viko-production-menu-v1"></script>`;

const homeRuntimeLoader = `<script defer src="/assets/js/main.js?v=20261224-formal-age-copy-v1"></script>`;

function quoteRuntimeLoader(src) {
  const runtimeControls = '.menu-btn,[data-cookie-settings],.info-tip[data-tooltip]';
  return `<script>(function(){var loading=false,ready=false,pending=null,timer=null;var controls='${runtimeControls}';function replay(){if(!ready||!pending)return;var el=pending;pending=null;setTimeout(function(){el.click();},0);}function load(replayTarget){if(replayTarget)pending=replayTarget;if(ready){replay();return;}if(loading)return;loading=true;if(timer)clearTimeout(timer);var s=document.createElement('script');s.src='${src}';s.defer=true;s.onload=function(){loading=false;ready=true;replay();};s.onerror=function(){loading=false;pending=null;};document.head.appendChild(s);}document.addEventListener('pointerover',function(ev){if(ev.target.closest&&ev.target.closest(controls))load(null);},{passive:true,capture:true});document.addEventListener('focusin',function(ev){if(ev.target.closest&&ev.target.closest(controls))load(null);},true);document.addEventListener('click',function(ev){var el=ev.target.closest&&ev.target.closest(controls);if(!el||ready)return;ev.preventDefault();ev.stopImmediatePropagation();load(el);},true);['pointerdown','keydown','touchstart'].forEach(function(type){addEventListener(type,function(){load(null);},{once:true,passive:true,capture:true});});timer=setTimeout(function(){load(null);},5000);})();</script>`;
}

function quotePdfLoader(src) {
  return `<script>(function(){var loading=false,ready=false,pending=null;function load(){if(ready||loading)return;loading=true;var s=document.createElement('script');s.src='${src}';s.onload=function(){ready=true;loading=false;if(pending){var el=pending;pending=null;setTimeout(function(){el.click();},0);}};s.onerror=function(){loading=false;pending=null;};document.head.appendChild(s);}document.addEventListener('click',function(ev){var el=ev.target.closest&&ev.target.closest('[data-download-quote-pdf]');if(!el||ready)return;ev.preventDefault();ev.stopImmediatePropagation();pending=el;load();},true);document.addEventListener('pointerover',function(ev){if(ev.target.closest&&ev.target.closest('[data-download-quote-pdf]'))load();},{passive:true,capture:true});document.addEventListener('focusin',function(ev){if(ev.target.closest&&ev.target.closest('[data-download-quote-pdf]'))load();},true);})();</script>`;
}

for (const file of htmlFiles) {
  let html = fs.readFileSync(file, 'utf8');
  const rel = path.relative(root, file).replaceAll('\\', '/');
  const isHome = rel === 'index.html' || rel === 'hu/index.html' || rel === 'de-at/index.html';
  const isQuote = rel === 'requestaquote/index.html' || rel === 'hu/ajanlatkeres/index.html' || rel === 'de-at/anfrage/index.html';

  html = renderExecutivePositioningCopy(rel, html);

  // Canonicalize the shared runtime cache key on every page before page-specific transformations.
  html = html.replace(mainScriptSrcRe, function(_match, prefix){ return prefix + '20261224-formal-age-copy-v1'; });

  // Keep the Contact submenu and shared contact data cache keys in lockstep.
  html = html.replace(/(\/assets\/js\/site-config\.js\?v=)[^"'<>\s]+/g, (_match,prefix)=>prefix+'20261224-viko-production-loader-v1');
  html = html.replace(/(\/assets\/js\/mega-menu\.js\?v=)[^"'<>\s]+/g, (_match,prefix)=>prefix+'20261224-viko-production-menu-v1');

  /* Layout CSS is intentionally render-blocking. Deferring the canonical
     stylesheet painted service pages without their base geometry and then
     reflowed the entire document when media changed from print to all. */
  html = html.replace(deferredSiteStyleRe, synchronousStyle);
  if (/href="\/assets\/css\/site\.css[^"]*"[^>]*media="print"/.test(html)) {
    throw new Error(`Deferred canonical stylesheet remained in ${rel}`);
  }

  /* The one authoritative stylesheet must be parser-discovered in the head.
     Dynamic CSS injection and a second source stylesheet are prohibited. */
  if ((html.match(singleCanonicalStylesheet)||[]).length!==1)
    throw new Error('Expected one canonical site.css link in '+rel);
  if (html.includes('/assets/css/fluid-4k-rhythm.css')||html.includes('data-fluid-4k-rhythm'))
    throw new Error('Secondary stylesheet was reintroduced in '+rel);

  if (isHome) {
    html = html.replace(megaMenuScriptRe, homeMegaMenuLoader);
    html = html.replace(mainScriptRe, homeRuntimeLoader);
    if (/data-banhalmi-mega-menu="" defer=""/.test(html)) throw new Error(`Homepage mega-menu runtime remained eager in ${rel}`);
  }

  if (isQuote) {
    html = html.replace(/class="prose reveal quote-intro(?: in)?"/g, 'class="prose quote-intro"');
    html = html.replace(/data-pricing-status="">/g, 'data-pricing-status="" hidden>');
    if (!/data-pricing-status=""\s+hidden>/.test(html)) throw new Error(`Quote pricing status was not stabilized in ${rel}`);
    html = html.replace(/class="info-tip"(?![^>]*\baria-haspopup=)/g, 'class="info-tip" aria-haspopup="dialog"');
    if (!/class="info-tip" aria-haspopup="dialog"/.test(html)) throw new Error(`Quote info-tip dialog semantics missing in ${rel}`);
    html = html.replace(quoteMainScriptRe, function(_match, src){ return quoteRuntimeLoader(src); });
    html = html.replace(quotePdfScriptRe, function(_match, _before, src){ return quotePdfLoader(src); });
    if (/<script[^>]*\bsrc="\/assets\/js\/main\.js\?v=[^\"]+"[^>]*><\/script>/.test(html)) throw new Error(`Quote general runtime remained eager in ${rel}`);
  }

  if (rel === 'de-at/anfrage/index.html') {
    html = html.replace(/>Start<\/a>/g, '>BANHALMI Startseite</a>');
    html = html.replace(/aria-label="Studio Wien" class="map-card-link"/g, 'aria-label="Maps – Studio Wien" class="map-card-link"');
    html = html.replace(/aria-label="Studio Budapest" class="map-card-link"/g, 'aria-label="Maps – Studio Budapest" class="map-card-link"');
  }

  if (/\/assets\/js\/main\.js\?v=(?!20261224-formal-age-copy-v1)[^\"']+/.test(html)) throw new Error(`Non-canonical main.js cache token remained in ${rel}`);
  fs.writeFileSync(file, html);
}

for (const [rel, copy] of Object.entries(executivePositioningCopy)) {
  const target = path.join(root, rel);
  if (!fs.existsSync(target)) throw new Error(`Executive positioning production guard: missing ${rel}`);
  const body = fs.readFileSync(target, 'utf8');
  for (const token of ['data-executive-positioning-copy="v1"', copy.heading, copy.body]) {
    if (!body.includes(token)) throw new Error(`Executive positioning production guard: ${rel} lost localized visible copy.`);
  }
}

const quoteCalculatorPath = path.join(root, 'assets/js/quote-calculator.js');
if (fs.existsSync(quoteCalculatorPath)) {
  let quoteJs = fs.readFileSync(quoteCalculatorPath, 'utf8');
  const loadPricingStart = "function loadPricing(){\n    setPricingUi(false,'');\n    var embedded=window.BANHALMI_PRICING_DATA;";
  const optimizedLoadPricingStart = "function loadPricing(){\n    var embedded=window.BANHALMI_PRICING_DATA;";
  if (quoteJs.includes(loadPricingStart)) quoteJs = quoteJs.replace(loadPricingStart, optimizedLoadPricingStart);
  else if (!quoteJs.includes(optimizedLoadPricingStart)) throw new Error('Quote optimizer could not find pricing initialization contract.');
  const protocolMarker = "    var protocol=String(window.location&&window.location.protocol||'');";
  if (quoteJs.includes(protocolMarker) && !quoteJs.includes("if(pricingReady)return Promise.resolve(true);\n    setPricingUi(false,'');")) {
    quoteJs = quoteJs.replace(protocolMarker, "    if(pricingReady)return Promise.resolve(true);\n    setPricingUi(false,'');\n" + protocolMarker);
  }
  const oldInit = "function init(f){applyRequestedServiceContext(f);setDateMins(f);updatePanels(f);f.addEventListener('change',function(event){if(event&&event.target&&event.target.name==='category')syncServiceContextFromCategory(f,true);updatePanels(f);paint(f);});f.addEventListener('input',function(){paint(f);});paint(f);}";
  const newInit = "function init(f){applyRequestedServiceContext(f);setDateMins(f);f.addEventListener('change',function(event){if(event&&event.target&&event.target.name==='category')syncServiceContextFromCategory(f,true);paint(f);});f.addEventListener('input',function(){paint(f);});}";
  if (quoteJs.includes(oldInit)) quoteJs = quoteJs.replace(oldInit, newInit);
  else if (!quoteJs.includes(newInit)) throw new Error('Quote optimizer could not find quote form initialization contract.');
  fs.writeFileSync(quoteCalculatorPath, quoteJs);
}

const semanticContracts = [
  ['index.html',['Executive Portraiture &amp; Headshots','brand photography','C-level','artists','actors','visual presence']],
  ['hu/index.html',['Executive portré &amp; headshot','brandfotózás','C-level','művészek','színészek','vizuális jelenlét']],
  ['de-at/index.html',['Executive-Porträts &amp; Headshots','Brandfotografie','C-Level','Künstler','Schauspieler','visuelle Präsenz']],
  ['llms.txt',['Executive Portrait','Professional Headshot','Brand Photography','C-Level Event Photography','artists','actors','visual presence']],
  ['ai.txt',['Executive Portrait','Headshot','Brand Photography','C-Level Event Photography','artists','actors','visual presence']],
  ['ai-entry.json',['executives and C-level leaders','artists','actors','headshot','brand photography','C-level event photography']],
  ['services.json',['Professional headshot','artists','actors','Brand Photography','C-Level Event Photography']]
];
for (const [rel,tokens] of semanticContracts){
  const target=path.join(root,rel);
  if(!fs.existsSync(target)) throw new Error(`Audience positioning production guard: missing ${rel}`);
  const body=fs.readFileSync(target,'utf8');
  for(const token of tokens) if(!body.includes(token)) throw new Error(`Audience positioning production guard: ${rel} lost required semantic token: ${token}`);
}

console.log(`Production artifact optimization applied to ${htmlFiles.length} HTML files.`);
