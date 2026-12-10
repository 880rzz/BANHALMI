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
export function connectRedBull(html){
 const pattern=/<figure class="partner-card">(<span class="partner-logo"><img[^>]*src="\/assets\/img\/partners\/red-bull[.]png"[^>]*\/>[\s\S]*?<\/span>)<figcaption class="partner-name">Red Bull<\/figcaption><\/figure>/g;
 return html.replace(pattern,(_,logo)=>`<a class="partner-card" href="#hipstudio-snowattack">${logo}<span class="partner-name">Red Bull</span></a>`);
}
export function renderPublicReferences(locale){
  const t=config[locale];assert(t);
  const listFor=rows=>rows.map((r,i)=>{
    const media=[
      ...(r.galleryByLocale?[{'@type':'CreativeWork',url:r.galleryByLocale[locale]}]:[]),
      ...(r.playlist?[{'@type':'CreativeWork',url:r.playlist}]:[]),
      ...(r.extraReferences||[]).filter(x=>x.kind==='exhibitionFilm').map(x=>({'@type':'CreativeWork',url:x.url})),
    ];
    return {'@type':'ListItem',position:i+1,item:{'@type':'CreativeWork','@id':root+t.partner+'#'+r.id,name:r.name,description:r.description[locale],citation:r.source,...(r.role?{keywords:r.role}:{}),inLanguage:{en:'en',de:'de-AT',hu:'hu-HU'}[locale],...(r.city?{spatialCoverage:{'@type':'Place',name:t.city[r.city],address:{'@type':'PostalAddress',addressCountry:r.country}}}:{}),...(r.service?{about:{'@id':root+'/event-photography/#service'}}:{}),...(media.length?{subjectOf:media}:{})}};
  });
  const graph={'@context':'https://schema.org','@type':'ItemList','@id':root+t.partner+'#public-project-references',name:t.title,description:t.intro,itemListElement:listFor(records),numberOfItems:records.length};
  const old=historyCopy[locale];
  const historyList={...graph,'@id':root+t.partner+'#historical-studio-projects',name:old.title,description:old.intro,itemListElement:listFor(history),numberOfItems:history.length};
  return `${start}\n<section class="section-band" aria-labelledby="public-project-references"><div class="wrap"><div class="section-head partner-intro"><h2 id="public-project-references">${esc(t.title)}</h2><p>${esc(t.intro)}</p></div><div class="partner-grid">${records.map(r=>card(r,t,locale)).join('')}</div><p class="partner-cta">${link(t.event,t.related,false)}</p></div><script type="application/ld+json">${JSON.stringify(graph).replaceAll('<','\\u003c')}</script></section>\n<section class="section-band" aria-labelledby="historical-studio-projects"><div class="wrap"><div class="section-head partner-intro"><h2 id="historical-studio-projects">${esc(old.title)}</h2><p>${esc(old.intro)}</p></div><div class="partner-grid">${history.map(r=>card(r,t,locale)).join('')}</div></div><script type="application/ld+json">${JSON.stringify(historyList).replaceAll('<','\\u003c')}</script></section>\n${end}`;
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
   const next=connectRedBull(html.replace(marker,()=>target));
   if(write)fs.writeFileSync(file,next);
   else {assert.equal(html,next,file+' is not in sync');assert(html.includes('href="#hipstudio-snowattack"'),file+' must link Red Bull to Snowattack');}
  } else {
   assert(write,file+' has no public projects section');
   const boundary=/<\/section>\s*(<section class="partner-memberships"[^>]*>)/g;
   assert.equal([...html.matchAll(boundary)].length,1);
   fs.writeFileSync(file,connectRedBull(html.replace(boundary,(_,section)=>'</section>\n'+target+'\n'+section)));
  }
 }
 console.log('Public partner evidence and three localized HTML/JSON-LD sections are in sync.');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)main();
