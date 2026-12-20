import fs from 'node:fs';
import {referenceDate as date} from './reference-date.mjs';
import {renderEventReferenceCards,meta as eventMeta} from './event-reference-cards.mjs';
import {renderWikiEntry,renderWikiPortraitIndex,wikiGallerySchema,wikiRecords,wikiPublicationLinks,wikiPortraitTitle} from './wiki-reference-gallery.mjs';
import {mediaRows, projects, mediumLabels, visualLabels, videoPlaylist, artLinks} from './reference-media.mjs';
import {historicalFilmGroups,renderHistoricalFilm,renderHistoricalFilms} from './reference-historical-films.mjs';
const check=process.argv.includes('--check');
const read=path=>JSON.parse(fs.readFileSync(path,'utf8'));
const base='https://www.banhalmiphotography.com';
const paths=['/event-references/','/de-at/eventreferenzen/','/hu/rendezvenyreferenciak/'];
const languages=['en','de-AT','hu-HU'];
const uri=base+'/public-reference-catalog.json';
const types={
  event:['Event publication','Eventveröffentlichung','Rendezvénymegjelenés'],
  press:['Press publication','Presseveröffentlichung','Sajtómegjelenés'],
  video:['Interview or report','Interview oder Beitrag','Interjú vagy riport'],
  portfolio:['Portfolio archive','Portfolioarchiv','Portfólióarchívum'],
  authority:['Professional recognition or affiliation','Fachliche Anerkennung oder Zugehörigkeit','Szakmai elismerés vagy kötődés'],
  archive:['Archived publication','Archivierte Veröffentlichung','Archivált megjelenés'],
  mention:['Public mention or image use','Öffentliche Erwähnung oder Bildnutzung','Nyilvános említés vagy képfelhasználás'],
};
const labels=[
 {header:'Chronological source archive', intro:'Explore the dated public sources below, newest first. Publications with no confirmed date are at the end. Dates refer to publication or to the event, as labelled. Photo credits, editorial mentions, our own portfolio and professional affiliations are different kinds of evidence.', path:'Undated sources', publicDate:'Published', eventDate:'Event', group:'Archive group', link:'Open source', gallery:'Photo album', context:'Context source', sourceLanguage:'Original language', label:'Date not recorded'},
 {header:'Chronologisches Quellenarchiv', intro:'Hier finden Sie die datierten öffentlichen Quellen, beginnend mit dem neuesten Beleg. Veröffentlichungen ohne bestätigtes Datum stehen am Ende. Die Kennzeichnung unterscheidet Publikations- und Veranstaltungsdaten sowie Fotocredits, redaktionelle Erwähnungen, eigenes Portfolio und fachliche Zugehörigkeiten.', path:'Nicht datierte Quellen', publicDate:'Veröffentlicht', eventDate:'Veranstaltung', group:'Archivgruppe', link:'Quelle öffnen', gallery:'Fotoalbum', context:'Kontextquelle', sourceLanguage:'Originalsprache', label:'Ohne bestätigtes Datum'},
 {header:'A nyilvános források időrendben', intro:'Az igazolt dátumú források a legfrissebbtől a régebbiek felé következnek. A dátum nélküli megjelenések a lista végén vannak. Külön jelöljük a publikálás és az esemény idejét, valamint azt, hogy fotós kreditről, sajtóemlítésről, saját portfólióról vagy szakmai kötődésről van szó.', path:'Dátum nélküli referenciák', publicDate:'Megjelent', eventDate:'Esemény', group:'Archívumcsoport', link:'Forrás megnyitása', gallery:'Fotóalbum', context:'Háttérforrás', sourceLanguage:'Eredeti nyelv', label:'Nincs igazolt dátum'},
];
const text=(...xs)=>xs.map(x=>typeof x==='string'?x.trim():'').find(x=>x&&x.length<280&&!/(?:[\w.%+-]+@[\w.-]+\.[A-Za-z]{2,}|^https?:|<[^>]+>)/.test(x))||'';
const ownCloud=/(?:^|\.)(?:drive\.google\.com|docs\.google\.com|dropbox\.com|onedrive\.live\.com|sharepoint\.com|chatgpt\.com|openai\.com|github\.com|obsidian\.md|files\.slack\.com|dropboxusercontent\.com)$/i;
const noRecord=/^(?:\/|\/(?:hu|en|de|de-at)\/|\/(?:company|in|user|channel|company-beta)\/[^/]+\/?|\/(?:photos|people)\/vipach\/?|\/photos\/vipach\/albums\/?)$/i;
const kenPublic='https://www.linkedin.com/posts/kwwalsh_selectusasummit-ugcPost-7505169409309782017-uTXl';
const fixedURL=new Map([
 ['https://thehungaryreport.com/orban-strongman-spell','https://www.thehungaryreport.com/p/opinion-the-end-of-the-strongman'],
 ['https://thehungaryreport.substack.com/p/opinion-the-end-of-the-strongman','https://www.thehungaryreport.com/p/opinion-the-end-of-the-strongman'],
 ['https://amcham.at/galleries/amcham-talks-february-2025/','https://amcham.at/galleries/amcham-talks-february-2026/'],
 ['https://www.linkedin.com/posts/kwwalsh_selectusasummit-activity-7505169410488270851-HsAN',kenPublic],
 ['https://de.linkedin.com/posts/golinketchum-austria_was-f%C3%BCr-ein-jahr-und-was-f%C3%BCr-ein-fest-activity-7539696964716789760-5uX1','https://www.linkedin.com/posts/was-f%C3%BCr-ein-jahr-und-was-f%C3%BCr-ein-fest-ugcPost-7539696963684896768-Ho7J/'],
]);
const suppressed=/magyarnemzet\.hu\/[^?#]*samu-nap-vertesszoloson|issuu\.com\/tripont\/docs\/issue_trip_magazin\/76/i;
function normalize(raw){
 if(typeof raw!=='string')return null;
 let u;try{u=new URL(raw.trim());}catch{return null;}
 if(u.protocol!=='https:'||u.username||u.password||ownCloud.test(u.hostname)||suppressed.test(u.href)||/\/(?:wp-admin|admin|api\/v\d|feed)\b/i.test(u.pathname)||/\.(?:jsonld?|xml|csv|zip|gs|js)$/i.test(u.pathname)||(noRecord.test(u.pathname)&&u.href!=='https://ungarball.at/'))return null;
 // Do not publish a capability/credential URL or an identifier understood only by an internal system.
 if([...u.searchParams.keys()].some(k=>/^(?:api[_-]?key|token|key|auth|secret|signature|x-amz-|x-goog-)/i.test(k)))return null;
 for(const k of [...u.searchParams.keys()])if(/^utm_|^(?:gclid|fbclid|mibextid|mc_cid|mc_eid|igsh|trk|trackingId|refId|rcm)$/i.test(k))u.searchParams.delete(k);
 if(/(?:^|\.)linkedin\.com$/.test(u.hostname)&&u.pathname.startsWith('/posts/'))u.hostname='www.linkedin.com';
 return fixedURL.get(u.href)||u.href;
}
function identity(raw){
 const u=new URL(raw);
 if(/(?:^|\.)linkedin\.com$/.test(u.hostname)){
   const id=u.pathname.match(/(?:activity|ugcPost)-([0-9]+)/)?.[1];
   if(id)return 'linkedin:'+id;
 }
 if(u.hostname.includes('flickr.com')){
   const id=u.pathname.match(/\/albums\/([0-9]+)/)?.[1];
   if(id)return 'flickr-album:'+id;
 }
 if(u.hostname==='youtu.be'||u.hostname.endsWith('youtube.com')){
  const id=u.hostname==='youtu.be'?u.pathname.split('/')[1]:u.searchParams.get('v');
  if(id)return 'youtube:'+id;
 }
 return u.hostname.replace(/^www\./,'')+u.pathname.replace(/\/$/,'')+u.search+u.hash;
}
function credit(x){
 return Array.isArray(x)?text(x.filter(k=>typeof k==='string'&&k.length<85).join(', ')):
  text(x?.name,x);
}
// Dates explicitly established in the linked publisher metadata or the
// event programme. Never substitute a crawl/verification date for either.
const reviewedDates = [
 ['danas.rs/vesti/ekonomija/lekcije-za-zapadni','2026-10-10','publication'],
 ['becsinaplo.at/post/becsi-magyar-latogatas-a-protokollon-tul','2026-05-24','publication'],
 ['forbes.n1info.rs/novac/izbori-su-promenili-srbiju','2026-11-04','publication'],
 ['likebalaton.hu/telepules/tihany/hireink/specialis-virtualis-kiallitas','2022-02-24','publication'],
 ['thehungaryreport.com/p/opinion-the-end-of-the-strongman','2026-03-30','publication'],
 ['amcham.at/galleries/amcham-talks-february-2026','2026-02-27','event'],
 ['youtube.com/watch?v=vmYIOMfPJH8','2025-05-26','publication'],
];
const rows=new Map();
const claimed=new Set();
function add(o){
 const url=normalize(o.url);
 const title=text(o.title,o.publisher);
 if(/publisher unresolved|aggregated Google reviews|photography reviews — Budapest/i.test(title))return null;
 if(!url||!title||!types[o.kind])return null;
 const k=identity(url);
 const override=reviewedDates.find(([fragment])=>url.includes(fragment));
 const d=date(override?.[1]||o.date);
 const value={
  ...(o.slug?{slug:o.slug}:{}),url,title,
  publisher:text(o.publisher),kind:o.kind,
  ...(d?{date:d,dateKind:(override?.[2]||o.dateKind)==='event'?'event':'publication'}:{}),
  ...(o.credit?{credit:credit(o.credit)}:{})
 };
 const old=rows.get(k);
 if(old){
   if(!old.date&&value.date){old.date=value.date;old.dateKind=value.dateKind;}
   if(!old.credit&&value.credit&&!old.slug)old.credit=value.credit;
   if(!old.publisher&&value.publisher)old.publisher=value.publisher;
   return old;
 }
 rows.set(k,value);
 return value;
}
const ext=read('external-photography-evidence.json');
const sts=read('service-trust-evidence.json');
const pr=read('press-institutional-evidence.json');
const featured=read('data/event-publications-source.json').filter(x=>x.publicationKind!=='portfolio');
for(const row of featured){
 const publicEvidence=ext.records.find(x=>x.id===row.evidence);
 if(!publicEvidence)throw Error('Missing published evidence for '+row.slug);
 const title=row.name?.[0];
 const v=add({url:publicEvidence.url,title,publisher:publicEvidence.publisherOrSubject,date:row.date,dateKind:'event',kind:'event',credit:row.credit,slug:row.anchor||'published-'+row.slug});
 if(!v||v.slug!==(row.anchor||'published-'+row.slug))throw Error('Duplicate featured publication: '+row.slug);
 for(const u of [row.album,publicEvidence.eventArchive,publicEvidence.organizerGallery,row.dateSource].map(normalize).filter(Boolean))claimed.add(identity(u));
}
for(const x of ext.records){
 if(!x.evidenceStatus||/pending-independent|unverified|verification-required/i.test(x.evidenceStatus))continue;
 const dateOnly=x.id==='facebook-amaped-collegium-hungaricum-1956-20261022'?'2026-10-21':null;
 const pub=x.publicationDate;
 const label=text(x.publicationTitle,x.event,x.postSummary,x.publisherOrSubject);
 const source=add({url:x.url,title:label,publisher:x.publisherOrSubject,
  date:pub||dateOnly||x.eventDate||x.startDate,dateKind:pub?'publication':'event',
  kind:/gallery|portfolio/i.test(x.sourceType)&&/flickr/i.test(x.url)?'portfolio':x.event?'event':'press',
  credit:!/owner-confirmed-publication-url$/.test(x.evidenceStatus)?x.photographyCredit||x.photographer:''});
 if(!source)continue;
 for(const url of [x.eventArchive,x.organizerGallery,x.publisherGallery,x.independentPress?.url,x.secondarySource,x.pressContextSource]){
   const n=normalize(url);if(!n||claimed.has(identity(n)))continue;
   if(/flickr\.com|flic\.kr/.test(n))continue; // Authorship varies by album; reviewed album registry is used below.
   if(n===normalize(x.pressContextSource)&&x.pressContextSourceRole?.includes('Flajsz'))continue;
   add({url:n,title:label,publisher:new URL(n).hostname.replace(/^www\./,''),kind:'event',date:x.eventDate,dateKind:'event'});
 }
}
for(const x of pr.evidence){
 const title=text(x.article,x.event,x.publisher,x.medium,x.type);
 const raw=x.articleUrl||x.officialPost||x.linkedInPublication||x.officialGallery;
 // Contradictory claims stay in the historical source notes rather than
 // becoming an exact date or a second photo-credit assertion here.
 const uncertain=/discrepancy|not stated|unavailable|not independently/.test(String(x.eventDateStatus||x.evidenceStatus||'').toLowerCase());
 const d=x.publicationDate||(!uncertain?x.eventDate||x.date:null);
 const q=add({url:raw,title,publisher:text(x.publisher,x.linkedInPublisher,x.medium),date:d,dateKind:x.publicationDate?'publication':'event',
  kind:x.articleUrl?'press':'event',credit:x.photographer||x.credit});
 if(!q)continue;
 for(const url of [x.officialGallery,x.reportPost].map(normalize).filter(Boolean))if(!claimed.has(identity(url))){
  add({url,title,publisher:text(x.publisher,x.medium)||new URL(url).hostname,kind:'event',date:url===normalize(x.reportPost)?x.reportPublicationDate:(!uncertain?x.eventDate||x.date:null),dateKind:url===normalize(x.reportPost)?'publication':'event'});
 }
}
for(const x of sts.newlyVerifiedExternalEvidence){
 if(!['LIVE-VERIFIED','ARCHIVE-VERIFIED','ALERT-DISCOVERED-CREDIT-VERIFIED'].includes(x.verificationStatus)||
    x.aggregateOnly||x.dedupedAgainst||x.publicSummaryAllowed===false||/PRIVATE-PROVENANCE|UNVERIFIED/.test(x.evidenceType||''))continue;
 const archive=x.verificationStatus==='ARCHIVE-VERIFIED';
 const kind=archive?'archive':/AMBASSADORSHIP/.test(x.evidenceType||'')?'authority':/FIRST-PARTY/.test(x.evidenceType||'')?'portfolio':/SECONDARY-MENTION/.test(x.evidenceType||'')?'mention':/PROJECT-COVERAGE/.test(x.evidenceType||'')?'event':'press';
 add({url:archive&&normalize(x.archiveUrl)||x.url,title:x.title,publisher:x.publisher,kind,date:x.datePublished,dateKind:'publication'});
}
for(const x of sts.verifiedRelationshipEvidence){
 if(x.publicSummaryAllowed===false||/pending|unverified|private/i.test(x.verificationStatus||''))continue;
 add({url:x.url,title:x.title,publisher:x.publisher,kind:'authority',date:x.datePublished});
}
for(const x of sts.movingImageEvidence){
 if(!['LIVE-VERIFIED','FIRST-PARTY-OUTPUT-CORPORATE-PROVENANCE-VERIFIED'].includes(x.verificationStatus)||
    /official moving-image archive/.test(x.kind||'')||x.publicSummaryAllowed===false)continue;
 add({url:x.url,title:x.title,publisher:x.publisher,kind:x.verificationStatus.startsWith('FIRST-PARTY')?'portfolio':'video',date:x.datePublished||x.publicationDate});
}
for(const x of read('media-usage-evidence.json').explicitCreatorCreditPublications){
 add({url:x.articleUrl,title:x.title,publisher:x.publisher,kind:'mention',date:x.publicationDate,credit:x.credit});
}
for(const x of read('media-usage.json').dataFeedElement){
 // Not every republication shows a named credit. Classify usage, not authorship.
 if(/(?:not.verifiable|unverified|lead.only)/i.test(x.creditLevel||''))continue;
 add({url:x.url,title:x.headline,publisher:x.publisher?.name,kind:'mention',date:x.datePublished,credit:/explicit|named/i.test(x.creditLevel||'')?x.creditText:''});
}
for(const v of read('peter-magyar-circulation-evidence.json').dataFeedElement){
 const x=v.item||{};
 if(!/Norbert|Bánhalmi|Banhalmi/.test(credit(x.creditText)))continue;
 add({url:x.url,title:x.headline,publisher:x.publisher?.name,kind:'mention',date:x.datePublished,credit:x.creditText});
}
for(const x of read('event-portfolio-index.json').hasPart){
 const url=normalize(x.url);
 if(!url||claimed.has(identity(url)))continue;
 add({url,title:x.name,publisher:'VIPACH × BANHALMI Photography',kind:'portfolio',date:x.temporalCoverage,dateKind:'event',credit:x.creditText});
}
// Reviewed additions kept apart from client commissions and generic profile links.
const selectedReferences=read('data/selected-public-reference-sources.json');
for(const row of selectedReferences){
 if(!Array.isArray(row.titles)||row.titles.length!==3||!row.titles.every(x=>text(x))||
    !row.sources.every(x=>normalize(x)||x==='https://at.linkedin.com/company/ukkv')||
    row.date&&!date(row.date)||row.spotlight&&!/^featured-[a-z0-9-]+$/.test(row.spotlight))
  throw Error('Invalid reviewed reference: '+row.url);
 const item=add({...row,slug:row.spotlight});
 if(!item||item.url!==row.url||row.spotlight&&item.slug!==row.spotlight)throw Error('Missing reviewed reference: '+row.url);
}
const mediaByIdentity=new Map();
for(const m of mediaRows){
 const u=normalize(m.url), key=u&&identity(u);
 if(!key||mediaByIdentity.has(key))throw Error('Duplicate chapter/source for '+m.url);
 const item=add({url:u,title:m.title[0],publisher:m.publisher,kind:m.videoId?'video':m.kind==='participation'?'authority':m.kind==='community'?'event':'press',date:m.date,dateKind:m.dateKind==='event'?'event':'publication',credit:m.credit});
 if(!item)throw Error('Rejected reviewed source '+m.url);
 if(m.date){item.date=m.date;item.dateKind=m.dateKind==='event'?'event':'publication';}
 if(m.originalSource)claimed.add(identity(m.originalSource));
 mediaByIdentity.set(key,m);
}
const mediaEntry=x=>mediaByIdentity.get(identity(x.url));
const portraitDerivatives=mediaRows.filter(m=>m.image.derivedFrom);
for(const m of portraitDerivatives){
 const im=m.image;
 if(m.project!=='euforia'||m.kind!=='report'||m.dateKind!=='publication'||!/^\d{4}-\d{2}-\d{2}$/.test(m.date)||
    im.kind!=='publication-photo'||im.derivedFrom!=='https://commons.wikimedia.org/wiki/File:Peter-Magyar-portrait-2026.jpg'||
    im.captureDate!=='2026-03-15'||im.license!=='https://creativecommons.org/licenses/by-sa/4.0/'||
    !normalize(im.source)||new URL(m.url).host!==new URL(im.source).host)throw Error('Missing exact portrait derivative provenance '+m.url);
}
const derivativeFor=url=>portraitDerivatives.find(x=>x.url===url);

const items=[...rows.values()].filter(x=>x.slug||!claimed.has(identity(x.url))).sort((a,b)=>
  (b.date||'').localeCompare(a.date||'')||a.title.localeCompare(b.title,'en')||a.url.localeCompare(b.url));
const selectedByUrl=new Map(selectedReferences.map(r=>[r.url,r]));
// Exactly matched single photos in named publications and a first-party album; not commissions.
const pressPhotoHosts=new Map([
 ['kisalfold.hu','cdn.kisalfold.hu'],['kiskegyed.hu','image.kiskegyed.hu'],
 ['turizmusonline.hu','turizmusonline.hu'],['turizmus.com','turizmus.com'],['tenger.media','m.blog.hu']
]);
const reviewByUrl=new Map(), reviewSources=new Set(), reviewPhotos=new Set();
for(const row of read('data/verified-press-reference-stories.json')){
 const url=normalize(row.url), photo=row.photo;
 const matching=items.find(r=>r.url===url);
 const host=url&&new URL(url).hostname.replace(/^www\./,'');
 const source=photo&&normalize(photo.source);
 const three=(v,min)=>Array.isArray(v)&&v.length===3&&v.every(x=>typeof x==='string'&&x.trim().length>=min);
 const verifiedLegacyPress=new Map([
  ['https://rolunk.at/magazin/mesterseges-intelligencia-oruljunk-vagy-feljunk-interju-recski-gaborral/', ['https://rolunk.at/wp-content/uploads/2024/08/gabor-1024x576.jpg','/assets/img/events/reference-covers/legacy-recski.webp']],
  ['https://mandiner.hu/belfold/2024/10/azt-akartam-hogy-ez-vilagga-menjen-harom-hos-new-york-kornyekerol', ['https://mandiner.hu/kepek/4f/4fd8fb2b84584286825e81a3aeccd5f7.jpg','/assets/img/events/reference-covers/legacy-lovas.webp']],
 ]).get(url);
 const exactIssueCover=photo?.scope==='issue-cover'&&url==='https://epa.oszk.hu/02900/02964/00054/pdf/EPA02964_gramofon_2024_02.pdf'&&source==='https://epa.oszk.hu/02900/02964/00054/pdf/EPA02964_gramofon_2024_02.pdf#page=1'&&photo.path==='/assets/img/events/reference-covers/legacy-gramofon-zadory.webp';
 const exactLegacyPress=photo?.scope==='embedded'&&source===verifiedLegacyPress?.[0]&&photo.path===verifiedLegacyPress[1];
 const exactPress=source&&['lead','embedded'].includes(photo.scope)&&
  new URL(source).hostname===pressPhotoHosts.get(host)&&
  (/^\/assets\/img\/events\/reference-covers\/belvedere-press-[a-z-]+\.webp$/.test(photo.path)||
   host==='tenger.media'&&photo.path==='/assets/img/events/reference-covers/culture-press-zadory.webp'&&source==='https://m.blog.hu/te/tengermedia/image/2024/08/img_0077.jpeg');
 const exactAlbum=photo?.scope==='album'&&matching?.kind==='portfolio'&&
  url==='https://www.flickr.com/photos/vipach/albums/72177720337226963'&&
  source==='https://www.flickr.com/photos/vipach/55688512006/'&&
  photo.path==='/assets/img/events/reference-covers/culture-gallery-baka.webp'&&
  ext.records.some(x=>x.url===url&&x.photographer==='Bánhalmi Norbert'&&x.sourceRelationship==='team-portfolio');
 const exactAnitaReuse=photo?.scope==='lead'&&host==='becsinaplo.at'&&
  url==='https://www.becsinaplo.at/post/magyarek-nekifutnak-a-vilagnak'&&
  source==='https://static.wixstatic.com/media/9e4c51_bfec8795ab9941308b1ca4db5893929b~mv2.jpg'&&
  photo.path==='/assets/img/events/reference-covers/becsi-naplo-anita-orban-vienna-20260521.webp'&&
  photo.captureDate==='2026-05-21'&&photo.license==='https://creativecommons.org/licenses/by-sa/4.0/';
 const exactCommons=photo?.scope==='commons'&&
  url==='https://rolunk.at/aktualis/a-fiataloknak-ma-mar-bizonyitek-kell-egy-becsi-kreativ-kozosseg-uj-generaciot-epit/'&&
  source==='https://commons.wikimedia.org/wiki/File:Peter-Magyar-portrait-2026.jpg'&&
  photo.license==='https://creativecommons.org/licenses/by-sa/4.0/'&&
  photo.publishedImage==='https://rolunk.at/wp-content/uploads/2026/06/Peter-Magyar-portrait-2026-768x1024.jpg'&&
  photo.path==='/assets/img/events/reference-covers/peter-magyar-commons-reference.webp';
 if(!matching||matching.url!==row.url||reviewByUrl.has(url)||
    !(exactPress||exactAlbum||exactCommons||exactLegacyPress||exactIssueCover||exactAnitaReuse)||reviewSources.has(source)||reviewPhotos.has(photo.path)||
    !fs.existsSync(photo.path.slice(1))||!Number.isInteger(photo.width)||!Number.isInteger(photo.height)||
    photo.width<200||photo.height<200||photo.creditText!=='Bánhalmi Norbert / BANHALMI Photography'||
    (photo.publishedCredit&&(!exactLegacyPress||photo.path!=='/assets/img/events/reference-covers/legacy-recski.webp'||photo.publishedCredit!=='Bánhalmi Norbert, Svung'))||
    !three(row.titles,10)||!three(row.story,130)||!three(photo.alts,20)||
    (row.label!==undefined&&(typeof row.label!=='string'||row.label.length>50))||
    typeof row.publisher!=='string'||row.publisher!==matching.publisher)
  throw Error('Invalid matched press photograph: '+row.url);
 reviewByUrl.set(url,row); reviewSources.add(source); reviewPhotos.add(photo.path);
}
const selectedImages=new Map(read('data/reference-story-overlays.json').filter(r=>r.commonsPhoto&&selectedByUrl.has(r.url)).map(r=>[r.url,r.commonsPhoto]));
const nemanjaForbes={
 url:'https://forbes.n1info.rs/novac/izbori-su-promenili-srbiju-hoce-li-promeniti-i-njenu-ekonomsku-buducnost/',
 image:'/assets/img/references/media/nemanja-forbes-portrait.webp',
 source:'https://forbes.n1info.rs/wp-content/uploads/2026/11/Nemanja-Lazendic-1.jpg'
};
// A related portfolio portrait is not proof of the image in an article.
const exactMediaImage=m=>m && !['archival-portrait','archival-studio'].includes(m.image.kind) &&
 (!m.url.startsWith('https://rolunk.at/kultura/egyeves-a-bmi-fotoklub-') ||
  (m.image.path==='/assets/img/references/media/rolunk-as-i-like-it-exhibition-montage.webp'&&m.image.publicationImage==='https://rolunk.at/wp-content/uploads/2025/11/Bild5.jpg')) &&
 !m.url.includes('/1956-ujra-elmeselve-egy-forradalom-a-tudomany-es-a-kultura-tukreben');
const json={
 '@context':'https://schema.org','@type':'ItemList','@id':uri,name:'BANHALMI Photography: public references and evidence',
 url:uri,description:'Public editorial, institutional and partner sources with documented chronology where available. Dates sort newest first; undated records follow. Source roles are not endorsements.',
 itemListOrder:'https://schema.org/ItemListOrderDescending',numberOfItems:items.length,subjectOf:paths.map((path,i)=>({'@type':'WebPage',url:base+path+'#public-reference-catalog',inLanguage:languages[i]})),
 itemListElement:items.map((x,i)=>({'@type':'ListItem',position:i+1,item:{
  '@type':x.kind==='video'?'CreativeWork':x.kind==='portfolio'?'CreativeWork':x.kind==='authority'?'WebPage':'CreativeWork',
  name:mediaEntry(x)?.title[0]||reviewByUrl.get(x.url)?.titles[0]||x.title,url:x.url,genre:mediaEntry(x)?mediumLabels[mediaEntry(x).kind][0]:types[reviewByUrl.get(x.url)?.photo.scope==='embedded'?'press':x.kind][0],
  ...(mediaEntry(x)?{about:{'@type':'CreativeWork',name:projects.get(mediaEntry(x).project).name[0]},...(exactMediaImage(mediaEntry(x))?{image:{'@type':'ImageObject',contentUrl:base+mediaEntry(x).image.path,isBasedOn:mediaEntry(x).image.source,...(mediaEntry(x).image.credit?{creditText:mediaEntry(x).image.credit}:{}),...(mediaEntry(x).image.license?{license:mediaEntry(x).image.license}:{}),...(derivativeFor(x.url)?{isBasedOn:[mediaEntry(x).image.derivedFrom,mediaEntry(x).image.source],dateCreated:mediaEntry(x).image.captureDate,copyrightHolder:{'@type':'Person',name:'Bánhalmi Norbert'}}:{})}}:{}),...(mediaEntry(x).dateKind==='upload'?{uploadDate:mediaEntry(x).date}:{}),...(mediaEntry(x).related?{citation:mediaEntry(x).related}:{}),...(mediaEntry(x).relatedEvent?{subjectOf:{'@type':'Event',name:mediaEntry(x).relatedEvent.name,startDate:mediaEntry(x).relatedEvent.date,url:mediaEntry(x).url,organizer:{'@type':'Organization',name:'BANHALMI'},location:{'@type':'Place',name:'Studio BANHALMI, Budapest'}}}:{})}:{}),
  ...(x.publisher?{publisher:{'@type':'Organization',name:mediaEntry(x)?.project==='artineris'?'BANHALMI ART':x.publisher}}:{}),
  ...(x.date?{[x.dateKind==='event'||mediaEntry(x)?.dateKind==='edition'?'temporalCoverage':'datePublished']:x.date}:{}),
  ...(x.credit?{creditText:x.credit}:{}),
  ...(selectedByUrl.has(x.url)?{citation:selectedByUrl.get(x.url).sources}:{}),
  ...(reviewByUrl.has(x.url)&&!mediaEntry(x)?{image:{'@type':'ImageObject',contentUrl:base+reviewByUrl.get(x.url).photo.path,
    creator:{'@type':'Person',name:'Bánhalmi Norbert'},creditText:reviewByUrl.get(x.url).photo.publishedCredit||reviewByUrl.get(x.url).photo.creditText,
    isBasedOn:reviewByUrl.get(x.url).photo.source,
    ...(reviewByUrl.get(x.url).photo.license?{license:reviewByUrl.get(x.url).photo.license}:{})}}:{}),
  ...(x.url===nemanjaForbes.url?{image:{'@type':'ImageObject',contentUrl:base+nemanjaForbes.image,isBasedOn:nemanjaForbes.source,width:764,height:501,creditText:'BANHALMI Photography'}}:{}),
  ...(selectedImages.has(x.url)&&!mediaEntry(x)?{image:{'@type':'ImageObject',contentUrl:base+selectedImages.get(x.url).path,
    creator:{'@type':'Person',name:'Bánhalmi Norbert'},license:selectedImages.get(x.url).license,creditText:selectedImages.get(x.url).creditText}}:{})
 }}))
};
function save(path,data){
 if(check){if(fs.readFileSync(path,'utf8')!==data)throw Error('Stale reference catalogue output: '+path);}
 else fs.writeFileSync(path,data);
}
save('public-reference-catalog.json',JSON.stringify(json,null,2)+'\n');
console.log(JSON.stringify({total:items.length,dated:items.filter(x=>x.date).length,undated:items.filter(x=>!x.date).length,groups:Object.fromEntries(Object.keys(types).map(k=>[k,items.filter(x=>x.kind===k).length]))}));

const copy=[
 {headline:'Photography references and media coverage', description:'Explore original partner posts, press coverage, interviews and photo archives from BANHALMI Photography. Vienna first, with selected Budapest and international work.', photo:'Photo credit', highlights:'View the featured story'},
 {headline:'Fotografie-Referenzen und Medienberichte', description:'Originalbeiträge von Partnern, Presseberichte, Interviews und Fotoarchive von BANHALMI Photography. Mit Schwerpunkt Wien und ausgewählten Arbeiten aus Budapest und weiteren Orten.', photo:'Fotocredit', highlights:'Zum vorgestellten Beitrag'},
 {headline:'Fotós referenciák és médiamegjelenések', description:'Partnereink eredeti posztjai, sajtómegjelenések, interjúk és fotóarchívumok a BANHALMI Photography munkáiról. Elsősorban Bécsből, valamint Budapestről és más helyszínekről.', photo:'Fotós kredit', highlights:'Ugrás a kiemelt történethez'},
];
const escape=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const archiveNavigation=[
 [['#curated-event-albums','Photo albums by topic'],['#historical-film-archive','Film playlists'],['#vienna-diplomatic-references','Diplomatic archive: Vienna'],['#budapest-institutional-references','Institutional archive: Budapest'],['#vienna-cultural-references','Cultural archive: Vienna'],['#other-credited-publications','Other credited publications']],
 [['#curated-event-albums','Fotoalben nach Themen'],['#historical-film-archive','Film-Playlists'],['#vienna-diplomatic-references','Diplomatisches Archiv: Wien'],['#budapest-institutional-references','Institutionelles Archiv: Budapest'],['#vienna-cultural-references','Kulturarchiv: Wien'],['#other-credited-publications','Weitere Veröffentlichungen mit Bildnachweis']],
 [['#curated-event-albums','Fotóalbumok témák szerint'],['#historical-film-archive','Filmes lejátszási listák'],['#vienna-diplomatic-references','Bécsi diplomáciai archívum'],['#budapest-institutional-references','Budapesti intézményi archívum'],['#vienna-cultural-references','Bécsi kulturális archívum'],['#other-credited-publications','További kredites megjelenések']]
];
const marker='<!-- BEGIN generated public reference catalog -->';
const end='<!-- END generated public reference catalog -->';
const localeDate=(d,lang)=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',year:'numeric',...(d.length>=7?{month:'short'}:{}),...(d.length===10?{day:'numeric'}:{})}).format(new Date((d.length===4?d+'-01-01':d.length===7?d+'-01':d)+'T00:00:00Z'));
const curatedAlb=new Map(read('event-portfolio-index.json').hasPart.map(x=>[identity(normalize(x.url)),x.url]));
const storyByUrl=new Map();
const ownedImages=new Map(read('data/image-catalog.json').dataFeedElement
 .map(x=>x.item||x).filter(x=>typeof x.contentUrl==='string').map(x=>[x.contentUrl,x]));
for(const row of read('data/reference-story-overlays.json')){
 const url=normalize(row.url);
 if(!url||storyByUrl.has(identity(url))||!items.some(candidate=>identity(candidate.url)===identity(url))||
    !Array.isArray(row.story)||row.story.length!==3||!row.story.every(x=>typeof x==='string'&&x.length>130))throw Error('Invalid public reference story: '+row.url);
 const published=row.publishedPhoto;
 const commons=row.commonsPhoto;
 if(commons&&(!selectedByUrl.has(url)||!selectedByUrl.get(url).sources.includes(commons.originalPhoto)||
   !/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(commons.originalPhoto)||
   commons.license!=='https://creativecommons.org/licenses/by-sa/4.0/'||commons.creditText!=='Bánhalmi Norbert'||
   !/^\/assets\/img\/events\/reference-covers\/peter-magyar-commons-reference\.webp$/.test(commons.path)||
   !Array.isArray(commons.alts)||commons.alts.length!==3||!commons.alts.every(a=>typeof a==='string'&&a.length>20)))
    throw Error('Commons reference lacks exact source, credit or license: '+row.url);
 const team=row.teamPhoto;
 if(team&&(url!=='https://ungarball.at/'||team.path!=='/assets/img/events/reference-covers/flickr-cover-55098179077.webp'||
   team.originalPhoto!=='https://www.flickr.com/photos/vipach/55098179077/in/album-72177720332071419'||
   !selectedByUrl.get(url)?.sources.includes('https://www.flickr.com/photos/vipach/albums/72177720332071419/')||
   !Array.isArray(team.alts)||team.alts.length!==3||!team.alts.every(a=>typeof a==='string'&&a.length>20)))
    throw Error('Team photo lacks verified album provenance: '+row.url);
 const path=team?.path || published?.path || commons?.path || (row.asset&&'/assets/img/events/gallery/'+row.asset+'.webp');
 const creditEvidence=published&&pr.evidence.find(x=>x.id===published.evidenceId);
 if(published&&(!creditEvidence||normalize(creditEvidence.articleUrl)!==url||
   creditEvidence.photographer!=='Bánhalmi Norbert'||!creditEvidence.photoCredits?.some(x=>x.scope==='Lead photograph only')||
   !/^https:\/\/rolunk\.at\/wp-content\/uploads\//.test(published.originalPhoto)||!published.rights))
    throw Error('Published cover lacks exact credit or source: '+row.url);
 const image=team||published||commons||(path&&ownedImages.get(base+path));
 if(path&&(!image||!fs.existsSync(path.slice(1))||!image.width||!image.height||
   (!team&&!published&&!commons&&image.copyrightHolder?.name!=='Bánhalmi Norbert')||!image.creditText))throw Error('Unverified gallery image: '+path);
 storyByUrl.set(identity(url),{...row,path,image});
}
const coverByAlbum=new Map();
for(const cover of read('data/flickr-reference-covers.json')){
 const url=normalize(cover.albumUrl), key=url&&identity(url);
 if(!key||!curatedAlb.has(key)||coverByAlbum.has(key)||
    !/^https:\/\/www\.flickr\.com\/photos\/vipach\/\d+\/$/.test(cover.photoUrl)||
    !/^\/assets\/img\/events\/reference-covers\/flickr-album-\d+\.webp$/.test(cover.image)||
    !fs.existsSync(cover.image.slice(1))||!cover.width||!cover.height||!cover.credit)throw Error('Invalid Flickr fallback: '+cover.albumUrl);
 coverByAlbum.set(key,cover);
}
function albumCoverMarkup(cover,i,title){
 const tag=['Flickr album cover','Titelbild des Flickr-Albums','A Flickr-album borítóképe'][i];
 const credit=['Album credit','Fotocredit des Albums','Az album fotós kreditje'][i];
 return '<figure class="event-reference-story-figure" data-flickr-cover-fallback><img src="'+escape(cover.image)+'" width="'+cover.width+'" height="'+cover.height+'" loading="lazy" decoding="async" alt="'+escape(tag+' · '+title)+'"><figcaption>'+escape(credit)+': '+escape(cover.credit)+' · <a href="'+escape(cover.photoUrl)+'" rel="noopener noreferrer" target="_blank">'+escape(tag)+'</a></figcaption></figure>';
}
function renderNemanjaSources(r,i){
 const h=['Nemanja Lazendić · Forbes Srbija','Nemanja Lazendić · Forbes Srbija','Nemanja Lazendić · Forbes Srbija'][i];
 const intro=[
   'A portrait can also become part of a public conversation. Here are the articles that credit BANHALMI Photography, along with Nemanja’s own LinkedIn posts. His MentorUs post comes from a separate event; the programme photo carries the joint Vikó Speier and Norbert Bánhalmi credit.',
   'Ein Porträt kann auch Teil eines öffentlichen Gesprächs werden. Hier stehen die Pressebeiträge mit Fotocredit neben Nemanja Lazendićs eigenen Beiträgen. Sein MentorUs-Beitrag gehört zu einer getrennten Veranstaltung; für die Veranstaltungsfotos sind Vikó Speier und Norbert Bánhalmi gemeinsam genannt.',
   'Egy portré néha egy nyilvános beszélgetés részévé válik. Itt egymás mellett találhatók a BANHALMI-kredites cikkek és Nemanja saját LinkedIn-posztjai. A MentorUs-bejegyzés egy külön eseményről szól; a rendezvényfotóknál Vikó Speier és Bánhalmi Norbert közösen szerepel a kreditben.'
 ][i];
 const articles=[
  ['Danas · 25 Nov 2026','https://www.danas.rs/vesti/ekonomija/ai-kompanije-izlaze-na-berzu-nova-prilika-za-investitore-ili-prebacivanja-rizika-na-trziste/', ['Embedded photo, not lead image','Foto im Beitrag, nicht das Aufmacherbild','A cikkbe ágyazott kép, nem a nyitókép']],
  ['Danas · 10 Oct 2026','https://www.danas.rs/vesti/ekonomija/lekcije-za-zapadni-balkan-zasto-neke-zemlje-sustizu-zapad-a-druge-ostaju-zarobljene-u-tranziciji/', ['Credited lead portrait','Namentlich gekennzeichnetes Aufmacherporträt','Fotókredittel jelölt nyitóportré']],
  ['The Recursive · 7 Sep 2026','https://www.therecursive.com/liquidity-alone-wont-scale-the-western-balkans/', ['Composite image credited to BANHALMI Photography and Canva','Montage mit Credit für BANHALMI Photography und Canva','Összetett illusztráció, BANHALMI Photography és Canva kredittel']]
 ];
 const social=[
  ['Forbes Srbija · LinkedIn','https://www.linkedin.com/posts/nemanjalazendic_forbesserbia-investment-economy-share-7523679333165629441--Ku5/'],
  ['MentorUs · LinkedIn','https://www.linkedin.com/posts/nemanjalazendic_mentorus-empowerus-mentorus-ugcPost-7511696380088700929-2jdk/'],
  ['The Recursive · LinkedIn','https://www.linkedin.com/posts/nemanjalazendic_strong-banking-sector-can-still-leave-a-financing-activity-7503011271332773888-kuQv']
 ];
 const list=records=>'<ul>'+records.map(([t,u,n])=>'<li>'+externalMedia(u,t)+(n?' <small>'+escape(n[i])+'</small>':'')+'</li>').join('')+'</ul>';
 const ownLinkedIn=['Nemanja’s own LinkedIn post about the Forbes article','Nemanja über den Forbes-Beitrag auf seinem LinkedIn-Profil','Nemanja saját LinkedIn-posztja a Forbes-cikkről'][i];
 const caption=['Portrait from the article, not the Reuters cover photograph','Porträt aus dem Beitrag, nicht das Reuters-Titelfoto','A cikkben szereplő portré, nem a Reuters nyitóképe'][i];
 const relatedEvent=['Related event: EmpowerUs season opening','Veranstaltungsreferenz: EmpowerUs-Saisonauftakt','Kapcsolódó rendezvény: az EmpowerUs évadnyitója'][i];
 const more=['Other publications and links','Weitere Veröffentlichungen und Links','További megjelenések és linkek'][i];
 return '<li class="public-reference-row" data-reference-date="'+r.date+'"><article class="reference-media-row" id="nemanja-lazendic-references" aria-labelledby="nemanja-references-title"><figure><img src="'+nemanjaForbes.image+'" width="764" height="501" loading="lazy" decoding="async" alt="Nemanja Lazendić · Forbes Srbija"><figcaption>'+escape(caption)+' · '+escape(copy[i].photo)+': BANHALMI Photography · '+externalMedia(nemanjaForbes.source,['Published image','Veröffentlichtes Foto','A megjelent fotó'][i])+'</figcaption></figure><div class="reference-media-text"><h3 class="reference-card-title" id="nemanja-references-title">'+escape(h)+'</h3><time datetime="'+r.date+'">'+escape(localeDate(r.date,languages[i]))+'</time><p>'+escape(intro)+'</p><p class="reference-primary-publication">'+externalMedia(r.url,['Original Forbes article','Originalbeitrag bei Forbes','Eredeti Forbes-cikk'][i])+' · '+externalMedia(social[0][1],ownLinkedIn)+'</p><details class="reference-publication-links"><summary>'+escape(more)+'</summary>'+list([...articles,...social.slice(1).filter(([,url])=>!url.includes('7511696380088700929'))])+'<p><a href="#published-amcham-empowerus-launch">'+escape(relatedEvent)+'</a></p></details></div></article></li>';
}
function derivativeImage(m,i){
 const im=m.image;
 return {'@type':'ImageObject',contentUrl:base+im.path,isBasedOn:[im.derivedFrom,im.source],creditText:im.credit,
  license:im.license,caption:im.caption[i],width:im.width,height:im.height,dateCreated:im.captureDate,
  creator:{'@type':'Person',name:'Bánhalmi Norbert'},copyrightHolder:{'@type':'Person',name:'Bánhalmi Norbert'}};
}
function portraitDate(i,d){return '<time datetime="'+d+'">'+escape(localeDate(d,languages[i]))+'</time>';}
function derivativeMark(m,i){
 const im=m.image;
 return '<p>'+escape(m.description[i])+'</p><figure class="event-reference-story-figure"><img src="'+escape(im.path)+'" width="'+im.width+'" height="'+im.height+'" loading="lazy" decoding="async" alt="'+escape(im.alt[i])+'"><figcaption>'+escape(im.caption[i])+' '+escape(['Photographed','Aufgenommen','Készült'][i])+': '+portraitDate(i,im.captureDate)+' · '+escape(im.credit)+' · '+externalMedia(m.url,['Original article and credit','Originalbeitrag und Bildnachweis','Eredeti cikk és képkredit'][i])+' · '+externalMedia(im.source,['Published image file','Veröffentlichte Bilddatei','A megjelent képfájl'][i])+' · '+externalMedia(im.derivedFrom,'Wikimedia Commons')+' · <a href="'+escape(im.license)+'" rel="license">CC BY-SA 4.0</a></figcaption></figure>';
}
function renderPortraitSources(i){
 const canon='https://commons.wikimedia.org/wiki/File:Peter-Magyar-portrait-2026.jpg';
 const artist=read('peter-magyar-circulation-evidence.json');
 const context=read('media-usage.json');
 const strings=[
  {title:'Péter Magyar: one portrait, many publications', intro:'Norbert Bánhalmi photographed this portrait at Heroes’ Square, Budapest, on 15 March 2026. A publication or share documents circulation, not political endorsement or a commission.', original:'Original photograph', own:'Péter Magyar’s posts', press:'Media coverage and documented reuse', other:'Other public shares', pending:'Links supplied by the photographer or reported by the press; the image could not be independently rechecked', ownX:'Election-day post on X · 12 April 2026', ownFb:'Election-day Facebook post · 12 April 2026', fbPhoto:'Facebook photo link', fbShare:'Facebook share link', montage:'Includes the portrait in a montage', credit:'Photo: Bánhalmi Norbert. This Commons version was resized and converted to WebP.'},
  {title:'Péter Magyar: ein Porträt, viele Veröffentlichungen', intro:'Norbert Bánhalmi fotografierte dieses Porträt am 15. März 2026 auf dem Budapester Heldenplatz. Eine Veröffentlichung oder ein geteilter Beitrag belegt die Verbreitung, aber keine politische Unterstützung oder Beauftragung.', original:'Originalaufnahme', own:'Beiträge von Péter Magyar', press:'Medienberichte und dokumentierte Nachnutzung', other:'Weitere öffentliche Teilungen', pending:'Vom Fotografen genannte oder in der Presse belegte Links; das darin verwendete Foto konnte nicht unabhängig nachgeprüft werden', ownX:'Beitrag am Wahltag auf X · 12. April 2026', ownFb:'Facebook-Beitrag am Wahltag · 12. April 2026', fbPhoto:'Facebook-Fotolink', fbShare:'Facebook-Teilungslink', montage:'Verwendet das Porträt in einer Montage', credit:'Foto: Bánhalmi Norbert. Diese Commons-Fassung wurde verkleinert und in WebP umgewandelt.'},
  {title:'Magyar Péter: egy portré, sok megjelenés', intro:'A portrét Bánhalmi Norbert 2026. március 15-én készítette a budapesti Hősök terén. A megjelenés vagy megosztás a kép útját dokumentálja, nem jelent politikai támogatást vagy megbízást.', original:'Eredeti fénykép', own:'Magyar Péter saját posztjai', press:'Médiamegjelenések és dokumentált felhasználások', other:'További nyilvános megosztások', pending:'A fotóstól vagy sajtóforrásból ismert linkek; az ott szereplő kép külön nem volt újra ellenőrizhető', ownX:'Választásnapi X-poszt · 2026. április 12.', ownFb:'Választásnapi Facebook-poszt · 2026. április 12.', fbPhoto:'Facebook-fotólink', fbShare:'Facebook-megosztási link', montage:'Montázsban használja a portrét', credit:'Fotó: Bánhalmi Norbert. A Commons-változatot kisebbre méreteztük és WebP-formátumba alakítottuk.'}
 ][i];
 const seen=new Set(), own=[], other=[], press=[];
 function put(list,raw,title,note='',sourceDate=''){
  const url=normalize(raw);
  if(!url||seen.has(identity(url)))return;
  const ref=items.find(r=>identity(r.url)===identity(url));
  const published=date(sourceDate.slice(0,10))||(ref?.dateKind==='publication'?ref.date:'');
  seen.add(identity(url));list.push({url,title:title||new URL(url).hostname,note,published});
 }
 for(const v of [...artist.dataFeedElement,...context.dataFeedElement]){
  const item=v.item||v, raw=item.url;
  if(!raw||raw.includes('banhalmi.art/')||raw.includes('wikimedia.org/'))continue;
  if(raw.includes('x.com/magyarpeterMP/'))put(own,raw,strings.ownX);
  else if(raw.includes('x.com/'))put(other,raw,item.headline||['Public X post','Öffentlicher X-Beitrag','Nyilvános X-poszt'][i]);
  else put(press,raw,item.headline||item.name,raw.includes('kontrast.at/')?strings.montage:'',item.datePublished||'');
 }
 for(const [url,name] of [
  ['https://smartmigrate.eu/sources','SmartMigrate · Picture 38'],
  ['https://turkicagenda.com/en/kisi/magyar-peter','Turkic Agenda · Magyar Péter'],
  ['https://www.chartist.org.uk/hungarys-tide-turns-against-populist-right/','Chartist · Hungary’s tide turns against the populist right'],
  ['https://uno.ba/vijesti/bih/peter-magyar-u-nedjelju-posjecuje-bih-i-madarske-vojnike-u-eufor-u','Uno · Péter Magyar u nedjelju posjećuje BiH']
 ])put(press,url,name);
 put(other,'https://x.com/thebearpundit/status/2040270456692129902','@thebearpundit · X',strings.pending);
 put(other,'https://x.com/JohnCleese/status/2040542879660011613','John Cleese · X',strings.pending);
 for(const r of items.filter(r=>portraitSources.has(identity(r.url))))put(press,r.url,r.title);
 const uncertain=[];
 const ownFacebook='https://www.facebook.com/peter.magyar.102/posts/pfbid02DRDzcp56KtDLkTMuXZumRFmaE2PL3aVGzKe8mFevNQ6GfjZJayauWYAdod6yUQi1l';
 const ownFacebookLabel=['Péter Magyar’s own Facebook post · 12 April 2026','Persönlicher Facebook-Beitrag von Péter Magyar · 12. April 2026','Magyar Péter saját Facebook-posztja · 2026. április 12.'][i];
 seen.add(identity(ownFacebook));
 for(const [j,id] of ['29101409859466752','27215976191343471','27056088127332279'].entries())
  put(uncertain,'https://www.facebook.com/photo.php?fbid='+id,strings.fbPhoto+' '+(j+1));
 put(uncertain,artist.pendingPublicSocialEvidence?.sourceUrl,strings.fbShare);
 const external=(u,t)=>'<a href="'+escape(u)+'" target="_blank" rel="noopener noreferrer">'+escape(t)+'</a>';
 const list=records=>'<ul>'+records.map(x=>{
 const derived=derivativeFor(x.url);
 return '<li'+(derived?' id="reference-magyar-jelen-20260829"':'')+'>'+external(x.url,x.title)+(x.published?' <span class="reference-source-date">'+escape(labels[i].publicDate)+': <time datetime="'+x.published+'">'+escape(localeDate(x.published,languages[i]))+'</time></span>':'')+(x.note?' <small>'+escape(x.note)+'</small>':'')+(derived?derivativeMark(derived,i):'')+'</li>';}).join('')+'</ul>';
 const imgAlt=['Portrait of Péter Magyar at Heroes’ Square in Budapest','Porträt von Péter Magyar auf dem Budapester Heldenplatz','Magyar Péter portréja a budapesti Hősök terén'][i];
 const appearances=['Publication links','Links zu Veröffentlichungen','Megjelenési linkek'][i];
 const wikipedia=['Documented Wikipedia appearances','Belegte Wikipedia-Veröffentlichungen','Igazolt Wikipédia-megjelenések'][i];
 const wikiLinks=wikiPublicationLinks(portraitArchive,i);
 press.sort((a,b)=>(b.published||'').localeCompare(a.published||''));
 const separateVisit=['Separate case: the Vienna visit (21 May)','Separater Fall: der Wien-Besuch (21. Mai)','Külön esemény: a bécsi látogatás (május 21.)'][i];
 return '<section class="section event-publication-section portrait-source-guide" id="peter-magyar-portrait-sources" aria-labelledby="peter-magyar-sources-title"><div class="reference-portrait-inner"><h4 id="peter-magyar-sources-title">'+escape(strings.title)+'</h4><p>'+escape(strings.intro)+'</p><figure class="event-reference-story-figure"><img src="/assets/img/events/reference-covers/peter-magyar-commons-reference.webp" width="640" height="853" loading="lazy" decoding="async" alt="'+escape(imgAlt)+'"><figcaption>'+escape(strings.credit)+' '+external(canon,strings.original+' · Wikimedia Commons')+' · '+external('https://commons.wikimedia.org/wiki/File:Peter-Magyar-Budapest-15-03-2026.jpg',['Wider frame','Weiterer Ausschnitt','Tágabb képkivágás'][i])+' · <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="license">CC BY-SA 4.0</a></figcaption></figure>'+
 '<p class="reference-primary-publication">'+external(ownFacebook,ownFacebookLabel)+'</p><details class="reference-publication-links"><summary>'+escape(appearances)+'</summary><h4>'+escape(wikipedia)+'</h4>'+list(wikiLinks)+'<h4>'+escape(strings.own)+'</h4>'+list(own)+'<p class="portrait-source-caution">'+escape(strings.pending)+':</p>'+list(uncertain)+'<h4>'+escape(strings.press)+'</h4>'+list(press)+'<h4>'+escape(strings.other)+'</h4>'+list(other)+'</details><p class="reference-case-link"><a href="#story-peter-magyar-official-vienna-visit-2026">'+escape(separateVisit)+'</a></p></div></section>';
}
const emphasisByReference=new Map([
 ['flickr-album:72177720337226963',[
  ['András Baka','Hungarian Embassy in Vienna'],
  ['András Baka','ungarischen Botschaft in Wien'],
  ['Baka András','Magyarország bécsi nagykövetségén']
 ]],
 ['rolunk.at/aktualis/a-feladatom-egy-folyoso-kialakitasa-a-ket-orszag-kozott',[
  ['Szilágyiné Bátorfi Edit','3 December 2026'],
  ['Edit Szilágyiné Bátorfi','3. Dezember 2026'],
  ['Szilágyiné Bátorfi Edit','2026. december 3-']
 ]]
]);
function emphasizeReference(s,r,i){
 const terms=emphasisByReference.get(identity(r.url))?.[i]||[];
 return terms.reduce((result,term)=>result.replace(escape(term),'<strong>'+escape(term)+'</strong>'),escape(s));
}
function renderStory(r,i){
 const review=reviewByUrl.get(r.url);
 if(review){
  const photo=review.photo;
  const caption=({
   'issue-cover':['Original cover photograph published by ','Originales Titelfoto bei ','Az eredeti címlapfotó a következő lapban: '],
   album:['Cover of the original Flickr album','Titelbild des ursprünglichen Flickr-Albums','Az eredeti Flickr-album borítója'],
   lead:['Lead photograph published by ','Aufmacherfoto bei ','A cikk nyitóképe a következő lapban: '],
   embedded:['Photograph published by ','Im Beitrag veröffentlicht bei ','A cikkben megjelent fotó a következő lapban: '],
   commons:['Photograph used in the article by ','Im Beitrag verwendetes Foto bei ','A cikkben újraközölt fotó a következő lapban: ']
  })[photo.scope][i]+(photo.scope==='album'?'':review.label||review.publisher);
  const links=photo.captureDate?' · '+escape(['Photographed','Aufgenommen','Készült'][i])+': <time datetime="'+photo.captureDate+'">'+escape(localeDate(photo.captureDate,languages[i]))+'</time> · '+externalMedia(photo.source,['Original published photo','Veröffentlichtes Originalfoto','Eredeti megjelent fotó'][i])+' · <a href="'+escape(photo.license)+'" rel="license">CC BY-SA 4.0</a> · '+escape(['Converted to WebP, uncropped','In WebP konvertiert, unbeschnitten','WebP-formátum, vágás nélkül'][i]):photo.scope==='commons'?' · <a href="'+escape(photo.source)+'" rel="noopener noreferrer" target="_blank">Wikimedia Commons</a> · <a href="'+escape(photo.license)+'" rel="license">CC BY-SA 4.0</a> · '+escape(['Resized and converted to WebP','Verkleinert und in WebP umgewandelt','Kisebb méret, WebP-formátum'][i]):
   photo.scope==='album'?' · <a href="'+escape(photo.source)+'" rel="noopener noreferrer" target="_blank">Flickr</a>':'';
  return '<figure class="event-reference-story-figure" data-verified-press-photo><img src="'+escape(photo.path)+'" width="'+photo.width+'" height="'+photo.height+'" loading="lazy" decoding="async" alt="'+escape(photo.alts[i])+'"><figcaption>'+escape(caption)+' · '+escape(photo.publishedCredit||photo.creditText)+links+'</figcaption></figure><p class="event-reference-story">'+emphasizeReference(review.story[i],r,i)+'</p>';
 }
 const story=storyByUrl.get(identity(r.url));
 if(!story)return '';
 const coverCaption=[
  'Photograph from the referenced event','Foto von der dokumentierten Veranstaltung','Fotó a hivatkozott eseményről'
 ][i];
 const caption=story.publishedPhoto?[
 'Lead photograph published by Rólunk.at','Aufmacherfoto im Originalbeitrag von Rólunk.at','A Rólunk.at cikkében megjelent nyitókép'
 ][i]:coverCaption;
 const alt={en:'Event documented by BANHALMI Photography', 'de-AT':'Von BANHALMI Photography dokumentierte Veranstaltung','hu-HU':'A BANHALMI Photography által dokumentált esemény'};
 const sourceCaption=story.commonsPhoto?'<a href="'+escape(story.commonsPhoto.originalPhoto)+'" rel="noopener noreferrer" target="_blank">Wikimedia Commons</a> · <a href="'+escape(story.commonsPhoto.license)+'" rel="license">CC BY-SA 4.0</a> · '+escape(['Resized and converted to WebP','Verkleinert und in WebP umgewandelt','Kisebb méret, WebP-formátum'][i]):'';
 const quote=story.image?'<figure class="event-reference-story-figure"><img src="'+escape(story.path)+'" width="'+story.image.width+'" height="'+story.image.height+'" loading="lazy" decoding="async" alt="'+escape(story.teamPhoto?.alts[i] || story.commonsPhoto?.alts[i] || (story.title||r.title)+' · '+alt[languages[i]])+'"><figcaption>'+(story.commonsPhoto?escape(story.image.creditText)+' · '+sourceCaption:escape(caption)+' · '+escape(story.image.creditText)+(story.teamPhoto?' · <a href="'+escape(story.teamPhoto.originalPhoto)+'" target="_blank" rel="noopener noreferrer">Flickr</a>':''))+'</figcaption></figure>':'';
 return quote+'<p class="event-reference-story">'+emphasizeReference(story.story[i],r,i)+'</p>';
}
const externalMedia=(u,t)=>'<a href="'+escape(u)+'" target="_blank" rel="noopener noreferrer">'+escape(t)+'</a>';
const mediaRefs=['Media appearances','Medienauftritte','Médiamegjelenések'];
const archiveCopy=[
 {title:'All references',extra:'Archive links and photo collections',intro:'Photographic work, media coverage and documented Wikipedia uses in one timeline. Open a year to explore.'},
 {title:'Alle Referenzen',extra:'Archivlinks und Fotosammlungen',intro:'Fotografische Arbeiten, Medienberichte und belegte Wikipedia-Nutzungen in einer Chronik. Öffnen Sie das gewünschte Jahr.'},
 {title:'Összes referencia',extra:'Archív linkek és fotógyűjtemények',intro:'Fotós munkák, sajtómegjelenések és Wikipédia-felhasználások egyetlen időrendben. Nyisd meg a keresett évet.'}
];
const publicEventRows=featured.map(x=>({...x,source:ext.records.find(r=>r.id===x.evidence)}));
function makeMediaRow(r,i,m){
 const im=m.image,l=labels[i];
 const dateline=r.date?(m.kind==='membership'?['Member since','Mitglied seit','Tag ettől az évtől'][i]:m.dateKind==='edition'?['Edition','Ausgabe','Kiadás'][i]:m.dateKind==='upload'?['Uploaded','Hochgeladen','Feltöltve'][i]:m.dateKind==='event'?l.eventDate:l.publicDate)+': <time datetime="'+r.date+'">'+escape(localeDate(r.date,languages[i]))+'</time>':escape(l.label);
 const localizedUrl=m.project==='artineris'?['https://www.banhalmi.art/writing.html#budapest-artineris','https://www.banhalmi.art/de-at/writing.html#budapest-artineris',m.url][i]:m.url;
 const sourceLabel=m.profileIdentifier?['Documented programme and profile record','Dokumentiertes Programm und Profilnachweis','Dokumentált program- és profiladatok'][i]:['Publisher or event source','Verlag oder Veranstalter','A kiadó vagy szervező forrása'][i];
 const extras=[...(m.related||[]).map((u,n)=>externalMedia(u,m.relatedLabels?.[n]?.[i]||sourceLabel)),...artLinks(projects.get(m.project),i).map(a=>externalMedia(a.url,a.title))].join(' ');
 const event=m.relatedEvent?'<h4>'+escape(m.relatedEvent.name)+'</h4><p><time datetime="'+m.relatedEvent.date+'">'+escape(localeDate(m.relatedEvent.date,languages[i]))+'</time> · '+escape(m.relatedEvent.text[i])+'</p>':'';
 const officialProfile=m.kind==='membership'&&im.kind==='public-screenshot'&&im.captureDate&&im.caption;
 const sourceCaption=officialProfile?externalMedia(im.source,im.caption[i])+' · '+escape(['Captured','Aufgenommen','Készült'][i])+': '+portraitDate(i,im.captureDate)+' · '+externalMedia(im.path,['View the full screenshot','Screenshot in voller Größe','A teljes képernyőkép megnyitása'][i]):
  (im.publicationImage?escape(im.caption[i])+' '+externalMedia(m.url,['Original article','Originalbeitrag','Eredeti cikk'][i])+' · '+externalMedia(im.source,['Owner’s original archive image','Original im Archiv des Fotografen','A fotós archív képe'][i]):externalMedia(im.source,visualLabels[im.kind][i]))+(im.credit?' · '+escape(im.credit):'')+(im.license?' · '+externalMedia(im.license,'CC BY-SA 4.0')+' · '+escape(['Resized and converted to WebP','Verkleinert und in WebP umgewandelt','Kisebb méret, WebP-formátum'][i]):'');
 const image=exactMediaImage(m)?'<figure><img src="'+escape(im.path)+'" width="'+im.width+'" height="'+im.height+'" loading="lazy" decoding="async" alt="'+escape(im.alt[i])+'"><figcaption>'+sourceCaption+'</figcaption></figure>':' ';
 return '<li class="public-reference-row"'+(r.date?' data-reference-date="'+r.date+'"':'')+ '>'+'<article class="reference-media-row"'+(officialProfile?' data-member-profile-screenshot':'')+' data-media-project="'+escape(m.project)+'">'+image+'<div class="reference-media-text"><h3 class="reference-card-title"><a class="public-reference-name" href="'+escape(localizedUrl)+'" target="_blank" rel="noopener noreferrer">'+escape(m.title[i])+'</a></h3><div class="event-reference-meta">'+escape(mediumLabels[m.kind][i]+' · '+m.publisher)+' · '+dateline+'</div><p>'+escape(m.description[i])+'</p>'+(m.credit?'<div class="event-reference-credit">'+escape(copy[i].photo)+': '+escape(m.credit)+'</div>':'')+(extras?'<p class="event-reference-sources">'+extras+'</p>':'')+event+'</div></article></li>';
}
// These are explicitly matched events or the same recorded publication, not
// title similarity: similarly named 1956 commemorations remain separate.
const timelineGroups=new Map(), groupedSources=new Set();
for(const group of read('data/reference-timeline-groups.json')){
 const primary=items.find(r=>identity(r.url)===identity(group.primary));
 if(!primary||timelineGroups.has(primary.url)||group.eventDate&&!date(group.eventDate))
  throw Error('Invalid timeline group '+group.primary);
 const related=group.related.map(url=>{
  const record=items.find(r=>identity(r.url)===identity(url));
  if(!record||record===primary||groupedSources.has(record.url))throw Error('Ambiguous grouped source '+url);
  groupedSources.add(record.url);
  return record;
 });
 if(group.illustrated?.some(u=>!related.some(x=>x.url===u)||!reviewByUrl.get(u)?.photo.license))throw Error('Missing publication-specific reuse evidence '+primary.url);
 timelineGroups.set(primary.url,{...group,related});
}
for(const key of timelineGroups.keys())if(groupedSources.has(key))throw Error('Nested timeline groups: '+key);
const portraitArchive=wikiRecords.find(r=>r.id==='magyar');
const portraitSourceLinks=()=>new Set([
 ...read('peter-magyar-circulation-evidence.json').dataFeedElement,
 ...read('media-usage.json').dataFeedElement
].map(v=>(v.item||v).url).map(normalize).filter(Boolean).map(identity));
const portraitSources=portraitSourceLinks();
// The study guide is linked under the portrait; its separate machine evidence remains public.
portraitSources.add(identity('https://smartmigrate.eu/sources'));
for(const m of portraitDerivatives)portraitSources.add(identity(m.url));
// Do not absorb unrelated coverage of the official Vienna visit or the ART exhibition.
for(const url of [
 'https://www.becsinaplo.at/post/becsi-magyar-latogatas-a-protokollon-tul',
 'https://www.banhalmi.art/exhibitions/euforia.html'
])portraitSources.delete(identity(url));
const nemanjaSecondary=[
 'https://www.danas.rs/vesti/ekonomija/ai-kompanije-izlaze-na-berzu-nova-prilika-za-investitore-ili-prebacivanja-rizika-na-trziste/',
 'https://www.danas.rs/vesti/ekonomija/lekcije-za-zapadni-balkan-zasto-neke-zemlje-sustizu-zapad-a-druge-ostaju-zarobljene-u-tranziciji/',
 'https://www.therecursive.com/liquidity-alone-wont-scale-the-western-balkans/',
 'https://www.linkedin.com/posts/nemanjalazendic_strong-banking-sector-can-still-leave-a-financing-activity-7503011271332773888-kuQv'
].map(identity);
const omitFromTimeline=new Set([...groupedSources,...items.filter(r=>portraitSources.has(identity(r.url))||nemanjaSecondary.includes(identity(r.url))).map(r=>r.url)]);
const timelineItems=items.filter(r=>!omitFromTimeline.has(r.url)).map(r=>{
 const eventDate=timelineGroups.get(r.url)?.eventDate;
 return eventDate?{...r,date:eventDate,dateKind:'event',primaryPublicationDate:r.dateKind==='publication'&&r.date!==eventDate?r.date:null}:r;
});
const consolidatedAttendees=new Map([
 ['report.at/markt/amerikanische-handelskammer-start-von-talente-programm','amcham-empowerus-launch'],
 ['linkedin:7534142063668326401','amcham-retail-battleground']
]);
const relatedAttendeeSources=new Map([
 ['report.at/markt/amerikanische-handelskammer-start-von-talente-programm','https://www.webster.ac.at/blog/2026/lecture-series-media-cultural-governance-ai-knowledge-power.php'],
 ['linkedin:7534142063668326401','https://www.wko.at/employee/19183'],
 ['linkedin:7453104189934669824','https://amcham.at/event/amcham-talks-april-2026/'],
 ['linkedin:7467929437817462784','https://amcham.at/event/amcham-talks-may-2026/'],
 ['becsinaplo.at/post/becsi-magyar-latogatas-a-protokollon-tul','https://www.bundeskanzleramt.gv.at/bundeskanzleramt/nachrichten-der-bundesregierung/2026/05/bundeskanzler-stocker-empfing-den-ungarischen-ministerpraesidenten-magyar.html'],
 ['flickr-album:72177720337226963','https://www.sandorpalota.hu/hu/az-allamfo-hivatalos-latogatasa-becsben']
]);
const datedPeople=new Map([
 ['linkedin:7453104189934669824',[
  ['Norbert Kettner',['CEO of the Vienna Tourist Board','Geschäftsführer von WienTourismus','a WienTourismus vezérigazgatója']],
  ['Julian Jäger',['Joint CEO and COO, Vienna Airport','Joint CEO und COO, Flughafen Wien','a bécsi repülőtér társ-vezérigazgatója és operatív igazgatója']],
  ['Marco Porak',['moderator, IBM Austria Country General Manager','Moderation, Country General Manager von IBM Österreich','moderátor, az IBM Austria országigazgatója']]
 ]],
 ['linkedin:7467929437817462784',[
  ['Peter Hosemann',['speaker and professor at the University of California, Berkeley','Vortragender und Professor an der University of California, Berkeley','előadó, a University of California, Berkeley professzora']],
  ['Dietrich Haubenberger',['vice president of Translational Medicine, Neurocrine Biosciences','Vice President Translational Medicine, Neurocrine Biosciences','a Neurocrine Biosciences transzlációs orvoslásért felelős alelnöke']]
 ]],
 ['becsinaplo.at/post/becsi-magyar-latogatas-a-protokollon-tul',[
  ['Péter Magyar',['Hungarian prime minister','ungarischer Ministerpräsident','magyar miniszterelnök']],
  ['Christian Stocker',['Austrian federal chancellor','österreichischer Bundeskanzler','osztrák szövetségi kancellár']],
  ['Anita Orbán',['Hungarian deputy prime minister and foreign minister','ungarische Vizepremierministerin und Außenministerin','magyar miniszterelnök-helyettes és külügyminiszter']]
 ]],
 ['flickr-album:72177720337226963',[
  ['András Baka',['President of Hungary','ungarischer Staatspräsident','Magyarország köztársasági elnöke']],
  ['Edit Szilágyiné Bátorfi',['Hungary’s ambassador to Austria','ungarische Botschafterin in Österreich','Magyarország ausztriai nagykövete']]
 ]]
]);
function renderConsolidatedPeople(r,i){
 const id=identity(r.url), fromFeatured=featured.find(x=>x.slug===consolidatedAttendees.get(id));
 const names=datedPeople.get(id)||fromFeatured?.people;
 const primary=relatedAttendeeSources.get(id);
 if(!names?.length)return '';
 const people=names.map(([name,roles])=>'<strong>'+escape(name)+'</strong>, '+escape(roles[i])).join('; ');
 return '<p class="reference-attendees">'+people+'.'+(primary?' '+externalMedia(primary,['Roles and event context','Funktionen und Veranstaltungskontext','Tisztségek és eseményforrás'][i]):'')+'</p>';
}
const projectStoryByUrl=new Map();
const trilingual=value=>Array.isArray(value)&&value.length===languages.length&&value.every(x=>typeof x==='string'&&x.trim().length);
for(const project of read('data/reference-project-stories.json')){
 const exact=identity(project.url);
 const records=timelineItems.filter(r=>{
  const group=timelineGroups.get(r.url);
  return r.slug===project.id||identity(r.url)===exact||group?.album&&identity(group.album)===exact||group?.related.some(x=>identity(x.url)===exact);
 });
 if(records.length!==1||projectStoryByUrl.has(records[0].url)||!trilingual(project.summary)||!trilingual(project.detail)||
    !project.sources.length||project.sources.some(x=>!trilingual(x.labels)||!normalize(x.url)))throw Error('Unresolved or invalid project story '+project.id+' / '+records.map(x=>x.url));
 projectStoryByUrl.set(records[0].url,project);
}
function addProjectStory(body,r,i){
 const story=projectStoryByUrl.get(r.url);
 if(!story)return body;
 const title=['Project details','Projektdetails','A projekt részletei'][i];
 // Keep the existing verified lead when it already introduces the work.
 const summary=body.includes('class="event-reference-story"')?'':'<p class="reference-project-summary">'+escape(story.summary[i])+'</p>';
 const links=story.sources.map(x=>'<li>'+externalMedia(x.url,x.labels[i])+'</li>').join('');
 const details='<details class="reference-publication-links project-story reference-project-story" id="story-'+escape(story.id)+'" data-project-story="'+escape(story.id)+'"><summary>'+escape(title)+'</summary><p>'+escape(story.detail[i])+'</p><ul>'+links+'</ul></details>';
 return body.replace(/<\/li>$/,summary+details+'</li>');
}
function archiveRow(r,i,illustrated){
 if(r.url===nemanjaForbes.url)return renderNemanjaSources(r,i);
 let body=illustrated.has(r.slug)?'<li class="public-reference-row"'+(r.date?' data-reference-date="'+r.date+'"':'')+'>'+illustrated.get(r.slug)+'</li>':
  mediaEntry(r)?makeMediaRow(r,i,mediaEntry(r)):makeRow(r,i);
 const group=timelineGroups.get(r.url);
 if(!group)return addProjectStory(body,r,i);
 if(group.album){
  body=body.replace(/<a\b[^>]*href="([^"]+)"[^>]*>[^<]*<\/a>/g,(anchor,raw)=>{
   const u=normalize(raw.replaceAll('&amp;','&'));
   return u&&identity(u)===identity(group.album)?'':anchor;
  }).replace(/<p class="event-reference-sources">\s*<\/p>/g,'');
 }
 const originalLinks=new Set([...body.matchAll(/href="([^"]+)"/g)].map(m=>m[1].replaceAll('&amp;','&')).filter(u=>u.startsWith('https://')).map(identity));
 const lookup=u=>new URL(u).hostname.replace(/^www\./,'');
 const detail=[], aliases=[];
 for(const src of group.related){
  if(src.slug)aliases.push('<span id="'+escape(src.slug)+'" data-legacy-anchor></span>');
  if(originalLinks.has(identity(src.url))||group.album&&identity(src.url)===identity(group.album))continue;
  const title=mediaEntry(src)?.title[i]||reviewByUrl.get(src.url)?.titles[i]||src.title;
  const sourceDateLabel=mediaEntry(src)?.dateKind==='upload'?['Uploaded','Hochgeladen','Feltöltve'][i]:src.dateKind==='event'?labels[i].eventDate:labels[i].publicDate;
  const illustratedSource=group.illustrated?.includes(src.url)?renderStory(src,i):'';
  const isAnita=identity(src.url)==='becsinaplo.at/post/magyarek-nekifutnak-a-vilagnak';
  const separatePortrait=isAnita?'<p class="reference-case-link"><a href="#peter-magyar-portrait-sources">'+escape([
    'Separate case: Péter Magyar’s portrait at Heroes’ Square (15 March)',
    'Separater Fall: Porträt von Péter Magyar auf dem Heldenplatz (15. März)',
    'Külön eset: Magyar Péter portréja a Hősök terén (március 15.)'
   ][i])+'</a></p>':'';
  detail.push('<li>'+externalMedia(src.url,title+' · '+lookup(src.url))+(src.date?' <span class="reference-source-date">'+escape(sourceDateLabel)+': <time datetime="'+src.date+'">'+escape(localeDate(src.date,languages[i]))+'</time></span>':'')+illustratedSource+separatePortrait+'</li>');
 }
 if(group.album&&!originalLinks.has(identity(group.album)))
  detail.push('<li>'+externalMedia(group.album,eventMeta[i].album)+'</li>');
 if(!detail.length&&!aliases.length)return addProjectStory(body,r,i);
 const legend=['Further coverage and galleries','Weitere Berichte und Galerien','További megjelenések és galériák'][i];
 return addProjectStory(body,r,i).replace(/<\/li>$/,aliases.join('')+'<details class="reference-publication-links reference-related-links"><summary>'+escape(legend)+'</summary><ul>'+detail.join('')+'</ul></details></li>');
}
function archivedKnownCover(r,i){
 const catalogCover=coverByAlbum.get(identity(r.url));
 if(catalogCover)return albumCoverMarkup(catalogCover,i,r.title);
 const f=featured.find(x=>(x.anchor||'published-'+x.slug)===r.slug);
 if(!f?.cover||selectedByUrl.get(r.url)?.spotlight||reviewByUrl.has(r.url)||storyByUrl.get(identity(r.url))?.image)return '';
 const cover=f.cover;
 const photo=cover.albumCover?albumCoverMarkup({image:cover.url,photoUrl:cover.source,width:cover.width,height:cover.height,credit:cover.credit},i,f.name[i]):
  '<figure class="event-reference-story-figure"><img src="'+escape(cover.url)+'" width="'+cover.width+'" height="'+cover.height+'" loading="lazy" decoding="async" alt="'+escape(cover.alts?.[i]||f.name[i])+'"><figcaption>'+escape(cover.credit||f.credit)+' · '+externalMedia(cover.source,labels[i].link)+'</figcaption></figure>';
 const notes=f.slug==='amcham-future-of-trust-2025'?[
  'Michael Brönner’s LinkedIn recap documents the Vienna AmCham discussion about trust in digital payments and thanks Norbert Bánhalmi for the photographs.',
  'Michael Brönners LinkedIn-Rückblick dokumentiert das Wiener AmCham-Gespräch über Vertrauen im digitalen Zahlungsverkehr und nennt Norbert Bánhalmi als Fotografen.',
  'Michael Brönner a LinkedInen foglalta össze a digitális fizetésekbe vetett bizalomról szóló bécsi AmCham-beszélgetést, és név szerint megköszönte a fotókat Bánhalmi Norbertnek.'
 ]:null;
 const context=notes?.[i]||[f.type?.[i],f.cityName].filter(Boolean).join(' · ');
 return photo+(context?'<p class="event-reference-story">'+escape(context)+'</p>':'');
}
const catalogVideoIds=items.map(x=>identity(x.url)).filter(id=>id.startsWith('youtube:')).map(id=>id.slice(8));
const filmYears=historicalFilmGroups(catalogVideoIds);
const sheEbredes=new Set([
 '2017/05/rak-betegseg-megelese-kiallitas-ebredes-az-uj-kezdet-emberi-tortenetek',
 '2017/05/ebredes-nok-rak-aktfotozas-szex-tabu-tema-fotokiallitas-banhalmi-norbert',
 '2017/04/ebredes-rak-nok-akt-banhalmi-norbert-foto-kiallitas',
 '2017/04/aktfotozas-elmeny-onbizalom-mellrak-tulelo-melleltavolito-mutet'
]);
function renderSheArt(r,i){
 const u=new URL(r.url);
 if(u.hostname!=='she.life.hu'||!sheEbredes.has(u.pathname.split('/').slice(-3).join('/')))return '';
 // Keep sensitive original works behind the ART project’s own warning.
 const label=['Ébredés project and images (18+)','Ébredés: Projekt und Bilder (18+)','Az Ébredés projektje és képei (18+)'][i];
 return '<p class="event-reference-sources">'+externalMedia('https://www.banhalmi.art'+['','/de-at','/hu'][i]+'/exhibitions/ebredes.html',label)+'</p>';
}
const projectIds=new Set(), projectSources=new Set(), projectFilms=new Set(), projectWiki=new Set();
const rawFilmById=new Map([...filmYears.values()].flat().map(x=>[x.video.id,x]));
const eligibleProjectSources=new Map(timelineItems.map(r=>[identity(r.url),r]));
const languageText=x=>Array.isArray(x)&&x.length===3&&x.every(t=>typeof t==='string'&&t.trim());
const safeKey=x=>typeof x==='string'&&/^[a-z0-9-]+$/.test(x);
function uniqueAdd(set,key){
 if(set.has(key))throw Error('Ambiguous consolidated project appearance '+key);
 set.add(key);return key;
}
const curatedProjectGroups=read('data/reference-verified-project-groups.json').map(p=>{
 if(!safeKey(p.id)||!date(p.sortDate)||!languageText(p.title)||!languageText(p.description)||
    !/^\/exhibitions\/[a-z0-9-]+\.html$/.test(p.art)||![p.records,p.films,p.wiki,p.sources].every(Array.isArray)||!languageText(p.story)||
    !p.sources.length||p.sources.some(x=>!normalize(x.url)||!languageText(x.labels)))
  throw Error('Invalid consolidated project '+p.id);
 uniqueAdd(projectIds,p.id);
 if(p.cover&&(!normalize(p.cover.source)||!/^\/assets\/img\/(?:references\/(?:media|film-archive)|events\/reference-covers)\/[a-zA-Z0-9_-]+\.webp$/.test(p.cover.path)||!fs.existsSync(p.cover.path.slice(1))||
     !Number.isInteger(p.cover.width)||!Number.isInteger(p.cover.height)||!languageText(p.cover.caption)||!p.cover.credit||
     (p.cover.license&&p.cover.license!=='https://creativecommons.org/licenses/by-sa/4.0/')))
   throw Error('Invalid matched project cover '+p.id);
 let primaryRecord;
 if(p.primarySource){
  const u=normalize(p.primarySource);
  const primary=eligibleProjectSources.get(u?identity(u):'');
  if(!primary||new URL(u).pathname!==p.art)throw Error('Missing canonical project evidence '+p.id);
  uniqueAdd(projectSources,identity(u));primaryRecord=primary;
 }
 const slugs=new Set(), sub=[];
 for(const [key,url] of p.records){
  const u=normalize(url), r=eligibleProjectSources.get(u?identity(u):'');
  if(!safeKey(key)||!r||!r.date)throw Error('Missing dated project evidence: '+url);
  uniqueAdd(slugs,key);uniqueAdd(projectSources,identity(u));
  sub.push({type:'reference',id:'appearance-'+p.id+'-'+key,date:r.date,record:r});
 }
 for(const [key,id] of p.films){
  const film=rawFilmById.get(id);
  if(!safeKey(key)||!film?.date)throw Error('Missing exact dated project film '+id);
  uniqueAdd(slugs,key);uniqueAdd(projectFilms,id);
  sub.push({type:'film',id:'appearance-'+p.id+'-'+key,date:film.date,film});
 }
 for(const id of p.wiki){
  const r=wikiRecords.find(x=>x.id===id);
  if(!r)throw Error('Unknown Wikipedia photo use '+id);
  uniqueAdd(projectWiki,id);
  const capture=p.caseDates?.[id];
  if(capture&&(!/^\d{4}-\d{2}-\d{2}$/.test(capture)||!date(capture)||capture>r.uploadDate))throw Error('Incorrect capture chronology '+id);
  sub.push({type:'wiki',id:'wikipedia-'+id,date:r.primaryDate||r.uploadDate,record:r,capture});
 }
 if(sub.length<2)throw Error('Expected separate documented appearances for '+p.id);
 return {...p,primaryRecord,sub:sub.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id))};
});
const projectPrimaryCount=curatedProjectGroups.filter(p=>p.primarySource).length;
const schemaTag=value=>'<script type="application/ld+json">'+JSON.stringify(value).replaceAll('<','\\u003c')+'</script>';
function referenceGraph(path,i,years,undated){
 const canonical=base+path, lang=languages[i];
 const part=(type,id,name)=>({'@type':type,'@id':canonical+'#'+id,url:canonical+'#'+id,name});
 const organization=name=>({'@type':'Organization',name});
 const photographer=name=>({'@type':'Person','@id':'https://www.banhalmi.art/#about',name});
 const image=(cover,alt)=>({'@type':'ImageObject',contentUrl:base+cover.path,isBasedOn:cover.source,width:cover.width,height:cover.height,
   caption:alt,creditText:cover.credit||cover.creditText,...(cover.license?{license:cover.license,copyrightHolder:photographer('Bánhalmi Norbert')}:{}),...(cover.captureDate?{dateCreated:cover.captureDate}:{})});
 const event=(name,date,source,place)=>({'@type':'Event',name,startDate:date,...(place?{location:{'@type':'Place',name:place}}:{}),url:source});
 const works=curatedProjectGroups.map(p=>({
  ...part('CreativeWork','project-'+p.id,p.title[i]),inLanguage:lang,
  description:p.description[i],text:p.story[i],isBasedOn:[...new Set(['https://www.banhalmi.art'+['','/de-at','/hu'][i]+p.art,...p.sources.map(s=>s.url)])],
  ...(p.cover?{image:image(p.cover,p.cover.caption[i])}:{}),
  hasPart:p.sub.map(s=>{
   switch(s.type){
    case 'wiki':{
     const r=s.record, person={'@type':'Person',name:r.name[i]};
     const capture={'@type':'ImageObject',url:r.source,license:r.photoLicense,uploadDate:r.uploadDate,
      creator:photographer(r.credits),copyrightHolder:photographer(r.credits),about:person,...(s.capture?{dateCreated:s.capture}:{})};
     return {...part('CreativeWork',s.id,r.name[i]),about:person,image:capture,isBasedOn:[r.source,...wikiPublicationLinks(r,i).map(a=>a.url)],
      ...(r.id==='magyar'?{subjectOf:portraitDerivatives.map(m=>({...part('Article','reference-magyar-jelen-20260829',m.title[i]),
       datePublished:m.date,publisher:organization(m.publisher),description:m.description[i],isBasedOn:m.url,image:derivativeImage(m,i)}))}:{})};
    }
    case 'film':{
     const v=s.film.video, source='https://www.youtube.com/watch?v='+v.id;
     return {...part(v.uploadDate?'VideoObject':'CreativeWork',s.id,v.title),isBasedOn:source,thumbnailUrl:base+v.thumb.path,
      ...(v.uploadDate?{uploadDate:v.uploadDate}:{}),
      ...(v.eventDate?{about:event(v.title,v.eventDate,v.eventDateSource,v.id==='c-C5g2l_gLE'?'Wien':v.id==='cGXUqKWcRFY'?'München':undefined)}:{})};
    }
    case 'reference':{
     const r=s.record,m=mediaEntry(r),review=reviewByUrl.get(r.url);
     const type=r.kind==='press'?'Article':'CreativeWork',name=m?.title[i]||review?.titles[i]||r.title;
     const dateKey=m?.dateKind==='upload'?'uploadDate':r.dateKind==='publication'?'datePublished':'temporalCoverage';
     return {...part(type,s.id,name),[dateKey]:s.date,isBasedOn:r.url,
      ...(r.publisher?{publisher:organization(r.publisher)}:{}),
      ...(r.credit?{creditText:r.credit}:{})};
    }
   }
  })
 }));
 const sections=[...years.map(y=>({id:'public-reference-'+y,name:y})),...(undated?[{id:'public-reference-undated',name:labels[i].path}]:[])];
 const chronology={...part('ItemList','public-reference-catalog',archiveCopy[i].title),
  itemListOrder:'https://schema.org/ItemListOrderDescending',numberOfItems:sections.length,
  description:archiveCopy[i].intro,
  itemListElement:sections.map((s,k)=>({'@type':'ListItem',position:k+1,url:canonical+'#'+s.id,name:s.name}))};
 // The index counts year sections, not publication rows or project cards.
 // Published sources, the project case and the photograph each retain their own dates.
 const addVisit=timelineItems.find(x=>identity(x.url)==='becsinaplo.at/post/becsi-magyar-latogatas-a-protokollon-tul');
 const group=timelineGroups.get(addVisit.url);
 const story=projectStoryByUrl.get(addVisit.url);
 const visitId=canonical+'#story-'+story.id;
 const visit={...part('Event','story-'+story.id,reviewByUrl.get(addVisit.url)?.titles[i]||[
   'Official Vienna visit of Hungarian Prime Minister Péter Magyar','Offizieller Wien-Besuch von Ungarns Ministerpräsident Péter Magyar','Magyar Péter miniszterelnök hivatalos bécsi látogatása'][i]),
  description:story.summary[i],startDate:group.eventDate,
  attendee:datedPeople.get(identity(addVisit.url)).map(([name,roles])=>({'@type':'Person',name,jobTitle:roles[i]})),
  location:{'@type':'Place',name:['Vienna','Wien','Bécs'][i]},
  subjectOf:[{'@type':'Article',url:addVisit.url,datePublished:addVisit.primaryPublicationDate,publisher:organization('Bécsi Napló')},
   ...group.illustrated.map(u=>{
    const v=reviewByUrl.get(u),row=group.related.find(x=>x.url===u);
    return {'@type':'Article',url:u,name:v.titles[i],datePublished:row.date,publisher:organization(v.publisher),image:{...image(v.photo,v.photo.alts[i]),creator:photographer('Bánhalmi Norbert')}};
   })]};
 const supplements={hasPart:works.map(w=>({'@id':w['@id']})),mentions:{'@id':visitId}};
 return {supplements,graph:{'@context':'https://schema.org','@graph':[chronology,...works,visit]}};
}

