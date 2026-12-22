import fs from 'node:fs';
import path from 'node:path';

const failures=[];
const htmlFiles=[];
function walk(dir){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    if(entry.name==='.git'||entry.name==='node_modules'||entry.name==='_site'||entry.name==='dist')continue;
    const file=path.join(dir,entry.name);
    if(entry.isDirectory())walk(file);
    else if(entry.isFile()&&entry.name.endsWith('.html'))htmlFiles.push(file);
  }
}
walk('.');
let officePages=0;
for(const file of htmlFiles){
  const html=fs.readFileSync(file,'utf8');
  if(!/class="[^"]*\bfooter-office\b/.test(html))continue;
  officePages++;
  if(/class="[^"]*\bfooter-location-profile\b/.test(html))failures.push(`${file}: office-specific company profile link remains`);
  if(!/class="[^"]*\bfooter-office\b[^>]*>[\s\S]*?<a\b[^>]*class="[^"]*footer-location-link/.test(html))failures.push(`${file}: office location link was removed with its profile link`);
}
// Only these three moved service addresses are non-service bridges with no office footer.
const retiredBridges=['fine-art/index.html','hu/muveszi-fotografia/index.html','de-at/fine-art/index.html'];
for(const bridge of retiredBridges){
  const html=fs.readFileSync(bridge,'utf8');
  if(/class="[^"]*\bfooter-office\b/.test(html))failures.push(`${bridge}: retired-service bridge must not restore an active office footer`);
}
const expectedOfficePages=67-retiredBridges.length;
if(officePages!==expectedOfficePages)failures.push(`expected the ${expectedOfficePages} localized/source office footer pages, found ${officePages}`);

const css=fs.readFileSync('assets/css/site.css','utf8');
const footerGenerator=fs.readFileSync('tools/normalize-executive-footer.mjs','utf8');
if(footerGenerator.includes('footer-location-profile')||footerGenerator.includes('officeProfile'))failures.push('footer normalizer must not regenerate the office-only profile link');
if(css.includes('.footer-location-profile'))failures.push('CSS must not retain the removed office profile component');
if(!css.includes('html body .site-footer .footer-accordion>summary{display:flex;align-items:center;justify-content:flex-start;gap:.65em;}'))failures.push('footer disclosure summary must place its marker after its label');
if(!css.includes('FOOTER-DISCLOSURE-ICON-CONTRACT'))failures.push('footer disclosure icon contract missing');
if(!/@media \(max-width:720px\)\{[\s\S]*footer-accordion>summary::after\{[\s\S]*content:"\+"/.test(css))failures.push('mobile footer disclosures must show a trailing gold plus when closed');
if(!/footer-accordion\[open\]>summary::after\{content:"−";\}/.test(css))failures.push('mobile footer disclosures must switch the trailing marker to minus when open');
if(css.includes('html body main>section.section-band[data-surface]{width:100vw'))failures.push('full-bleed section must not include the scrollbar in a 100vw width');
if(!css.includes('html body main>section.section-band[data-surface]{width:100%;max-width:none;margin-inline:0;}'))failures.push('section surface must align with the document content edge');

if(failures.length){
  console.error(`Footer and design-token contract failed (${failures.length}):`);
  for(const failure of failures)console.error(`- ${failure}`);
  process.exit(1);
}
console.log(`Footer and design-token contract passed: ${officePages} localized office footers, trailing gold plus, scrollbar-safe section edges.`);
