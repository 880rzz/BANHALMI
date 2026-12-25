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
const data=JSON.parse(fs.readFileSync('partner-service-context.json','utf8'));
const {publicProjectReferences:records,historicalStudioProjects:history}=data;
const historyCopy={
  en:{title:'Historical HIPStudio collaborations',intro:'Norbert Bánhalmi was the founder and owner of HIPStudio at the time and covered these projects as event and advertising photographers with his team. The archive clips provide behind-the-scenes context; these projects are not current BANHALMI contracts.',video:'Behind the scenes'},
  de:{title:'Frühere Kooperationen von HIPStudio',intro:'Norbert Bánhalmi war damals Gründer und Inhaber von HIPStudio. Er und sein Team übernahmen Event- und Werbefotografie. Die Archivvideos geben Einblicke hinter die Kulissen; es handelt sich nicht um laufende BANHALMI-Aufträge.',video:'Blick hinter die Kulissen'},
  hu:{title:'Korabeli HIPStudio-együttműködések',intro:'Bánhalmi Norbert a HIPStudio akkori alapító tulajdonosaként a csapatával rendezvény- és reklámfotósként dolgozott ezeken a projekteken. A videók a munka hátterét mutatják be. Ezek nem jelenlegi BANHALMI-megbízások.',video:'Werkanyag'}
};
const mediaCopy={
  en:{exhibition:'Exhibition gallery',eventGallery:'Event photo gallery',forbesSrbija:'Forbes Srbija',danas:'Danas',theRecursive:'The Recursive',archive:'Own archive',partnerReport:'Partner’s photo report',exhibitionFilm:'Exhibition film',playlist:'Behind-the-scenes playlist',sourceGallery:'Photo gallery'},
  de:{exhibition:'Ausstellungsgalerie',eventGallery:'Fotogalerie des Events',forbesSrbija:'Forbes Srbija',danas:'Danas',theRecursive:'The Recursive',archive:'Eigenes Archiv',partnerReport:'Fotobericht des Partners',exhibitionFilm:'Ausstellungsfilm',playlist:'Playlist: Blick hinter die Kulissen',sourceGallery:'Fotogalerie'},
  hu:{exhibition:'Kiállítási galéria',eventGallery:'Eseménygaléria',forbesSrbija:'Forbes Srbija',danas:'Danas',theRecursive:'The Recursive',archive:'Saját archívum',partnerReport:'A partner képes beszámolója',exhibitionFilm:'Kiállítási videó',playlist:'Werkvideók lejátszási listája',sourceGallery:'Fotógaléria'},
};
const publicMediaHosts=new Set(['www.banhalmi.art','blog.banhalmi.art','www.flickr.com','www.youtube.com','www.milcclub.com','www.danas.rs','www.therecursive.com']);
const partners=JSON.parse(fs.readFileSync('partners.json','utf8')).itemListElement.map(x=>x.item);
const logoProvenance=JSON.parse(fs.readFileSync('partner-logo-provenance.json','utf8'));
assert.equal(logoProvenance.version,1);
assert.equal(new Set(logoProvenance.marks.map(x=>x.organization)).size,logoProvenance.marks.length);
for (const mark of logoProvenance.marks) {
 const org=partners.find(x=>x.name===mark.organization);
 assert.equal(org?.logo,mark.asset,mark.organization+' source manifest asset mismatch');
 if(mark.sourceKind==='owner-provided-historical-reference') {
  assert(!mark.sourceUrl && !mark.contextUrl,'Owner-supplied private reference must not disclose a source URL');
 } else {
  assert.equal(new URL(mark.sourceUrl).protocol,'https:');
  assert.equal(new URL(mark.contextUrl).protocol,'https:');
 }
 assert(mark.sourceType.length>20 && mark.displayTreatment.length>20);
}
assert(partners.every(x=>!Object.hasOwn(x,'logoSource')),'Logo provenance must remain separate from Schema.org');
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
  const logo=filename?(()=>{assert.match(filename,/^[a-z0-9-]+[.]png$/);const {w,h}=dimensions(filename);return `<span class="partner-logo"><img src="/assets/img/partners/${esc(filename)}" alt="" width="${w}" height="${h}" loading="lazy" decoding="async"/></span>`;})():`<span class="partner-logo partner-mark-archive" aria-hidden="true"><span class="partner-mark-caption">${esc(r.archiveLabel)}</span></span>`;
  const date=[r.city&&t.city[r.city],r.year].filter(Boolean).join(', ');
  const m=mediaCopy[locale];
  const refs=[
    r.playlist?link(r.playlist,m.playlist):link(r.source,r.video?historyCopy[locale].video:r.sourceKind==='gallery'?m.sourceGallery:m[r.sourceKind]||t.source),
    ...(r.galleryByLocale?[link(r.galleryByLocale[locale],m[r.galleryKind]||t.gallery)]:[]),
    ...(r.extraReferences||[]).map(x=>link(x.url,m[x.kind]))
  ];
  const viennaEventContext=locale==='en'?{
    'amcham-empowerus': ` See our ${link(t.event,'Vienna corporate event photography',false)}.`,
    'selectusa-vienna': ` Explore ${link(t.event,'conference and event photography in Vienna',false)}.`,
  }[r.id]||'':'';
  return `<article id="${esc(r.id)}" class="partner-card"><h3 class="partner-name">${esc(r.name)}</h3>${logo}${date?`<small>${esc(date)}</small>`:""}<p>${esc(r.description[locale])}${viennaEventContext}</p><small class="partner-reference-links">${refs.join('')}</small></article>`;
}
const referenceRoutes={en:'/references/',de:'/de-at/referenzen/',hu:'/hu/referenciak/'};
const wallCopy={
 en:{h1:'Partners from more than 20 years of work',lead:'A selection of past commissions and collaborations. The detailed projects are documented in the references.',heading:'Selected partners',copy:'The logos and names document past professional relationships, not current endorsements.',alt:'logo — documented historical collaboration',cta:'View references',index:'Project reference links',history:'Norbert Bánhalmi founded HIPStudio in 2006. Earlier HIPStudio projects belong to that period.'},
 de:{h1:'Partner aus mehr als 20 Jahren Arbeit',lead:'Eine Auswahl früherer Aufträge und Kooperationen. Die Projekte sind in den Referenzen dokumentiert.',heading:'Ausgewählte Partner',copy:'Die Logos und Namen dokumentieren frühere berufliche Beziehungen, keine aktuellen Empfehlungen.',alt:'Logo — dokumentierte frühere Kooperation',cta:'Referenzen ansehen',index:'Links zu den Projektreferenzen',history:'Norbert Bánhalmi gründete HIPStudio 2006. Frühere HIPStudio-Projekte gehören in diese Zeit.'},
 hu:{h1:'Több mint 20 év partnerei',lead:'Válogatás korábbi megbízásokból és együttműködésekből. A részletes projektek a referenciákban találhatók.',heading:'Válogatott partnerek',copy:'A logók és nevek korábbi szakmai kapcsolatokat dokumentálnak, nem jelenlegi ajánlásokat.',alt:'logó — dokumentált korábbi együttműködés',cta:'Referenciák megtekintése',index:'Projektek referencialinkjei',history:'A HIPStudiót Bánhalmi Norbert 2006-ban alapította. A korabeli munkák ehhez az időszakhoz kötődnek.'}
};
export function renderClientLogos(locale){
 const t=wallCopy[locale];assert(t);
 return partners.filter(x=>x.category==='selected client or collaboration').map(item=>{
  const id=item.subjectOf?.url?.split('#')[1];
  if(id)assert.match(id,/^[a-zA-Z0-9-]+$/);
  let img='';
  if(item.logo){
   const f=new URL(item.logo).pathname.split('/').at(-1);assert.match(f,/^[a-z0-9-]+[.]png$/);
   const {w,h}=dimensions(f);
   img='<span class="partner-logo"><img alt="'+esc(item.name+' '+t.alt)+'" decoding="async" height="'+h+'" loading="lazy" src="/assets/img/partners/'+esc(f)+'" width="'+w+'"/></span>';
  }
  const caption=esc(item.name);
  if(id)return '<a class="partner-card'+(img?'':' partner-text-only')+'" href="'+referenceRoutes[locale]+'#'+esc(id)+'">'+img+'<span class="partner-name">'+caption+'</span></a>';
  assert(img,item.name+' text-only partner needs an exact reference');
  return '<figure class="partner-card">'+img+'<figcaption class="partner-name">'+caption+'</figcaption></figure>';
 }).join('');
}
export function renderPublicReferences(locale){
 const t=wallCopy[locale];assert(t);
 const all=[...records,...history];
 const legacyAnchors=all.map(r=>{
  assert.match(r.referenceAnchor,/^[a-zA-Z0-9-]+$/);
  return '<span id="'+esc(r.id)+'" aria-hidden="true"></span>';
 }).join('');
 return start+'\n<div class="wrap partner-reference-index" id="public-project-references"><span id="historical-studio-projects" aria-hidden="true"></span>'+legacyAnchors+'<p class="partner-cta"><a class="btn btn-primary" href="'+referenceRoutes[locale]+'">'+esc(t.cta)+'</a></p></div>\n'+end;
}
function synchronizeWall(html,locale){
 const t=wallCopy[locale];
 // The first grid is the selected-relationship wall. Membership links retain their source scope.
 const grid=/(<div class="partner-grid">)[\s\S]*?(<\/div><\/div><\/section>)/;
 assert(grid.test(html),'Missing main partner grid');
 html=html.replace(grid,(_,a,b)=>a+renderClientLogos(locale)+b);
 const hero=/(<section class="hero partner-hero"[^>]*>[\s\S]*?<h1>)[\s\S]*?(<\/h1><p class="lead">)[\s\S]*?(<\/p>)/;
 assert(hero.test(html),'Missing partner hero');
 html=html.replace(hero,(_,a,b,c)=>a+esc(t.h1)+b+esc(t.lead)+c);
 const intro=/(<section class="section-band"[^>]*><div class="wrap"><div class="section-head partner-intro"><h2>)[\s\S]*?(<\/h2><p>)[\s\S]*?(<\/p><\/div><div class="partner-grid">)/;
 assert(intro.test(html),'Missing partner wall intro');
 html=html.replace(intro,(_,a,b,c)=>a+esc(t.heading)+b+esc(t.copy)+c);
 const sourceData=JSON.parse(fs.readFileSync('partners.json','utf8'));delete sourceData['@context'];
 let matches=0;
 html=html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g,(m,a,raw,z)=>{
  const d=JSON.parse(raw);
  if(!Array.isArray(d['@graph']))return m;
  const idx=d['@graph'].findIndex(x=>x['@id']===root+'/partners/#organizations');
  if(idx<0)return m;
  d['@graph'][idx]=sourceData;matches++;return a+JSON.stringify(d)+z;
 });
 assert.equal(matches,1,'Missing exact partner entity graph');
 return html;
}
function main(){
 const write=process.argv.includes('--write');
 const all=Object.entries(config);
 const combined=[...records,...history];
 assert.equal(new Set(combined.map(r=>r.id)).size,combined.length);
 for(const r of combined){
   assert.match(r.id,/^[a-z0-9-]+$/);
   assert.equal([r.logoOrganization,r.referenceMark,r.archiveLabel].filter(Boolean).length,1,r.id+' must have exactly one logo or editorial archive label');
   if(r.archiveLabel)assert.match(r.archiveLabel,/^[^<>]{2,45}$/u);
   assert.equal(new URL(r.source).protocol,'https:');
   assert(!/(google\.com\/mail|docs\.google\.com|dropbox\.com)/i.test(JSON.stringify(r)));
   for(const [locale,t] of all){
     assert(r.description[locale]?.length>20);
     if(r.galleryByLocale){
       const url=new URL(r.galleryByLocale[locale]);
       assert(url.protocol==='https:'&&publicMediaHosts.has(url.hostname));
       assert(!r.galleryKind||mediaCopy[locale][r.galleryKind]);
     }
     if(r.playlist){
       const url=new URL(r.playlist);
       assert.equal(url.origin,'https://www.youtube.com');
       assert.equal(url.searchParams.get('v'),new URL(r.source).searchParams.get('v'));
       assert.match(url.searchParams.get('list')||'',/^PL[a-zA-Z0-9_-]+$/);
     }
     for(const x of r.extraReferences||[]){
       assert(mediaCopy[locale][x.kind]);
       const url=new URL(x.url);
       assert(url.protocol==='https:'&&publicMediaHosts.has(url.hostname));
     }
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
   const next=synchronizeWall(html.replace(marker,()=>target),locale);
   if(write)fs.writeFileSync(file,next);
   else {assert.equal(html,next,file+' is not in sync');assert(html.includes('href="'+referenceRoutes[locale]+'#reference-film-gfE5Nrh5dGg"'),file+' must link Red Bull to the exact Snowattack reference');}
  } else {
   assert(write,file+' has no public projects section');
   const boundary=/<\/section>\s*(<section class="partner-memberships"[^>]*>)/g;
   assert.equal([...html.matchAll(boundary)].length,1);
   fs.writeFileSync(file,synchronizeWall(html.replace(boundary,(_,section)=>'</section>\n'+target+'\n'+section),locale));
  }
 }
 console.log('Public partner evidence and three localized HTML/JSON-LD sections are in sync.');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)main();