function timelineWiki(r,i,capture){
 const photoDate=capture?'<p class="event-reference-meta">'+escape(['Photographed','Aufgenommen','Készült'][i])+': <time datetime="'+capture+'">'+escape(localeDate(capture,languages[i]))+'</time></p>':'';
 const caseBody=renderWikiEntry(r,i,escape,localeDate(r.uploadDate,languages[i]),r.id==='magyar'?renderPortraitSources(i):'').replace('</h3>','</h3>'+photoDate);
 return '<li class="wiki-timeline-row" data-timeline-date="'+(r.primaryDate||r.uploadDate)+'">'+caseBody+'</li>';
}
function renderProject(p,i,illustrated){
 const l=[
  ['Project on BANHALMI ART','Dated appearances and coverage'],
  ['Projekt bei BANHALMI ART','Auftritte und Berichte mit Datum'],
  ['A projekt a BANHALMI ART-on','Dátumozott megjelenések és források']
 ][i];
 const art='https://www.banhalmi.art'+['','/de-at','/hu'][i]+p.art;
 const render=entry=>{
  if(entry.type==='wiki')return timelineWiki(entry.record,i,entry.capture);
  const row=entry.type==='film'?renderHistoricalFilm(entry.film,i,escape):archiveRow(entry.record,i,illustrated);
  return row.replace(/^<li\b/,'<li id="'+entry.id+'" tabindex="-1"');
 };
 const cover=p.cover?'<figure class="project-cover"><img src="'+escape(p.cover.path)+'" width="'+p.cover.width+'" height="'+p.cover.height+'" loading="lazy" decoding="async" alt="'+escape(p.cover.caption[i])+'"><figcaption>'+escape(p.cover.caption[i])+' · '+escape(p.cover.credit)+' · '+externalMedia(p.cover.source,['Image source','Bildquelle','Képforrás'][i])+(p.cover.license?' · <a href="'+escape(p.cover.license)+'" rel="license">CC BY-SA 4.0</a> · '+escape(['Resized and converted to WebP','Verkleinert und in WebP umgewandelt','Kisebb méret, WebP-formátum'][i]):'')+'</figcaption></figure>':'';
 const projectStory='<details class="reference-publication-links project-story"><summary>'+escape(['Project context and sources','Projektkontext und Quellen','A projekt története és forrásai'][i])+'</summary><p>'+escape(p.story[i])+'</p><p class="event-reference-sources">'+p.sources.map(x=>externalMedia(x.url,x.labels[i])).join(' <span aria-hidden="true">·</span> ')+'</p></details>';
 const dateLabel=p.primaryRecord?.date?'<p class="event-reference-meta">'+escape(['ART reference published','ART-Referenz veröffentlicht','Az ART-referencia megjelent'][i])+': <time datetime="'+p.primaryRecord.date+'">'+escape(localeDate(p.primaryRecord.date,languages[i]))+'</time></p>':'';
 return '<li class="reference-project-row" data-reference-project="'+p.id+'" data-timeline-date="'+p.sortDate+'"><article class="reference-media-project grouped-reference-project" id="project-'+p.id+'" tabindex="-1" aria-labelledby="project-title-'+p.id+'"><div class="reference-media-row">'+cover+'<div class="reference-media-text"><h3 id="project-title-'+p.id+'" class="reference-card-title">'+escape(p.title[i])+'</h3>'+dateLabel+'<p>'+escape(p.description[i])+'</p><p class="event-reference-sources">'+externalMedia(art,l[0])+'</p></div></div>'+projectStory+'<details class="reference-publication-links project-appearances"><summary>'+escape(l[1])+' · '+p.sub.length+'</summary><ol class="project-appearance-list">'+p.sub.map(render).join('')+'</ol></details></article></li>';
}
function projectYearLinks(year,i){
 const rows=curatedProjectGroups.flatMap(p=>p.sortDate.slice(0,4)===year?[]:p.sub
   .filter(entry=>entry.date.slice(0,4)===year).map(entry=>({p,entry})));
 if(!rows.length)return '';
 const copy=['Dated sources for projects shown under another year','Datierte Quellen zu Projekten in einem anderen Jahr','Más évnél szereplő projektek idei forrásai'][i];
 return '<div class="reference-year-project-links"><p><strong>'+escape(copy)+'</strong></p><ul>'+rows.map(({p,entry})=>
  '<li><a href="#'+entry.id+'">'+escape(p.title[i])+'</a> · <time datetime="'+entry.date+'">'+escape(localeDate(entry.date,languages[i]))+'</time></li>').join('')+'</ul></div>';
}
function makeRow(r,i){
 const story=storyByUrl.get(identity(r.url));
 const l=labels[i], c=copy[i], description=[types[reviewByUrl.get(r.url)?.photo.scope==='embedded'?'press':r.kind][i],r.publisher].filter(Boolean).join(' · ');
 const dateLabel=r.date?escape(r.dateKind==='event'?l.eventDate:l.publicDate)+': <time datetime="'+r.date+'">'+escape(localeDate(r.date,languages[i]))+'</time>'+(r.primaryPublicationDate?' · '+escape(l.publicDate)+': <time datetime="'+r.primaryPublicationDate+'">'+escape(localeDate(r.primaryPublicationDate,languages[i]))+'</time>':''):escape(l.label);
 const featuredAnchor=r.slug||(curatedAlb.has(identity(r.url))?'reference-album-'+identity(r.url).split(':').at(1):'');
 const directPost=r.date?.startsWith('2026')&&featuredAnchor&&/^(www\.)?linkedin\.com$/.test(new URL(r.url).hostname)
  ?'<p class="public-reference-direct-post"><a href="'+escape(r.url)+'" rel="noopener noreferrer" target="_blank">'+escape(['Original LinkedIn post','Originalbeitrag auf LinkedIn','Eredeti LinkedIn-poszt'][i])+'</a></p>':'';

 const linkedAlbumSlug=r.url.includes('7534142063668326401')?'amcham-retail-battleground':r.url.includes('7440776079557939200')?'amcham-power-of-art':r.url.includes('7511696380088700929')||r.url.includes('report.at/markt/amerikanische-handelskammer-start-von-talente-programm')?'amcham-empowerus-launch':'';
 const linkedAlbum=featured.find(x=>x.slug===linkedAlbumSlug);
 const verifiedRelated=linkedAlbum?.cover?.albumCover?{image:linkedAlbum.cover.url,photoUrl:linkedAlbum.cover.source,width:linkedAlbum.cover.width,height:linkedAlbum.cover.height,credit:linkedAlbum.cover.credit}:null;
 const sameEventCover=verifiedRelated?albumCoverMarkup(verifiedRelated,i,linkedAlbum.name[i]):r.url.includes('7467929437817462784')?albumCoverMarkup(coverByAlbum.get('flickr-album:72177720333954919'),i,['May business breakfast only','Nur das Business Breakfast im Mai','Csak a májusi üzleti reggeli'][i]):'';
 const contextLinks=selectedByUrl.get(r.url)?.spotlight?'':(selectedByUrl.get(r.url)?.sources||[]).map(u=>'<a href="'+escape(u)+'" target="_blank" rel="noopener noreferrer">'+escape(u.includes('flickr.com')?l.gallery:l.context)+'</a>').join(' ');
 const illustration=(selectedByUrl.get(r.url)?.spotlight?'':renderStory(r,i))+archivedKnownCover(r,i)+sameEventCover;
 const figure=illustration.match(/<figure\b[\s\S]*?<\/figure>/)?.[0]||'';
 const info='<h3 class="reference-card-title"><a class="public-reference-name" href="'+escape(featuredAnchor?'#'+featuredAnchor:r.url)+'"'+(featuredAnchor?'':' rel="noopener noreferrer" target="_blank"')+'>'+escape(selectedByUrl.get(r.url)?.titles[i]||reviewByUrl.get(r.url)?.titles[i]||story?.title||r.title)+'</a></h3><div class="event-reference-meta">'+escape(description)+' · '+dateLabel+'</div>'+(r.credit?'<div class="event-reference-credit">'+escape(c.photo)+': '+escape(r.credit)+'</div>':'')+illustration.replace(figure,'')+renderConsolidatedPeople(r,i)+renderSheArt(r,i)+(contextLinks?'<p class="event-reference-sources">'+contextLinks+'</p>':'')+directPost;
 return '<li class="public-reference-row"'+(r.date?' data-reference-date="'+r.date+'"':'')+'>'+(figure?'<article class="reference-media-row reference-legacy-card">'+figure+'<div class="reference-media-text">'+info+'</div></article>':info)+'</li>';
}
for(const [i,path] of paths.entries()){
 const file=path.slice(1)+'index.html';
 let src=fs.readFileSync(file,'utf8');
 src=src.replace('<details class="event-reading-fold" data-event-disclosure="references">','<details class="event-reading-fold" data-event-disclosure="references" open>');
 for(const [album,link] of curatedAlb){
  const anchor='reference-album-'+album.split(':').at(1);
  if(src.includes('id="'+anchor+'"'))continue;
  const before='<li class="event-ref-prose"><p><a href="'+link+'"';
  if(!src.includes(before))throw Error(file+' lacks curated album '+link);
  src=src.replace(before,before.replace('<li class','<li id="'+anchor+'" class'));
 }
 const featuredStart='<!-- BEGIN reviewed reference spotlights -->';
 const featuredEnd='<!-- END reviewed reference spotlights -->';
 const spotlights=selectedReferences.filter(x=>x.spotlight).map(row=>{
   const title=row.titles[i], l=labels[i];
   const sources=[row.url,...row.sources].map((u,j)=>'<a href="'+escape(u)+'" target="_blank" rel="noopener noreferrer">'+escape(row.sourceLabels[i][j])+'</a>').join(' <span aria-hidden="true">·</span> ');
   return '<section class="section event-publication-section"><div class="container wrap"><article class="event-reference-story" id="'+escape(row.spotlight)+'" aria-labelledby="'+escape(row.spotlight)+'-title"><p class="eyebrow">'+escape(row.spotlight==='featured-st-stephens-ball'?['Charity ball · Vienna, 2026','Wohltätigkeitsball · Wien, 2026','Jótékonysági bál · Bécs, 2026'][i]:['Community project · Vienna, 2026','Gemeinschaftsprojekt · Wien, 2026','Közösségi projekt · Bécs, 2026'][i])+'</p><h2 id="'+escape(row.spotlight)+'-title">'+escape(title)+'</h2>'+renderStory(row,i)+'<p class="event-reference-sources" aria-label="'+escape(l.context)+'">'+sources+'</p></article></div></section>';
 }).join('\n');
 const firstSpot=src.indexOf(featuredStart), lastSpot=src.indexOf(featuredEnd);
 if(firstSpot>=0&&lastSpot>=firstSpot)src=src.slice(0,firstSpot)+src.slice(lastSpot+featuredEnd.length).replace(/^\n/,'');
 const eventStart='<!-- EVENT-PUBLICATION-TIMELINE:START -->', eventEnd='<!-- EVENT-PUBLICATION-TIMELINE:END -->';
 const illustrated=new Map();
 for(const article of renderEventReferenceCards(publicEventRows,i)){
   const id=article.match(/<article[^>]* id="([^"]+)"/)?.[1];
   if(!id)throw Error('Missing published anchor');
   illustrated.set(id,article);
 }
 for(const m of spotlights.matchAll(/<section[^>]*>[\s\S]*?(<article[^>]*id="([^"]+)"[\s\S]*?<\/article>)[\s\S]*?<\/section>/g)){
  illustrated.set(m[2],m[1]);
 }
 const wikiSchema=schemaTag(wikiGallerySchema(base,path,i));
 const albumStart=src.indexOf('id="curated-event-albums"'), albumEnd=src.indexOf('</section>',albumStart);
 if(albumStart<0||albumEnd<0)throw Error('Missing themed album section '+file);
 const oldAlbums=src.slice(albumStart,albumEnd);
 const bareAlbums=oldAlbums.replace(/<figure class="event-reference-story-figure" data-flickr-cover-fallback>[\s\S]*?<\/figure>/g,'')
  .replace(/<div class="reference-theme">(<h3[^>]*>[^<]+<\/h3><ul[^>]*>[\s\S]*?<\/ul>)<\/div>/g,'$1');
 const illustratedAlbums=bareAlbums.replace(/(<li[^>]* id="reference-album-(\d+)"[^>]*>)(<p><a[^>]*>)([^<]+)(<\/a>)/g,(match,li,album,start,title,stop)=>{
  const key='flickr-album:'+album;
  const cover=coverByAlbum.get(key);
  if(!cover)return match;
  const plain=title.replaceAll('&amp;','&').replaceAll('&quot;','"');
  return li+albumCoverMarkup(cover,i,plain)+start+title+stop;
 });
 let groups=0;
 const themes=illustratedAlbums.replace(/(<h3[^>]*>[^<]+<\/h3><ul[^>]*>[\s\S]*?<\/ul>)/g,(_,group)=>{
  groups++;
  return '<div class="reference-theme">'+group+'</div>';
 });
 if(groups!==4)throw Error('Expected four distinct reference themes: '+file);
 src=src.slice(0,albumStart)+themes+src.slice(albumEnd);
 const l=labels[i], c=copy[i];
 const dated=timelineItems.filter(x=>x.date), undated=timelineItems.filter(x=>!x.date);
 const years=[...new Set([...dated.map(x=>x.date.slice(0,4)),...wikiRecords.map(x=>x.uploadDate.slice(0,4)),...filmYears.keys()].filter(x=>x!=='undated'))].sort((a,b)=>b.localeCompare(a));
 const f=archiveCopy[i], reference=referenceGraph(path,i,years,undated.length||filmYears.has('undated'));
 const canonical=base+path;
 let replaced=0;
 src=src.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,(script,body)=>{
  const page=JSON.parse(body);
  if(page['@type']!=='CollectionPage'||page.url!==canonical)return script;
  replaced++;
  return schemaTag({...page,mainEntity:{'@id':canonical+'#public-reference-catalog'},...reference.supplements});
 });
 if(replaced!==1)throw Error('Missing unique reference CollectionPage schema: '+file);
 const feeds=['Public references and sources','Öffentliche Referenzen und Quellen','Nyilvános referenciák és források'];
 src=src.replace(/<link rel="alternate" href="\/public-reference-catalog\.json" type="application\/json" title="[^"]*">\n?/g,'')
  .replace('</head>','<link rel="alternate" href="/public-reference-catalog.json" type="application/json" title="'+escape(feeds[i])+'">\n</head>');
 const block=(heading,rs,id,films,open=false)=>{
   const wikis=wikiRecords.filter(r=>r.uploadDate.slice(0,4)===heading);
   const timeline=[
    ...rs.filter(r=>!projectSources.has(identity(r.url))).map(r=>({date:r.date||'',html:archiveRow(r,i,illustrated)})),
    ...films.filter(r=>!projectFilms.has(r.video.id)).map(r=>({date:r.date||'',html:renderHistoricalFilm(r,i,escape)})),
    ...wikis.filter(r=>!projectWiki.has(r.id)).map(r=>({date:r.primaryDate||r.uploadDate,html:timelineWiki(r,i)})),
    ...curatedProjectGroups.filter(p=>p.sortDate.slice(0,4)===heading).map(p=>({date:p.sortDate,html:renderProject(p,i,illustrated)}))
   ].sort((a,b)=>b.date.localeCompare(a.date));
   return '<details class="public-reference-group event-context-disclosure" name="reference-year" id="'+id+'"'+(open?' open':'')+'><summary><span>'+escape(heading)+'</span> <span aria-hidden="true">•</span> <span class="public-reference-count">'+timeline.length+'</span></summary>\n'+
     '<ul class="reference-work-list">'+timeline.map(r=>r.html).join('\n')+'</ul>'+projectYearLinks(heading,i)+'</details>';
 };
 const yearLabel=['Jump to year','Zum Jahr wechseln','Ugrás egy évhez'][i];
 const missingImages=['Where the matching image has not been verified, the original source is linked without a preview.','Wo das passende Bild nicht bestätigt ist, führt ein Link ohne Vorschaubild zur Originalquelle.','Ha a megjelenéshez tartozó kép nem igazolható, előnézet helyett az eredeti forrást linkeljük.'][i];
 const yearOptions=years.map(y=>'<option value="'+y+'"'+(y==='2026'?' selected':'')+'>'+y+'</option>').join('')+(undated.length||filmYears.has('undated')?'<option value="undated">'+escape(l.path)+'</option>':'');
 const yearPicker='<label class="reference-year-picker" hidden>'+escape(yearLabel)+' <select data-reference-year-select><option value="" disabled>'+escape(yearLabel)+'</option>'+yearOptions+'</select></label>';
 const html=marker+'\n'+renderWikiPortraitIndex(i,escape)+'\n<section class="public-reference-catalog section event-publication-section" id="public-reference-catalog" aria-labelledby="public-reference-title">\n'+
   '<div class="container wrap"><h2 id="public-reference-title">'+escape(f.title)+'</h2><p class="public-reference-intro">'+escape(f.intro)+'</p>'+
   '<p class="reference-preview-note">'+escape(missingImages)+'</p>'+yearPicker+'\n'+years.map(year=>block(year,dated.filter(r=>r.date.startsWith(year)),'public-reference-'+year,filmYears.get(year)||[],year==='2026')).join('\n')+'\n'+(undated.length||filmYears.has('undated')?block(l.path,undated,'public-reference-undated',filmYears.get('undated')||[]):'')+
   '\n<p class="event-reference-credit">'+escape(eventMeta[i].boundary)+'</p></div></section>\n'+schemaTag(reference.graph)+'\n'+wikiSchema+'\n<script src="/assets/js/reference-explorer.js?v=projects-20261220" defer></script>\n'+end;
 const topics=[
  ['Some moments catch our eye at a business event or during a portrait session; other work finds its audience on a gallery wall. Alongside the images we make for brands, this archive follows where our photographs went next: into the press, onto Wikipedia and into professional archives.',
   ['business event','portrait session','gallery wall']],
  ['Manches fällt uns bei einer Geschäftsveranstaltung oder beim Porträtieren auf, anderes findet sein Publikum erst an einer Galeriewand. Neben unseren Arbeiten für Marken zeigen wir hier, wo unsere Fotografien weitergelebt haben: in der Presse, auf Wikipedia und in Facharchiven.',
   ['Geschäftsveranstaltung','Porträtieren','Galeriewand']],
  ['Van, amit egy üzleti eseményen vagy portréfotózáson veszünk észre, és van, aminek a kiállítóteremben jön el az ideje. Itt a márkáknak készült munkák mellett azt is megmutatjuk, hogyan éltek tovább a képeink a sajtóban, a Wikipédián és a szakmai archívumokban.',
   ['üzleti eseményen','portréfotózáson','kiállítóteremben']]
 ][i];
 const menuLabel=['Reference menu','Referenzmenü','Referenciamenü'][i];
 const topicCopy='<p class="reference-topic-copy">'+topics[1].reduce((copy,term)=>copy.replace(escape(term),'<strong>'+escape(term)+'</strong>'),escape(topics[0]))+'</p>';
 const referenceJump='<nav class="reference-menu" id="reference-menu" aria-label="'+escape(menuLabel)+'"><a class="btn btn-link" href="#public-reference-catalog">'+escape(f.title)+'</a><a class="btn btn-link" href="#wikipedia-uses">'+escape(wikiPortraitTitle[i])+'</a></nav>';
 const origin=[
  ['Our photographs had appeared in many places before, but we had not kept a systematic record. That changed in 2026. ', 'One of our photographs', ' made its way into the international press. It prompted us to bring earlier and newer publications together in one archive.'],
  ['Unsere Fotos wurden schon früher an vielen Stellen veröffentlicht. Wir hatten diese Veröffentlichungen nur nicht systematisch gesammelt. Das änderte sich 2026. ', 'Eines unserer Fotos', ' ging durch die internationale Presse. Das gab den Anstoß, frühere und neue Veröffentlichungen an einem Ort zu sammeln.'],
  ['Korábban is sok helyen megjelentek a képeink, csak nem gyűjtöttük rendszeresen a megjelenéseket. Ez 2026-ban változott meg. Az ', 'egyik képünk', ' bejárta a világsajtót. Ez adta a lendületet ahhoz, hogy a korábbi és az új megjelenéseket egy helyen gyűjtsük össze.']
 ][i];
 const originCopy='<p class="reference-origin-copy">'+escape(origin[0])+'<a href="#peter-magyar-portrait-sources">'+escape(origin[1])+'</a>'+escape(origin[2])+'</p>';
 const hero=src.match(/<section[^>]*event-reference-site-hero[^>]*>[\s\S]*?<\/section>/)?.[0];
 if(hero){
  const revised=hero
   .replace(/<p class="reference-topic-copy">[\s\S]*?<\/p>/g,'')
   .replace(/<p class="reference-origin-copy">[\s\S]*?<\/p>/g,'')
   .replace(/(<p class="lead">[\s\S]*?<\/p>)/,(_,lead)=>lead+originCopy)
   .replace(/<nav class="reference-menu"[^>]*>[\s\S]*?<\/nav>/g,'')
   .replace(/<a\b[^>]*href="(?:\/(?:event-photography|de-at\/eventfotografie|hu\/rendezvenyfotozas)\/|#(?:public-reference-catalog|wikipedia-uses))"[^>]*>[^<]*<\/a>/g,'')
   .replace(/<\/div>\s*<\/section>$/,topicCopy+referenceJump+'</div></section>');
  src=src.replace(hero,revised);
 }
 const oldH1=src.match(/<h1(?:\s[^>]*)?>([^<]+)<\/h1>/)?.[1];
 if(!oldH1)throw Error('Missing reference page headline: '+file);
 const oldDesc=src.match(/<meta name="description" content="([^"]*)"\/>/)?.[1];
 if(!oldDesc)throw Error('Missing page description: '+file);
 src=src.replaceAll(oldH1,c.headline).replaceAll(oldDesc,c.description);
 if(src.includes(marker)){
  const start=src.indexOf(marker), stop=src.indexOf(end,start);
  if(stop<0)throw Error('Incomplete generated reference block: '+file);
  src=src.slice(0,start).replace(/\n$/,'')+src.slice(stop+end.length).replace(/^\n/,'');
 } else {
  if(src.split('</main>').length!==2)throw Error('Unexpected page layout: '+file);

 }
 const extrasStart='<!-- BEGIN supplementary reference sources -->';
 const currentOpen=src.indexOf(extrasStart);
 const how=['These are shortcuts to the original collections and source lists, not additional projects.',
  'Hier finden Sie die Originalsammlungen und Quellenlisten, keine weiteren Projekte.',
  'Ezek az eredeti gyűjteményekhez és forráslistákhoz vezetnek, nem további projektek.'][i];
 const quickNav='<nav class="reference-source-index" aria-label="'+escape(f.extra)+'"><p>'+escape(how)+'</p><ul>'+
  archiveNavigation[i].map(([href,name])=>'<li><a href="'+href+'">'+escape(name)+'</a></li>').join('')+'</ul></nav>';
 const intro='<details class="reference-supplement section event-publication-section" id="reference-source-archive"><summary>'+escape(f.extra)+'</summary>'+quickNav;
 if(currentOpen>=0)src=src.slice(0,currentOpen)+src.slice(src.indexOf('</summary>',currentOpen)+10);
 src=src.trimEnd().replace(/<!-- END supplementary reference sources -->\s*<\/details>\s*/,'');
 src=src.replace(/<nav class="reference-source-index"[^>]*>[\s\S]*?<\/nav>\s*/,'');
 const nestedArchive=/<details class="event-reading-fold" data-event-disclosure="references"[^>]*><summary>[^<]+<\/summary><div class="event-reading-fold__body">/;
 if(nestedArchive.test(src)){
  src=src.replace(nestedArchive,'').replace(/<\/section><\/div><\/details><!-- BEGIN historical film archive -->/,'</section><!-- BEGIN historical film archive -->');
 }
 src=src.replace(new RegExp(extrasStart+'\\s+(?=<section class="section-band service-evidence-ssr" data-service-evidence="event-registry")'),extrasStart);
 if(!src.includes(eventStart)||!src.includes(eventEnd))throw Error('Missing publication timeline: '+file);
 src=src.replace(eventEnd,eventEnd+'\n'+html+'\n'+extrasStart+intro);
 src=src.replace('</main>','<!-- END supplementary reference sources --></details>\n</main>');
 if((html.match(/class="public-reference-row"/g)||[]).length!==timelineItems.length-projectPrimaryCount||
   (html.match(/data-reference-date=/g)||[]).length!==dated.length-projectPrimaryCount||
   (undated.length&&html.slice(html.indexOf('id="public-reference-undated"')).includes('data-reference-date=')))throw Error(file+' reference/date parity error');
 const filmStart='<!-- BEGIN historical film archive -->', filmEnd='<!-- END historical film archive -->';
 const visibleFilmIds=[...html.matchAll(/data-archive-film="([0-9A-Za-z_-]{11})"/g)].map(m=>m[1]);
 if(visibleFilmIds.length!==[...filmYears.values()].flat().length||new Set(visibleFilmIds).size!==visibleFilmIds.length)throw Error(file+' historical film chronology parity error');
 const film=filmStart+'\n'+renderHistoricalFilms(i,escape)+'\n'+filmEnd;
 const a=src.indexOf(filmStart),b=src.indexOf(filmEnd);
 if(a>=0&&b>a)src=src.slice(0,a)+film+src.slice(b+filmEnd.length);
 else if(a<0&&b<0)src=src.replace('</main>',film+'\n</main>');
 else throw Error('Incomplete historical films archive: '+file);
 save(file,src);
}
