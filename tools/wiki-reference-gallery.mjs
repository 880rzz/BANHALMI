import fs from 'node:fs';
export const wikiTitle=['Wikipedia use','Wikipedia-Nutzung','Wikipédia-használat'];
export const wikiId='wikipedia-uses';
export const wikiRecords=JSON.parse(fs.readFileSync('data/wiki-portrait-uses.json','utf8')).sort((a,b)=>b.uploadDate.localeCompare(a.uploadDate)||a.id.localeCompare(b.id));
const records=wikiRecords;
const labels=[
 {intro:'Verified examples of where photographs by Norbert Bánhalmi appear in Wikipedia articles or archived front pages. A credit or a Wikimedia Commons quality designation is not an endorsement, a commission or a political relationship.',image:'Cropped screenshot, captured 20 December 2026',photo:'Photo',article:'Wikipedia contributors · page text',index:'Other entries in the Wikimedia Commons usage index',listed:'This index can include changed pages and archives; only the screenshot examples were verified as visible here.'},
 {intro:'Belegte Beispiele für Aufnahmen von Norbert Bánhalmi in Wikipedia-Artikeln und archivierten Startseiten. Ein Fotocredit oder eine Qualitätsauszeichnung auf Wikimedia Commons bedeutet keine Empfehlung, keinen Auftrag und keine politische Verbindung.',image:'Ausschnitt eines Screenshots vom 20. Dezember 2026',photo:'Foto',article:'Wikipedia-Mitwirkende · Seitentext',index:'Weitere Einträge im Nutzungsverzeichnis von Wikimedia Commons',listed:'Das Verzeichnis kann geänderte Seiten und Archive enthalten. Nur die gezeigten Beispiele wurden hier visuell bestätigt.'},
 {intro:'Ellenőrzött példák arra, hogyan jelennek meg Bánhalmi Norbert fotói Wikipédia-szócikkekben és archivált címlapokon. A fotókredit vagy a Wikimedia Commons minőségi jelölése nem jelent ajánlást, megbízást vagy politikai kapcsolatot.',image:'Képernyőkivágás · 2026. december 20.',photo:'Fotó',article:'A Wikipédia szerkesztői · szöveg',index:'További bejegyzések a Wikimedia Commons felhasználási listáján',listed:'A lista időközben változott oldalakat és archívumokat is tartalmazhat. A képen mutatott példákat vizuálisan is ellenőriztük.'}
];
const sa='https://creativecommons.org/licenses/by-sa/4.0/';
const by='https://creativecommons.org/licenses/by/4.0/';
const wiki=/^https:\/\/[a-z-]+\.wikipedia\.org\/(?:wiki\/|w\/index\.php\?)/;
const commons=/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/;
const ids=new Set();
for(const entry of records){
 if(ids.has(entry.id)||!commons.test(entry.source)||!/^\d{4}-\d{2}-\d{2}$/.test(entry.uploadDate)||![by,sa].includes(entry.photoLicense)||!entry.captures.length)throw Error('Invalid Wikimedia provenance: '+entry.id);
 ids.add(entry.id);
 for(const x of entry.captures) if(!wiki.test(x.url)||!/^\/assets\/img\/references\/media\/wiki-[a-zA-Z0-9_-]+\.webp$/.test(x.path)||(x.revision&&(!wiki.test(x.revision)||new URL(x.revision).hostname!==new URL(x.url).hostname||!/^\d+$/.test(new URL(x.revision).searchParams.get('oldid')||'')))||!fs.existsSync(x.path.slice(1))||!Number.isInteger(x.width)||!Number.isInteger(x.height)||x.label.length!==3)throw Error('Invalid Wikimedia image: '+entry.id);
 for(const group of entry.sourceIndex) if(!commons.test(group.url)||group.links.some(([name,url])=>!name||!wiki.test(url)))throw Error('Invalid Commons index: '+entry.id);
}
export const wikiPortraitTitle=['Wikipedia portraits','Wikipedia-Porträts','Portrék a Wikipédián'];
function portraitPreview(r){
 if(r.id==='magyar')return r.captures.find(c=>c.url.endsWith('/2026_April_13'));
 return r.captures[0];
}
export function renderWikiPortraitIndex(i,escape){
 const back=['Back to the reference menu','Zurück zum Referenzmenü','Vissza a referenciamenühöz'][i];
 const all=['Browse by year','Nach Jahr ansehen','Böngészés évenként'][i];
 const navigation=()=>'<nav class="wiki-reference-return" aria-label="'+escape(back)+'"><a class="btn btn-link" href="#reference-menu">'+escape(back)+'</a><a class="btn btn-link" href="#public-reference-catalog">'+escape(all)+'</a></nav>';
 const detail=['All publications for this photo','Alle Veröffentlichungen zu diesem Foto','A fotó további megjelenései'][i];
 const photos=records.map(r=>{
  const c=portraitPreview(r), license=r.photoLicense===by?'CC BY 4.0':'CC BY-SA 4.0';
  if(!c)throw Error('Missing selected Wikipedia portrait '+r.id);
  return '<li><figure><img src="'+escape(c.path)+'" width="'+c.width+'" height="'+c.height+'" alt="'+escape(r.name[i]+' · '+c.label[i])+'" loading="lazy" decoding="async"><figcaption>'+escape(labels[i].photo+': '+r.credits)+' · <a href="'+escape(r.photoLicense)+'" rel="license">'+license+'</a><br>'+escape(labels[i].article)+' · <a href="'+sa+'" rel="license">CC BY-SA 4.0</a></figcaption></figure><div><h3>'+escape(r.name[i])+'</h3><p><a href="'+escape(c.url)+'" target="_blank" rel="noopener noreferrer">'+escape(c.label[i])+'</a></p><p><a href="#wikipedia-'+r.id+'">'+escape(detail)+'</a></p></div></li>';
 }).join('');
 return '<section class="section wiki-portrait-index" id="'+wikiId+'" aria-labelledby="wiki-portrait-title"><div class="container wrap"><h2 id="wiki-portrait-title">'+escape(wikiPortraitTitle[i])+'</h2>'+navigation()+'<ul>'+photos+'</ul>'+navigation()+'</div></section>';
}
export function renderWikiEntry(r,i,escape,dateText,portraitSources=''){
 const L=labels[i];
 const external=(u,t,extra='')=>'<a href="'+escape(u)+'" target="_blank" rel="noopener noreferrer'+extra+'">'+escape(t)+'</a>';
 const item=(r,c,n)=>{
  const photoLicense=r.photoLicense===by?'CC BY 4.0':'CC BY-SA 4.0';
  const displayName=r.name[i];
  const img='<img src="'+escape(c.path)+'" width="'+c.width+'" height="'+c.height+'" alt="'+escape(displayName+' · '+c.label[i])+'" loading="lazy" decoding="async">';
  const links='<p class="event-reference-sources">'+external(c.url,c.label[i])+(c.revision?' <span aria-hidden="true">·</span> '+external(c.revision,['Permanent version','Dauerhafte Version','Rögzített lapváltozat'][i]):'')+' <span aria-hidden="true">·</span> '+external(r.source,'Wikimedia Commons')+'</p>';
  const authors='<small>'+escape(L.photo)+': '+escape(r.credits)+' · '+external(r.photoLicense,photoLicense,' license')+'</small>';
  const index=n===r.captures.length-1&&r.sourceIndex.some(x=>x.links.length>1)?'<details><summary>'+escape(L.index)+'</summary><small>'+escape(L.listed)+'</small>'+r.sourceIndex.map(g=>'<p>'+external(g.url,g.title)+'</p><p>'+g.links.map(([n,u])=>external(u,n+' · '+new URL(u).hostname.split('.')[0])).join(' <span aria-hidden="true">·</span> ')+'</p>').join('')+'</details>':'';
  return '<figure class="event-reference-story-figure wiki-reference-capture">'+img+'<figcaption>'+links+authors+index+'</figcaption></figure>';
 };
 const upload=['Photo uploaded to Wikimedia Commons','Foto auf Wikimedia Commons hochgeladen','Fotó feltöltése a Wikimedia Commonsra'][i];
 const timestamp='<p class="event-reference-meta">'+escape(upload)+': <a href="'+escape(r.source+'#filehistory')+'" target="_blank" rel="noopener noreferrer"><time datetime="'+r.uploadDate+'">'+escape(dateText)+'</time></a></p>';
 const title='<h3 class="reference-card-title">'+escape(r.id==='magyar'?r.name[i]:r.name[i]+' · '+wikiTitle[i])+'</h3>';
 const attribution='<small class="event-reference-meta">'+escape(L.image)+' · '+escape(L.article)+' ('+external(sa,'CC BY-SA 4.0',' license')+').</small>';
 const shown=r.id==='magyar'?[portraitPreview(r)]:r.captures;
 const captures=shown.map((c,n)=>item(r,c,r.id==='magyar'?r.captures.length-1:n)).join('');
 return '<article class="reference-media-project wiki-timeline-entry" id="wikipedia-'+r.id+'"><div>'+title+timestamp+'</div>'+portraitSources+captures+attribution+'</article>';
}
export function wikiPublicationLinks(record,i){
 const labels=['Archived or permanent version','Archivierte oder dauerhafte Version','Archivált vagy rögzített változat'];
 const rows=record.captures.flatMap(c=>[[c.url,c.label[i]],...(c.revision?[[c.revision,c.label[i]+' · '+labels[i]]]:[])]);
 return [...new Map(rows.map(([url,label])=>[url,label]))].map(([url,title])=>({url,title}));
}
export function wikiGallerySchema(base,path,i){
 const page=base+path, referenceId=page+'#'+wikiId;
 const visible=records.map(r=>{
  const c=portraitPreview(r), about={'@type':'Person',name:r.name[i]};
  const article={'@type':'CreativeWork',url:c.url,name:c.label[i]};
  const photographer={'@type':'Person','@id':'https://www.banhalmi.art/#about',name:r.credits,description:labels[i].photo};
  const textContributors={'@type':'Organization',name:'Wikipedia contributors',description:labels[i].article,url:c.url};
  const credit=[r.credits,labels[i].article].join(' · ');
  return {...about,url:page+'#wikipedia-'+r.id,subjectOf:article,
   image:{'@type':'ImageObject',name:r.name[i]+' · '+c.label[i],contentUrl:base+c.path,width:c.width,height:c.height,
    creditText:credit,license:sa,copyrightHolder:[photographer,textContributors],isBasedOn:[c.url,...(c.revision?[c.revision]:[]),r.source],
    about:{'@type':'ImageObject',url:r.source,license:r.photoLicense,creator:photographer,copyrightHolder:photographer}}};
 });
 return {'@context':'https://schema.org','@type':'ItemList','@id':referenceId,url:referenceId,name:wikiPortraitTitle[i],
  description:labels[i].intro,numberOfItems:visible.length,
  itemListElement:visible.map((item,k)=>({'@type':'ListItem',position:k+1,item}))};
}
