import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {uniqueReferenceLinks} from './reference-link-identity.mjs';
import {renderReferenceCard,referenceSourceLabel,referencePublicationLine} from './reference-card-content.mjs';
export const wikiTitle=['Wikipedia use','Wikipedia-Nutzung','Wikipédia-használat'];
export const wikiId='wikipedia-uses';
export const wikiRecords=JSON.parse(fs.readFileSync('data/wiki-portrait-uses.json','utf8')).sort((a,b)=>b.uploadDate.localeCompare(a.uploadDate)||a.id.localeCompare(b.id));
const records=wikiRecords;
const bios=JSON.parse(fs.readFileSync('data/wiki-portrait-biographies.json','utf8'));
const biographies=new Map(bios.map(row=>[row.id,row]));
const publicLink=row=>Array.isArray(row.labels)&&row.labels.length===3&&row.labels.every(x=>typeof x==='string'&&x.trim())&&
  /^https:\/\//.test(row.url)&&!new URL(row.url).username&&!new URL(row.url).password;
for(const r of records){
 const bio=biographies.get(r.id);
 if(!bio||bio.bio.length!==3||bio.bio.some((x,i)=>!x.startsWith(bio.name?.[i]||r.name[i])||x.length>390)||
  bio.localeInterview.length!==3||bio.localeInterview.some(i=>!bio.interviews[i])||
  !bio.sources.length||![...bio.interviews,...bio.sources].every(publicLink))
  throw Error('Invalid public portrait biography or interview '+r.id);
}
if(biographies.size!==records.length||bios.length!==records.length)throw Error('Expected one biography per Wikipedia portrait');
const personArrow='&#8239;<svg class="reference-person-arrow" aria-hidden="true" focusable="false" width=".65em" height=".65em" viewBox="0 0 12 12"><path d="M2 10 10 2M4 2h6v6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function biographyName(r,i,escape){
 const bio=biographies.get(r.id), interview=bio.interviews[bio.localeInterview[i]], name=bio.name?.[i]||r.name[i];
 return '<strong><a data-reference-person class="editorial-inline-link" href="'+escape(interview.url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+
   escape(name+' · '+interview.labels[i])+'">'+escape(name.replaceAll(' ',' '))+personArrow+'</a></strong>';
}
function biographyPanel(r,i,escape){
 const bio=biographies.get(r.id);
 return '<p class="event-reference-story reference-portrait-biography" data-portrait-biography="'+escape(r.id)+'">'+biographyName(r,i,escape)+escape(bio.bio[i].slice((bio.name?.[i]||r.name[i]).length))+'</p>';
}
function biographySources(r,i,escape){
 const bio=biographies.get(r.id), selected=bio.interviews[bio.localeInterview[i]], label=['About the person, separate from photograph credits','Zur Person, getrennt vom Bildnachweis','A portréalanyról, a fotó forrásaitól elkülönítve'][i];
 return '<div class="event-reference-sources reference-portrait-biography-sources"><p><strong>'+escape(label)+'</strong></p>'+
  [...bio.interviews.filter(x=>x.url!==selected.url),...bio.sources].map(x=>wikiExternal(escape,x.url,x.labels[i])).join('')+'</div>';
}

