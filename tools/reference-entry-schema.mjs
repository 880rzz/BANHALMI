// This parser consumes the generated renderer's slots, not third-party page
// markup. Graph fallback claims describe the rendered page element, not a
// commissioned job, ownership of the source article, or occurrence of an event.
const text=s=>s.replace(/&(?:amp|lt|gt|quot|apos|#39);/g,x=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'"})[x]).replace(/\s+/g,' ').trim();
const attr=(s,k)=>s.match(new RegExp('(?:^|\\s)'+k+'="([^"]*)"'))?.[1];
const token=/<(\/?)([a-z][\w:-]*)([^<>]*)>|([^<]+)/gi;
// A public interview or profile is a subject-of page, not proof of
// identity equivalence, an event role, or attendance.
const personLink=href=>{
 try{
  const url=new URL(href.replaceAll('&amp;','&'));
  return url.protocol==='https:'&&!url.username&&!url.password?url.href:null;
 }catch{return null;}
};
const personName=parts=>text(parts.join('').replace(/&(?:#8239|#x202f|#160|#xa0|nbsp);/gi,' ')).normalize('NFC');
const voidElements=new Set(['img','br','hr','input','source','meta','link','wbr','col','embed','area','track','param']);
export function referenceElement(html,canonical,language,{referenceLinkKey,ignoreIds=new Set(),firstPartyAlbumKeys=new Set()}){
 const slots={title:[],summary:[],details:[]};
 const stack=[], links=new Map(), firstPartyAlbums=new Map(), mentions=new Map(), visibleOwnerClaims=new Set();
 let id,image,done=false,inArticle=0;
 for(const [,slash,tag,attributes,raw] of html.matchAll(token)){
  if(done)break;
  if(raw!==undefined){
   if(inArticle===1){
    const stackSlot=stack.findLast(x=>x.slot)?.slot;
    if(stackSlot in slots)slots[stackSlot].push(raw);
    const link=stack.findLast(x=>x.person)?.person;
    if(link&&!stack.some(x=>x.hidden))link.parts.push(raw);
   }
   continue;
  }
  if(slash){
   while(stack.length){
    const el=stack.pop();
    if(el.person){
     const name=personName(el.person.parts),url=el.person.url;
     if(name)mentions.set(JSON.stringify([name,url]),{'@type':'Person',name,subjectOf:{'@type':'WebPage',url}});
    }
    if(el.tag==='article'&&el.reference){
     inArticle--;
     if(inArticle===0)done=true;
    }
    if(el.tag===tag)break;
   }
   continue;
  }
  const reference=tag==='article'&&attr(attributes,'data-reference-card');
  if(reference){
   inArticle++;
   if(inArticle===1)id=attr(attributes,'id');
  }
  if(!inArticle)continue;
  const slot=attr(attributes,'data-reference-slot');
  if(inArticle===1&&tag==='img'&&stack.some(x=>x.slot==='media')&&!image){
   const src=attr(attributes,'src'),alt=attr(attributes,'alt'),width=Number(attr(attributes,'width')),height=Number(attr(attributes,'height'));
   if(src?.startsWith('/assets/')&&alt?.trim()&&width>0&&height>0)image={'@type':'ImageObject',contentUrl:new URL(src,canonical).href,name:text(alt),width,height};
  }
  if(tag==='a'&&!/\bdata-reference-person\b/.test(attributes)&&!attr(attributes,'rel')?.split(/\s+/).includes('license')&&/(?:^|\s)data-reference-source-name(?:[=\s]|$)/.test(attributes)){
   const href=attr(attributes,'href')?.replaceAll('&amp;','&');
   if(/^https?:\/\//.test(href||'')){
    const key=referenceLinkKey(href,canonical);
    if(firstPartyAlbumKeys.has(key))firstPartyAlbums.set(key,href);
    else if(key&&!links.has(key))links.set(key,href);
   }
  }
  const markedPerson=inArticle===1&&tag==='a'&&/(?:^|\s)data-reference-person(?:[=\s]|$)/.test(attributes);
  const person=markedPerson&&personLink(attr(attributes,'href')||'');
  const hidden=attr(attributes,'aria-hidden')==='true'||/(?:^|\s)hidden(?:[=\s]|$)/.test(attributes);
  const ownerClient=attr(attributes,'data-owner-commissioning-client');
  if(inArticle===1&&tag==='p'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(ownerClient||'')&&!hidden&&
     stack.some(x=>x.slot==='summary'||x.slot==='details')&&!stack.some(x=>x.hidden))visibleOwnerClaims.add(ownerClient);
  if(!voidElements.has(tag))stack.push({tag,slot,reference,hidden,...(person?{person:{url:person,parts:[]}}:{})});
 }
 const name=text(slots.title.join(''));
 if(!id||!name)throw Error('Missing identifiable rendered reference card');
 const albums=[...firstPartyAlbums.values()];
 const mentioned=[...mentions.values()];
 const visibleSourceURLs=[...links.values(),...albums];
 const ownerVisibility=visibleOwnerClaims.size?{visibleOwnerCommissioningClaims:[...visibleOwnerClaims]}:{};
 if(ignoreIds.has(id))return {id,name,albums,mentions:mentioned,visibleSourceURLs,...ownerVisibility};
 // Detailed narrative stays in the server HTML rather than being repeated
 // at full length in JSON-LD. Use the same opening, and keep source identity
 // on the card's canonical URL; only the first three citations are projected.
 const narrative=text([text(slots.summary.join('')),text(slots.details.join(' '))].filter(Boolean).join(' '));
 const description=narrative.length<=220?narrative:narrative.slice(0,221).replace(/\s+\S*$/,'')+'…';
 const url=canonical+'#'+id;
 return {id,name,albums,visibleSourceURLs,...ownerVisibility,schema:{'@type':'WebPageElement','@id':url,url,inLanguage:language,name,
  isPartOf:{'@id':canonical+'#webpage'},...(description?{description}:{}),...(image?{image}:{}),...(mentioned.length?{mentions:mentioned}:{}),...(links.size?{citation:[...links.values()].slice(0,3)}:{})}};
}
