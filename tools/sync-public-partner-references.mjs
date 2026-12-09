import fs from 'node:fs';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const root='https://www.banhalmiphotography.com';
const config={
  en:{partner:'/partners/',event:'/event-photography/',title:'Selected projects and photo credits',intro:'Public sources document the role we played. Event coverage and cultural collaborations are not endorsements or evidence of an ongoing contract.',source:'Public source',gallery:'Photographs',related:'Event photography',city:{Vienna:'Vienna',Budapest:'Budapest',Tihany:'Tihany'}},
  de:{partner:'/de-at/partner/',event:'/de-at/eventfotografie/',title:'Ausgewählte Projekte und Bildnachweise',intro:'Öffentliche Quellen belegen unseren jeweiligen Beitrag. Fotoreportagen und Kulturkooperationen sind weder Empfehlungen noch Nachweise für laufende Verträge.',source:'Öffentliche Quelle',gallery:'Fotografien',related:'Eventfotografie',city:{Vienna:'Wien',Budapest:'Budapest',Tihany:'Tihany'}},
  hu:{partner:'/hu/partnerek/',event:'/hu/rendezvenyfotozas/',title:'Válogatott projektek és fotóskreditek',intro:'A nyilvános források megmutatják, mi volt a szerepünk az adott munkában. A fotózott esemény vagy kulturális együttműködés nem jelent ajánlást vagy jelenlegi szerződést.',source:'Nyilvános forrás',gallery:'Fotók',related:'Rendezvényfotózás',city:{Vienna:'Bécs',Budapest:'Budapest',Tihany:'Tihany'}}
};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const records=JSON.parse(fs.readFileSync('partner-service-context.json','utf8')).publicProjectReferences;
const partners=JSON.parse(fs.readFileSync('partners.json','utf8')).itemListElement.map(x=>x.item);
const start='<!-- PUBLIC-PROJECT-REFERENCES:START -->', end='<!-- PUBLIC-PROJECT-REFERENCES:END -->';
const marker=new RegExp(start+'[\\s\\S]*?'+end,'g');
function link(url,label,isExternal=true){return `<a href="${esc(url)}"${isExternal?' rel="noopener noreferrer"':''}>${esc(label)}</a>`;}
function dimensions(filename){const data=fs.readFileSync('assets/img/partners/'+filename);assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');return {w:data.readUInt32BE(16),h:data.readUInt32BE(20)};}
function card(r,t,locale){
  const found=r.logoOrganization&&partners.find(x=>x.name===r.logoOrganization);
  assert(!r.logoOrganization||found?.logo);
  let filename=r.referenceMark?.filename;
  if(found){
    const url=new URL(found.logo);
    assert.equal(url.origin,root);
    filename=url.pathname.split('/').at(-1);
  }
  if(r.referenceMark){
    assert(!found && r.referenceMark.brand);
    assert.equal(new URL(r.referenceMark.source).protocol,'https:');
  }
  const logo=filename?(()=>{assert.match(filename,/^[a-z0-9-]+[.]png$/);const {w,h}=dimensions(filename);return `<span class="partner-logo"><img src="/assets/img/partners/${esc(filename)}" alt="" width="${w}" height="${h}" loading="lazy" decoding="async"/></span>`;})():'';
  const date=[r.city&&t.city[r.city],r.year].filter(Boolean).join(', ');
  return `<article id="${esc(r.id)}" class="partner-card"><h3 class="partner-name">${esc(r.name)}</h3>${logo}<small>${esc(date)}</small><p>${esc(r.description[locale])}</p><small>${link(r.source,t.source)}${r.galleryByLocale?' · '+link(r.galleryByLocale[locale],t.gallery):''}</small></article>`;
}
export function renderPublicReferences(locale){
  const t=config[locale];assert(t);
  const entries=records.map((r,i)=>({'@type':'ListItem',position:i+1,item:{'@type':'CreativeWork','@id':root+t.partner+'#'+r.id,name:r.name,description:r.description[locale],citation:r.source,inLanguage:{en:'en',de:'de-AT',hu:'hu-HU'}[locale],...(r.city?{spatialCoverage:{'@type':'Place',name:t.city[r.city],address:{'@type':'PostalAddress',addressCountry:r.country}}}:{}),...(r.service?{about:{'@id':root+'/event-photography/#service'}}:{}),...(r.galleryByLocale?{subjectOf:{'@type':'Article',url:r.galleryByLocale[locale]}}:{})}}));
  const graph={'@context':'https://schema.org','@type':'ItemList','@id':root+t.partner+'#public-project-references',name:t.title,description:t.intro,itemListElement:entries,numberOfItems:entries.length};
  return `${start}\n<section class="section-band" aria-labelledby="public-project-references"><div class="wrap"><div class="section-head partner-intro"><h2 id="public-project-references">${esc(t.title)}</h2><p>${esc(t.intro)}</p></div><div class="partner-grid">${records.map(r=>card(r,t,locale)).join('')}</div><p class="partner-cta">${link(t.event,t.related,false)}</p></div><script type="application/ld+json">${JSON.stringify(graph).replaceAll('<','\\u003c')}</script></section>\n${end}`;
}
function main(){
 const write=process.argv.includes('--write');
 const all=Object.entries(config);
 assert.equal(new Set(records.map(r=>r.id)).size,records.length);
 for(const r of records){
   assert.match(r.id,/^[a-z0-9-]+$/);
   assert.equal(new URL(r.source).protocol,'https:');
   assert(!/(google\.com\/mail|docs\.google\.com|dropbox\.com)/i.test(JSON.stringify(r)));
   for(const [locale,t] of all){
     assert(r.description[locale]?.length>20);
     if(r.galleryByLocale)assert.equal(new URL(r.galleryByLocale[locale]).hostname,'blog.banhalmi.art');
     assert(fs.existsSync('.'+t.event+'index.html'));
   }
 }
 for(const [locale,t] of all){
  const file='.'+t.partner+'index.html';
  const html=fs.readFileSync(file,'utf8');
  const matches=[...html.matchAll(marker)];
  assert(matches.length<=1);
  const target=renderPublicReferences(locale);
  if(matches.length){
   const next=html.replace(marker,()=>target);
   if(write)fs.writeFileSync(file,next);
   else assert.equal(html,next,file+' is not in sync');
  } else {
   assert(write,file+' has no public projects section');
   const boundary=/<\/section>\s*(<section class="partner-memberships"[^>]*>)/g;
   assert.equal([...html.matchAll(boundary)].length,1);
   fs.writeFileSync(file,html.replace(boundary,(_,section)=>'</section>\n'+target+'\n'+section));
  }
 }
 console.log('Public partner evidence and three localized HTML/JSON-LD sections are in sync.');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)main();