const labels=[
 {intro:'Verified examples of where photographs by Norbert Bánhalmi appear in Wikipedia articles or archived front pages. A credit or a Wikimedia Commons quality designation is not an endorsement, a commission or a political relationship.',image:'Cropped screenshot, captured 20 December 2026',photo:'Photo',article:'Wikipedia contributors · page text',index:'Other entries in the Wikimedia Commons usage index',listed:'This index can include changed pages and archives; The documented examples linked here were checked visually.'},
 {intro:'Belegte Beispiele für Aufnahmen von Norbert Bánhalmi in Wikipedia-Artikeln und archivierten Startseiten. Ein Fotocredit oder eine Qualitätsauszeichnung auf Wikimedia Commons bedeutet keine Empfehlung, keinen Auftrag und keine politische Verbindung.',image:'Ausschnitt eines Screenshots vom 20. Dezember 2026',photo:'Foto',article:'Wikipedia-Mitwirkende · Seitentext',index:'Weitere Einträge im Nutzungsverzeichnis von Wikimedia Commons',listed:'Das Verzeichnis kann geänderte Seiten und Archive enthalten. Die hier dokumentierten und verlinkten Beispiele wurden visuell bestätigt.'},
 {intro:'Ellenőrzött példák arra, hogyan jelennek meg Bánhalmi Norbert fotói Wikipédia-szócikkekben és archivált címlapokon. A fotókredit vagy a Wikimedia Commons minőségi jelölése nem jelent ajánlást, megbízást vagy politikai kapcsolatot.',image:'Képernyőkivágás · 2026. december 20.',photo:'Fotó',article:'A Wikipédia szerkesztői · szöveg',index:'További bejegyzések a Wikimedia Commons felhasználási listáján',listed:'A lista időközben változott oldalakat és archívumokat is tartalmazhat. Az itt dokumentált és linkelt példákat vizuálisan is ellenőriztük.'}
];
const sa='https://creativecommons.org/licenses/by-sa/4.0/';
const by='https://creativecommons.org/licenses/by/4.0/';
const isDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||'')&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
const conversionLabel=['Resized to WebP, uncropped','Verkleinert und in WebP umgewandelt, unbeschnitten','Kisebb méretű WebP, vágás nélkül'];
const originalLabel=['Original portrait file','Originaldatei des Porträts','Eredeti portréfájl'];
const wiki=/^https:\/\/[a-z-]+\.wikipedia\.org\/(?:wiki\/|w\/index\.php\?)/;
const commons=/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/;
const ids=new Set();
for(const entry of records){
 if(ids.has(entry.id)||!commons.test(entry.source)||!/^\d{4}-\d{2}-\d{2}$/.test(entry.uploadDate)||![by,sa].includes(entry.photoLicense)||!entry.captures.length)throw Error('Invalid Wikimedia provenance: '+entry.id);
 if(entry.photoDate&&(!isDate(entry.photoDate)||entry.photoDate>entry.uploadDate))throw Error('Invalid original photograph date: '+entry.id);
 const original=entry.original;
 if(!original||(!/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[a-f0-9]\/[a-f0-9]{2}\/[^/?#]+$/.test(original.url)||!Number.isInteger(original.width)||original.width<1||!Number.isInteger(original.height)||original.height<1||!(/^[a-f0-9]{40}$/).test(original.sha1)))throw Error('Invalid original photograph file: '+entry.id);
 const p=original.preview;
 if(!p||!/^\/assets\/img\/references\/media\/wiki-original-[a-z-]+\.webp$/.test(p.path)||!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<1||p.height<1||Math.abs(p.width/p.height-original.width/original.height)>0.001||!fs.existsSync(p.path.slice(1))||createHash('sha256').update(fs.readFileSync(p.path.slice(1))).digest('hex')!==p.sha256)throw Error('Invalid verified Wikimedia web rendition: '+entry.id);
 if(original?.location&&(!Array.isArray(original.location.name)||original.location.name.length!==3||!original.location.name.every(name=>typeof name==='string'&&name.trim())||!(/^[A-Z]{2}$/).test(original.location.country)))throw Error('Invalid original photograph location: '+entry.id);
 ids.add(entry.id);
 for(const x of entry.captures) if(!wiki.test(x.url)||!/^\/assets\/img\/references\/media\/wiki-[a-zA-Z0-9_-]+\.webp$/.test(x.path)||(x.capturedOn&&(!isDate(x.capturedOn)||x.capturedOn<entry.uploadDate))||(x.revision&&(!wiki.test(x.revision)||new URL(x.revision).hostname!==new URL(x.url).hostname||!/^\d+$/.test(new URL(x.revision).searchParams.get('oldid')||'')))||!fs.existsSync(x.path.slice(1))||!Number.isInteger(x.width)||!Number.isInteger(x.height)||x.label.length!==3)throw Error('Invalid Wikimedia image: '+entry.id);
 for(const group of entry.sourceIndex) if(!commons.test(group.url)||group.links.some(([name,url])=>!name||!wiki.test(url)))throw Error('Invalid Commons index: '+entry.id);
}
export const wikiPortraitTitle=['Wikipedia portraits','Wikipedia-Porträts','Portrék a Wikipédián'];
function primaryAppearance(r){
 if(r.id==='magyar')return r.captures.find(c=>c.url.endsWith('/2026_April_13'));
 return r.captures[0];
}
function portraitFigure(r,i,escape,classes=''){
 const p=r.original.preview, L=labels[i], license=r.photoLicense===by?'CC BY 4.0':'CC BY-SA 4.0';
 const source=wikiExternal(escape,r.source,'Wikimedia Commons');
 return '<figure'+(classes?' class="'+classes+'"':'')+'><img src="'+escape(p.path)+'" width="'+p.width+'" height="'+p.height+'" alt="'+escape(r.name[i]+' · '+originalLabel[i])+'" loading="lazy" decoding="async"><figcaption>'+escape(L.photo+': '+r.credits)+' · '+wikiExternal(escape,r.photoLicense,license,' license')+' · '+source+' · '+escape(conversionLabel[i])+'</figcaption></figure>';
}
const wikiExternal=(escape,u,t,extra='')=>'<a href="'+escape(u)+'" target="_blank" rel="noopener noreferrer'+extra+'">'+escape(t)+'</a>';
export function renderWikiPortraitIndex(i,escape){
 const L=labels[i];
 const back=['Back to the reference menu','Zurück zum Referenzmenü','Vissza a referenciamenühöz'][i];
 const navigation=()=>'<nav class="wiki-reference-return" aria-label="'+escape(back)+'"><a class="btn btn-link" href="#reference-menu">'+escape(back)+'</a></nav>';
 const detail=['All publications for this photo','Alle Veröffentlichungen zu diesem Foto','A fotó további megjelenései'][i];
 const photos=records.map(r=>{
  const c=primaryAppearance(r);
  if(!c)throw Error('Missing selected Wikipedia portrait '+r.id);
  const media=portraitFigure(r,i,escape);
  return '<li>'+uniqueReferenceLinks(renderReferenceCard({variant:'wiki-index',linkTitlePeople:false,media,title:biographyName(r,i,escape),publication:referencePublicationLine('Wikipedia',c.url,i),meta:'<p class="event-reference-meta">'+escape(wikiTitle[i])+'</p>',
   summary:'<p class="event-reference-story">'+escape(c.label[i])+'</p>',label:referenceSourceLabel[i],
   primary:[wikiExternal(escape,c.url,c.label[i]),'<a href="#wikipedia-'+r.id+'">'+escape(detail)+'</a>']}))+'</li>';
 }).join('');
 return '<section class="section wiki-portrait-index" id="'+wikiId+'" aria-labelledby="wiki-portrait-title" tabindex="-1"><div class="container wrap"><h2 id="wiki-portrait-title">'+escape(wikiPortraitTitle[i])+'</h2>'+navigation()+'<ul>'+photos+'</ul>'+navigation()+'</div></section>';
}
export function renderWikiEntry(r,i,escape,dateText,{extra=null,captureDate='',subordinate=false,onNarrative,albumLinks=[]}={}){
 const L=labels[i], external=(u,t,attr)=>wikiExternal(escape,u,t,attr);
 const shown=r.captures, primary=primaryAppearance(r);
 const media=portraitFigure(r,i,escape,'event-reference-story-figure wiki-reference-capture wiki-reference-portrait');
 const publicationLinks=shown.flatMap(c=>[external(c.url,c.label[i]),...(c.revision?[external(c.revision,['Permanent version','Dauerhafte Version','Rögzített lapváltozat'][i])]:[])]);
 const sourcesIndex=r.sourceIndex.some(x=>x.links.length>1)?'<details class="reference-publication-links"><summary>'+escape(L.index)+'</summary><small>'+escape(L.listed)+'</small>'+r.sourceIndex.map(g=>'<p>'+escape(g.title)+'</p><p class="event-reference-sources">'+external(g.url,'Wikimedia Commons')+'</p><p class="event-reference-sources">'+g.links.map(([n,u])=>external(u,n+' · '+new URL(u).hostname.split('.')[0])).join(' <span aria-hidden="true">·</span> ')+'</p>').join('')+'</details>':'';
 const upload=['Photo uploaded to Wikimedia Commons','Foto auf Wikimedia Commons hochgeladen','Fotó feltöltése a Wikimedia Commonsra'][i];
 const time='<p class="event-reference-meta">'+escape(upload)+': <time datetime="'+r.uploadDate+'">'+escape(dateText)+'</time></p>';
 const source=['Wikimedia Commons file history','Dateiversionen auf Wikimedia Commons','A Wikimedia Commons fájltörténete'][i];
 return renderReferenceCard({variant:'wiki',classes:'reference-media-project wiki-timeline-entry',attributes:'id="wikipedia-'+r.id+'"',
  media,subordinate,onNarrative,publication:referencePublicationLine('Wikipedia',primary.url,i),title:extra?.title||escape(r.name[i]+' · '+wikiTitle[i]),titleId:extra?.titleId,
  meta:[captureDate||'<p class="event-reference-meta">'+escape(['Photographed','Aufgenommen','Készült'][i])+': <time datetime="'+r.photoDate+'">'+escape(new Intl.DateTimeFormat(['en-GB','de-AT','hu-HU'][i],{dateStyle:'long',timeZone:'UTC'}).format(new Date(r.photoDate+'T12:00:00Z')))+'</time></p>',time],summary:[extra?.summary||'<p class="event-reference-story">'+escape(primary.label[i])+'</p>',biographyPanel(r,i,escape)],label:referenceSourceLabel[i],
  personScope:r.id==='magyar'?['March portrait and exact reuse']:[],primary:[...publicationLinks,...albumLinks,external(r.source,'Wikimedia Commons'),...(r.original?[external(r.original.url,originalLabel[i])]:[]),external(r.source+'#filehistory',source)],
  sources:[extra?.sources||'',sourcesIndex,biographySources(r,i,escape)]});
}
export function wikiPublicationLinks(record,i){
 const labels=['Archived or permanent version','Archivierte oder dauerhafte Version','Archivált vagy rögzített változat'];
 const rows=record.captures.flatMap(c=>[[c.url,c.label[i]],...(c.revision?[[c.revision,c.label[i]+' · '+labels[i]]]:[])]);
 return [...new Map(rows.map(([url,label])=>[url,label]))].map(([url,title])=>({url,title}));
}
export function wikiPortraitImageSchema(r,base,i){
 const p=r.original.preview;
 const photographer={'@type':'Person','@id':'https://www.banhalmi.art/#about',name:r.credits};
 const rights={creator:photographer,copyrightHolder:photographer,creditText:r.credits,license:r.photoLicense};
 const location=r.original.location?{locationCreated:{'@type':'Place',name:r.original.location.name[i],address:{'@type':'PostalAddress',addressCountry:r.original.location.country}}}:{};
 const original={'@type':'ImageObject',url:r.source,contentUrl:r.original.url,width:r.original.width,height:r.original.height,...rights,dateCreated:r.photoDate,...location};
 return {'@type':'ImageObject',name:r.name[i]+' · '+originalLabel[i],contentUrl:base+p.path,width:p.width,height:p.height,
   ...rights,dateCreated:r.photoDate,...location,isBasedOn:original,acquireLicensePage:r.source,caption:conversionLabel[i]};
}
export function wikiGallerySchema(base,path,i){
 const page=base+path, referenceId=page+'#'+wikiId;
 const visible=records.map(r=>{
  const c=primaryAppearance(r), about={'@type':'Person',name:r.name[i],description:biographies.get(r.id).bio[i]};
  const article={'@type':'CreativeWork',url:c.url,name:c.label[i],...(c.revision?{sameAs:c.revision}:{})};
  return {...about,url:page+'#wikipedia-'+r.id,subjectOf:article,image:wikiPortraitImageSchema(r,base,i)};
 });
 return {'@context':'https://schema.org','@type':'ItemList','@id':referenceId,url:referenceId,name:wikiPortraitTitle[i],
  description:labels[i].intro,numberOfItems:visible.length,
  itemListElement:visible.map((item,k)=>({'@type':'ListItem',position:k+1,item}))};
}
