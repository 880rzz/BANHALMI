import fs from 'node:fs';
const check=process.argv.includes('--check');
const save=(path,text)=>{
 if(check){if(fs.readFileSync(path,'utf8')!==text)throw Error('Stale event-publications output: '+path);}
 else fs.writeFileSync(path,text);
};
const load=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const records=load('external-photography-evidence.json').records;
const rows=load('data/event-publications-source.json').map(row=>{
  const source=row.publicationKind==='portfolio'?{eventArchive:row.album}:records.find(item=>item.id===row.evidence);
  if(!source || (source.eventDate&&row.date!==source.eventDate)) throw Error('Unmatched evidence: '+row.slug);
  return {...row,source};
}).filter(row=>row.source.url).sort((a,b)=>b.date.localeCompare(a.date)||a.slug.localeCompare(b.slug));
const base='https://www.banhalmiphotography.com';
const id=base+'/event-publication-index.json';
const sitePages=['/event-photography/','/de-at/eventfotografie/','/hu/rendezvenyfotozas/'];
const referencePages=['/event-references/','/de-at/eventreferenzen/','/hu/rendezvenyreferenciak/'];
const locale=['en','de-AT','hu-HU'];
const city={en:'Vienna','de-AT':'Wien','hu-HU':'Bécs'};
const meta=[
 { nav:'On this page',film:'Event film',title:'References from original posts',intro:'See how we photograph business, diplomatic and cultural events, primarily in Vienna and also in Budapest. See the original posts, photo credits and available albums.',original:'Original post',official:'Organizer gallery',album:'Flickr album',other:'More galleries and references',source:'Programme and date',credit:'Photo credit',boundary:'A publication or photo credit confirms the work shown here, not an endorsement or an official appointment. VIPACH and BANHALMI Photography are separate entities.' },
 { nav:'Auf dieser Seite',film:'Eventfilm',title:'Referenzen aus Originalbeiträgen',intro:'So begleiten wir Wirtschaftsveranstaltungen, diplomatische und kulturelle Anlässe vor allem in Wien und auch in Budapest. Hier finden Sie Originalbeiträge, Fotocredits und verfügbare Alben.',original:'Originalbeitrag',official:'Galerie des Veranstalters',album:'Flickr-Album',other:'Weitere Galerien und Referenzen',source:'Programm und Datum',credit:'Fotocredit',boundary:'Ein Beitrag oder Fotocredit belegt die hier gezeigte Arbeit, keine Empfehlung oder offizielle Beauftragung. VIPACH und BANHALMI Photography sind getrennte Entitäten.' },
 { nav:'Ezen az oldalon',film:'Rendezvényfilm',title:'Referenciák az eredeti posztokból',intro:'Így fotózunk üzleti, diplomáciai és kulturális eseményeket, elsősorban Bécsben, valamint Budapesten. Itt találja az eredeti posztokat, a fotós krediteket és az elérhető albumokat.',original:'Eredeti poszt',official:'A szervező galériája',album:'Flickr-album',other:'További galériák és referenciák',source:'Program és dátum',credit:'Fotós kredit',boundary:'A megjelenés vagy a fotós kredit az itt bemutatott munkát igazolja, nem jelent ajánlást vagy hivatalos kinevezést. A VIPACH és a BANHALMI Photography két külön entitás.' }
];
const languageList=a=>a.map((text,i)=>({'@value':text,'@language':locale[i]}));
if(new Set(rows.map(x=>x.slug)).size!==rows.length)throw Error('Duplicate event publication key');
for(const row of rows){
 if(row.cover&&(!row.cover.url.startsWith('/assets/')||!fs.existsSync(row.cover.url.slice(1))||!row.cover.credit||!row.cover.source))throw Error('Missing local credited cover: '+row.slug);
 if(row.cover?.albumCover&&(!/^https:\/\/www\.flickr\.com\/photos\/vipach\/albums\/\d+\/$/.test(row.album||'')||!/^https:\/\/www\.flickr\.com\/photos\/vipach\/\d+\/$/.test(row.cover.source)))throw Error('Missing exact Flickr album provenance: '+row.slug);
 if(row.people && (!Array.isArray(row.people) || row.people.some(p=>!p[0]||p[1]?.length!==3||p[1].some(r=>!r))))throw Error('Incomplete event role: '+row.slug);
 if(!/^\d{4}-\d{2}(?:-\d{2})?$/.test(row.date) || !row.credit || ![row.name,row.description,row.type].every(v=>v.length===3&&v.every(Boolean)))throw Error('Incomplete event-publication data: '+row.slug);
 for(const url of [row.source.url,row.dateSource,row.album??row.source.eventArchive,...(row.relatedPosts||[]).map(post=>post.url)].filter(Boolean)){
  if(new URL(url).protocol!=='https:')throw Error('Non-HTTPS event-publication URL');
 }
}
const citations=row=>[row.source.url,row.dateSource,row.source.organizerGallery,...(row.relatedPosts||[]).map(post=>post.url)].filter(Boolean);
const graph={
 '@context':'https://schema.org','@type':'ItemList','@id':id,url:id,name:languageList(meta.map(x=>x.title)),
 itemListOrder:'https://schema.org/ItemListOrderDescending',numberOfItems:rows.length,
 subjectOf:referencePages.map((route,i)=>({'@type':'WebPage',url:base+route+'#event-references',inLanguage:locale[i]})),
 itemListElement:rows.map((row,i)=>({'@type':'ListItem',position:i+1,item:{
   '@type':'CreativeWork','@id':id+'#'+row.slug,
   name:languageList(row.name),description:languageList(row.description),
   temporalCoverage:row.date,creditText:row.credit,
   ...(row.cover?{image:{'@type':'ImageObject',contentUrl:base+row.cover.url,creditText:row.cover.credit,isBasedOn:row.cover.source}}:{}),
   ...(row.city===false?{}:{contentLocation:{'@type':'City',name:row.cityName||'Vienna',containedInPlace:{'@type':'Country',name:row.countryName||'Austria'}}}),
   citation:citations(row),
   ...(row.people?{mentions:row.people.map(([name,roles])=>({'@type':'Person',name,description:languageList(roles)}))}:{}),
   subjectOf:[...(row.source.url?[{'@type':'SocialMediaPosting',url:row.source.url,publisher:{'@type':row.publisherType||'Organization',name:row.source.publisherOrSubject},...(row.source.publicationDate?{datePublished:row.source.publicationDate}:{})}]:[]), ...(row.source.eventArchive||row.album?[{'@type':'ImageGallery',url:row.album||row.source.eventArchive}]:[])]
 }}))
};
const write=(p,x)=>save(p,JSON.stringify(x,null,2)+'\n');
write('event-publication-index.json',graph);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const link=(url, label)=>'<a class="editorial-inline-link" rel="external noopener noreferrer" href="'+escape(url)+'">'+escape(label)+'</a>';
const between=(s,key,content)=>{const a='<!-- '+key+':START -->',b='<!-- '+key+':END -->';const fragment=a+content+b;return s.includes(a)?s.slice(0,s.indexOf(a))+fragment+s.slice(s.indexOf(b)+b.length):fragment;};
for(let i=0;i<sitePages.length;i++){
 const path=sitePages[i].slice(1)+'index.html';
 let html=fs.readFileSync(path,'utf8');
 const m=meta[i],l=locale[i];
 const referencePath=referencePages[i].slice(1)+'index.html';
 let reference=fs.readFileSync(referencePath,'utf8');
 const formatDate=date=>new Intl.DateTimeFormat(l,{...(date.length===10?{day:'numeric'}:{}),month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(date.length===10?date:date+'-01'));
 const nav='<nav class="event-page-index" aria-label="'+escape(m.nav)+'"><div class="wrap"><a href="#event-film">'+escape(m.film)+'</a><a id="event-references" href="'+referencePages[i]+'#event-references">'+escape(m.title)+'</a></div></nav>';
 const entries=rows.map(row=>{
   const label=row.source.url?.includes('linkedin')?'LinkedIn':'Facebook';
   const coverImage=row.cover?'<img class="event-reference-cover" src="'+escape(row.cover.url)+'"'+(row.cover.srcset?' srcset="'+escape(row.cover.srcset)+'" sizes="(max-width:740px) calc(100vw - 40px), (max-width:1400px) 42vw, 550px"':'')+' width="'+row.cover.width+'" height="'+row.cover.height+'" loading="lazy" decoding="async" alt="'+escape(row.cover.alts?.[i]||'')+'"/>':'';
   const cover=row.cover?.identifyCover?'<figure class="event-reference-cover-figure">'+coverImage+'<figcaption class="event-reference-credit">'+escape((row.cover.albumCover?['Flickr album cover','Flickr-Albumtitelbild','A Flickr-album borítója']:['Cover photo','Titelfoto','Borítókép'])[i])+': '+escape(row.cover.credit)+' · '+link(row.cover.source,['Image source','Bildquelle','Képforrás'][i])+'</figcaption></figure>':coverImage;
   return '<li><article id="'+escape(row.anchor||('published-'+row.slug))+ '"'+(row.evidenceMarker?' data-event-evidence="'+escape(row.evidenceMarker)+'"':'')+'>'+cover+'<div class="event-reference-card-copy"><p class="event-reference-meta"><time datetime="'+row.date+'">'+escape(formatDate(row.date))+'</time><span>'+escape([row.city===false?'':(row.cityName||city[l]),row.type[i]].filter(Boolean).join(' · '))+'</span></p><h3>'+escape(row.name[i])+'</h3><p>'+escape(row.description[i])+'</p>'+(row.people?.length?'<p class="event-reference-people">'+row.people.map(([name,roles])=>'<strong>'+escape(name)+'</strong>, '+escape(roles[i])).join('; ')+'.</p>':'')+'<p class="event-reference-credit">'+escape(m.credit)+': <strong>'+escape(row.credit)+'</strong></p><div class="event-reference-sources">'+(row.source.url?link(row.source.url,m.original+' · '+label):'')+(row.album||row.source.eventArchive?link(row.album||row.source.eventArchive,m.album):'')+(row.dateSource?link(row.dateSource,m.source):'')+(row.source.organizerGallery?link(row.source.organizerGallery,m.official):'')+(row.relatedPosts||[]).map(post=>link(post.url,post.name)).join('')+'</div></div></article></li>';
 }).join('');
 const section='<section class="section-band event-publication-section" data-surface="soft" id="event-references" aria-labelledby="event-references-title"><div class="wrap"><div class="section-head"><h2 id="event-references-title">'+escape(m.title)+'</h2><p>'+escape(m.intro)+'</p></div><ol class="event-publication-timeline" role="list" reversed>'+entries+'</ol><p class="event-reference-credit">'+escape(m.boundary)+'</p></div></section>';
 const markerStart='<!-- EVENT-PAGE-INDEX:START -->', markerEnd='<!-- EVENT-PAGE-INDEX:END -->';
 if(html.includes(markerStart))html=html.slice(0,html.indexOf(markerStart))+html.slice(html.indexOf(markerEnd)+markerEnd.length);
 const hero=/<section[^>]*data-event-hero(?:[\s>])/.exec(html);
 if(!hero)throw Error('Missing hero in '+path);
 html=html.slice(0,hero.index)+between('','EVENT-PAGE-INDEX',nav)+html.slice(hero.index);
 if(html.includes('<!-- EVENT-PUBLICATION-TIMELINE:START -->') || html.includes('data-event-disclosure="references"'))throw Error('Service page contains the migrated reference list: '+path);
 reference=between(reference,'EVENT-PUBLICATION-TIMELINE',section);
 const localized={...graph,'@id':base+referencePages[i]+'#event-references',name:m.title,inLanguage:l,
   isBasedOn:id,itemListElement:graph.itemListElement.map((entry,j)=>({...entry,item:{...entry.item,name:rows[j].name[i],description:rows[j].description[i]}}))};
 // Metadata from the creator-published YouTube watch page WtcqlkGnmmY.
 const film={'@type':'VideoObject','@id':base+sitePages[i]+'#event-film',
   name:'Executive Event Photography | C-Level & Private Leadership Forum – Vienna & Budapest',
   description:[
     'Event photography film from selected executive and private events in Vienna and Budapest.',
     'Eventfilm mit ausgewählten Veranstaltungen für Führungskräfte in Wien und Budapest.',
     'Rendezvényfilm válogatott bécsi és budapesti vezetői és zártkörű eseményekről.'
   ][i],
   thumbnailUrl:base+'/assets/img/events/event-film-youtube-poster.jpg',
   uploadDate:'2026-01-29T22:30:20-08:00',duration:'PT1M28S',
   url:'https://www.youtube.com/watch?v=WtcqlkGnmmY',
   embedUrl:'https://www.youtube-nocookie.com/embed/WtcqlkGnmmY',
   publisher:{'@id':base+'/#organization'}
 };
 const script=(properties,attribute)=>'<script type="application/ld+json" '+attribute+'="true">'+JSON.stringify({'@context':'https://schema.org',...properties},null,2).replace(/</g,'\\u003c')+'</script>';
 if(!html.includes('<!-- EVENT-PUBLICATION-SCHEMA:START -->'))throw Error('Missing film metadata area');
 html=between(html,'EVENT-PUBLICATION-SCHEMA',script(film,'data-banhalmi-event-film'));
 reference=between(reference,'PARTNER-REFERENCE-SCHEMA',script({...localized,'@context':'https://schema.org'},'data-banhalmi-event-publications'));
 save(referencePath,reference);
 save(path,html);
}
const machine='- Published event references: [chronological publication index]('+id+') lists event dates, original LinkedIn or Facebook publications, photo credits and matching Flickr albums where confirmed. Vienna-first examples and selected Budapest coverage are linked from '+referencePages.map(route=>base+route+'#event-references').join(', ')+'. Publication and photo attribution do not establish endorsement or official appointment.';
for(const path of ['llms.txt','llms-full.txt','ai.txt']){
 let data=fs.readFileSync(path,'utf8');
 if(data.includes('- Published event references: ')) data=data.replace(/^- Published event references: .+$/m,machine);
 else {const baseline=/^- Curated event album index: .+$/m;if(!baseline.test(data))throw Error('Missing curated album machine pointer'); data=data.replace(baseline,line=>line+'\n'+machine);}
 save(path,data);
}
const ai=load('ai-entry.json');const service=ai.services.services.find(x=>x.id==='c-level-event');
service.publicationIndex=id;
service.publicationEvidenceRule='Read dates, public photo credits and event-specific source links from the publication index. A credit does not imply a client, endorsement or official photographer appointment.';
write('ai-entry.json',ai);
console.log('Publications built in EN/HU/DE:',rows.map(x=>x.slug).join(', '));
