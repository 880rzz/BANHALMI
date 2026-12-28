import fs from 'node:fs';
import {illustrationForMedia,illustrationLabel,sourcePhotoCreditLabel} from './reference-editorial-illustrations.mjs';
/** Shared server-rendered contract: one cover, inline story, and one native source disclosure. */
const from = (values) => values.flat(Infinity).filter(x=>typeof x==='string'&&x.trim()).join('');
const escape=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const block=(tag,slot,body,attrs='')=>body?'<'+tag+' data-reference-slot="'+slot+'"'+attrs+'>'+body+'</'+tag+'>':'';
export const referenceSlotOrder=Object.freeze(['media','title','meta','summary','details','publication','sources']);
export const referenceSourceLabel=['Appearances and sources','Veröffentlichungen und Quellen','Megjelenések és források'];
const localeOf=label=>Math.max(0,referenceSourceLabel.indexOf(label));
const personProfiles=JSON.parse(fs.readFileSync(new URL('../data/reference-person-profiles.json',import.meta.url),'utf8'));
const personLang=['en','de','hu'];
const portraitProfiles=new Map(JSON.parse(fs.readFileSync(new URL('../data/reference-individual-portrait-profiles.json',import.meta.url),'utf8')).map(row=>{
 if(!/^[a-z0-9-]+$/.test(row.id)||row.names.length!==3||row.bio.length!==3||
  row.bio.some((x,i)=>x.split(row.names[i]).length!==2||x.length>450)||
  [...(row.localizedUrls||[]),row.primary.url,...row.sources.map(x=>x.url)].some(u=>new URL(u).protocol!=='https:'))
  throw Error('Invalid standalone portrait profile: '+row.id);
 return [row.id,row];
}));

