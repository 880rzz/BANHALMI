/** Shared server-rendered content contract for a reference (also used by nested appearances). */
const from = (values) => values.flat(Infinity).filter(x=>typeof x==='string'&&x.trim()).join('');
const escape=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const block=(tag,slot,body,attrs='')=>body?'<'+tag+' data-reference-slot="'+slot+'"'+attrs+'>'+body+'</'+tag+'>':'';
const order=['media','title','meta','summary','details','sources'];
export const referenceSlotOrder=Object.freeze(order);

// Source links in captions/date annotations retain their meaning and attribution, but get one visible
// shared location. A photo licence is not a project source and remains physically beside its work.
function collectLinks(fragment,refs) {
 return fragment.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/g,(link,attrs,label)=>{
  if(/\brel="[^"]*\blicense\b/.test(attrs)||!/\bhref=/.test(attrs))return link;
  refs.push(link);
  const id=attrs.match(/\bid="([^"]+)"/)?.[1];
  return id?'<span id="'+id+'">'+label+'</span>':label;
 });
}
export function renderReferenceCard({
 variant='record', attributes='', classes='', contentClasses='', media='', title, titleId='', meta='', summary='', details='',
 primary=[], sources=[], aliases='', label='Sources and appearances', relocate=true
}) {
 if(typeof title!=='string'||!title.trim())throw Error('Missing reference title for '+variant);
 const refs=[];
 const local=x=>relocate?collectLinks(from([x]),refs):from([x]);
 const visual=local(media), metaCopy=local(meta), summaryCopy=local(summary), detailCopy=local(details);
 const primaryLinks=from([primary]).replace(/<a\b/,'<a data-reference-primary');
 const linkList=from([primaryLinks,refs]);
 const controls=from([sources]);
 const attr=attributes?' '+attributes:'';
 return '<article class="reference-card reference-media-row'+(classes?' '+classes:'')+'" data-reference-card="'+escape(variant)+'"'+attr+'>'+
   block('div','media',visual,' class="reference-card-media"')+
   '<div class="reference-card-content reference-media-text'+(contentClasses?' '+contentClasses:'')+'">'+
   block('h3','title',title,(titleId?' id="'+escape(titleId)+'"':'')+' class="reference-card-title"')+
   block('div','meta',metaCopy,' class="reference-card-meta"')+
   block('div','summary',summaryCopy,' class="reference-card-summary"')+
   block('div','details',detailCopy,' class="reference-card-details"')+'</div>'+
   block('div','sources',(linkList?'<div class="event-reference-sources reference-card-source-links">'+linkList+'</div>':'')+controls+aliases,
     ' class="reference-card-sources" role="group" aria-label="'+escape(label)+'"')+'</article>';
}
export const referenceSourceLabel=['Sources and appearances','Quellen und Veröffentlichungen','Források és megjelenések'];
