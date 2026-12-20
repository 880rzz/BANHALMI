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
 const captures=r.captures.map((c,n)=>item(r,c,n)).join('');
 const primary=r===records[0]?' id="'+wikiId+'"':'';
 return '<article class="reference-media-project wiki-timeline-entry" id="wikipedia-'+r.id+'"><div'+primary+'>'+title+timestamp+'</div>'+portraitSources+captures+attribution+'</article>';
}
export function wikiPublicationLinks(record,i){
 const labels=['Archived or permanent version','Archivierte oder dauerhafte Version','Archivált vagy rögzített változat'];
 const rows=record.captures.flatMap(c=>[[c.url,c.label[i]],...(c.revision?[[c.revision,c.label[i]+' · '+labels[i]]]:[])]);
 return [...new Map(rows.map(([url,label])=>[url,label]))].map(([url,title])=>({url,title}));
}
export function wikiGallerySchema(base,path,i){
 return {'@context':'https://schema.org','@type':'ItemList','@id':base+path+'#'+wikiId,name:wikiTitle[i],numberOfItems:records.reduce((a,r)=>a+r.captures.length,0),itemListElement:records.flatMap(r=>r.captures.map(c=>({'@type':'ImageObject',name:r.name[i]+' · '+c.label[i],contentUrl:base+c.path,creditText:r.credits+' (photo); Wikipedia contributors (page text)',copyrightHolder:[{'@type':'Person','@id':'https://www.banhalmi.art/#about',name:r.credits,description:'Photograph only.'},{'@type':'Organization',name:'Wikipedia contributors',description:'Contributing authors of the linked article text.',url:c.url}],license:sa,isBasedOn:[c.url,...(c.revision?[c.revision]:[]),r.source],width:c.width,height:c.height})) ).map((item,i)=>({'@type':'ListItem',position:i+1,item}))};
}
