import fs from 'node:fs';
import path from 'node:path';
import { stylesheetFor, quoteProjection } from './quote-style-projection.mjs';

const files=[];const skip=new Set(['.git','node_modules','.github','artifacts','_site']);
function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){if(skip.has(entry.name))continue;const full=path.join(dir,entry.name);if(entry.isDirectory())walk(full);else if(entry.isFile()&&entry.name.endsWith('.html'))files.push(full);}}
walk('.');
const errors=[];let references=0;const tokens=new Set();
for(const file of files){const html=fs.readFileSync(file,'utf8');for(const match of html.matchAll(/\/assets\/css\/site\.css\?v=([^"']+)/g)){references++;tokens.add(match[1]);if(!/^design-[a-z0-9-]+$/.test(match[1]))errors.push(`${file}: invalid site.css cache token ${match[1]}`);}}
if(references<50)errors.push(`expected at least 50 versioned site.css references, found ${references}`);
if(tokens.size!==1)errors.push(`source HTML must use exactly one site.css token, found: ${[...tokens].join(', ')}`);
if(errors.length){console.error(errors.join('\n'));process.exit(1)}
console.log(`CSS cache-token audit passed: ${references} site.css references share one canonical token ${[...tokens][0]}.`);

// Single maintained source; only the three quote routes may use its reproducible projection.
quoteProjection(process.cwd(),false);
const cssFiles=fs.readdirSync('assets/css').filter(name=>name.endsWith('.css'));
if(JSON.stringify(cssFiles.sort())!==JSON.stringify(['quote-runtime.css','site.css']))throw Error('Expected site.css and its single generated quote projection');
for(const file of files){
  const html=fs.readFileSync(file,'utf8');
  if(html.includes('/assets/css/fluid-4k-rhythm.css')||html.includes('data-fluid-4k-rhythm'))
    throw Error(file+': legacy secondary stylesheet reintroduced');
  const directStyles=[...html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi)];
  const expected='/'+stylesheetFor(file)+'?v=design-'; if(directStyles.length!==1||!directStyles[0][1].startsWith(expected))throw Error(file+': expected exactly one parser-discovered route stylesheet '+expected);
}
console.log('Canonical CSS source audit passed: one maintained site.css, one exact quote projection, '+files.length+' HTML pages each with one versioned stylesheet.');

// Homepage service names are owned by the service section, not the brand hero.
// The service cards are the only article-level owner map on each homepage.
const css=fs.readFileSync('assets/css/site.css','utf8');
if(css.includes('data-service-owner-links'))
  throw Error('Retired quick-link strip CSS remains in the canonical sheet');
if(!css.includes('GLOBAL-TEXT-LINK-ARROW-V2-20261101'))
  throw Error('External-link arrow nowrap authority missing');
if(!css.includes(':is(.more,.partner-name):has(> .banhalmi-link-arrow)')||!css.includes('white-space:nowrap'))
  throw Error('External-link arrow must stay inside label hosts with nowrap');
for(const [route,phrases] of [
  ['index.html',['Portrait photography','Brand Photography','Event Photography']],
  ['hu/index.html',['Portréfotózás','Brandfotózás','Rendezvényfotózás']],
  ['de-at/index.html',['Porträtfotografie','Brandfotografie','Eventfotografie']]
]){
  const html=fs.readFileSync(route,'utf8');
  const services=html.match(/<section id="services"[\s\S]*?<\/section>/i)?.[0];
  if(!services)throw Error(route+': missing service section');
  if ((services.match(/class="card reveal"/g)||[]).length!==3 || /href="\/(?:fine-art|hu\/muveszi-fotografia|de-at\/fine-art)\//.test(services)) throw Error(route+': exactly three current service cards required');
  for(const phrase of phrases)if(!services.includes(phrase))
    throw Error(route+': missing service name '+phrase);
}
console.log('Multilingual service section integrity PASS: EN/HU/DE');
