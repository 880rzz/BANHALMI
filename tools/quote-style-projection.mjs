/** Deterministic quote-only stylesheet from the sole maintained site.css.
 * This is a conservative positive-selector projection, not a coverage purge.
 * Never remove an individual branch, declaration, or reorder the cascade.
 * Only remove an entire leaf when EVERY top-level selector branch has a
 * mandatory, non-negated, listed class absent from the three quote pages and
 * every current/legacy browser JS source. Functional pseudos and attribute
 * selectors are opaque. The explicit list is limited to real components on
 * other source pages. The native browser parity test exercises runtime states.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

export const quotePages = new Set(['requestaquote/index.html','hu/ajanlatkeres/index.html','de-at/anfrage/index.html']);
export const canonicalCss = 'assets/css/site.css';
export const quoteCss = 'assets/css/quote-runtime.css';
export function stylesheetFor(rel) { return quotePages.has(rel.replaceAll('\\','/').replace(/^\.\//,'')) ? quoteCss : canonicalCss; }
export const excludedAnchors = new Set(`partner-reference-page reference-work-list service-pricing-section oeuvre-hero service-editorial-hero contact-layout hero-center-logo cta-band next-step-selector location-card-linkable editorial-hero service-price-examples contact-location-list wiki-portrait-index service-process-grid public-reference-group partner-grid entity-facts hero-signature-line service-hero-actions event-reference-site-hero service-gallery-section reference-hero-preview contact-locations home-hero-service-band historical-film-card contact-team-person legal-grid service-grid contact-form-panel reference-media-row contact-form-section person-profile-facts partner-logo contact-path-links reference-media-project media-index faq-topic service-approach plan-rate-grid event-reference-sources wiki-reference-return portrait-gallery-column youtube-play event-reference-meta event-hero-film contact-team-profiles map-card-link hero-location-line person-profile-network-card strategy-process-grid strategy-process-card partner-grid-memberships home-service-price contact-optional service-hero-links profile-portrait-rail profile-contact-panel archive-grid amcham-contact-item partner-cta service-photo-sources customer-intent-faq contact-wa monthly-quote-workbench overview-monthly-option reference-publication-links oeuvre-jump`.split(' '));
const skip = new Set(['.git','node_modules','_site','dist','artifacts','.github']);
function files(dir, suffix) {
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e => {
    const p=path.join(dir,e.name);
    return e.isDirectory() ? (skip.has(e.name)?[]:files(p,suffix)) : e.isFile()&&e.name.endsWith(suffix)?[p]:[];
  });
}
function proof(root) {
  const inputs=[...quotePages].map(rel=>path.join(root,rel));
  for(const dir of ['assets/js','js']) inputs.push(...files(path.join(root,dir),'.js'));
  const inputText=inputs.map(p=>fs.readFileSync(p,'utf8')).join('\n');
  const otherClasses=new Set();
  for(const p of files(root,'.html')){
    const rel=path.relative(root,p).replaceAll('\\','/');
    if(quotePages.has(rel))continue;
    for(const m of fs.readFileSync(p,'utf8').matchAll(/\bclass\s*=\s*["']([^"']*)["']/g)) for(const c of m[1].split(/\s+/))otherClasses.add(c);
  }
  for(const a of excludedAnchors){
    if(inputText.includes(a))throw Error('Quote CSS exclusion anchor appeared in quote/runtime source: '+a+'; remove it from the explicit exclusion list and regenerate');
    if(!otherClasses.has(a))throw Error('Quote CSS exclusion anchor lost other-page source evidence: '+a);
  }
}
// Skip quoted strings, escape sequences, comments, attribute selectors, and
// all functional pseudos while inspecting top-level punctuation/classes.
function scan(s,from,to,cb){
  let q='',comment=false,paren=0,bracket=0;
  for(let i=from;i<to;i++){
    const c=s[i],n=s[i+1];
    if(comment){if(c==='*'&&n==='/'){comment=false;i++;}continue;}
    if(q){if(c==='\\')i++;else if(c===q)q='';continue;}
    if(c==='/'&&n==='*'){comment=true;i++;continue;}
    if(c==='"'||c==="'"){q=c;continue;}
    if(c==='\\'){i++;continue;}
    if(c==='(')paren++;else if(c===')')paren--;
    else if(c==='[')bracket++;else if(c===']')bracket--;
    else if(!paren&&!bracket&&cb(c,i)===false)return i;
  }
  return -1;
}
function branches(s){const out=[];let p=0;scan(s,0,s.length,(c,i)=>{if(c===','){out.push(s.slice(p,i));p=i+1;}});out.push(s.slice(p));return out;}
function mandatoryAnchor(s){
  let found;
  scan(s,0,s.length,(c,i)=>{
    if(c!=='.')return;
    const m=/^([A-Za-z][A-Za-z0-9_-]*)/.exec(s.slice(i+1));
    // Escaped or non-ASCII class suffixes are deliberately opaque.
    if(!m||/^[\\\u0080-\uffff]/.test(s.slice(i+1+m[1].length)))return;
    if(excludedAnchors.has(m[1])){found=m[1];return false;}
  });
  return found;
}
export function projectCss(src){
  let dropped=0;const used=new Set();
  function matchingBrace(open,end){let depth=1;return scan(src,open+1,end,c=>{if(c==='{')depth++;if(c==='}'&&!--depth)return false;});}
  function region(start,end){
    let cursor=start,out='';
    while(cursor<end){
      const open=scan(src,cursor,end,c=>c==='{'?false:undefined);
      if(open<0){out+=src.slice(cursor,end);break;}
      const close=matchingBrace(open,end);if(close<0)throw Error('Unbalanced CSS at '+open);
      const pre=src.slice(cursor,open),clean=pre.replace(/^(?:\s|\/\*[\s\S]*?\*\/)+/g,'');
      const prefix=pre.slice(0,pre.length-clean.length);
      if(/^@(media|supports|layer|container)\b/i.test(clean))out+=pre+'{'+region(open+1,close)+'}';
      else if(!clean.startsWith('@')&&!clean.includes(';')){
        const anchors=branches(clean).map(mandatoryAnchor);
        if(anchors.every(Boolean)){out+=prefix;dropped++;anchors.forEach(a=>used.add(a));}
        else out+=src.slice(cursor,close+1);
      }else out+=src.slice(cursor,close+1);
      cursor=close+1;
    }
    return out;
  }
  const css=region(0,src.length);
  return {css,dropped,used:[...used].sort()};
}
function selectorSafetyFixtures(){
  const a='.partner-reference-page';
  const kept=[`:not(${a}){color:red}`,`:is(${a},.hero){color:red}`,`:has(${a}){color:red}`,`[data-example="${a}"]{color:red}`,`${a},.hero{color:red}`,`${a}\\:suffix{color:red}`,`.hero{color:blue}`,`@keyframes test{from{opacity:0}to{opacity:1}}`];
  const removed=[`${a}{color:red}`,`.hero ${a}:hover{color:red}`,`${a},.hero ${a}{color:red}`,`@media (min-width:100px){${a}{color:red}}`];
  for(const css of kept)assert.equal(projectCss(css).css,css,'opaque/mixed selector must be kept');
  for(const css of removed)assert.equal(projectCss(css).dropped,1,'proven inaccessible full leaf must be removed');
}
export function quoteProjection(root=process.cwd(),write=false){
  selectorSafetyFixtures();root=path.resolve(root);proof(root);
  const src=fs.readFileSync(path.join(root,canonicalCss),'utf8');
  const result=projectCss(src), {css,dropped,used}=result;
  const inputGzip=gzipSync(src).length,outputGzip=gzipSync(css).length;
  if(dropped<100||outputGzip>inputGzip*.92)throw Error('Quote projection lost meaningful transfer reduction');
  const token='design-quote-'+createHash('sha256').update(css).digest('hex').slice(0,16);
  const href='/'+quoteCss+'?v='+token;
  const target=path.join(root,quoteCss);
  if(write)fs.writeFileSync(target,css,'utf8');
  else if(fs.readFileSync(target,'utf8')!==css)throw Error('Quote CSS is stale or hand-edited; run node tools/quote-style-projection.mjs --write');
  for(const rel of quotePages){
    const p=path.join(root,rel),html=fs.readFileSync(p,'utf8');
    const links=[...html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi)];
    if(links.length!==1||!links[0][1].startsWith('/assets/css/'))throw Error(rel+': exactly one stylesheet required');
    if(write)fs.writeFileSync(p,html.replace(links[0][1],href),'utf8');
    else if(links[0][1]!==href)throw Error(rel+': incorrect quote projection cache token');
  }
  console.log(`Quote CSS projection: ${dropped} whole inaccessible rules, ${used.length} source-proven anchors, ${Buffer.byteLength(src)} -> ${Buffer.byteLength(css)} bytes, gzip ${inputGzip} -> ${outputGzip}; ${token}`);
  return {...result,href,inputGzip,outputGzip};
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
  if(!['--write','--check'].includes(process.argv[2]))throw Error('Use --write or --check');
  quoteProjection(process.cwd(),process.argv[2]==='--write');
}