const personArrow='&#8239;<svg class="reference-person-arrow" aria-hidden="true" focusable="false" width=".65em" height=".65em" viewBox="0 0 12 12"><path d="M2 10 10 2M4 2h6v6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export function referencePersonAnchor(name,url){
 return '<strong><a data-reference-person class="editorial-inline-link" href="'+escape(url)+'" rel="noopener noreferrer" target="_blank">'+escape(name.replaceAll(' ',' '))+personArrow+'</a></strong>';
}
const nameRegExp=s=>s.replace(/[.*+?^\$\{\}()|[\]\\]/g,'\\$&');
function visiblePeople(fragment,scope,i,seen){
 const map=new Map();
 for(const p of personProfiles){
  if(!p.projects.some(key=>scope.has(key)))continue;
  for(const name of [p.name,...p.aliases])map.set(name,p);
 }
 if(!map.size)return fragment;
 const pattern=new RegExp('(?<![\\p{L}\\p{N}])('+[...map.keys()].sort((a,b)=>b.length-a.length).map(nameRegExp).join('|')+')(?![\\p{L}\\p{N}])','gu');
 let linked=false, strongDepth=0;
 return fragment.split(/(<[^>]+>)/g).map(part=>{
  if(/^<a\b/i.test(part))linked=true;
  if(/^<\/a/i.test(part))linked=false;
  if(/^<strong\b/i.test(part))strongDepth++;
  if(/^<\/strong/i.test(part))strongDepth=Math.max(0,strongDepth-1);
  if(linked||part.startsWith('<'))return part;
  return part.replace(pattern,(name)=>{
   const p=map.get(name);
   const label=name.replaceAll(' ',' ');
   const known=seen.has(p.name);
   if(!known)seen.add(p.name);
   const target=Object.entries(p.projectUrls||{}).find(([key])=>scope.has(key))?.[1]||p.locales?.[personLang[i]]||p.url;
   const visible=known?label:'<a data-reference-person class="editorial-inline-link" href="'+escape(target)+'" rel="noopener noreferrer" target="_blank">'+label+personArrow+'</a>';
   return strongDepth?visible:'<strong>'+visible+'</strong>';
  });
 }).join('');
}
function readableUnits(fragment,i){
 return fragment.replace(/(<time\b[^>]*>)([^<]{2,44})(<\/time>)/gi,(_,start,date,end)=>start+date.replace(/[ 	]+/g,' ')+end)
  .replace(/(^|>)([^<>]*)(?=<|$)/g,(_,start,value)=>start+value
    .replace(/([·|]) +(?=[^ ])/g,'$1 ')
    .replace(/\b(Magyar Péter|Péter Magyar|Hősök terén|Hősök tere)\b/g,m=>m.replaceAll(' ',' '))
    .replace(i===2?/(\d{4})\. +(január|február|március|április|május|június|július|augusztus|szeptember|október|november|december) +(\d{1,2})\./gi:/(?!)/g,(_match,y,m,d)=>y+'. '+m+' '+d+'.'));
}
const figurePattern=/<figure\b[^>]*>[\s\S]*?<\/figure>/gi;
const attr=(s,k)=>s.match(new RegExp('(?:^|\\s)'+k+'="([^"]*)"'))?.[1];
const anchorPattern=/<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
const publisher={
 'facebook.com':'Facebook','fb.com':'Facebook','instagram.com':'Instagram','linkedin.com':'LinkedIn','x.com':'X',
 'twitter.com':'X','flickr.com':'Flickr','flic.kr':'Flickr','staticflickr.com':'Flickr','youtube.com':'YouTube',
 'youtu.be':'YouTube','ytimg.com':'YouTube','commons.wikimedia.org':'Wikimedia Commons','wikimedia.org':'Wikimedia',
 'creativecommons.org':'Creative Commons','becsinaplo.at':'Bécsi Napló',
 'becsiszelet.at':'Bécsi Szelet','rolunk.at':'Rólunk.at','magyarjelen.hu':'Magyar Jelen',
 'banhalmi.art':'BANHALMI ART','blog.banhalmi.art':'BANHALMI Blog','banhalmiphotography.com':'BANHALMI Photography',
 'report.at':'REPORT','amcham.at':'AmCham Austria','nszo.hu':'Népszava','weltwoche.ch':'Die Weltwoche','vipach.at':'VIPACH'
};
function sourceName(href,i){
 if(href.startsWith('#'))return ['Reference archive','Referenzarchiv','Referenciaarchívum'][i];
 try{
  const host=new URL(href.replaceAll('&amp;','&'),'https://www.banhalmiphotography.com').hostname.replace(/^www\./,'');
  if(host.endsWith('.wikipedia.org'))return 'Wikipedia';
  return publisher[host]||Object.entries(publisher).find(([root])=>host.endsWith('.'+root))?.[1]||host;
 }catch{return ['Source','Quelle','Forrás'][i];}
}
export function referencePublicationLine(name,url,i){
 if(!name&&!url)return '';
 const host=url?sourceName(url,i):'';
 const label=['Publication','Veröffentlichung','Megjelenés'][i];
 const values=[name,host&&(!name||name.toLocaleLowerCase().replace(/^www\./,'')!==host.toLocaleLowerCase().replace(/^www\./,''))?host:''].filter(Boolean);
 return values.length?'<div class="reference-publication-credit">'+escape(label)+': '+values.map((value,n)=>n?escape(value):'<strong>'+escape(value)+'</strong>').join(' · ')+'</div>':'';
}
function nameLinks(html,i){
 return html.replace(anchorPattern,(a,attrs,label)=>{
  const href=attr(attrs,'href');
  if(!href||/\bdata-reference-(?:person|source-name)\b/.test(attrs))return a;
  const name=sourceName(href,i), plain=label.replace(/<[^>]+>/g,'').trim();
  const alreadyNamed=plain.toLocaleLowerCase().includes(name.toLocaleLowerCase()) ||
    (name==='Wikipedia'&&/wikip.{1,2}dia/i.test(plain));
  const text=/\bdata-reference-primary\b/.test(attrs)&&!/<strong\b/i.test(label)?'<strong>'+label+'</strong>':label;
  return '<a'+attrs+' data-reference-source-name>'+text+
    (alreadyNamed?'':' <span class="reference-source-name">('+escape(name)+')</span>')+'</a>';
 });
}
function collectLinks(fragment,refs) {
 return fragment.replace(anchorPattern,(link,attrs,label)=>{
  if(/\brel="[^"]*\blicense\b/.test(attrs)||/\bdata-reference-person\b/.test(attrs)||!attr(attrs,'href'))return link;
  refs.push(link);
  const id=attr(attrs,'id');
  return id?'<span id="'+id+'">'+label+'</span>':label;
 });
}
function sourcesWithoutExtraImages(fragment,i){
 return fragment.replace(figurePattern,fig=>{
  // Preserve the single verified illustration on each independently documented project appearance.
  if(/<figure\b[^>]*\bdata-reference-appearance-visual(?:\s|>)/i.test(fig))return fig;
  const id=attr(fig.match(/^<figure\b([^>]*)>/i)?.[1]||'','id');
  const src=attr(fig.match(/<img\b([^>]*)>/i)?.[1]||'','src');
  const alt=attr(fig.match(/<img\b([^>]*)>/i)?.[1]||'','alt');
  const note=fig.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1]||'';
  const keepFile=src?'<a href="'+src+'"> '+escape(['Image record','Bildnachweis','Képi forrás'][i])+(alt?': '+alt:'')+'</a>':'';
  return '<p class="reference-image-source"'+(id?' id="'+id+'" tabindex="-1"':'')+'>'+note+(note&&keepFile?' · ':'')+keepFile+'</p>';
 });
}
// All inputs are generated, closed disclosure wrappers. Inner grouping is editorial structure, not a second control.
function flattenDisclosures(fragment){
 return fragment.replace(/<details\b([^>]*)>\s*<summary\b[^>]*>[\s\S]*?<\/summary>/gi,(_,attrs)=>'<div'+(attrs.trim()==='class="reference-publication-links"'?attrs:attrs.replace(/\breference-publication-links\s*/,'').replace(/\bproject-appearances\s*/,''))+'>').replace(/<\/details>/gi,'</div>');
}
function takeCaption(fragment){
 const match=fragment.match(/<figcaption\b([^>]*)>([\s\S]*?)<\/figcaption>/i);
 if(!match)return {visual:fragment,credit:''};
 return {visual:fragment.replace(match[0],''),credit:'<div class="reference-image-credit"'+(attr(match[1],'id')?' id="'+attr(match[1],'id')+'"':'')+'>'+match[2]+'</div>'};
}
export function renderReferenceCard({
 variant='record', attributes='', classes='', contentClasses='', media='', title, titleId='', meta='', summary='', details='', publication='',
 primary=[], sources=[], aliases='', label=referenceSourceLabel[0], relocate=true, subordinate=false, count=0, personScope=[], linkTitlePeople=true, onNarrative
}) {
 if(typeof title!=='string'||!title.trim())throw Error('Missing reference title for '+variant);
 const refs=[], demoted=[], i=localeOf(label);
 const local=x=>relocate?collectLinks(from([x]),refs):from([x]);
 const mediaHtml=from([media]), figures=[...mediaHtml.matchAll(figurePattern)];
 const originalMedia=figures.length?figures[0][0]:mediaHtml;
 const illustration=illustrationForMedia(originalMedia);
 // Keep any original source links, but never pass an excerpt or a
 // thumbnail credit off as credit for the new independent graphic.
 if(illustration)refs.push(...[...originalMedia.matchAll(anchorPattern)].map(m=>m[0]));
 const focal=takeCaption(illustration?
  '<figure class="event-reference-story-figure" data-reference-illustration><img src="'+escape(illustration.path)+'" width="'+illustration.width+
  '" height="'+illustration.height+'" alt="'+escape(illustrationLabel[i]+': '+illustration.alt[i])+'" loading="lazy" decoding="async"><figcaption>'+
  escape(illustrationLabel[i])+'</figcaption></figure>':originalMedia);
 const visual=subordinate?focal.visual.replace(/<figure\b/,'<figure data-reference-appearance-visual'):focal.visual;
 demoted.push(...figures.slice(1).map(f=>f[0]));
 const scope=new Set([...personScope,...(attributes+' '+from([details,aliases])).matchAll(/(?:id|data-project-story)="([^"]+)"/g)].map(x=>typeof x==='string'?x:x[1]));
 const fieldIds=[...attributes.matchAll(/(?:^|\s)id="([^"]+)"/g)].map(x=>x[1]);
 const portraitProfile=fieldIds.map(id=>portraitProfiles.get(id)).find(Boolean);
 const seenPeople=new Set(portraitProfile?personProfiles.filter(p=>[p.name,...p.aliases].some(n=>portraitProfile.names.includes(n))).map(p=>p.name):[]);
 const subjectInfo=portraitProfile?(()=>{
  const name=portraitProfile.names[i], [before,after]=portraitProfile.bio[i].split(name);
  const title='<strong><a data-reference-person class="editorial-inline-link" href="'+escape(portraitProfile.localizedUrls?.[i]||portraitProfile.primary.url)+'" rel="noopener noreferrer" target="_blank" aria-label="'+
   escape(name+' · '+portraitProfile.primary.labels[i])+'">'+escape(name.replaceAll(' ',' '))+personArrow+'</a></strong>';
  return '<p class="event-reference-story reference-portrait-biography" data-individual-portrait-biography="'+escape(portraitProfile.id)+'">'+escape(before)+title+escape(after)+'</p>';
 })():'';
 const personEvidence=portraitProfile?.sources.map(row=>'<a href="'+escape(row.url)+'" target="_blank" rel="noopener noreferrer">'+escape(row.labels[i])+'</a>')||[];
 const read=x=>readableUnits(visiblePeople(from([x]),scope,i,seenPeople),i);
 // Place the original attribution by the publication metadata, after the visible heading.
 const plain=text=>text.replace(/<[^>]+>/g,'').trim().normalize('NFC');
 const coverCredit=plain(focal.credit);
 const leadingMeta=from([meta]).replace(/<p class="event-reference-credit">([\s\S]*?)<\/p>/g,(row,text)=>{
  if(illustration&&text.includes(':'))return '<p class="event-reference-credit">'+escape(sourcePhotoCreditLabel[i])+text.slice(text.indexOf(':')+1)+'</p>';
  const credited=plain(text).split(/:\s*/).slice(1).join(': ').trim();
  return credited&&coverCredit.includes(credited)?'':row;
 });
 // The first dated fact is the card's chronology cue, not every evidence date.
 const boldDate=html=>html.replace(/(<time\b[^>]*>)([^<]+)(<\/time>)/i,'$1<strong>$2</strong>$3');
 const metaCopy=local(boldDate(readableUnits(leadingMeta,i))+readableUnits(focal.credit,i)), summaryCopy=local(read([summary,subjectInfo])), detailCopy=local(read(flattenDisclosures(from([details]))));
 if(subordinate&&onNarrative&&(summaryCopy||detailCopy))onNarrative(title,summaryCopy+detailCopy);
 const nameTitle=linkTitlePeople?read(title):readableUnits('>'+title+'<',i).slice(1,-1);
 const primaryLinks=from([primary]).replace(/<a\b/,'<a data-reference-primary');
 const linkList=from([primaryLinks,refs,personEvidence]);
 const controls=flattenDisclosures(sourcesWithoutExtraImages(from([sources,demoted]),i));
 const evidence=readableUnits(nameLinks((linkList?'<div class="event-reference-sources reference-card-source-links">'+linkList+'</div>':'')+controls,i),i);
 const artAttrs=attributes?' '+attributes:'';
 const summaryLabel=escape(label)+(count?' <span class="reference-source-count">('+escape(count)+')</span>':'');
 const disclosed=evidence&&!subordinate?'<details class="reference-publication-links reference-source-disclosure'+(variant==='project'?' project-appearances':'')+'"><summary><span>'+summaryLabel+'</span></summary>'+evidence+'</details>':evidence;
 return '<article class="reference-card reference-media-row'+(classes?' '+classes:'')+'" data-reference-card="'+escape(variant)+'"'+(subordinate?' data-reference-appearance':'')+artAttrs+'>'+
   block('div','media',visual,' class="reference-card-media"')+
   '<div class="reference-card-content reference-media-text'+(contentClasses?' '+contentClasses:'')+'">'+
   block(subordinate?'h4':'h3','title',nameTitle,(titleId?' id="'+escape(titleId)+'"':'')+' class="reference-card-title"')+
   block('div','meta',metaCopy,' class="reference-card-meta"')+
   block('div','summary',subordinate&&onNarrative?'':summaryCopy,' class="reference-card-summary"')+
   block('div','details',subordinate&&onNarrative?'':detailCopy,' class="reference-card-details"')+
   block('div','publication',subordinate?'':readableUnits(from([publication]),i),' class="reference-card-publication"')+'</div>'+
   block('div','sources',disclosed+from([aliases]),' class="reference-card-sources" role="group" aria-label="'+escape(label)+'"')+'</article>';
}
