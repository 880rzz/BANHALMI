import fs from 'node:fs';
import {referenceSearchProjection} from './reference-search-projection.mjs';
import {locale,meta,escape} from './event-reference-cards.mjs';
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
const referencePages=['/references/','/de-at/referenzen/','/hu/referenciak/'];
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
const between=(s,key,content)=>{const a='<!-- '+key+':START -->',b='<!-- '+key+':END -->';const fragment=a+content+b;return s.includes(a)?s.slice(0,s.indexOf(a))+fragment+s.slice(s.indexOf(b)+b.length):fragment;};
for(let i=0;i<sitePages.length;i++){
 const path=sitePages[i].slice(1)+'index.html';
 let html=fs.readFileSync(path,'utf8');
 const m=meta[i],l=locale[i];
 const referencePath=referencePages[i].slice(1)+'index.html';
 let reference=fs.readFileSync(referencePath,'utf8');
 const section='<div id="event-references" class="reference-deep-link"></div>';
 // Keep one neutral full archive text link in the hero, below the introduction.
 // Do not regenerate project navigation or duplicate the archive at the bottom.
 const markerStart='<!-- EVENT-PAGE-INDEX:START -->', markerEnd='<!-- EVENT-PAGE-INDEX:END -->';
 if(html.includes(markerStart))html=html.slice(0,html.indexOf(markerStart))+html.slice(html.indexOf(markerEnd)+markerEnd.length);
 const archiveLink = '<p class="service-archive-link" id="event-references"><a href="'+referencePages[i]+'">';
 if(!html.includes(archiveLink) || html.includes('href="'+referencePages[i]+'#event-references"'))throw Error('Missing single full event reference archive link: '+path);
 if(html.includes('<!-- EVENT-PUBLICATION-TIMELINE:START -->') || html.includes('data-event-disclosure="references"'))throw Error('Service page contains the migrated reference list: '+path);
 reference=between(reference,'EVENT-PUBLICATION-TIMELINE',section);
 const localized={...graph,'@id':base+referencePages[i]+'#event-references',name:m.title,inLanguage:l,
   isBasedOn:id,itemListElement:graph.itemListElement.map((entry,j)=>({...entry,item:{...entry.item,name:rows[j].name[i],description:rows[j].description[i]}}))};
 // Asset metadata from the creator-uploaded MP4 and matching poster.
 const film={'@type':'VideoObject','@id':base+sitePages[i]+'#event-film',
   name:['Event photography showreel','Showreel zur Eventfotografie','Rendezvényfotózás: bemutatófilm'][i],
   description:[
     'Selected event photography from Vienna and Budapest.',
     'Ein Einblick in unsere Eventfotografie in Wien und Budapest.',
     'Válogatás a bécsi és budapesti rendezvényfotózásainkból.'
   ][i],
   thumbnailUrl:base+'/assets/img/video/banhalmi-event-showreel-poster.webp',
   // Exact source upload: public asset-add commit 7a7ff4ca10ce84c9b81477b1b6ba2cda781fc760.
   uploadDate:'2026-12-21T23:25:48+01:00',duration:'PT1M27S',
   url:base+sitePages[i]+'#event-film',
   contentUrl:base+'/assets/video/banhalmi-event-showreel.mp4',
   publisher:{'@id':base+'/#organization'}
 };
 const script=(properties,attribute)=>'<script type="application/ld+json" '+attribute+'="true">'+JSON.stringify({'@context':'https://schema.org',...properties},null,2).replace(/</g,'\\u003c')+'</script>';
 if(!html.includes('<!-- EVENT-PUBLICATION-SCHEMA:START -->'))throw Error('Missing film metadata area');
 html=between(html,'EVENT-PUBLICATION-SCHEMA',script(film,'data-banhalmi-event-film'));
 reference=between(reference,'PARTNER-REFERENCE-SCHEMA',script(referenceSearchProjection({...localized,'@context':'https://schema.org'}),'data-banhalmi-event-publications'));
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
