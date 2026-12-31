import fs from 'node:fs';
import {buildPhotoAttribution,addExactPhotoAttribution} from './reference-image-attribution.mjs';
import {projectReferenceIllustrations} from './reference-editorial-illustrations.mjs';
import {archiveFactsRoute,hasArchiveType,referenceSearchProjection} from './reference-search-projection.mjs';
import {referenceRecordAnchor} from './reference-entry-identity.mjs';
import {referenceElement} from './reference-entry-schema.mjs';
import {addVisibleRelationships,buildPublicRelationships,checkVisibleRelationships,ownerCommissioningClaim,relationshipRoute} from './reference-public-relationships.mjs';
import {referenceDate as date} from './reference-date.mjs';
import {referenceLinkKey,uniqueReferenceLinks} from './reference-link-identity.mjs';
import {eventReferenceCardModels,meta as eventMeta} from './event-reference-cards.mjs';
import {renderReferenceCard,referenceSourceLabel,referencePublicationLine,referencePersonAnchor} from './reference-card-content.mjs';
import {renderWikiEntry,renderWikiPortraitIndex,wikiGallerySchema,wikiPortraitImageSchema,wikiRecords,wikiPublicationLinks,wikiPortraitTitle} from './wiki-reference-gallery.mjs';
import {mediaRows, projects, mediumLabels, visualLabels, videoPlaylist, artLinks} from './reference-media.mjs';
import {historicalFilmGroups,renderHistoricalFilm} from './reference-historical-films.mjs';
const check=process.argv.includes('--check');
const read=path=>JSON.parse(fs.readFileSync(path,'utf8'));
const base='https://www.banhalmiphotography.com';
const photoAttribution=buildPhotoAttribution(read,base);
const paths=['/references/','/de-at/referenzen/','/hu/referenciak/'];
const languages=['en','de-AT','hu-HU'];
const referenceServicePaths=[["/portrait/","/lifestyle/","/event-photography/"],["/de-at/portrait/","/de-at/brand/","/de-at/eventfotografie/"],["/hu/portre/","/hu/brand/","/hu/rendezvenyfotozas/"]];
const uri=base+'/public-reference-catalog.json';
const archiveFacts={schemaVersion:'1.0',description:'Source-linked historical event, publication and video evidence from the three reference pages. Not current event listings, ticket offers, forum posts or watch pages. A source credit, mention or appearance is not proof of endorsement or commission.',locales:{}};
const publicRelationships=buildPublicRelationships(read('data/reference-public-relationship-evidence.json'),base,paths,languages,read('data/reference-public-commissioning-approvals.json'));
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
 ["https://jazzy.hu/adasok/banhalmi-norbert-fotomuvesz","https://open.spotify.com/episode/4r1M10P4Gcuu6HlAaBxwNv"],
 ["https://epa.oszk.hu/01900/01927/00394/","https://epa.oszk.hu/01900/01927/00394/#3948"],
 ["https://www.epa.oszk.hu/00800/00843/00152/","https://kanadaihirlap.com/2016/10/25/lovas-gyorgy-56-os-gyilkossagaival-dicsekszik/"],
 ["https://fotoshow.hu/programlista/","https://fotoshow.hu/jelentkezes/?ee=3"],
 ["https://tamron.hu/2018/06/27/new-york-i-lanyok-es-sok-homok-tamron-24-70-mm-g2-teszt-elesben/","https://tamron.hu/hirek/new-york-i-lanyok-es-sok-homok-tamron-24-70-mm-g2-teszt-elesben"],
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
 if(u.protocol!=='https:'||u.username||u.password||ownCloud.test(u.hostname)||suppressed.test(u.href)||/\/(?:wp-admin|admin|api\/v\d|feed)\b/i.test(u.pathname)||/\.(?:jsonld?|xml|csv|zip|gs|js)$/i.test(u.pathname)||(noRecord.test(u.pathname)&&!['https://ungarball.at/','https://fenyrajz.hu/#2022-01/14/','https://www.a-menopauza-szexi.hu/'].includes(u.href)))return null;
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
 ['nlc.hu/foto/20150306/a-no-otven-arnyalata-foto/','2015-03-06','publication'],
 ['maszol.ro/kulfold/A-magyar-autonomia-eselye','2023-01-22','publication'],
 ['vehir.hu/cikk/76376-','2024-12-02','publication'],
 ['volksgruppen.orf.at/magyarok/stories/3327245/','2025-10-25','publication'],
 ['tixa.hu/mituzensz_akepeiddel_workshop_','2017-10-28','event'],
 ['milcclub.com/post/%C3%BAton-a-f%C3%B6ld-','2020-12-12','publication'],
 ['w.roadster.hu/culture/indul-az-ev-legfontosabb-podcastje-','2026-02-10','publication'],
 ['tripont.hu/rgb-fotozas-az-uj-trend','2021-12-07','publication'],
 ['mandiner.hu/kultura/2016/10/mismas-gyorgy-1956-usa-corvin-koz','2016-10-30','publication'],
 ['danas.rs/vesti/ekonomija/lekcije-za-zapadni','2026-10-10','publication'],
 ['becsinaplo.at/post/becsi-magyar-latogatas-a-protokollon-tul','2026-05-24','publication'],
 ['forbes.n1info.rs/novac/izbori-su-promenili-srbiju','2026-11-04','publication'],
 ['likebalaton.hu/telepules/tihany/hireink/specialis-virtualis-kiallitas','2022-02-24','publication'],
 ['thehungaryreport.com/p/opinion-the-end-of-the-strongman','2026-03-30','publication'],
 ['amcham.at/galleries/amcham-talks-february-2026','2026-02-27','event'],
 ['youtube.com/watch?v=vmYIOMfPJH8','2025-05-26','publication'],
 ['honvedelem.hu/hirek/katonasportolok-az-akadalypalya-versenyen.html','2021-10-18','publication'],
 ['kultura.hu/percenkent-valtozo-kiallitas-nyilik-a-balatonnal','2021-07-30','publication'],
 ['youtube.com/watch?v=cv4ylqkvNo4','2021-08-12','publication'],
 ['kanadaihirlap.com/2016/10/25/lovas-gyorgy-56-os-gyilkossagaival-dicsekszik','2016-10-25','publication'],
 ['hungaryfoundation.org/milestones-hungarian-house-ny','2016-12-09','publication'],
 ['bitcoinbazis.hu/a-magyar-fotomuvesz-aki-az-aktfotokat','2022-09-26','publication'],
 ['vehir.hu/cikk/70153-a-muveszet-segitsegevel','2023-08-18','publication'],
 ['milcclub.com/post/amikor-csak-egy-t%C3%A1ncpartnered','2020-09-10','publication'],
 ['volksgruppen.orf.at/magyarok/stories/3269827/','2024-08-20','publication'],
 ['nlc.hu/foto/20150306/a-no-otven-arnyalata-foto/','2015-03-06','publication'],
 ['open.spotify.com/episode/4r1M10P4Gcuu6HlAaBxwNv','2024-09-21','publication'],
 ['fotosviadal.hu/fotosviadal-hetvege-2021/','2021-10-02','event'],
 ['volksgruppen.orf.at/magyarok/stories/3295966/','2025-03-06','publication'],
 ['viennafamilynetwork.com/5-minutes-with-katy-atzberger','2026-11-01','publication'],
 ["blikk.hu/sztarvilag/hazai-sztarok/raba-timea-napjainkban-szepsegverseny/he2xs0b",'2024-03-07','publication'],
 ['fotoshow.hu/jelentkezes/?ee=3','2019-09-21','event'],
 ['milcclub.com/mostvagysoha','2020-07-24','event'],
 ['szamalk-szalezi.hu/hogyan-leszek-fotos/','2018-08-10','publication'],
];
const rows=new Map();
const claimed=new Set();
function add(o){
 const url=normalize(o.url);
 const title=text(o.title,o.publisher);
 if(/publisher unresolved|aggregated Google reviews|photography reviews — Budapest/i.test(title))return null;
 if(!url||!title||!types[o.kind])return null;
 const k=identity(url);
 // Directory and portfolio profiles remain identity evidence elsewhere, not public appearances.
 if(k==='behance.net/norbertbanhalmi'||
    (new URL(url).hostname==='firmen.wko.at'&&url.includes('12bd142c-5fcf-4457-9a90-47fbff162b40')))return null;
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
// The hero is an editorial preview of one already-published, illustrated project.
// A later reviewed source can supersede an earlier selection without changing the layout.
const featuredPicks=read('data/reference-hero-picks.json');
const seenHeroPicks=new Set();
for(const pick of featuredPicks){
 if(date(pick.selectedOn)?.length!==10||!/^[-a-z0-9]+$/.test(pick.anchor)||seenHeroPicks.has(pick.anchor)||(pick.sourceOnly!==undefined&&pick.sourceOnly!==true))throw Error('Invalid reviewed reference hero pick');
 seenHeroPicks.add(pick.anchor);
}
const latestHero=featuredPicks.toSorted((a,b)=>a.selectedOn.localeCompare(b.selectedOn)).at(-1);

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
// Public first-party Flickr albums do not depend on third-party coverage.
const firstPartyAlbumByUrl=new Map(), firstPartyAlbumLinks=new Map(), firstPartyWikiAlbums=new Map(), firstPartyWorkAlbums=new Map();
const firstPartyAlbumKeys=new Set(read('data/flickr-public-collection-snapshot.json').albumIds.map(id=>'flickr-album:'+id));
const firstPartyAlbumByAnchor=new Map();
const existingFlickrStories=read('data/flickr-existing-reference-stories.json');
const seenPublicAlbums=new Set();
const albumText=value=>Array.isArray(value)&&value.length===3&&value.every(x=>typeof x==='string'&&x.trim()&&!/<[^>]+>/.test(x));
const albumPhotoPath=id=>'/assets/img/events/reference-covers/flickr-album-'+id+'.webp';
for(const entry of read('data/flickr-public-album-references.json')){
 const {id,wikiPortrait,attachTo,attachProject,photo,sourceExcerpt}=entry;
 if(!/^\d{17}$/.test(id)||seenPublicAlbums.has(id)||[wikiPortrait,attachTo,attachProject].filter(Boolean).length>1)throw Error('Invalid public Flickr identity: '+id);
 seenPublicAlbums.add(id);
 const url='https://www.flickr.com/photos/vipach/albums/'+id+'/';
 const item={...entry,url};
 if(wikiPortrait||attachTo||attachProject){
  if(wikiPortrait&&!wikiRecords.some(x=>x.id===wikiPortrait))throw Error('Unknown Flickr portrait attachment: '+id);
  const scope=wikiPortrait||attachTo||attachProject, target=wikiPortrait?firstPartyWikiAlbums:attachProject?firstPartyWorkAlbums:firstPartyAlbumLinks;
  target.set(scope,[...(target.get(scope)||[]),item]);
  continue;
 }
 const media=photo||sourceExcerpt;
 const publication=entry.publication;
 if(publication&&(!text(publication.publisher)||!normalize(publication.url)||!albumText(publication.labels)||
   !identity(publication.url).startsWith('linkedin:')||claimed.has(identity(publication.url))||rows.has(identity(publication.url))))
  throw Error('Invalid or already represented album publication: '+id);
 if(!['titles','places','summaries','details'].every(k=>albumText(entry[k]))||entry.programme&&(!normalize(entry.programme.url)||!albumText(entry.programme.labels))||entry.date&&!date(entry.date)||!media||photo&&sourceExcerpt||
    photo&&(!/^\d{11}$/.test(photo.id)||!text(photo.credit))||sourceExcerpt&&(!albumText(sourceExcerpt.labels)||!text(sourceExcerpt.albumCredit)||date(sourceExcerpt.capturedOn)?.length!==10)||
    !Number.isInteger(media.width)||!Number.isInteger(media.height)||media.width<240||media.height<32||!fs.existsSync(albumPhotoPath(id).slice(1))||
    rows.has(identity(url))||claimed.has(identity(url)))throw Error('Invalid or already represented public album: '+id);
 const row=add({url,title:entry.titles[0],publisher:'Flickr · VIPACH / BANHALMI Photography',kind:'portfolio',date:entry.date,dateKind:'event',credit:photo?.credit||sourceExcerpt.albumCredit,slug:'flickr-public-'+id});
 if(!row)throw Error('Unusable Flickr portfolio reference: '+id);
 firstPartyAlbumByUrl.set(row.url,item);
 firstPartyAlbumByAnchor.set(row.slug,item);
}
// Reviewed additions kept apart from client commissions and generic profile links.
const selectedReferences=read('data/selected-public-reference-sources.json');
for(const row of selectedReferences){
 if(!Array.isArray(row.titles)||row.titles.length!==3||!row.titles.every(x=>text(x))||
    !row.sources.every(x=>normalize(x)||x==='https://at.linkedin.com/company/ukkv')||row.places&&!albumText(row.places)||
    row.date&&!date(row.date)||row.spotlight&&!/^featured-[a-z0-9-]+$/.test(row.spotlight)||row.verifiedPersonRole&&(!['author','about'].includes(row.verifiedPersonRole.property)||row.verifiedPersonRole.name!=='Bánhalmi Norbert'||row.verifiedPersonRole.id!=='https://www.banhalmi.art/#about'))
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
const archiveMediaByAnchor=new Map(mediaRows.filter(m=>m.archiveUploadDate).map(m=>[referenceRecordAnchor(identity(m.url)),m]));
const portraitDerivatives=mediaRows.filter(m=>m.image.derivedFrom);
for(const m of portraitDerivatives){
 const im=m.image;
 if(m.project!=='euforia'||m.kind!=='report'||m.dateKind!=='publication'||!/^\d{4}-\d{2}-\d{2}$/.test(m.date)||
    im.kind!=='publication-photo'||im.derivedFrom!=='https://commons.wikimedia.org/wiki/File:Peter-Magyar-portrait-2026.jpg'||
    im.captureDate!=='2026-03-15'||im.license!=='https://creativecommons.org/licenses/by-sa/4.0/'||
    !normalize(im.source)||new URL(m.url).host!==new URL(im.source).host)throw Error('Missing exact portrait derivative provenance '+m.url);
}
const derivativeFor=url=>portraitDerivatives.find(x=>x.url===url);

const sourceTransfer=read('data/reference-archive-transfer.json');
const archiveVisualByUrl=new Map(sourceTransfer.cases.filter(c=>['published-sample-photo','original-desktop-view'].includes(c.sourceCapture?.kind)).map(c=>[c.url,c.sourceCapture]));
const archiveVisualByPath=new Map([...archiveVisualByUrl.values()].map(m=>[m.path,m]));
function archiveVisualImage(m,i=0){
 return {'@type':'ImageObject',contentUrl:base+m.path,isBasedOn:m.originalPhoto||m.source,width:m.width,height:m.height,name:m.title[i],
  ...(m.kind==='published-sample-photo'?{creator:{'@type':'Person',name:m.photoAuthor},creditText:m.photoCredit}:{})};
}
const newArchiveCase=sourceTransfer.newCase;
add({url:newArchiveCase.url,title:newArchiveCase.title[0],publisher:'BANHALMI ART Blog',kind:'portfolio',date:newArchiveCase.eventDate,dateKind:'event',credit:newArchiveCase.credit});
const commissionedPortraits=read('data/reference-commissioned-portraits.json');
const commissionByUrl=new Map(), commissionById=new Map();
for(const project of commissionedPortraits){
 const {id,source,client,startYear,projectDate,continuationYear,city,country,subject,cover,award}=project;
 if(!/^[a-z0-9-]+$/.test(id)||commissionById.has(id)||!normalize(source)||rows.has(identity(source))||
    !text(client)||!/^20\d{2}$/.test(startYear)||
    continuationYear&&(!/^20\d{2}$/.test(continuationYear)||continuationYear<=startYear)||
    projectDate&&(date(projectDate)?.length!==10||projectDate.slice(0,4)!==startYear)||
    !continuationYear&&!projectDate||
    award&&(!text(award.publisher)||!normalize(award.results)||identity(award.results)===identity(source)||
    !Number.isInteger(award.rank)||award.rank<1||!text(award.nomination))||
    !text(city)||!/^[A-Z]{2}$/.test(country)||!albumText(project.titles)||!albumText(subject.names)||
    !albumText(subject.roles)||!(normalize(subject.profile)||/^https:\/\/(?:[a-z]+\.)?linkedin\.com\/in\/[a-z0-9-]+\/$/i.test(subject.profile))||!albumText(cover.labels)||
    !/^\/assets\/img\/events\/reference-covers\/[a-z0-9-]+\.webp$/.test(cover.path)||!fs.existsSync(cover.path.slice(1))||
    !Number.isInteger(cover.width)||cover.width<1||!Number.isInteger(cover.height)||cover.height<1)throw Error('Invalid or already represented commissioned portrait: '+id);
 const row=add({url:source,title:project.titles[0],publisher:award?.publisher||client,kind:'portfolio',date:projectDate||startYear,dateKind:'event',slug:id});
 if(!row||row.url!==source||row.slug!==id)throw Error('Missing commissioned portrait reference: '+id);
 commissionById.set(id,project);
 commissionByUrl.set(row.url,project);
}
function commissionImage(project,i){
 const {cover,source}=project;
 return {'@type':'ImageObject',contentUrl:base+cover.path,name:cover.labels[i],width:cover.width,height:cover.height,isBasedOn:source};
}
function commissionNarrative(project,i,name){
 const {client,startYear,continuationYear,city,subject,award}=project, role=subject.roles[i];
 if(award)return [
  client+' commissioned a business headshot session in '+city+'. '+name+', then '+role+' at HELL ENERGY, was photographed during the session by Bánhalmi Norbert. Signature 40 featured this portrait in its award graphic, listing him '+award.rank+'th overall and naming him a '+award.nomination+' nominee.',
  client+' beauftragte das Businessporträt-Shooting in '+city+'. Bei diesem Termin porträtierte Norbert Bánhalmi '+name+', damals '+role+' bei HELL ENERGY. Signature 40 nutzte das Porträt in seiner Auszeichnungsgrafik: Platz '+award.rank+' in der Gesamtwertung und eine Nominierung für '+award.nomination+'.',
  'A '+client+' budapesti üzleti portréfotózásán Bánhalmi Norbert készítette '+name+' portréját, aki akkor a HELL ENERGY '+role+'e volt. A képet a Signature 40 a díjazotti grafikájában közölte: a szakember a '+award.rank+'. helyen végzett az összesített listán, és a '+award.nomination+' kategóriában is jelölték.'
 ][i];
 return [
  client+' commissioned this executive portrait project in '+city+' in '+startYear+'. Bánhalmi Norbert photographed '+name+', the company’s '+role+'. The project continued in '+continuationYear+'.',
  client+' beauftragte das Führungskräfteporträtprojekt '+startYear+' in '+city+'. Norbert Bánhalmi porträtierte '+name+', den '+role+' des Unternehmens. '+continuationYear+' wurde das Projekt fortgesetzt.',
  'A '+client+' '+startYear+'-ben Budapesten bízta meg Bánhalmi Norbertet vezetői portréfotózással. A fotózás alanya '+name+', a vállalat '+role+'ja volt. A projekt '+continuationYear+'-ben folytatódott.'
 ][i];
}
function commissionTopic(project,i){
 const {id,startYear,projectDate,continuationYear,city,country,subject,client,source,award}=project;
 return {'@type':'CreativeWork','@id':base+paths[i]+'#'+id+'-project',name:project.titles[i],inLanguage:languages[i],
  genre:['Commissioned executive portrait project','Beauftragtes Führungskräfteporträt','Megbízásos vezetői portréprojekt'][i],
  description:commissionNarrative(project,i,subject.names[i]),temporalCoverage:continuationYear?startYear+'/'+continuationYear:projectDate,
  locationCreated:{'@type':'Place',name:city,address:{'@type':'PostalAddress',addressLocality:city,addressCountry:country}},
  creator:{'@type':'Person',name:'Bánhalmi Norbert'},
  about:{'@type':'Person',name:subject.names[i],jobTitle:subject.roles[i],worksFor:{'@type':'Organization',name:client,...(award?{}:{url:source})},
   subjectOf:{'@type':'WebPage',url:subject.profile}},
  ...(award?{citation:[{'@type':'SocialMediaPosting',url:source,publisher:{'@type':'Organization',name:award.publisher}},award.results]}:{})};
}
const items=[...rows.values()].filter(x=>x.slug||!claimed.has(identity(x.url))).sort((a,b)=>
  (b.date||'').localeCompare(a.date||'')||a.title.localeCompare(b.title,'en')||a.url.localeCompare(b.url));
for(const key of firstPartyAlbumLinks.keys())if(items.filter(r=>identity(r.url)===key).length!==1)throw Error('Unresolved Flickr album project: '+key);
const selectedByUrl=new Map(selectedReferences.map(r=>[r.url,r]));
const bookByAnchor=new Map(),bookByUrl=new Map();
for(const b of read('data/reference-book-bibliography.json')){
 if(!/^(?:project-[a-z-]+|reference-entry-[a-f0-9]{20})$/.test(b.anchor)||bookByAnchor.has(b.anchor)||
 !/^978-[0-9-]+$/.test(b.isbn)||!date(b.published)||!/^\/books\/book-[a-z-]+\.html$/.test(b.art)||
 ![b.title,b.story].every(x=>Array.isArray(x)&&x.length===3&&x.every(y=>typeof y==='string'&&y.trim()))||
 (b.primary&&(!selectedByUrl.has(b.primary)||referenceRecordAnchor(identity(b.primary))!==b.anchor))||
 ![b.authors,b.photographers,b.contributors].every(x=>Array.isArray(x)&&x.every(y=>typeof y==='string'&&y.trim()))||
 (b.cover&&(!normalize(b.cover.source)||!text(b.cover.credit)))||
 (b.launch&&(!date(b.launch.date)||!normalize(b.launch.url)||![b.launch.venue,b.launch.streetAddress,b.launch.postalCode,b.launch.city,b.launch.country,...b.launch.titles].every(x=>typeof x==='string'&&x.trim())))||
 (b.profiles||[]).some(x=>!Array.isArray(x.names)||x.names.length!==3||!normalize(x.url))||
 (b.externalSources||[]).some(x=>!/^https:\/\//.test(x.url)||!normalize(x.url)||!Array.isArray(x.labels)||x.labels.length!==3||x.labels.some(y=>typeof y!=='string'||!y.trim()))||
 new Set((b.externalSources||[]).map(x=>identity(x.url))).size!==(b.externalSources||[]).length)throw Error('Invalid book evidence: '+b.id);
 bookByAnchor.set(b.anchor,b);if(b.primary)bookByUrl.set(b.primary,b);
}
if(bookByAnchor.size!==5)throw Error('Missing reviewed book reference');
const bookUrl=(b,i)=>'https://www.banhalmi.art'+['','/de-at','/hu'][i]+b.art;
const bookSource=(b,i)=>externalMedia(bookUrl(b,i),['BANHALMI ART · book record','BANHALMI ART · Buchdatensatz','BANHALMI ART · könyvadatlap'][i]);
const bookExternalSources=(b,i)=>(b.externalSources||[]).map(x=>externalMedia(x.url,x.labels[i]));
function bookNarrative(b,i){
 let t=escape(b.story[i]);
 for(const x of b.profiles||[]){const name=x.names[i];if(t.includes(escape(name)))t=t.replace(escape(name),referencePersonAnchor(name,x.url));}
 return '<p class="event-reference-story">'+t+'</p>';
}
function bookTopic(b,i){
 const people=(names)=>names.map(name=>({'@type':'Person',name,...(name==='Bánhalmi Norbert'?{'@id':'https://www.banhalmi.art/#about'}:{})}));
 return {'@type':'Book',name:b.title[i],isbn:b.isbn,datePublished:b.published,inLanguage:'hu',url:bookUrl(b,i),
 ...(b.authors.length?{author:b.authors.map(name=>name==='Papaya Therapy'?{name}:{'@type':'Person',name})}:{}),
 contributor:people([...b.photographers,...b.contributors]),
 ...(b.launch?{subjectOf:{'@type':'Event',name:b.launch.titles[i],startDate:b.launch.date,url:b.launch.url,location:{'@type':'Place',name:b.launch.venue,address:{'@type':'PostalAddress',streetAddress:b.launch.streetAddress,postalCode:b.launch.postalCode,addressLocality:b.launch.city,addressCountry:b.launch.country}}}}:{}),
 ...(b.externalSources?.length?{citation:b.externalSources.map(x=>({'@type':'CreativeWork',name:x.labels[i],url:x.url}))}:{})};
}

// Exactly matched single photos in named publications and a first-party album; not commissions.
const pressPhotoHosts=new Map([
 ['kisalfold.hu','cdn.kisalfold.hu'],['kiskegyed.hu','image.kiskegyed.hu'],
 ['turizmusonline.hu','turizmusonline.hu'],['turizmus.com','turizmus.com'],['tenger.media','m.blog.hu']
]);
const origoFoodReference="https://www.origo.hu/tafelspicc/2017/03/gasztrofoto-palyazat-the-famous-grouse";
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
 const exactOrigoFood=photo?.scope==='embedded'&&url===origoFoodReference&&
  source==="https://cdn.origo.hu/2026/11/xWCV4FN8aZrIORgCs-hHIR_1xX11NLNHP-E1otdv4nk/fit/1200/801/no/1/czM6Ly9jbXMtcHJvZC1vcmlnby9pbWFnZXMvMjAxNy8wMy8zMS8wNjM3N2E1MTYxZWU5OWY1YmRmM2RkNjY0YzZhYjk1ZWMxMTQ5MGQ5YmEwYTUyOTI5ODEwZTMxZDBhZGZiMjVi.webp"&&
  photo.path==="/assets/img/events/reference-covers/origo-gasztrofoto-2017.webp";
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
    !(exactPress||exactAlbum||exactCommons||exactLegacyPress||exactIssueCover||exactAnitaReuse||exactOrigoFood)||reviewSources.has(source)||reviewPhotos.has(photo.path)||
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
// A documented, distinctly labelled archival portrait of the interviewee, not the article photograph.
const displayedMediaImage=m=>exactMediaImage(m)||!!(m&&m.url==='https://zarido.hu/muvesz-az-uzlet-mogott-3-resz-a-nagykovet/'&&m.image.kind==='archival-portrait'&&m.image.credit==='Ádám Bernadett'&&m.image.license==='https://creativecommons.org/licenses/by-sa/4.0/');
const timelineGroupRows=read('data/reference-timeline-groups.json');
// Exact credited publisher leads. These two delivery hosts differ from their article origins.
const exactSupplementalPressLeads=new Map([
 [
  "https://www.glamour.hu/sztarhirek/raba-timi-interju-karrier-csalad/pbsyz0x",
  [
   "https://image.glamour.hu/1/b9yktlzaHR0cHM6Ly9vY2RuLmV1L3B1bHNjbXMtdHJhbnNmb3Jtcy8xLzYyWmt0a3FUVVJCWHk4Mk4yTmhaRGhtWVRkaU5UYzNObUpoTmpJME1UTTFZalZqWldFeU0yTXlaaTVxY0dWbmtaVURBQUROQlV6TkF2c5GTBc0EsM0Cdg",
   "/assets/img/events/reference-covers/raba-timea-glamour.webp"
  ]
 ],
 [
  "https://story.hu/cimlapsztori/2024/03/22/raba-timea-onbizalomhiany-anyasag-modell-szepsegkiralyno/",
  [
   "https://images.story.hu/1/VPNk9mIaHR0cHM6Ly9pbWFnZXMuc3RvcnkuaHUvMS9NTDRrOWxHYUhSMGNITTZMeTl2WTJSdUxtVjFMM0IxYkhOamJYTXZUVVJCWHk5ak4yUTVNekpoTmkxaVpXVXlMVFF4WmprdFlUTTFPUzAyWVRWaE5HTTFNVEkyTWpVdWFuQmxaNURlQUFHaE1RUZGVAs0EsADCw94AAqEwBaExBA",
   "/assets/img/events/reference-covers/raba-timea-story.webp"
  ]
 ]
]);
// Exact reviewed Vikó image/source pairs; no generic cross-origin or client inference.
const exactVikoCovers=new Map([
 [
  "https://uniside.hu/service-design-day-uniside-kerekasztal-sziget-vakvarju-elte-szolgaltatas/",
  [
   "https://cms.uniside.hu/wp-content/uploads/2026/10/Photo-2026.-10.-15.-15-19-34-scaled.jpg",
   "/assets/img/events/reference-covers/viko-service-design-day-photo.webp",
   "Speier Vikó",
   false
  ]
 ],
 [
  "https://thepactmusicsociety.wordpress.com/2020/06/14/career-highlights-budapest-based-photographer-viko-speier-takes-on-a-viscerally-artistic-project-for-an-art-based-magazine-after-recording-artist-christones-newest-release/",
  [
   "https://thepactmusicsociety.wordpress.com/wp-content/uploads/2020/06/img_0313.jpg",
   "/assets/img/events/reference-covers/viko-christone-photo.webp",
   "Viko Speier",
   false
  ]
 ],
 [
  "https://maltai.hu/cikk/hir/3160",
  [
   "https://static.wixstatic.com/media/94a708_9d94b7a7689547e885cfb82b7c5440ef~mv2.jpg",
   "/assets/img/events/reference-covers/viko-balatoni-bormamor-photo.webp",
   "Speier Vikó",
   true
  ]
 ],
 [
  "https://www.milcclub.com/post/styled-shoot-tihany",
  [
   "https://static.wixstatic.com/media/b0aee1_a53684bb962442ddb42900fe3ac5b684~mv2.jpg",
   "/assets/img/events/reference-covers/viko-tihany-styled-photo.webp",
   "Speier Viktória",
   false
  ]
 ],
 [
  "https://www.milcclub.com/post/a-sz%C3%B3-amit-keresek",
  [
   "https://static.wixstatic.com/media/b0aee1_4dd599d95c424129aadaa7e1e3a79a4e~mv2.jpg",
   "/assets/img/events/reference-covers/viko-medvesi-photo.webp",
   "Speier Vikó",
   false
  ]
 ],
 [
  "https://web.archive.org/web/20161102154620/http://www.eea.europa.eu/highlights/milan-uhersky-brod-nicosia-take",
  [
   "https://static.wixstatic.com/media/94a708_d763cc8c6891438da2c93a47f2243cfe~mv2.jpg",
   "/assets/img/events/reference-covers/viko-sunrise-ride-photo.webp",
   "Viktória Speier",
   false
  ]
 ]
]);
const supplementalCoverByUrl=new Map(), supplementalCoverByPath=new Map();
for(const image of read('data/reference-priority-covers.json')){
 const url=normalize(image.url), source=image.photoSource&&normalize(image.photoSource);
 const primary=items.find(r=>url&&identity(r.url)===identity(url));
 const verifiedLead=exactSupplementalPressLeads.get(url);
 const approvedViko=exactVikoCovers.get(url);
 const exactViko=source===approvedViko?.[0]&&image.path===approvedViko?.[1]&&image.credit===approvedViko?.[2];
 const separateViko=Boolean(exactViko&&approvedViko[3]&&image.separateCoverCredit===true);
 const approvedPhotoSource=url&&source&&(new URL(source).origin===new URL(url).origin||
   (source===verifiedLead?.[0]&&image.path===verifiedLead[1])||exactViko);
 // A source-specific, reviewed original replaces an excerpt; this does not assert a new reuse licence.
 const evidence=image.photoEvidence;
 const projectPages=new Map([
  ['https://tinkmara.com/2014/12/14/magyar-nok-new-yorkban/','https://www.banhalmi.art/exhibitions/fotokiallitas3.html'],
  ['https://kultura.hu/percenkent-valtozo-kiallitas-nyilik-a-balatonnal/','https://www.banhalmi.art/exhibitions/theframe.html']
 ]);
 const reviewedOriginal=Boolean(evidence&&source&&primary&&text(evidence.description)&&
  /^[a-f0-9]{64}$/.test(evidence.sourceSha256)&&evidence.credit===image.credit&&
  ['Bánhalmi Norbert',''].includes(evidence.author)&&text(image.credit)&&
  (evidence.scope==='publication-photo'&&normalize(evidence.publication)===primary.url||
   evidence.scope==='related-project-photo'&&primary.url==='https://volksgruppen.orf.at/magyarok/stories/3295966/'&&
   normalize(evidence.publication)==='https://rolunk.at/magazin/sokan-mondjak-hogy-a-magyarok-nem-osszetartoak-szeretnem-bebizonyitani-hogy-ez-nem-igy-van/'&&
   source==='https://rolunk.at/wp-content/uploads/2025/10/klimaBMi.jpg'||
   evidence.scope==='related-project-photo'&&primary.url==='https://www.milcclub.com/mostvagysoha'&&
   normalize(evidence.publication)==='https://www.milcclub.com/post/a-pillanat-ami-majd-lesz-az-most-volt'&&
   source==='https://static.wixstatic.com/media/b0aee1_91817921ade34ae6905950688c3dcafc~mv2.jpg'&&albumText(evidence.context)||

   evidence.scope==='owned-project'&&normalize(evidence.publication)===projectPages.get(primary.url)&&
   new URL(source).origin==='https://www.banhalmi.art'&&/^\/assets\/img\/exhibitions\//.test(new URL(source).pathname)));
 if(evidence&&!reviewedOriginal)throw Error('Invalid reviewed original photo evidence: '+image.url);
 const bookCover=bookByUrl.get(url)?.cover;
 const verifiedBookCover=image.bookCover===true&&bookCover&&bookCover.source===source&&bookCover.credit===image.credit;
 const excerptPage=image.sourcePage&&normalize(image.sourcePage);
 const isSamePdfPage=excerptPage&&primary&&/\.pdf#page=[1-9]\d*$/.test(excerptPage)&&excerptPage.split('#')[0]===primary.url;
 const relatedSourcePage=excerptPage&&primary&&timelineGroupRows.some(g=>identity(g.primary)===identity(primary.url)&&
   g.related.some(u=>u===excerptPage||g.relatedPages?.[u]&&excerptPage===u+'#page='+g.relatedPages[u]));
 const selectedSourcePage=excerptPage&&primary&&selectedByUrl.get(primary.url)?.sources?.some(u=>identity(u)===identity(excerptPage));
 const knownRelatedPage=isSamePdfPage||relatedSourcePage||selectedSourcePage||excerptPage&&primary&&mediaEntry(primary)?.related?.some(u=>identity(u)===identity(excerptPage));
 const capture=image.captureEvidence;
 const approvedCaptures={
  "https://volksgruppen.orf.at/magyarok/stories/3300930/": {
    "kind": "original-desktop-view",
    "publisher": "ORF Magyarok",
    "sourceSha256": "e3e2c45859c41b1f22b9621300155760eb095b036f031e34bb7f945256d71a98",
    "contextType": "documentary-publication",
    "photoCredit": "ORF",
    "photoCreditScope": "editorial-stock",
    "sourcePage": null
  },
  "https://volksgruppen.orf.at/magyarok/stories/3300070/": {
    "kind": "original-desktop-view",
    "publisher": "ORF Magyarok",
    "sourceSha256": "0eed04c9c8b294d9fe534c2829e49975428e62b8b3861bbb8b83683cbaf77cb5",
    "contextType": "documentary-publication",
    "photoCredit": "ORF.at/Sonja Ryzenski",
    "photoCreditScope": "editorial-stock",
    "sourcePage": null
  },
  "https://kreativ.hu/cikk/young-lions-speier-viktoria-czebe-adel": {
    "kind": "original-desktop-view",
    "publisher": "Kreatív",
    "sourceSha256": "ef4bdd220d8e2fda24659ee0a0564d69fdcd3edc3d584a61a508fd3cfb8011c8",
    "sourcePage": null
  },
  "https://volksgruppen.orf.at/magyarok/stories/3228649/": {
    "kind": "original-desktop-view",
    "publisher": "ORF Magyarok",
    "sourceSha256": "b909feea11b2424a32395af556270fe8991a8c6ab1efa9020a5699f27a473e89",
    "photoCredit": "Csomor Lilien | Brand Art Studio",
    "photoCreditScope": "source-caption",
    "sourcePage": null
  },
  "https://veszpremkukac.hu/kiallitas-az-internet-hazugsagai/": {
    "kind": "original-desktop-view",
    "publisher": "Veszprém Kukac",
    "sourceSha256": "642b958f4ff5a75da193b48f955d3a5689dfd47a977e3e6080e4c94fce292bd6",
    "contextType": "published-exhibition-illustration",
    "sourcePage": null
  },
  "https://epa.oszk.hu/05300/05335/00163/pdf/EPA05335_verocei_tukor_2024_05_majus.pdf": {
    "kind": "original-pdf-page",
    "publisher": "Verőcei Tükör",
    "page": 10,
    "sourceSha256": "2f5b670ff2f7909d1d54d925a73fdbe8624ad05935cf8ed9e404ddf43df23425",
    "sourcePage": "https://epa.oszk.hu/05300/05335/00163/pdf/EPA05335_verocei_tukor_2024_05_majus.pdf#page=10"
  },
  "https://mokapodcast.libsyn.com/website/115-speier-vik": {
    "kind": "original-desktop-view",
    "publisher": "MÓKA Podcast · Libsyn",
    "sourceSha256": "50498b2b0abcdc68ee66884dadb80559c2e016090e0cb9e45fe74d2aa27a82ee",
    "sourcePage": null
  },
  "https://www.top100ofhungary.eu/company/197578/banhalmi-norbert-executive-portre-es-muveszeti-fotografia": {
    "kind": "original-desktop-view",
    "publisher": "TOP 100 of HUNGARY",
    "sourceSha256": "60f9b3e852ff7c4a7cb7ef644e4cc73b9683d9f136a727d8432bbf36b7d45364",
    "contextType": "commercial-directory-listing",
    "sourcePage": "https://www.top100ofhungary.eu/sub-category/27/fenykepezes"
  },
  "https://www.veol.hu/helyi-kultura/2021/06/digitalis-kiallitas-nyilt-a-tihanyi-apatsagi-galeriaban": {
    "kind": "original-desktop-view",
    "publisher": "VEOL",
    "sourceSha256": "a3334899d207da02eb3ce0674056b38e2229930703904dd16bedd32972211920",
    "photoCredit": "Penovác Károly/Napló",
    "photoCreditScope": "source-caption",
    "sourcePage": null
  },
  "https://www.veol.hu/helyi-kultura/2020/10/eletre-keltette-az-orvosno-a-termeszet-szepsegeit-a-tihanyi-galeriaban": {
    "kind": "original-desktop-view",
    "publisher": "VEOL",
    "sourceSha256": "6411f88c32ea4acbc8f91c328141635f3c2dc29737c929dbb5bd41e359556e78",
    "photoCredit": "Rege Galéria",
    "photoCreditScope": "source-caption",
    "sourcePage": null
  },
  "https://fotoshow.hu/jelentkezes/?ee=3": {
    "kind": "original-desktop-view",
    "publisher": "Fotoplus Fotoshow",
    "sourceSha256": "1e968ddace782e08b24327504dc416225cef710fd43dcb5e6da9b93af91b22be",
    "contextType": "documentary-publication",
    "sourcePage": "https://fotoshow.hu/programlista/"
  },
  "https://www.vik.bme.hu/document/1295/original/bme_lanyok_napja_2017_webre.pdf": {
    "kind": "original-pdf-page",
    "publisher": "IMPULZUS · BME VIK",
    "sourceSha256": "a35731828f185a8e004d8ca9066e8ec016ab1b5fee4edf45cbcf59a61c257619",
    "page": 16,
    "photoCredit": "Bánhalmi Norbert, SPOT Fotókör, pixabay.com",
    "photoCreditScope": "printed-collective",
    "sourcePage": "https://www.vik.bme.hu/document/1295/original/bme_lanyok_napja_2017_webre.pdf#page=16"
  },
  "https://epa.oszk.hu/01900/01927/00394/#3948": {
    "kind": "original-desktop-view",
    "publisher": "Országos Széchényi Könyvtár · Magyar Nemzeti Bibliográfia",
    "sourceSha256": "9c4f91158865658e9b07257bd985394e67258b9844c1ae49a1d7c2585af48383",
    "contextType": "documentary-publication",
    "photoCredit": "Bánhalmi Norbert",
    "photoCreditScope": "bibliographic-contributor",
    "sourcePage": "https://epa.oszk.hu/01900/01927/00394/#3948"
  },
  "https://n4b.hu/kozlemenyek/press_release.php?id=8653&lstresults=22&no_results_total=852": {
    "kind": "original-desktop-view",
    "publisher": "news4business",
    "sourceSha256": "89e3a0b7858236d7911b22fc7fe8f5a7c7afdcaacd0afbda6e9ba33c3a911ec1",
    "contextType": "documentary-publication",
    "sourcePage": null
  },
  "https://viennafamilynetwork.com/business-members/": {
    "kind": "original-desktop-view",
    "publisher": "Vienna Family Network",
    "sourceSha256": "4a23ba354224ed87451118e22d44b222a7eb7b6a014395ca9aa0c5b2ab078eac",
    "contextType": "directory-listing",
    "sourcePage": null
  },
  "https://fenykepeszkor.hu/egyesuleti-tag/banhalmi-norbert/": {
    "kind": "original-desktop-view",
    "publisher": "Pannon Fényképészkör",
    "sourceSha256": "6cbfd4646879b2eb701921de8348e71c8e43dfb294acfee429a831d7aff42175",
    "sourcePage": null
  },
  "https://everness.hu/fesztival/programok/fellepok/banhalmi-norbert": {
    "kind": "original-desktop-view",
    "publisher": "Everness",
    "sourceSha256": "fef8c390d27cdb104a0a814f0e0a65851a8495ac4b46937b9d2d520d7b0442e2",
    "sourcePage": null
  },
  "https://www.fotozasturul.eu/profile-64-banhalmi-norbert-executive-portre-es-muveszeti-fotografia": {
    "kind": "original-desktop-view",
    "publisher": "Turul Fotózás",
    "sourceSha256": "63875c90ee238dd72eca12c1e767165eb267c8167df2b9447f44ecba1b432a35",
    "contextType": "commercial-directory-listing",
    "sourcePage": null
  },
  "https://open.spotify.com/episode/4r1M10P4Gcuu6HlAaBxwNv": {
    "kind": "original-desktop-view",
    "publisher": "Podiverzum · 90.9 Jazzy - Dr. Jazzy",
    "sourceSha256": "f8bc6f837870de60672ad8a9370188c3590e7fed05e4825f7d3c6c118461d0ab",
    "contextType": "audio-episode-cover",
    "sourcePage": "https://podiverzum.hu/podcast/90-9-jazzy-dr-jazzy/banhalmi-norbert-fotomuvesz-2684b15a"
  },
  "https://fotosviadal.hu/fotosviadal-hetvege-2021/": {
    "kind": "original-desktop-view",
    "publisher": "Fotósviadal",
    "sourceSha256": "9e4bad64d08db78ac55f6eebfbabc666cbdb08b554402ef4c36803480e24642f",
    "sourcePage": null
  },
  "https://www.hipstudio.hu/kapcsolat": {
    "kind": "original-pdf-page",
    "publisher": "HIPStudio",
    "sourceSha256": "1f839c9932752706afd880c103dffee58451198f56b1b8433ac6c5fc7426c4e0",
    "page": 6,
    "sourcePage": "https://docs.wixstatic.com/ugd/b0aee1_6a982328d7fb44948c05188d2cd35bec.pdf#page=6"
  },
  "https://www.milcclub.com/ambassadors": {
    "kind": "original-desktop-view",
    "publisher": "OM SYSTEM · MILC Club",
    "sourceSha256": "8ca7ae3efd6b76d8fda81b0faa673a06464a71066d751f6b6e23cdfceb936ee9",
    "sourcePage": null
  },
  "https://www.banhalmi.art/hu/exhibitions/mas-kepp-mas.html": {
    "kind": "original-desktop-view",
    "publisher": "BANHALMI ART",
    "sourceSha256": "798dea936cc78f9e3ca1be09a29903d2dada53af931034875148b591ef80f0ed",
    "contextType": "documentary-publication",
    "sourcePage": "https://www.banhalmi.art/hu/exhibitions/mas-kepp-mas.html"
  },
  "https://www.tixa.hu/mituzensz_akepeiddel_workshop_besmartklub20171028": {
    "kind": "original-desktop-view",
    "publisher": "Tixa",
    "sourceSha256": "cd5aaab108fb6ef1e54d1f2b1c226d8e420691856eaa12061f28d9b9e445d179",
    "sourcePage": null
  },
  "https://www.milcclub.com/post/%C3%BAton-a-f%C3%B6ld-k%C3%B6z%C3%A9ppontja-fel%C3%A9": {
    "kind": "original-desktop-view",
    "publisher": "MILC Club",
    "sourceSha256": "75d9bbd574064c33f3a97c19d173702e69d0b9a7da5e94df6bb6be670f41c9db",
    "contextType": "documentary-publication",
    "sourcePage": null
  },
  "https://bookberry.hu/termek/meses-konyv/": {
    "kind": "original-desktop-view",
    "publisher": "BANHALMI ART",
    "sourceSha256": "adc701f41df93fd7f12fd88000f6674f37ad37c5b1e45974f707ae193d6b6d88",
    "contextType": "bibliographic-contributor",
    "photoCredit": "Bánhalmi Norbert",
    "photoCreditScope": "bibliographic-contributor",
    "sourcePage": "https://www.banhalmi.art/hu/books/book-meses-konyv.html"
  },
  "https://www.boon.hu/helyi-kozelet/2012/05/boonhetfo-ki-lesz-a-varos-hangja": {
    "kind": "original-video-frame",
    "publisher": "BANHALMI X HIPStudio · YouTube",
    "sourceSha256": "427365b7d34a3d18f9ca090cad8a48f8851fddd5beb4a830dc55ac5cc90a3a3a",
    "frameSource": "https://i.ytimg.com/vi/fnQivsllXbA/hq1.jpg",
    "sourcePage": "https://www.youtube.com/watch?v=fnQivsllXbA"
  }
};
 const approvedCapture=approvedCaptures[primary?.url];
 const reviewedCapture=Boolean(capture&&approvedCapture&&capture.photoAuthor==='unverified'&&
  capture.kind===approvedCapture.kind&&capture.publisher===approvedCapture.publisher&&
  capture.sourceSha256===approvedCapture.sourceSha256&&/^[a-f0-9]{64}$/.test(capture.sourceSha256)&&
  (capture.photoCredit||null)===(approvedCapture.photoCredit||null)&&
  (capture.photoCreditScope||null)===(approvedCapture.photoCreditScope||null)&&
  (capture.page||null)===(approvedCapture.page||null)&&(image.sourcePage&&excerptPage?new URL(image.sourcePage).href:null)===approvedCapture.sourcePage&&
  (capture.frameSource||null)===(approvedCapture.frameSource||null)&&
  (capture.contextType||null)===(approvedCapture.contextType||null)&&
  !image.photoSource&&!image.credit&&(capture.kind==='original-video-frame'?image.width>=480&&image.height>=360:image.width>=900&&image.height>=650));
 if(capture&&!reviewedCapture)throw Error('Invalid original publication page capture: '+image.url);

 if(!primary||(image.sourcePage&&(!(knownRelatedPage||reviewedCapture)||image.photoSource))||supplementalCoverByUrl.has(primary.url)||supplementalCoverByPath.has(image.path)||
   !/^\/assets\/img\/events\/reference-covers\/[a-z0-9-]+\.webp$/.test(image.path)||!fs.existsSync(image.path.slice(1))||
   !Number.isInteger(image.width)||image.width<(image.photoSource?250:110)||!Number.isInteger(image.height)||image.height<(image.photoSource?170:15)||
   !Array.isArray(image.alt)||image.alt.length!==3||!image.alt.every(x=>text(x))||
   (image.bookCover&&!verifiedBookCover)||
   (image.separateCoverCredit&&!separateViko)||
   (image.photoSource?(!reviewedOriginal&&(!approvedPhotoSource||(!verifiedBookCover&&!separateViko&&image.credit!==primary.credit))):!!image.credit))
  throw Error('Invalid matched supplemental cover: '+image.url);
 supplementalCoverByUrl.set(primary.url,image);
 supplementalCoverByPath.set(image.path,image);
}
function supplementalImage(image,i){
 return {'@type':'ImageObject',contentUrl:base+image.path,width:image.width,height:image.height,name:image.alt[i],
  isBasedOn:image.photoSource||image.captureEvidence?.frameSource||image.sourcePage||image.url,...(image.credit?{creditText:image.credit}:{}),
  ...(image.photoEvidence?.author?{creator:{'@type':'Person',name:image.photoEvidence.author}}:{})};
}
// A photograph or publication graphic explicitly selected by the portfolio owner
// supersedes a title-only excerpt, never another project or a publisher file by inference.
const ownerCoverByUrl=new Map(), ownerCoverByPath=new Map();
for(const image of read('data/reference-owner-selected-covers.json')){
 const url=normalize(image.url), source=image.source&&normalize(image.source);
 const primary=items.find(r=>url&&identity(r.url)===identity(url));
 const canonicalArt=image.kind==='announcement'&&url==='https://www.banhalmi.art/hu/writing.html#budapest-artineris';
 if(!primary||ownerCoverByUrl.has(primary.url)||ownerCoverByPath.has(image.path)||
   !/^\/assets\/img\/events\/reference-covers\/owner-selected-[a-z0-9-]+\.webp$/.test(image.path)||!fs.existsSync(image.path.slice(1))||
   ![image.width,image.height].every(x=>Number.isInteger(x)&&x>=250&&x<=1280)||!albumText(image.alt)||
   !['photo','announcement'].includes(image.kind)||(image.source&&!source)||
   typeof image.credit!=='string'||(image.credit&&!text(image.credit))||
   (image.note&&!albumText(image.note))||(image.kind==='announcement'&&(!source||!image.note||image.credit))||
   (canonicalArt&&!source?.startsWith('https://www.instagram.com/artineris/')))throw Error('Invalid owner-selected reference cover: '+image.url);
 ownerCoverByUrl.set(primary.url,image);ownerCoverByPath.set(image.path,image);
}
function ownerCoverImage(image,i){
 return {'@type':'ImageObject',contentUrl:base+image.path,width:image.width,height:image.height,name:image.alt[i],
  ...(image.source?{isBasedOn:image.source}:{}),...(image.credit?{creditText:image.credit}:{}),
  ...(image.note?{caption:image.note[i]}:{})};
}
function applyOwnerCover(item,r,i){
 const cover=ownerCoverByUrl.get(r.url);
 if(!cover)return;
 const existingCredit=[item.meta||''].flat(Infinity).filter(Boolean).join('');
 const creditRow=cover.credit?'<div class="reference-image-credit">'+escape(copy[i].photo+': '+cover.credit)+'</div>':'';
 let chosenMeta=existingCredit;
 if(cover.credit)chosenMeta=chosenMeta.replace(/<p class="event-reference-credit">[\s\S]*?<\/p>/g,'').replace(/<div class="reference-image-credit">[\s\S]*?<\/div>/g,'');
 item.meta=chosenMeta+creditRow;
 const provenance=[...String(item.media||'').matchAll(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/g)].flatMap(([,part])=>[...part.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].map(([a])=>a));
 if(provenance.length)item.primary=[...(item.primary||[]),...provenance];
 item.media='<figure class="event-reference-story-figure"'+(cover.kind==='announcement'?' data-reference-announcement':'')+'><img src="'+escape(cover.path)+'" width="'+cover.width+'" height="'+cover.height+'" alt="'+escape(cover.alt[i])+'" loading="lazy" decoding="async"></figure>';
 if(item.variant==='unillustrated')item.variant='illustrated';
 if(cover.note)item.details=(item.details||'')+'<p class="reference-image-context">'+escape(cover.note[i])+'</p>';
 // The source disclosure deduplicates all photo and publication identities later.
 if(cover.source&&new URL(cover.source).hostname==='www.flickr.com')
  item.primary=[...(item.primary||[]),externalMedia(cover.source,['Selected photograph · Flickr','Ausgewähltes Foto · Flickr','Kiválasztott fotó · Flickr'][i])];
}
const amchamTaggedByCard=new Map();
for(const rec of read('data/reference-amcham-post-tags.json')){
 const post=normalize(rec.url);
 if(!/^[a-z0-9-]+$/.test(rec.card)||amchamTaggedByCard.has(rec.card)||!post||
    !identity(post).startsWith('linkedin:')||!Array.isArray(rec.people)||!rec.people.length||
    new Set(rec.people.map(p=>p.tagged)).size!==rec.people.length||
    rec.people.some(p=>!text(p.name)||!/^https:\/\/(?:[a-z]+\.)?linkedin\.com\/in\//.test(p.tagged)||
      p.profile&&!normalize(p.profile)||p.role&&!albumText(p.role)))throw Error('Invalid matched AmCham post: '+rec.card);
 amchamTaggedByCard.set(rec.card,rec);
}
// Give a missing verified organizer post one citation on its existing album.
// Editions already represented as catalogue sources do not need a second entry.
const cataloguedSourceIds=new Set(items.map(row=>identity(row.url)));
function taggedAlbumCitation(row){
 if(row.kind!=='portfolio')return {};
 const card=row.slug||referenceRecordAnchor(identity(row.url));
 const post=amchamTaggedByCard.get(card)?.url;
 const known=firstPartyAlbumByUrl.get(row.url)?.publication?.url;
 if(!post||cataloguedSourceIds.has(identity(post)))return known?{citation:[known]}:{};
 const existing=known?[known]:(selectedByUrl.get(row.url)?.sources||mediaEntry(row)?.related||[]);
 const seen=new Set();
 const citation=[...existing,post].filter(raw=>{
  const url=normalize(raw);
  if(!url)return false;
  const key=identity(url);
  if(seen.has(key))return false;
  seen.add(key);
  return true;
 });
 return {citation};
}
const json={
 '@context':'https://schema.org','@type':'ItemList','@id':uri,name:'BANHALMI Photography: public references and evidence',
 url:uri,description:'Public editorial, institutional and partner sources with documented chronology where available. Dates sort newest first; undated records follow. Source roles are not endorsements.',
 itemListOrder:'https://schema.org/ItemListOrderDescending',numberOfItems:items.length,subjectOf:paths.map((path,i)=>({'@type':'WebPage',url:base+path+'#public-reference-catalog',inLanguage:languages[i]})),
 itemListElement:items.map((x,i)=>({'@type':'ListItem',position:i+1,item:{
  ...(commissionByUrl.has(x.url)?{...commissionTopic(commissionByUrl.get(x.url),0),image:commissionImage(commissionByUrl.get(x.url),0),
   url:base+paths[0]+'#'+x.slug,...(commissionByUrl.get(x.url).award?{}:{citation:[x.url]})}:{
  '@type':x.kind==='video'?'CreativeWork':x.kind==='portfolio'?'CreativeWork':x.kind==='authority'?'WebPage':'CreativeWork',
  name:mediaEntry(x)?.title[0]||reviewByUrl.get(x.url)?.titles[0]||x.title,url:x.url,genre:mediaEntry(x)?mediumLabels[mediaEntry(x).kind][0]:types[reviewByUrl.get(x.url)?.photo.scope==='embedded'?'press':x.kind][0],
  ...(mediaEntry(x)?{about:{'@type':'CreativeWork',name:projects.get(mediaEntry(x).project).name[0]},...(displayedMediaImage(mediaEntry(x))?{image:{'@type':'ImageObject',contentUrl:base+mediaEntry(x).image.path,isBasedOn:mediaEntry(x).image.source,...(mediaEntry(x).image.credit?{creditText:mediaEntry(x).image.credit}:{}),...(mediaEntry(x).image.license?{license:mediaEntry(x).image.license}:{}),...(derivativeFor(x.url)?{isBasedOn:[mediaEntry(x).image.derivedFrom,mediaEntry(x).image.source],dateCreated:mediaEntry(x).image.captureDate,copyrightHolder:{'@type':'Person',name:'Bánhalmi Norbert'}}:{})}}:{}),...(mediaEntry(x).related?{citation:mediaEntry(x).related}:{}),...(mediaEntry(x).relatedEvent?{subjectOf:{'@type':'Event',name:mediaEntry(x).relatedEvent.name,startDate:mediaEntry(x).relatedEvent.date,url:mediaEntry(x).url,organizer:{'@type':'Organization',name:'BANHALMI'},location:{'@type':'Place',name:'Studio BANHALMI, Budapest'}}}:{})}:{}),
  ...(x.publisher?{publisher:mediaEntry(x)?.publisherPerson?{'@type':'Person',name:x.publisher,url:mediaEntry(x).publisherPerson}:{'@type':'Organization',name:mediaEntry(x)?.project==='artineris'?'BANHALMI ART':x.publisher}}:{}),
  ...(mediaEntry(x)?.archiveUploadDate?{uploadDate:mediaEntry(x).archiveUploadDate}:{}),
  ...(x.date?{[mediaEntry(x)?.dateKind==='upload'?'uploadDate':x.dateKind==='event'||mediaEntry(x)?.dateKind==='edition'?'temporalCoverage':'datePublished']:x.date}:{}),
  ...(x.credit?{creditText:x.credit}:{}),
  ...(selectedByUrl.get(x.url)?.verifiedPersonRole?{[selectedByUrl.get(x.url).verifiedPersonRole.property]:{'@type':'Person','@id':selectedByUrl.get(x.url).verifiedPersonRole.id,name:selectedByUrl.get(x.url).verifiedPersonRole.name}}:{}),
  ...(selectedByUrl.has(x.url)?{citation:[...new Set([...selectedByUrl.get(x.url).sources,...(bookByUrl.get(x.url)?.externalSources||[]).map(s=>s.url)])]}:{}),
  ...(reviewByUrl.has(x.url)&&!mediaEntry(x)?{image:{'@type':'ImageObject',contentUrl:base+reviewByUrl.get(x.url).photo.path,
    creator:{'@type':'Person',name:'Bánhalmi Norbert'},creditText:reviewByUrl.get(x.url).photo.publishedCredit||reviewByUrl.get(x.url).photo.creditText,
    isBasedOn:reviewByUrl.get(x.url).photo.source,
    ...(reviewByUrl.get(x.url).photo.license?{license:reviewByUrl.get(x.url).photo.license}:{})}}:{}),
  ...(firstPartyAlbumByUrl.has(x.url)?{image:firstPartyAlbumImage(firstPartyAlbumByUrl.get(x.url))}:{}),
  ...taggedAlbumCitation(x),
  ...(supplementalCoverByUrl.has(x.url)?{image:supplementalImage(supplementalCoverByUrl.get(x.url),0)}:{}),
  ...(x.url===nemanjaForbes.url?{image:{'@type':'ImageObject',contentUrl:base+nemanjaForbes.image,isBasedOn:nemanjaForbes.source,width:764,height:501,creditText:'BANHALMI Photography'}}:{}),
  ...(selectedImages.has(x.url)&&!mediaEntry(x)?{image:{'@type':'ImageObject',contentUrl:base+selectedImages.get(x.url).path,
    creator:{'@type':'Person',name:'Bánhalmi Norbert'},license:selectedImages.get(x.url).license,creditText:selectedImages.get(x.url).creditText}}:{}),
  ...(ownerCoverByUrl.has(x.url)?{image:ownerCoverImage(ownerCoverByUrl.get(x.url),0)}:{}),
  ...(archiveVisualByUrl.has(x.url)?{image:archiveVisualImage(archiveVisualByUrl.get(x.url),0)}:{}),
  ...(x.url===newArchiveCase.url?{description:newArchiveCase.story.detail[0],citation:[...new Set(newArchiveCase.links.map(l=>l.url).filter(u=>u!==x.url))],image:{'@type':'ImageObject',contentUrl:base+newArchiveCase.asset.path,isBasedOn:newArchiveCase.asset.source,width:newArchiveCase.asset.width,height:newArchiveCase.asset.height,creditText:newArchiveCase.credit}}:{})
  })
 }}))
};
function save(path,data){
 if(check){if(fs.readFileSync(path,'utf8')!==data)throw Error('Stale reference catalogue output: '+path);}
 else fs.writeFileSync(path,data);
}

console.log(JSON.stringify({total:items.length,dated:items.filter(x=>x.date).length,undated:items.filter(x=>!x.date).length,groups:Object.fromEntries(Object.keys(types).map(k=>[k,items.filter(x=>x.kind===k).length]))}));

const copy=[
 {headline:'References', description:'Explore original partner posts, press coverage, interviews and photo archives from BANHALMI Photography. Vienna first, with selected Budapest and international work.', photo:'Photo credit', highlights:'View the featured story'},
 {headline:'Referenzen', description:'Originalbeiträge von Partnern, Presseberichte, Interviews und Fotoarchive von BANHALMI Photography. Mit Schwerpunkt Wien und ausgewählten Arbeiten aus Budapest und weiteren Orten.', photo:'Fotocredit', highlights:'Zum vorgestellten Beitrag'},
 {headline:'Referenciák', description:'Partnereink eredeti posztjai, sajtómegjelenések, interjúk és fotóarchívumok a BANHALMI Photography munkáiról. Elsősorban Bécsből, valamint Budapestről és más helyszínekről.', photo:'Fotós kredit', highlights:'Ugrás a kiemelt történethez'},
];
const escape=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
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
const archiveCases=new Map(), transferredDuplicates=new Set();
for(const [n,c] of sourceTransfer.cases.entries()){
 const normalized=normalize(c.url), target=normalized&&items.find(x=>identity(x.url)===identity(normalized));
 if(!target||archiveCases.has(identity(target.url))||c.eventDate&&(!date(c.eventDate)||!normalize(c.eventDateSource)))
  throw Error('Unresolved migrated archive owner '+c.url);
 const cover=c.cover&&coverByAlbum.get('flickr-album:'+c.cover);
 if(c.cover&&!cover)throw Error('Missing corresponding migrated album cover '+c.cover);
 if(c.ownedMedia&&(!fs.existsSync(c.ownedMedia.path.slice(1))||!normalize(c.ownedMedia.source)||!c.ownedMedia.width||!c.ownedMedia.height))
  throw Error('Unverified first-party archive asset '+c.url);
 if(c.sourceExcerpt&&(!fs.existsSync(c.sourceExcerpt.path.slice(1))||identity(normalize(c.sourceExcerpt.source))!==identity(normalize(c.url))||
    !c.sourceExcerpt.width||!c.sourceExcerpt.height||c.sourceExcerpt.capturedOn&&!date(c.sourceExcerpt.capturedOn)||
    !c.sourceExcerpt.title?.every(t=>typeof t==='string'&&t.trim())))
  throw Error('Invalid original Flickr text capture '+c.url);
 if(c.sourceCapture){
  const m=c.sourceCapture,u=normalize(m.source);
  if(c.sourceExcerpt||c.ownedMedia||!u||
   !['publication-spread','video-preview','publisher-headline','published-sample-photo','original-desktop-view'].includes(m.kind)||
   !/^\/assets\/img\/references\/media\/[a-z0-9-]+\.webp$/.test(m.path)||!fs.existsSync(m.path.slice(1))||
   ![m.width,m.height].every(x=>Number.isInteger(x)&&x>0)||!albumText(m.title)||m.caption&&!albumText(m.caption)||
   ![c.url,...(c.links||[]).map(x=>x.url)].some(x=>identity(normalize(x))===identity(u))||
   m.kind==='published-sample-photo'&&(c.url!=='https://www.fotoplus.hu/om_system_pen_speier_viko'||m.originalPhoto!=='https://www.fotoplus.hu/shop_ordered/58900/pic/Rendezvenyek/2026-10/OM-System-PEN/Viko/23-07-2026.jpg'||m.photoAuthor!=='Vikó Speier'||m.photoCredit!=='Speier Vikó'||m.sourceSha256!=='82b635ad3d99011b38ddaf6adc2edf0900bb322a5ad508d23538ca2ee171c0d0')||
   m.kind==='original-desktop-view'&&(m.photoAuthor!=='unverified'||m.width<900||m.height<650||!((c.url==='https://www.youtube.com/watch?v=0yOP1w9dKvw'&&u==='https://www.milcclub.com/post/talp-alatt-a-v%C3%A1ros'&&m.publisher==='MILC Club'&&m.sourceSha256==='e75f9b6fe63813e3afa002c32dc0972ef8a5d70ec87188908c182b68178da7a8')||(c.url==='https://bevasarloutca.hu/cikkek/ix-fotosviadal-2025'&&u==='https://fenykepeszkor.hu/cikkek/ez-tortent-tavasszal/'&&m.publisher==='Pannon Fényképészkör'&&m.sourceSha256==='6812a199d83f915a4806631d3fe0af5a2143385670dbff2bdc61b62c1c91da16')||(c.url==='https://teddprobara.hu/event'&&u==='https://teddprobara.hu/event'&&m.publisher==='Tedd Próbára!'&&m.sourceSha256==='449b2d134e178f94811b0e3d1c49c4ddcfef76cad30e64ff0afd292bbd86d64d')||(c.url==="https://volksgruppen.orf.at/magyarok/stories/3354195/"&&u==="https://volksgruppen.orf.at/magyarok/stories/3354195/"&&m.publisher==="ORF Magyarok"&&m.sourceSha256==="b4b4f69b159d20f080facd6d7952d3a1abffd3720cd2c0eef57cdad4ef4a83d4")))||
   m.linkPreview&&(m.kind!=='video-preview'||!/^https:\/\/www\.instagram\.com\/reel\/[A-Za-z0-9_-]+\/$/.test(u)))
    throw Error('Invalid supplied capture '+c.url);
 }
 for(const u of c.omit||[]){
  const duplicate=normalize(u)&&items.find(x=>identity(x.url)===identity(normalize(u)));
  if(!duplicate||duplicate===target||transferredDuplicates.has(duplicate.url))throw Error('Ambiguous migrated archive duplicate '+u);
  transferredDuplicates.add(duplicate.url);
 }
 const anchor='transferred-reference-'+(n+1);
 archiveCases.set(identity(target.url),{...c,cover,anchor});
}
function albumCoverMarkup(cover,i,title){
 const tag=['Flickr album cover','Titelbild des Flickr-Albums','A Flickr-album borítóképe'][i];
 const credit=['Album credit','Fotocredit des Albums','Az album fotós kreditje'][i];
 return '<figure class="event-reference-story-figure" data-flickr-cover-fallback><img src="'+escape(cover.image)+'" width="'+cover.width+'" height="'+cover.height+'" loading="lazy" decoding="async" alt="'+escape(tag+' · '+title)+'"><figcaption>'+escape(credit)+': '+escape(cover.credit)+' · <a href="'+escape(cover.photoUrl)+'" rel="noopener noreferrer" target="_blank">'+escape(tag)+'</a></figcaption></figure>';
}
function nemanjaModel(r,i){
 const h=['Nemanja Lazendić · Forbes Srbija','Nemanja Lazendić · Forbes Srbija','Nemanja Lazendić · Forbes Srbija'][i];
 const intro=[
   'A portrait can also become part of a public conversation. Here are the articles that credit BANHALMI Photography, along with Nemanja’s own LinkedIn posts.',
   'Ein Porträt kann auch Teil eines öffentlichen Gesprächs werden. Hier stehen die Pressebeiträge mit Fotocredit neben Nemanja Lazendićs eigenen Beiträgen.',
   'Egy portré néha egy nyilvános beszélgetés részévé válik. Itt egymás mellett találhatók a BANHALMI-kredites cikkek és Nemanja saját LinkedIn-posztjai.'
 ][i];
 const articles=[
  ['Danas · 25 Nov 2026','https://www.danas.rs/vesti/ekonomija/ai-kompanije-izlaze-na-berzu-nova-prilika-za-investitore-ili-prebacivanja-rizika-na-trziste/', ['Embedded photo, not lead image','Foto im Beitrag, nicht das Aufmacherbild','A cikkbe ágyazott kép, nem a nyitókép']],
  ['Danas · 10 Oct 2026','https://www.danas.rs/vesti/ekonomija/lekcije-za-zapadni-balkan-zasto-neke-zemlje-sustizu-zapad-a-druge-ostaju-zarobljene-u-tranziciji/', ['Credited lead portrait','Namentlich gekennzeichnetes Aufmacherporträt','Fotókredittel jelölt nyitóportré']],
  ['The Recursive · 7 Sep 2026','https://www.therecursive.com/liquidity-alone-wont-scale-the-western-balkans/', ['Composite image credited to BANHALMI Photography and Canva','Montage mit Credit für BANHALMI Photography und Canva','Összetett illusztráció, BANHALMI Photography és Canva kredittel']]
 ];
 const social=[
  ['Forbes Srbija · LinkedIn','https://www.linkedin.com/posts/nemanjalazendic_forbesserbia-investment-economy-share-7523679333165629441--Ku5/'],
  ['The Recursive · LinkedIn','https://www.linkedin.com/posts/nemanjalazendic_strong-banking-sector-can-still-leave-a-financing-activity-7503011271332773888-kuQv']
 ];
 const list=records=>'<ul>'+records.map(([t,u,n])=>'<li>'+externalMedia(u,t)+(n?' <small>'+escape(n[i])+'</small>':'')+'</li>').join('')+'</ul>';
 const ownLinkedIn=['Nemanja’s own LinkedIn post about the Forbes article','Nemanja über den Forbes-Beitrag auf seinem LinkedIn-Profil','Nemanja saját LinkedIn-posztja a Forbes-cikkről'][i];
 const caption=['Portrait from the article, not the Reuters cover photograph','Porträt aus dem Beitrag, nicht das Reuters-Titelfoto','A cikkben szereplő portré, nem a Reuters nyitóképe'][i];
 const more=['Other publications and links','Weitere Veröffentlichungen und Links','További megjelenések és linkek'][i];
 const sources='<details class="reference-publication-links"><summary>'+escape(more)+'</summary>'+list([...articles,...social.slice(1)])+'</details>';
 return {variant:'portrait',attributes:'id="nemanja-lazendic-references" aria-labelledby="nemanja-references-title"',
  title:escape(h),titleId:'nemanja-references-title',label:referenceSourceLabel[i],
  media:'<figure><img src="'+nemanjaForbes.image+'" width="764" height="501" loading="lazy" decoding="async" alt="Nemanja Lazendić · Forbes Srbija"><figcaption>'+escape(caption)+' · '+escape(copy[i].photo)+': BANHALMI Photography · '+externalMedia(nemanjaForbes.source,['Published image','Veröffentlichtes Foto','A megjelent fotó'][i])+'</figcaption></figure>',
  meta:'<p class="event-reference-meta">'+portraitDate(i,r.date)+' · Forbes Srbija · '+escape(types.press[i])+'</p>',
  summary:'<p class="event-reference-story">'+escape(intro)+'</p>',
  primary:[externalMedia(r.url,['Original Forbes article','Originalbeitrag bei Forbes','Eredeti Forbes-cikk'][i]),externalMedia(social[0][1],ownLinkedIn)],sources};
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
 return '<p>'+escape(m.description[i])+'</p><figure class="event-reference-story-figure"><img src="'+escape(im.path)+'" width="'+im.width+'" height="'+im.height+'" loading="lazy" decoding="async" alt="'+escape(im.alt[i])+'"><figcaption>'+escape(im.caption[i])+' '+escape(['Photographed','Aufgenommen','Készült'][i])+': '+portraitDate(i,im.captureDate)+' · '+escape(im.credit)+' · '+externalMedia(im.source,['Published image file','Veröffentlichte Bilddatei','A megjelent képfájl'][i])+' · '+externalMedia(im.derivedFrom,'Wikimedia Commons')+' · <a href="'+escape(im.license)+'" rel="license">CC BY-SA 4.0</a></figcaption></figure>';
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
  else {
   const archivedArticle=item['@type']==='Article'&&typeof item['@id']==='string'&&
    raw.match(/^https:\/\/web\.archive\.org\/web\/\d{14}\/(https:\/\/.+)$/)?.[1]===item['@id'];
   const title=item.headline||item.name;
   put(press,raw,archivedArticle&&title?title+[' (archived copy)',' (archivierte Fassung)',' (archivált változat)'][i]:title,
    raw.includes('kontrast.at/')?strings.montage:raw.includes('aze.us/magyar-vengriya-azerbaijan-sotrudnichestvo-dekabr-2026/')?['Republication from Vesti Baku; the two sources document one editorial reuse lineage, not independent commissions.','Wiederveröffentlichung von Vesti Baku; beide Quellen belegen eine redaktionelle Nachnutzung, keine getrennten Aufträge.','A Vesti Baku újraközlése; a két forrás ugyanazt a szerkesztőségi felhasználási láncot igazolja, nem külön megbízásokat.'][i]:'',item.datePublished||'');
  }
 }
 for(const [url,name] of [
  ['https://smartmigrate.eu/sources','SmartMigrate · Picture 38'],
  ['https://turkicagenda.com/en/kisi/magyar-peter','Turkic Agenda · Magyar Péter'],
  ['https://www.chartist.org.uk/hungarys-tide-turns-against-populist-right/','Chartist · Hungary’s tide turns against the populist right'],
  ['https://uno.ba/vijesti/bih/peter-magyar-u-nedjelju-posjecuje-bih-i-madarske-vojnike-u-eufor-u','Uno · Péter Magyar u nedjelju posjećuje BiH']
 ])put(press,url,name);
 put(press,weltwochePortrait,'Die Weltwoche · Ein talentierter Schlawiner',
  ['A cropped version of the portrait, verified in the archived edition','Ein Ausschnitt des Porträts, belegt durch die archivierte Ausgabe','A portré képkivágása, az archivált cikk alapján ellenőrizve'][i],'2026-04-01');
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
 const formerCard=identity(x.url)===identity(weltwochePortrait)?' id="'+referenceRecordAnchor(identity(x.url))+'" data-legacy-anchor tabindex="-1"':'';
 return '<li'+(derived?' id="reference-magyar-jelen-20260829"':formerCard)+'>'+external(x.url,x.title)+(x.published?' <span class="reference-source-date">'+escape(labels[i].publicDate)+': <time datetime="'+x.published+'">'+escape(localeDate(x.published,languages[i]))+'</time></span>':'')+(x.note?' <small>'+escape(x.note)+'</small>':'')+(derived?derivativeMark(derived,i):'')+'</li>';}).join('')+'</ul>';
 const imgAlt=['Portrait of Péter Magyar at Heroes’ Square in Budapest','Porträt von Péter Magyar auf dem Budapester Heldenplatz','Magyar Péter portréja a budapesti Hősök terén'][i];
 const appearances=['Publication links','Links zu Veröffentlichungen','Megjelenési linkek'][i];
 const wikipedia=['Documented Wikipedia appearances','Belegte Wikipedia-Veröffentlichungen','Igazolt Wikipédia-megjelenések'][i];
 const wikiLinks=wikiPublicationLinks(portraitArchive,i);
 press.sort((a,b)=>(b.published||'').localeCompare(a.published||''));

 const media='<figure class="event-reference-story-figure"><img src="/assets/img/events/reference-covers/peter-magyar-commons-reference.webp" width="640" height="853" loading="lazy" decoding="async" alt="'+escape(imgAlt)+'"><figcaption>'+escape(strings.credit)+' '+external(canon,strings.original+' · Wikimedia Commons')+' · '+external('https://commons.wikimedia.org/wiki/File:Peter-Magyar-Budapest-15-03-2026.jpg',['Wider frame','Weiterer Ausschnitt','Tágabb képkivágás'][i])+' · <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="license">CC BY-SA 4.0</a></figcaption></figure>';
 const sources='<div class="portrait-source-guide"><p class="reference-primary-publication">'+external(ownFacebook,ownFacebookLabel)+'</p><details class="reference-publication-links"><summary>'+escape(appearances)+'</summary><h4>'+escape(strings.press)+'</h4>'+list(press)+'<h4>'+escape(strings.own)+'</h4>'+list(own)+'<h4>'+escape(wikipedia)+'</h4>'+list(wikiLinks)+'<h4>'+escape(strings.other)+'</h4>'+list(other)+'<h4 class="portrait-source-caution">'+escape(strings.pending)+'</h4>'+list(uncertain)+'</details></div>';
 return {media,sources,title:escape(strings.title),titleId:'peter-magyar-sources-title',summary:'<p class="event-reference-story">'+escape(strings.intro)+'</p>'};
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
const storyFocus={
 'baka-vienna-community-reception-2026':['the Hungarian community','der ungarischen Gemeinschaft','az ausztriai magyar közösség'],
 'peter-magyar-official-vienna-visit-2026':['official visit to Vienna','offiziellen Wien-Besuchs','hivatalos bécsi látogatása'],
 'published-hungarian-school-centenary':['its centenary','hundertjähriges Bestehen','százéves jubileuma'],
 'published-amcham-empowerus-launch':['EmpowerUs mentoring programme','EmpowerUs-Mentoringprogramms','EmpowerUs mentorprogram'],
 'linkedin-amcham-austria-retail-battleground-20261127':['Black Friday, discounting and online retail','Black Friday, Preisdruck und Onlinehandel','Black Fridayről, az árversenyről és az online kereskedelemről'],
 'published-golin-ketchum-christmas-2026':['Vienna year-end party','Jahresabschluss 2026','bécsi évzárója'],
 'published-selectusa-investors-luncheon':['transatlantic investor luncheon','Transatlantisches Investoren-Mittagessen','Transzatlanti befektetői ebéd'],
 'published-destination-usa-vienna':['U.S. investment symposium','US-Investitionssymposium','amerikai befektetési szimpózium'],
 'military-sports-awards-2026':['Military Sports Championships awards','ungarischen Militärsportmeisterschaften','Katonai Sportbajnokság díjátadója'],
 ebredes:['2017 exhibition and photobook','Ausstellung und Fotobuch von 2017','2017-es kiállítás és fotókönyv'],
 touch:['separate Vienna and Munich openings','eigenen Eröffnungen in Wien und München','külön bécsi és müncheni megnyitóval'],
 euforia:['made at different events','unterschiedlichen Veranstaltungen','két külön eseményen készült'],
 '72177720337673039':['50th birthday on stage','50. Geburtstag mit einem Konzert','ötvenedik születésnapját']
};
const projectStoryFocus={
 ebredes:['a later reflection, not the date of an opening','ein späterer Rückblick, kein Eröffnungsdatum','későbbi visszatekintés, nem megnyitódátum'],
 touch:['not used as the exhibition date','gilt nicht als Ausstellungstermin','nem tüntetjük fel kiállítási dátumként'],
 euforia:['not a commission or political endorsement','keinen Auftrag und keine politische Unterstützung','nem megbízást vagy politikai támogatást'],
 '72177720337673039':['The programme lists','Laut Programm','A műsor szerint']
};
function emphasizeText(s,terms=[]){
 // Apply authored excerpts to plain copy only; a non-matching phrase leaves copy unchanged.
 const spans=terms.filter(Boolean).map(phrase=>({phrase,at:s.indexOf(phrase)})).filter(x=>x.at>=0).sort((a,b)=>a.at-b.at);
 let cursor=0,out='';
 for(const {phrase,at} of spans){
  if(at<cursor)continue;
  out+=escape(s.slice(cursor,at))+'<strong>'+escape(phrase)+'</strong>';
  cursor=at+phrase.length;
 }
 return out+escape(s.slice(cursor));
}
function emphasizeReference(s,r,i){
 return emphasizeText(s,emphasisByReference.get(identity(r.url))?.[i]);
}
function focusStory(s,id,i,detail=false){
 return emphasizeText(s,[(detail?projectStoryFocus:storyFocus)[id]?.[i]]);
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
  return '<figure class="event-reference-story-figure" data-verified-press-photo><img src="'+escape(photo.path)+'" width="'+photo.width+'" height="'+photo.height+'" loading="lazy" decoding="async" alt="'+escape(photo.alts[i])+'"><figcaption>'+escape(caption)+(r.url===origoFoodReference?'':' · '+escape(photo.publishedCredit||photo.creditText))+links+'</figcaption></figure><p class="event-reference-story">'+emphasizeReference(review.story[i],r,i)+'</p>';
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
const citationKey=url=>referenceLinkKey(url,base+'/',normalize);
const citationKeys=html=>new Set([...html.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(m=>citationKey(m[1])).filter(Boolean));
const externalMedia=(u,t)=>'<a href="'+escape(u)+'" target="_blank" rel="noopener noreferrer">'+escape(t)+'</a>';
const mediaRefs=['Media appearances','Medienauftritte','Médiamegjelenések'];
const archiveCopy=[
 {title:'All references',extra:'Archive links and photo collections',intro:'Press coverage, partner posts crediting our work, public uses of our photographs and our own Flickr galleries, in chronological order. Choose a year to explore.'},
 {title:'Alle Referenzen',extra:'Archivlinks und Fotosammlungen',intro:'Medienberichte, Beiträge von Partnern mit Fotocredit, öffentliche Nutzungen unserer Bilder und unsere eigenen Flickr-Galerien in einer Chronik. Wählen Sie das gewünschte Jahr.'},
 {title:'Összes referencia',extra:'Archív linkek és fotógyűjtemények',intro:'Sajtómegjelenések, partnereink bennünket megjelölő bejegyzései, képeink nyilvános felhasználásai és saját Flickr-galériáink egyetlen időrendben. Válassza ki a keresett évet.'}
];
const publicEventRows=featured.map(x=>({...x,source:ext.records.find(r=>r.id===x.evidence)}));
function mediaModel(r,i,m){
 const im=m.image,l=labels[i];
 const eventVenue=m.eventVenue?.[i];
 if(eventVenue&&(r.dateKind!=='event'||!r.date))throw Error('Missing reviewed event date for '+m.url);
 const dateline=!eventVenue&&r.dateKind==='event'&&m.dateKind==='upload'&&m.date!==r.date?escape(l.eventDate)+': <time datetime="'+r.date+'">'+escape(localeDate(r.date,languages[i]))+'</time> · '+escape(['Uploaded','Hochgeladen','Feltöltve'][i])+': <time datetime="'+m.date+'">'+escape(localeDate(m.date,languages[i]))+'</time>':eventVenue?escape(l.eventDate)+': <time datetime="'+r.date+'">'+escape(localeDate(r.date,languages[i]))+'</time> · '+escape(eventVenue)+
  (m.dateKind==='publication'&&m.date!==r.date?' · '+escape(l.publicDate)+': <time datetime="'+m.date+'">'+escape(localeDate(m.date,languages[i]))+'</time>':''):
  r.date?(m.kind==='membership'?['Member since','Mitglied seit','Tag ettől az évtől'][i]:m.dateKind==='edition'?['Edition','Ausgabe','Kiadás'][i]:m.dateKind==='upload'?['Uploaded','Hochgeladen','Feltöltve'][i]:m.dateKind==='event'?l.eventDate:l.publicDate)+': <time datetime="'+r.date+'">'+escape(localeDate(r.date,languages[i]))+'</time>':'';
 const archiveDate=m.archiveUploadDate?' · '+escape(['Uploaded','Hochgeladen','Feltöltve'][i])+': <time datetime="'+m.archiveUploadDate+'">'+escape(localeDate(m.archiveUploadDate,languages[i]))+'</time>':'';
 let mediaStory=escape(m.description[i]);
 for(const person of m.people||[])mediaStory=mediaStory.replace(escape(person.names[i]),referencePersonAnchor(person.names[i],person.url));
 const localizedUrl=m.project==='artineris'?['https://www.banhalmi.art/writing.html#budapest-artineris','https://www.banhalmi.art/de-at/writing.html#budapest-artineris',m.url][i]:m.url;
 const sourceLabel=m.profileIdentifier?['Documented programme and profile record','Dokumentiertes Programm und Profilnachweis','Dokumentált program- és profiladatok'][i]:['Publisher or event source','Verlag oder Veranstalter','A kiadó vagy szervező forrása'][i];
 const extras=[...(m.related||[]).map((u,n)=>externalMedia(u,m.relatedLabels?.[n]?.[i]||sourceLabel)),...(m.url.endsWith('/Horizont.03.Web_.pdf')?[]:artLinks(projects.get(m.project),i)).map(a=>externalMedia(a.url,a.title))].join(' ');
 const event=m.relatedEvent?'<h4>'+escape(m.relatedEvent.name)+'</h4><p><time datetime="'+m.relatedEvent.date+'">'+escape(localeDate(m.relatedEvent.date,languages[i]))+'</time> · '+escape(m.relatedEvent.text[i])+'</p>':'';
 const officialProfile=m.kind==='membership'&&im.kind==='public-screenshot'&&im.captureDate&&im.caption;
 const ownerArchiveExcerpt=m.project==='artineris'&&im.kind==='public-screenshot'&&im.caption;
 const sourceCaption=ownerArchiveExcerpt?externalMedia(im.source,im.caption[i]):officialProfile?externalMedia(im.source,im.caption[i])+' · '+escape(['Captured','Aufgenommen','Készült'][i])+': '+portraitDate(i,im.captureDate)+' · '+externalMedia(im.path,['View the full screenshot','Screenshot in voller Größe','A teljes képernyőkép megnyitása'][i]):
  (im.publicationImage?escape(im.caption[i])+' '+externalMedia(m.url,['Original article','Originalbeitrag','Eredeti cikk'][i])+' · '+externalMedia(im.source,['Owner’s original archive image','Original im Archiv des Fotografen','A fotós archív képe'][i]):externalMedia(im.source,im.frameSelection?['Original frame from the video','Originalbild aus dem Video','Az eredeti film képkockája'][i]:visualLabels[im.kind][i]))+(im.credit?' · '+escape(im.credit):'')+(im.license?' · '+externalMedia(im.license,'CC BY-SA 4.0')+' · '+escape(['Resized and converted to WebP','Verkleinert und in WebP umgewandelt','Kisebb méret, WebP-formátum'][i]):'');
 const image=displayedMediaImage(m)?'<figure'+(ownerArchiveExcerpt?' data-source-text-excerpt':'')+'><img src="'+escape(im.path)+'" width="'+im.width+'" height="'+im.height+'" loading="lazy" decoding="async" alt="'+escape(im.alt[i])+'"><figcaption>'+sourceCaption+'</figcaption></figure>':' ';
 return {variant:image.trim()?'illustrated':'unillustrated',attributes:(officialProfile?'data-member-profile-screenshot ':'')+'data-media-project="'+escape(m.project)+'"',
  media:image,title:escape(m.title[i]),label:referenceSourceLabel[i],publication:referencePublicationLine(m.publisher,localizedUrl,i),
  meta:'<p class="event-reference-meta">'+escape(mediumLabels[m.kind][i])+(dateline?' · '+dateline:'')+archiveDate+'</p>'+
   (m.credit?'<p class="event-reference-credit">'+escape(copy[i].photo)+': '+escape(m.credit)+'</p>':''),
  summary:'<p class="event-reference-story">'+mediaStory+'</p>',
  details:event?storyDetails(i,event):'',primary:[externalMedia(timelineGroups.get(r.url)?.archiveMirrors?.[r.url]||localizedUrl,timelineGroups.get(r.url)?.archiveLabels?.[0]?.[i]||l.link),extras]};
}
// These are explicitly matched events or the same recorded publication, not
// title similarity: similarly named 1956 commemorations remain separate.
const timelineGroups=new Map(), groupedSources=new Set();
for(const group of timelineGroupRows){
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
 if(group.printedPage&&(!Number.isInteger(group.printedPage)||group.printedPage<1||
    ![primary,...related].every(x=>x.url.endsWith('.pdf'))||group.archiveLabels?.length!==related.length+1||
    !group.archiveLabels.every(x=>Array.isArray(x)&&x.length===3&&x.every(y=>text(y)))))
  throw Error('Invalid printed citation subgroup '+primary.url);
 if(group.relatedPages&&Object.entries(group.relatedPages).some(([u,p])=>!u.endsWith('.pdf')||!Number.isInteger(p)||p<1||!related.some(x=>x.url===u)))
  throw Error('Invalid related printed citation '+primary.url);
 if(group.archiveMirrors&&Object.entries(group.archiveMirrors).some(([u,v])=>
    ![primary,...related].some(x=>x.url===u)||!normalize(v)||
    !/^https:\/\/web\.archive\.org\/web\/\d{14}\//.test(v)||v.replace(/^https:\/\/web\.archive\.org\/web\/\d{14}\//,'')!==u))
  throw Error('Invalid matching Wayback capture '+primary.url);
 if(group.archiveContext&&(!['urls','labels'].every(k=>Array.isArray(group.archiveContext[k])&&group.archiveContext[k].length===3&&group.archiveContext[k].every(x=>k==='urls'?typeof x==='string'&&/^https:\/\//.test(x):text(x)))||group.archiveContext.urls.some(u=>!/^https:\/\/www\.banhalmi\.art\//.test(u))))throw Error('Invalid localized archive context '+primary.url);
 timelineGroups.set(primary.url,{...group,related});
}
for(const key of timelineGroups.keys())if(groupedSources.has(key))throw Error('Nested timeline groups: '+key);
const portraitArchive=wikiRecords.find(r=>r.id==='magyar');
const portraitSourceLinks=()=>new Set([
 ...read('peter-magyar-circulation-evidence.json').dataFeedElement,
 ...read('media-usage.json').dataFeedElement
].map(v=>(v.item||v).url).map(normalize).filter(Boolean).map(identity));
const weltwochePortrait='https://weltwoche.ch/story/ein-talentierter-schlawiner/';
const portraitSources=portraitSourceLinks();
// A preserved publisher printout matches the Commons image in framing and credits its photographer.
// Link the article under the project rather than using the private printout as a public asset.
portraitSources.add(identity(weltwochePortrait));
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
const omitFromTimeline=new Set([...groupedSources,...transferredDuplicates,...items.filter(r=>portraitSources.has(identity(r.url))||nemanjaSecondary.includes(identity(r.url))).map(r=>r.url)]);
const timelineItems=items.filter(r=>!omitFromTimeline.has(r.url)).map(r=>{
 const eventDate=archiveCases.get(identity(r.url))?.eventDate||timelineGroups.get(r.url)?.eventDate;
 const datedEvidence=archiveCases.get(identity(r.url));
 return eventDate?{...r,date:eventDate,dateKind:'event',primaryPublicationDate:datedEvidence?.publicationDate||(r.dateKind==='publication'&&r.date!==eventDate?r.date:null)}:r;
});
const consolidatedAttendees=new Map([
 ['report.at/markt/amerikanische-handelskammer-start-von-talente-programm','amcham-empowerus-launch'],
 ['linkedin:7534142063668326401','amcham-retail-battleground']
]);
const relatedAttendeeSources=new Map([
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
 const people=names.map(([name,roles])=>'<strong>'+escape(name)+'</strong>, <strong class="reference-person-role">'+escape(roles[i])+'</strong>').join('; ');
 return '<p class="reference-attendees">'+people+'.'+(primary?' '+externalMedia(primary,['Roles and event context','Funktionen und Veranstaltungskontext','Tisztségek és eseményforrás'][i]):'')+'</p>';
}
const projectStoryByUrl=new Map();
const trilingual=value=>Array.isArray(value)&&value.length===languages.length&&value.every(x=>typeof x==='string'&&x.trim().length);
// Only these five rendered covers have an exact URL match against the
// reviewed Photography image-rights catalog. Screenshots, external
// film thumbnails and lookalike files do not inherit these rights.
const exactReferenceLicensedCovers=new Set([
 '/assets/img/events/gallery/vienna-stephansdom-1956-memorial-interior.webp',
 '/assets/img/events/gallery/vienna-indigo-denim-conversation.webp',
 '/assets/img/events/gallery/vienna-collegium-hungaricum-remembrance-audience.webp',
 '/assets/img/events/gallery/balaton-tekerj-a-sereggel-cyclists.webp',
 '/assets/img/events/gallery/vienna-hungarian-delegation-greeting.webp'
].map(path=>base+path));
const exactReferenceCoverRights=new Map();
const imageRightsFields=['creator','copyrightHolder','creditText','copyrightNotice','license','acquireLicensePage'];
for(const {item} of read('data/image-catalog.json').dataFeedElement){
 if(!exactReferenceLicensedCovers.has(item.contentUrl))continue;
 if(exactReferenceCoverRights.has(item.contentUrl)||imageRightsFields.some(key=>!item[key]))throw Error('Incomplete or ambiguous exact image rights: '+item.contentUrl);
 exactReferenceCoverRights.set(item.contentUrl,Object.fromEntries(imageRightsFields.map(key=>[key,item[key]])));
}
if(exactReferenceCoverRights.size!==exactReferenceLicensedCovers.size)throw Error('Missing reviewed reference image catalog record');
const verifiedPublicFacts=new Map();
for(const fact of read('data/reference-verified-public-facts.json')){
 if(!fact.id||verifiedPublicFacts.has(fact.id)||!trilingual(fact.eventName)||!trilingual(fact.city)||!fact.venue||
    !/^[A-Z]{2}$/.test(fact.country)||!date(fact.eventDate)||!normalize(fact.source)||
    (fact.endDate&&(!date(fact.endDate)||fact.endDate<fact.eventDate))||
    (fact.organizers&&(fact.organizer||!Array.isArray(fact.organizers)||fact.organizers.length<2||new Set(fact.organizers).size!==fact.organizers.length||fact.organizers.some(x=>typeof x!=='string'||!x.trim())))||
    (fact.performers&&(!Array.isArray(fact.performers)||fact.performers.some(p=>!["Person","MusicGroup"].includes(p.type)||!p.name||!normalize(p.url))))||
    (fact.visibleIntro&&!trilingual(fact.visibleIntro))||
    (fact.press&&(!fact.press.publisher||!fact.press.inLanguage||!date(fact.press.datePublished)))) throw Error('Invalid public reference fact: '+fact.id);
 verifiedPublicFacts.set(fact.id,fact);
}
function attachPublicFacts(node,card,i,canonical){
 const fact=verifiedPublicFacts.get(card.id);
 if(!fact)return;
 if(!card.visibleSourceURLs.some(url=>referenceLinkKey(url,canonical)===referenceLinkKey(fact.source,canonical))) throw Error('Missing matching visible event source: '+card.id);
 const event={'@type':'Event','@id':canonical+'#'+card.id+'-event',name:fact.eventName[i],startDate:fact.eventDate,
  ...(fact.endDate?{endDate:fact.endDate}:{}),
  ...(fact.performers?{performer:fact.performers.map(p=>({'@type':p.type,name:p.name,url:p.url}))}:{}),
  location:{'@type':'Place',name:fact.venue,address:{'@type':'PostalAddress',addressLocality:fact.city[i],addressCountry:fact.country}},
  ...(fact.organizers?{organizer:fact.organizers.map(name=>({'@type':'Organization',name}))}:fact.organizer?{organizer:{'@type':'Organization',name:fact.organizer}}:{}),citation:fact.source};
 if(node.about)throw Error('Verified events must not overwrite an existing topic: '+card.id);
 node.about=event;
 if(fact.press){
  if(node.subjectOf)throw Error('Verified article must not overwrite an existing press relationship: '+card.id);
  const article=fact.press;
  node.subjectOf={'@type':'Article',url:fact.source,...(article.title?{name:article.title}:{}),
   datePublished:article.datePublished,inLanguage:article.inLanguage,
   publisher:{'@type':'Organization',name:article.publisher},about:{'@id':event['@id']}};
 }
}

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
function storyDetails(i,body,attrs=''){
 const title=['Project details','Projektdetails','A projekt részletei'][i];
 return '<details class="reference-publication-links project-story reference-project-story"'+attrs+'><summary>'+escape(title)+'</summary>'+body+'</details>';
}
function applyProjectStory(model,r,i){
 const story=projectStoryByUrl.get(r.url);
 if(!story)return;
 if(story.id==='published-amcham-empowerus-launch'){
  const intro=[
   'AmCham Austria opened the new season of its EmpowerUs mentoring programme.',
   'AmCham Austria eröffnete die neue Saison des EmpowerUs-Mentoringprogramms.',
   'Az AmCham Austria megnyitotta az EmpowerUs mentorprogram új évadát.'
  ][i];
  const detail=[
   '<strong>Kami Witmer</strong>, <strong class="reference-person-role">Deputy Chief of Mission at the U.S. Embassy in Vienna</strong>, welcomed guests. <strong>Marco Porak</strong>, <strong class="reference-person-role">AmCham Austria president and IBM Austria Country General Manager</strong>, introduced the programme. <strong>Michael Lackner</strong>, <strong class="reference-person-role">managing director at Dr. Sasse Facility Management</strong>, delivered the keynote.',
   '<strong>Kami Witmer</strong>, <strong class="reference-person-role">stellvertretende Missionsleiterin der US-Botschaft in Wien</strong>, begrüßte die Gäste. <strong>Marco Porak</strong>, <strong class="reference-person-role">Präsident von AmCham Austria und Country General Manager von IBM Österreich</strong>, stellte das Programm vor. <strong>Michael Lackner</strong>, <strong class="reference-person-role">Geschäftsführer bei Dr. Sasse Facility Management</strong>, hielt die Keynote.',
   '<strong>Kami Witmer</strong>, <strong class="reference-person-role">az Egyesült Államok bécsi nagykövetségének misszióvezető-helyettese</strong> köszöntötte a vendégeket. <strong>Marco Porak</strong>, <strong class="reference-person-role">az AmCham Austria elnöke és az IBM Austria országigazgatója</strong> ismertette a programot. <strong>Michael Lackner</strong>, <strong class="reference-person-role">a Dr. Sasse Facility Management ügyvezetője</strong> tartotta a nyitóelőadást.'
  ][i];
  model.summary='<p class="event-reference-story">'+focusStory(intro,story.id,i)+'</p>';
  model.publication=referencePublicationLine('REPORT',r.url,i);
  model.details=storyDetails(i,'<p class="event-reference-people">'+detail+'</p>',' id="story-'+escape(story.id)+'" data-project-story="'+escape(story.id)+'"');
  return;
 }
 if(!model.summary)model.summary='<p class="event-reference-story">'+focusStory(story.summary[i],story.id,i)+'</p>';
 model.details=(model.details||'')+storyDetails(i,'<p>'+escape(story.detail[i])+'</p>',
  ' id="story-'+escape(story.id)+'" data-project-story="'+escape(story.id)+'"');
 model.primary=[...(model.primary||[]),...story.sources.map(x=>externalMedia(x.url,x.labels[i]))];
}
function applyRelatedAppearances(model,r,i){
 const group=timelineGroups.get(r.url);
 if(!group)return;
 const originalLinks=citationKeys(renderReferenceCard(model));
 const lookup=u=>new URL(u).hostname.replace(/^www\./,'');
 const detail=[], aliases=[];
 if(group.archiveContext&&!originalLinks.has(citationKey(group.archiveContext.urls[i])))detail.push('<li>'+externalMedia(group.archiveContext.urls[i],group.archiveContext.labels[i])+'</li>');
 for(const [index,src] of group.related.entries()){
  if(src.slug)aliases.push('<span id="'+escape(src.slug)+'" data-legacy-anchor></span>');
  if(group.preserveRecordAnchors)aliases.push('<span id="'+referenceRecordAnchor(identity(src.url))+'" data-legacy-anchor tabindex="-1"></span>');
  if(src.url==='https://kanadaihirlap.com/2016/10/25/lovas-gyorgy-56-os-gyilkossagaival-dicsekszik/')
   aliases.push('<span id="'+referenceRecordAnchor(identity('https://www.epa.oszk.hu/00800/00843/00152/'))+'" data-legacy-anchor tabindex="-1"></span>');
  if(originalLinks.has(citationKey(src.url))||group.album&&citationKey(src.url)===citationKey(group.album))continue;
  // The monthly archive is not the MÓKA episode; retain its machine source, not a second visible episode link.
  if(src.url==='https://mokapodcast.libsyn.com/2026/04')continue;
  const title=mediaEntry(src)?.title[i]||reviewByUrl.get(src.url)?.titles[i]||src.title;
  const sourceDateLabel=mediaEntry(src)?.dateKind==='upload'?['Uploaded','Hochgeladen','Feltöltve'][i]:src.dateKind==='event'?labels[i].eventDate:labels[i].publicDate;
  const illustratedSource=group.illustrated?.includes(src.url)?renderStory(src,i):'';
  const printedPage=group.printedPage||group.relatedPages?.[src.url];
  const target=printedPage?src.url+'#page='+printedPage:group.archiveMirrors?.[src.url]||src.url;
  const linkLabel=group.archiveLabels?.[index+1]?.[i]||group.sourceLabels?.[src.url]?.[i]||title+' · '+lookup(src.url);
  detail.push('<li>'+externalMedia(target,linkLabel)+(src.date?' <span class="reference-source-date">'+escape(sourceDateLabel)+': <time datetime="'+src.date+'">'+escape(localeDate(src.date,languages[i]))+'</time></span>':'')+illustratedSource+'</li>');
 }
 if(group.album&&!originalLinks.has(citationKey(group.album)))
  detail.push('<li>'+externalMedia(group.album,eventMeta[i].album)+'</li>');
 if(!detail.length&&!aliases.length)return;
 const legend=['Further coverage and galleries','Weitere Berichte und Galerien','További megjelenések és galériák'][i];
 model.aliases=aliases.join('');
 if(detail.length)model.sources=(model.sources||'')+'<details class="reference-publication-links reference-related-links"><summary>'+escape(legend)+'</summary><ul>'+detail.join('')+'</ul></details>';
}
function applyTransferredSources(model,r,i) {
 const t=archiveCases.get(identity(r.url));
 if(!t)return;
 const title=t.title?.[i];
 if(title)model.title=escape(title);
 if(t.publicationPublisher&&t.publicationSource)
  model.publication=referencePublicationLine(t.publicationPublisher,t.publicationSource,i);
 if(t.venue?.[i]&&t.eventDate){
  const dated='<p class="event-reference-meta">'+escape(labels[i].eventDate)+': <time datetime="'+escape(t.eventDate)+'">'+escape(localeDate(t.eventDate,languages[i]))+'</time>'+
   (t.schedule?' · '+escape(t.schedule):'')+' · '+escape(t.venue[i])+'</p>';
  model.meta=[model.meta||''].flat(Infinity).join('').replace(/<p class="event-reference-meta">[\s\S]*?<\/p>/,dated);
 }
 if(t.cover&&!model.media?.toString().trim()){
  const exact=albumCoverMarkup(t.cover,i,title||r.title);
  // A published photograph remains independent of the contemporaneous album picture.
  model.media=[model.media||'',exact];
 }
 if(t.ownedMedia){
  const m=t.ownedMedia,caption=m.caption?.[i]||['Project archive photograph, not the OnsOranje lead image','Foto aus dem Projektarchiv, nicht das OnsOranje-Aufmacherbild','Projektarchív fotó, nem az OnsOranje nyitóképe'][i];
  model.media='<figure class="event-reference-story-figure"><img src="'+escape(m.path)+'" width="'+m.width+'" height="'+m.height+'" loading="lazy" decoding="async" alt="'+escape(caption)+'"><figcaption>'+escape(caption+' · '+(m.credit||newArchiveCase.credit))+' · '+externalMedia(m.source,['Original archive photograph','Originales Archivfoto','Eredeti archív fotó'][i])+'</figcaption></figure>';
 }
 if(t.sourceExcerpt){
  const m=t.sourceExcerpt, caption=m.caption?.[i]||['Flickr album title, text-only screenshot','Flickr-Albumtitel, reiner Textausschnitt','A Flickr-album címe, szöveges képernyőrészlet'][i];
  const photo=m.creditLabel?.[i]||['Photographer credited in the album','Fotocredit im Originalalbum','Az album feltüntetett fotósa'][i];
  model.media='<figure class="event-reference-story-figure" data-source-text-excerpt><img src="'+escape(m.path)+'" width="'+m.width+'" height="'+m.height+'" loading="lazy" decoding="async" alt="'+escape(caption+': '+m.title[i])+'"><figcaption>'+externalMedia(m.source,caption)+(m.albumCredit?' · '+escape(photo+': '+m.albumCredit):'')+'</figcaption></figure>';
  model.variant='illustrated';
 }
 if(t.sourceCapture){
  const m=t.sourceCapture;
  const img='<img src="'+escape(m.path)+'" width="'+m.width+'" height="'+m.height+'" loading="lazy" decoding="async" alt="'+escape(m.title[i])+'">';
  const media=m.linkPreview?'<a data-reference-play-preview href="'+escape(m.source)+'" target="_blank" rel="noopener noreferrer" aria-label="'+escape(m.title[i])+'">'+img+'</a>':img;
  const sourceLink=m.kind==='published-sample-photo'?' · '+externalMedia(m.originalPhoto,['Original published photograph','Originales veröffentlichtes Foto','Eredeti publikált fotó'][i]):m.kind==='original-desktop-view'?' · '+externalMedia(m.source,['Original source page','Originalquellseite','Eredeti forrásoldal'][i]):'';
  model.media='<figure class="event-reference-story-figure" '+(m.kind==='published-sample-photo'?'data-reference-original-sample':'data-reference-source-capture="'+escape(m.kind)+'"')+'>'+media+(m.caption?'<figcaption>'+escape(m.caption[i])+sourceLink+'</figcaption>':'')+'</figure>';
  model.variant='illustrated';
 }
 if(t.story){
  model.summary='<p class="event-reference-story">'+escape(t.story.summary[i])+'</p>';
  model.details=(model.details||'')+storyDetails(i,'<p>'+escape(t.story.detail[i])+'</p>');
 }
 const direct=new Set(citationKeys(renderReferenceCard(model)));
 const storyDateLink=t.eventDateSource&&!(t.links||[]).some(x=>citationKey(x.url)===citationKey(t.eventDateSource))
  ?[{url:t.eventDateSource,labels:['Original event record','Veranstaltungsnachweis','Az esemény eredeti forrása']}]:[];
 const all=[...(t.links||[]),...storyDateLink];
 const rendered=all.filter(x=>!direct.has(citationKey(x.url))||t.sourceCapture?.linkPreview&&x.url===t.sourceCapture.source).map(x=>{
  const label=externalMedia(x.url,x.labels[i]);
  return x.datePublished?label+' <time datetime="'+escape(x.datePublished)+'">'+escape(localeDate(x.datePublished,languages[i]))+'</time>':label;
 });
 if(rendered.length)
  model.sources=(model.sources||'')+'<ul class="reference-transferred-sources">'+rendered.map(x=>'<li>'+x+'</li>').join('')+'</ul>';
 const belongs=[t.anchor,...(t.aliases||[])];
 model.aliases=(model.aliases||'')+belongs.map(id=>'<span id="'+escape(id)+'" data-reference-legacy tabindex="-1"></span>').join('');
}
const archiveEvidenceMarkers=new Map([
 ['becsinaplo.at/post/advent-a-belvederenel-csaszarvarosi-karacsony-a-k-k-weihnachtsmarkton','turizmus-belvedere-christmas-market-opening-20261127'],
 ['becsiszelet.at/de/post/neu-sachlich-fotografie-leopold-museum-wien-2026','becsiszelet-leopold-museum-neu-sachlich-202611'],
 ['publicartists.online/event/vipach-151126','citygalleryvienna-spontan-exhibition-20261115'],
 ['flickr-album:72177720336965411','flickr-budapest-hungarian-serbian-generals-football-20261127'],
 ['flickr-album:72177720337197802','flickr-budapest-military-sports-awards-20261201'],
 ['flickr-album:72177720337226963','flickr-vienna-hungarian-presidential-reception-20261203'],
 ['honvedelem.hu/hirek/ismet-tekert-a-sereg.html','honvedelem-tekerj-a-sereggel']
]);
const flickrAlbumLabel=['Original photo album · Flickr','Originales Fotoalbum · Flickr','Eredeti fotóalbum · Flickr'];
function firstPartyAlbumImage(entry,i=0){
 const photo=entry.photo, media=photo||entry.sourceExcerpt;
 return {'@type':'ImageObject',contentUrl:base+albumPhotoPath(entry.id),width:media.width,height:media.height,
  ...(photo?{creditText:photo.credit,isBasedOn:'https://www.flickr.com/photos/vipach/'+photo.id+'/'}:{name:media.labels[i],dateCreated:media.capturedOn,isBasedOn:entry.url})};
}
function firstPartyAlbumCard(r,i,entry){
 const photo=entry.photo, excerpt=entry.sourceExcerpt, image=firstPartyAlbumImage(entry);
 const meta=(r.date?escape(labels[i].eventDate)+': <time datetime="'+r.date+'">'+escape(localeDate(r.date,languages[i]))+'</time> · ':'')+escape(entry.places[i]);
 const title=entry.titles[i];
 return {variant:'illustrated',attributes:'id="'+escape(r.slug)+'" tabindex="-1"',title:escape(title),
  label:referenceSourceLabel[i],
  media:'<figure class="event-reference-story-figure"'+(excerpt?' data-source-text-excerpt':'')+'><img src="'+albumPhotoPath(entry.id)+'" width="'+image.width+'" height="'+image.height+'" alt="'+escape(excerpt?excerpt.labels[i]+' · '+title:title)+'" loading="lazy" decoding="async"></figure>',
  meta:'<p class="event-reference-meta">'+meta+'</p><p class="event-reference-credit">'+escape((excerpt?['Photographer credited in the album','Fotocredit im Originalalbum','Az album feltüntetett fotósa'][i]:copy[i].photo)+': '+(photo?.credit||excerpt.albumCredit))+'</p>',
  summary:'<p class="event-reference-story">'+focusStory(entry.summaries[i],entry.id,i)+'</p>',details:'<p>'+focusStory(entry.details[i],entry.id,i,true)+'</p>',
  publication:entry.publication?referencePublicationLine(entry.publication.publisher,entry.publication.url,i):referencePublicationLine('Flickr',r.url,i),
  primary:[...(entry.publication?[externalMedia(entry.publication.url,entry.publication.labels[i])]:[]),externalMedia(r.url,flickrAlbumLabel[i]),...(photo?[externalMedia(image.isBasedOn,['Cover photograph · Flickr','Titelfoto · Flickr','Borítókép · Flickr'][i])]:[]),...(entry.programme?[externalMedia(entry.programme.url,entry.programme.labels[i])]:[])]};
}
const referencePermalinks=new Map([
 ["https://web.archive.org/web/20161102154620/http://www.eea.europa.eu/highlights/milan-uhersky-brod-nicosia-take","https://www.eea.europa.eu/highlights/milan-uhersky-brod-nicosia-take"],
 ["https://open.spotify.com/episode/4r1M10P4Gcuu6HlAaBxwNv","https://jazzy.hu/adasok/banhalmi-norbert-fotomuvesz"],
 ["https://epa.oszk.hu/01900/01927/00394/#3948","https://epa.oszk.hu/01900/01927/00394/"],
 ['https://mokapodcast.libsyn.com/website/115-speier-vik','https://mokapodcast.libsyn.com/website/2022/07'],
 ["https://fotoshow.hu/jelentkezes/?ee=3","https://fotoshow.hu/programlista/"],
 ["https://tamron.hu/hirek/new-york-i-lanyok-es-sok-homok-tamron-24-70-mm-g2-teszt-elesben","https://tamron.hu/2018/06/27/new-york-i-lanyok-es-sok-homok-tamron-24-70-mm-g2-teszt-elesben/"]
]);
function appendAmchamPeople(item,i){
 const id=item.attributes.match(/(?:^|\s)id="([^"]+)"/)?.[1];
 const rec=amchamTaggedByCard.get(id);
 if(!rec)return;
 const title=['Also tagged by AmCham Austria','Von AmCham Austria ebenfalls markiert','Az AmCham Austria által még megjelöltek'][i];
 const tags=rec.people.map(p=>referencePersonAnchor(p.name,p.profile||p.tagged)+(p.role?' ('+escape(p.role[i])+')':''));
 item.details=[item.details||'','<div class="reference-amcham-tags" data-amcham-tagged-people><strong>'+escape(title)+':</strong> '+tags.join('; ')+'.</div>'];
 if(!citationKeys(renderReferenceCard(item)).has(citationKey(rec.url))){
  item.primary=[externalMedia(rec.url,['AmCham Austria post · LinkedIn','Beitrag von AmCham Austria · LinkedIn','AmCham Austria-poszt · LinkedIn'][i]),item.primary||[]];
  item.publication=referencePublicationLine('AmCham Austria',rec.url,i);
 }
}
function commissionCard(r,i,project){
 const {client,source,startYear,projectDate,city,subject,cover,award}=project;
 const label=(award?['Signature 40 award post · LinkedIn','Signature 40: Beitrag zur Auszeichnung · LinkedIn','Signature 40 díjazotti poszt · LinkedIn']:
  ['Company profile · Bonafarm Group','Unternehmensprofil · Bonafarm-Gruppe','Bonafarm Csoport · vállalati adatlap'])[i];
 const plain=commissionNarrative(project,i,subject.names[i]), parts=plain.split(subject.names[i]);
 if(parts.length!==2)throw Error('Invalid portrait subject placement: '+project.id);
 const [beforeRole,afterRole]=parts[1].split(subject.roles[i]);
 const suffix=i===2?(award?'e':'ja'):'';
 if(afterRole===undefined)throw Error('Missing portrait subject role: '+project.id);
 const narrator=escape(parts[0])+referencePersonAnchor(subject.names[i],subject.profile)+escape(beforeRole)+
  '<strong class="reference-person-role">'+escape(subject.roles[i]+suffix)+'</strong>'+escape(afterRole.slice(suffix.length));
 return {variant:'illustrated',attributes:'id="'+escape(project.id)+'" tabindex="-1"',title:escape(project.titles[i]),label:referenceSourceLabel[i],
  media:'<figure class="event-reference-story-figure" data-reference-source-capture="'+(award?'award-graphic':'company-profile')+'"><img src="'+escape(cover.path)+'" width="'+cover.width+'" height="'+cover.height+'" loading="lazy" decoding="async" alt="'+escape(cover.labels[i])+'"><figcaption>'+escape(cover.labels[i])+'</figcaption></figure>',
  meta:'<p class="event-reference-meta"><time datetime="'+(projectDate||startYear)+'">'+escape(projectDate?localeDate(projectDate,languages[i]):startYear)+'</time> · '+escape(city)+'</p>',
  summary:ownerCommissioningClaim(publicRelationships,project.id,languages[i],escape)+'<p class="event-reference-story">'+narrator+'</p>',
  publication:award?referencePublicationLine(award.publisher,source,i):'<div class="reference-publication-credit">'+escape(['Public context: ','Öffentlicher Kontext: ','Nyilvános háttérforrás: '][i])+'<strong>'+escape(client)+'</strong> · '+escape(['company profile','Unternehmensprofil','vállalati adatlap'][i])+'</div>',
  primary:[externalMedia(source,label),...(award?[externalMedia(award.results,['Signature 40 · official 2024 ranking','Signature 40 · offizielle Rangliste 2024','Signature 40 · hivatalos 2024-es rangsor'][i])]:[])]};
}
function archiveRow(r,i,illustrated,subordinate=false,onNarrative,projectCover=null){
 const firstParty=firstPartyAlbumByUrl.get(r.url);
 const commission=commissionByUrl.get(r.url);
 const item=commission?commissionCard(r,i,commission):firstParty?firstPartyAlbumCard(r,i,firstParty):r.url===nemanjaForbes.url?nemanjaModel(r,i):
  illustrated.has(r.slug)?{...illustrated.get(r.slug)}:mediaEntry(r)?mediaModel(r,i,mediaEntry(r)):recordModel(r,i);
 // Add timeline appearances before editorial cross-citations, so a dated appearance remains in its named region.
 applyRelatedAppearances(item,r,i);
 applyProjectStory(item,r,i);
 applyTransferredSources(item,r,i);
 const supplemental=supplementalCoverByUrl.get(r.url);
 if(supplemental){
  if(item.media?.toString().trim())throw Error('Supplemental cover would replace a visual: '+r.url);
  item.media='<figure class="event-reference-story-figure"'+(supplemental.photoSource?'':supplemental.captureEvidence?' data-reference-source-capture="'+escape(supplemental.captureEvidence.kind)+'"':' data-source-text-excerpt')+'><img src="'+escape(supplemental.path)+'" width="'+supplemental.width+'" height="'+supplemental.height+'" alt="'+escape(supplemental.alt[i])+'" loading="lazy" decoding="async">'+(supplemental.separateCoverCredit||supplemental.photoEvidence?'<figcaption>'+escape(copy[i].photo)+': '+escape(supplemental.credit)+
    (supplemental.photoEvidence?.scope==='owned-project'?' · '+escape(['Image from the original project archive, not the article photograph','Bild aus dem Originalprojektarchiv, nicht das Artikelfoto','Kép az eredeti projektarchívumból, nem a cikk fényképe'][i]):supplemental.photoEvidence?.scope==='related-project-photo'?' · '+escape(supplemental.photoEvidence.context?.[i]||['Same campaign, published by Rólunk, not the article photograph','Dieselbe Kampagne, veröffentlicht bei Rólunk, nicht das Artikelfoto','Ugyanaz a kampány, a Rólunk publikációjából, nem a cikk fényképe'][i]):'')+'</figcaption>':supplemental.captureEvidence?'<figcaption>'+escape(supplemental.captureEvidence.publisher+' · '+(supplemental.captureEvidence.kind==='original-pdf-page'?['Original printed source page','Originaldruckseite der Quelle','Az eredeti nyomtatott forrásoldal']:supplemental.captureEvidence.kind==='original-video-frame'?['Original archival awards-film frame, not contest photograph','Originales Archivfilmstandbild der Preisverleihung, kein Wettbewerbsfoto','Az eredeti archív díjátadófilm képkockája, nem versenyfotó']:['Original desktop source view','Originale Desktopansicht der Quelle','Eredeti asztali forrásnézet'])[i]+' · '+(supplemental.captureEvidence.photoCredit?(supplemental.captureEvidence.photoCreditScope==='editorial-stock'?['Editorial stock image credit in the publication; not a photograph of the referenced project','Redaktioneller Symbolbildcredit in der Veröffentlichung; keine Aufnahme des genannten Projekts','A publikáció illusztrációs képének kreditje; nem a hivatkozott projektről készült fotó'][i]:supplemental.captureEvidence.photoCreditScope==='bibliographic-contributor'?['Book photography contribution; cover authorship not verified','Fotografischer Buchbeitrag; Urheberschaft des Umschlags nicht bestätigt','A kötet fotográfiai közreműködője; a borító szerzősége nem igazolt'][i]:supplemental.captureEvidence.photoCreditScope==='printed-collective'?['Printed collective photo credit; individual authorship not verified','Gedruckter Sammelcredit; individuelle Urheberschaft nicht bestätigt','Nyomtatott összesített fotókredit; az egyedi szerzőség nem igazolt'][i]:['Photo credit in the source','Fotocredit in der Quelle','A forrásban közölt fotókredit'][i])+': '+supplemental.captureEvidence.photoCredit:(supplemental.captureEvidence.kind==='original-video-frame'?['Individual filmmaker not verified','Einzelner Filmschaffender nicht bestätigt','Az egyéni mozgóképes alkotó nem igazolt']:(supplemental.captureEvidence.contextType==='directory-listing'?['Original member-directory listing, not a photograph or endorsement','Originaler Mitgliedsverzeichniseintrag, kein Foto und keine Empfehlung','Eredeti tagi névjegyzék, nem fénykép és nem ajánlás']:supplemental.captureEvidence.contextType==='published-exhibition-illustration'?['Published illustration of the AI-themed exhibition; not documentary photography, maker not verified','Veröffentlichte Illustration zur KI-Ausstellung; keine dokumentarische Fotografie, Urheberschaft nicht bestätigt','Az AI-témájú kiállítás publikált illusztrációja; nem dokumentarista fotó, az alkotó nem igazolt']:supplemental.captureEvidence.contextType==='commercial-directory-listing'?['Original commercial directory entry; not a photograph or independent endorsement','Originaler kommerzieller Verzeichniseintrag; kein Foto und keine unabhängige Empfehlung','Eredeti üzleti névjegyzékbejegyzés; nem fotó és nem független ajánlás']:supplemental.captureEvidence.contextType==='documentary-publication'?['Documentary source view; not an original photograph of the referenced project','Dokumentarische Quellenansicht; kein Originalfoto des genannten Projekts','Dokumentáló forrásnézet; nem a hivatkozott projekt eredeti fényképe']:supplemental.captureEvidence.contextType==='audio-episode-cover'?['Official programme cover; not an interview-session photograph','Offizielles Sendungscover; kein Foto der Interviewsitzung','A műsor hivatalos borítója; nem az interjú alatt készült fénykép']:['Photographer not identified in the publication','Fotograf nicht genannt','A kiadvány nem nevezi meg a fotóst']))[i]))+(supplemental.sourcePage&&supplemental.captureEvidence.kind!=='original-video-frame'?' · '+externalMedia(supplemental.sourcePage,['Original source page','Originalquellseite','Eredeti forrásoldal'][i]):'')+'</figcaption>':'')+'</figure>';
  item.variant='illustrated';
  if(supplemental.photoEvidence)item.primary=[...(item.primary||[]),externalMedia(supplemental.photoSource,['Original image source','Originalbildquelle','Eredeti kép forrása'][i]),...(supplemental.photoEvidence.scope==='related-project-photo'?[externalMedia(supplemental.photoEvidence.publication,['Source of the project image','Quelle des Projektbildes','A projektkép forrása'][i])]:[])];
 }
 if(!subordinate)applyOwnerCover(item,r,i);
 if(subordinate&&!item.media?.toString().trim()&&projectCover){
  item.media='<figure class="event-reference-story-figure"><img src="'+escape(projectCover.path)+'" width="'+projectCover.width+'" height="'+projectCover.height+'" alt="'+escape(projectCover.caption[i])+'" loading="lazy" decoding="async"><figcaption>'+escape(projectCover.caption[i])+' · '+escape(projectCover.credit)+' · '+externalMedia(projectCover.source,['Project image source','Quelle des Projektbildes','A projektkép forrása'][i])+'</figcaption></figure>';
  item.variant='illustrated';
 }
 const witness=archiveEvidenceMarkers.get(identity(r.url));
 const albumLinks=firstPartyAlbumLinks.get(identity(r.url));
 if(albumLinks)item.primary=[...(item.primary||[]),...albumLinks.map(row=>externalMedia(row.url,flickrAlbumLabel[i]))];
 const albumStory=existingFlickrStories[identity(r.url).replace(/^flickr-album:/,'')];
 if(albumStory&&!item.summary&&!item.details)item.summary='<p class="event-reference-story">'+escape(albumStory[i])+'</p>';
 if(!item.publication)item.publication=referencePublicationLine(r.publisher,r.url,i);
 if(witness)item.attributes=((item.attributes||'')+' data-event-evidence="'+escape(witness)+'"').trim();
 const former=referencePermalinks.get(r.url);
 if(former){
  item.aliases=(item.aliases||'')+'<span id="'+referenceRecordAnchor(identity(former))+'" data-legacy-anchor tabindex="-1"></span>';
  item.personScope=[...(item.personScope||[]),identity(former),former];
 }
 item.personScope=[...(item.personScope||[]),identity(r.url),r.url,r.slug].filter(Boolean);
 if(!subordinate&&!/(?:^|\s)id="[^"]+"/.test(item.attributes||''))item.attributes=('id="'+referenceRecordAnchor(identity(r.url))+'" '+(item.attributes||'')).trim();
 const exactCardId=item.attributes?.match(/(?:^|\s)id="([^"]+)"/)?.[1];
 const knownIntro=verifiedPublicFacts.get(exactCardId)?.visibleIntro?.[i];
 if(!subordinate&&knownIntro&&!item.summary&&!item.details)item.summary='<p class="event-reference-story">'+escape(knownIntro)+'</p>';
 const book=bookByUrl.get(r.url);
 if(book&&!subordinate){
  item.summary=bookNarrative(book,i);
  item.meta=[...(Array.isArray(item.meta)?item.meta:[item.meta]),'<p class="event-reference-meta"><strong>ISBN:</strong> '+escape(book.isbn)+'</p>'];
  item.primary=[...(item.primary||[]).map(markup=>typeof markup==='string'?markup.replaceAll('https://www.banhalmi.art/hu'+book.art,bookUrl(book,i)):markup),bookSource(book,i),...bookExternalSources(book,i)];
 }
 if(!subordinate)appendAmchamPeople(item,i);
 return '<li class="public-reference-row"'+(r.date?' data-reference-date="'+r.date+'"':'')+'>'+renderReferenceCard({...item,subordinate,onNarrative})+'</li>';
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
  'Michael Brönner, then Country Manager of Mastercard Austria, spoke at the AmCham discussion in Vienna about trust in digital payments. In his LinkedIn recap he thanked Norbert Bánhalmi for the photographs.',
  'Michael Brönner, damaliger Country Manager von Mastercard Österreich, sprach beim AmCham-Gespräch in Wien über Vertrauen im digitalen Zahlungsverkehr. In seinem LinkedIn-Rückblick bedankte er sich bei Norbert Bánhalmi für die Fotos.',
  'Michael Brönner, a Mastercard Austria akkori országigazgatója a digitális fizetésekbe vetett bizalomról beszélt az AmCham bécsi eseményén. LinkedIn-beszámolójában megköszönte Bánhalmi Norbert fotóit.'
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
 if(sub.length<(p.id==='euforia'?1:2))throw Error('Expected separate documented appearances for '+p.id);
 return {...p,primaryRecord,sub:sub.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id))};
});
for(const key of firstPartyWorkAlbums.keys())if(!curatedProjectGroups.some(p=>p.id===key))throw Error('Unresolved Flickr work album: '+key);
const projectPrimaryCount=curatedProjectGroups.filter(p=>p.primarySource).length;
function projectArchiveGraph(graph,i){
 const attributed=projectReferenceIllustrations(addExactPhotoAttribution(graph,photoAttribution),i);
 archiveFacts.locales[languages[i]]={page:base+paths[i],records:attributed['@graph'].filter(hasArchiveType)};
 return referenceSearchProjection(attributed);
}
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
      ...(v.scopeNote?{description:v.scopeNote[i]}:{}),
      ...(v.eventDate?{about:event(v.title,v.eventDate,v.eventDateSource,v.id==='c-C5g2l_gLE'?'Wien':v.id==='cGXUqKWcRFY'?'München':undefined)}:{})};
    }
    case 'reference':{
     const r=s.record,m=mediaEntry(r),review=reviewByUrl.get(r.url);
     const type=r.kind==='press'?'Article':'CreativeWork',name=m?.title[i]||review?.titles[i]||r.title;
     const dateKey=m?.dateKind==='upload'?'uploadDate':r.dateKind==='publication'?'datePublished':'temporalCoverage';
     return {...part(type,s.id,name),[dateKey]:s.date,isBasedOn:r.url,
      ...(r.publisher?{publisher:organization(r.publisher)}:{}),
      ...(r.credit?{creditText:r.credit}:{}),...(m&&displayedMediaImage(m)?{image:image(m.image,m.image.alt[i])}:p.id==='ebredes'&&p.cover?{image:image(p.cover,p.cover.caption[i])}:{})};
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
 const transferred=[...archiveCases].map(([key,c])=>{
  const r=timelineItems.find(x=>identity(x.url)===key);
  if(!r)throw Error('Missing migrated project in visible chronology '+c.url);
  const title=c.title?.[i]||r.title;
  const localMedia=c.sourceCapture||c.ownedMedia||c.sourceExcerpt;
  const links=[...new Set([r.url,...(c.links||[]).map(x=>x.url),c.eventDateSource].filter(Boolean))];
  const subject=(c.links||[]).filter(x=>x.datePublished).map(x=>({'@type':'Article',url:x.url,name:x.labels[i],datePublished:x.datePublished}));
  return {...part('CreativeWork',c.anchor,title),inLanguage:lang,isBasedOn:links,
   ...(c.story?{description:c.story.summary[i],text:c.story.detail[i]}:{}),
   ...(c.eventDate&&c.eventDate.length===10?{about:{'@type':'Event',name:title,startDate:c.eventDate,isBasedOn:c.eventDateSource}}:
      c.eventDate?{temporalCoverage:c.eventDate}:{}),
   ...(subject.length?{subjectOf:subject}:{}),
   ...(localMedia?{image:archiveVisualByPath.has(localMedia.path)?archiveVisualImage(localMedia,i):{'@type':'ImageObject',contentUrl:base+localMedia.path,isBasedOn:localMedia.source,width:localMedia.width,
    height:localMedia.height,
    ...(c.sourceCapture?{name:c.sourceCapture.title[i]}:c.sourceExcerpt?{name:c.sourceExcerpt.title[i],description:c.sourceExcerpt.description?.[i]||['Text-only excerpt of the public Flickr album, no photograph','Reiner Textausschnitt des öffentlichen Flickr-Albums, kein Foto','Szöveges képernyőrészlet a nyilvános Flickr-albumból, fotó nélkül'][i],
     ...(c.sourceExcerpt.capturedOn?{dateCreated:c.sourceExcerpt.capturedOn}:{})}:{creditText:localMedia.credit||newArchiveCase.credit,creator:photographer('Bánhalmi Norbert'),...(localMedia.photoDate?{dateCreated:localMedia.photoDate}:{})})}}:{})};
 });
 const supplements={hasPart:[...works,...transferred].map(w=>({'@id':w['@id']})),mentions:{'@id':visitId}};
 return {supplements,graph:{'@context':'https://schema.org','@graph':[chronology,...works,...transferred,visit]}};
}

function timelineWiki(r,i,capture,subordinate=false,onNarrative){
 const photoDate=capture?'<p class="event-reference-meta">'+escape(['Photographed','Aufgenommen','Készült'][i])+': <time datetime="'+capture+'">'+escape(localeDate(capture,languages[i]))+'</time></p>':'';
 const albums=firstPartyWikiAlbums.get(r.id)||[];
 const editorial=albums.map(row=>row.summaries?.[i]).filter(Boolean).join(' ');
 const extra=r.id==='magyar'?renderPortraitSources(i):editorial?{summary:'<p class="event-reference-story">'+escape(editorial)+'</p>'}:null;
 const caseBody=renderWikiEntry(r,i,escape,localeDate(r.uploadDate,languages[i]),{extra,captureDate:photoDate,subordinate,onNarrative,albumLinks:albums.map(row=>externalMedia(row.url,flickrAlbumLabel[i]))});
 return '<li class="wiki-timeline-row" data-timeline-date="'+(r.primaryDate||r.uploadDate)+'">'+caseBody+'</li>';
}
function renderProject(p,i,illustrated){
 const l=[
  ['Project on BANHALMI ART','Dated appearances and coverage'],
  ['Projekt bei BANHALMI ART','Auftritte und Berichte mit Datum'],
  ['A projekt a BANHALMI ART-on','Dátumozott megjelenések és források']
 ][i];
 const art='https://www.banhalmi.art'+['','/de-at','/hu'][i]+p.art;
 const narratives=[];
 const onNarrative=(title,body)=>narratives.push('<div class="reference-linked-narrative"><p><strong>'+title+'</strong></p>'+body+'</div>');
 const render=entry=>{
  if(entry.type==='wiki')return timelineWiki(entry.record,i,entry.capture,true,onNarrative);
  const row=entry.type==='film'?renderHistoricalFilm(entry.film,i,escape,true,onNarrative):archiveRow(entry.record,i,illustrated,true,onNarrative,p.id==='ebredes'?p.cover:null);
  return row.replace(/^<li\b/,'<li id="'+entry.id+'" tabindex="-1"');
 };
 const cover=p.cover?'<figure class="project-cover"'+(p.id==='euforia'?' id="peter-magyar-portrait-sources" tabindex="-1"':'')+'><img src="'+escape(p.cover.path)+'" width="'+p.cover.width+'" height="'+p.cover.height+'" loading="lazy" decoding="async" alt="'+escape(p.cover.caption[i])+'"><figcaption>'+escape(p.cover.caption[i])+' · '+escape(p.cover.credit)+' · '+externalMedia(p.cover.source,['Image source','Bildquelle','Képforrás'][i])+(p.cover.license?' · <a href="'+escape(p.cover.license)+'" rel="license">CC BY-SA 4.0</a> · '+escape(['Resized and converted to WebP','Verkleinert und in WebP umgewandelt','Kisebb méret, WebP-formátum'][i]):'')+'</figcaption></figure>':'';
 const linkedEntries=p.sub.map(render).join('');
 const projectBook=bookByAnchor.get('project-'+p.id);
 const projectStory='<div class="project-story"><p>'+focusStory(p.story[i],p.id,i,true)+'</p>'+(projectBook?bookNarrative(projectBook,i):'')+narratives.join('')+'</div>';
 const dateLabel=p.primaryRecord?.date?'<p class="event-reference-meta">'+escape(['ART reference published','ART-Referenz veröffentlicht','Az ART-referencia megjelent'][i])+': <time datetime="'+p.primaryRecord.date+'">'+escape(localeDate(p.primaryRecord.date,languages[i]))+'</time></p>':'';
 const card=renderReferenceCard({variant:'project',classes:'reference-media-project grouped-reference-project',attributes:'id="project-'+p.id+'" tabindex="-1" aria-labelledby="project-title-'+p.id+'"',
  media:cover,title:escape(p.title[i]),titleId:'project-title-'+p.id,meta:dateLabel+(projectBook?'<p class="event-reference-meta"><strong>ISBN:</strong> '+escape(projectBook.isbn)+'</p>':''),personScope:[p.id],count:p.sub.length,
  summary:'<p class="event-reference-story">'+focusStory(p.description[i],p.id,i)+'</p>',details:projectStory,publication:referencePublicationLine('BANHALMI ART',art,i),
  primary:[externalMedia(art,l[0]),...(projectBook?[bookSource(projectBook,i),...bookExternalSources(projectBook,i)]:[]),...p.sources.filter(x=>!projectBook||x.url!=='https://www.banhalmi.art/hu'+projectBook.art).map(x=>externalMedia(x.url,x.labels[i])),...(firstPartyWorkAlbums.get(p.id)||[]).map(row=>externalMedia(row.url,flickrAlbumLabel[i]))],
  sources:'<ol class="project-appearance-list">'+linkedEntries+'</ol>',
  label:referenceSourceLabel[i]});
 return '<li class="reference-project-row" data-reference-project="'+p.id+'" data-timeline-date="'+p.sortDate+'">'+card+'</li>';
}
function projectYearLinks(year,i){
 const rows=curatedProjectGroups.flatMap(p=>p.sortDate.slice(0,4)===year?[]:p.sub
   .filter(entry=>entry.date.slice(0,4)===year).map(entry=>({p,entry})));
 if(!rows.length)return '';
 const copy=['Dated sources for projects shown under another year','Datierte Quellen zu Projekten in einem anderen Jahr','Más évnél szereplő projektek idei forrásai'][i];
 return '<div class="reference-year-project-links"><p><strong>'+escape(copy)+'</strong></p><ul>'+rows.map(({p,entry})=>
  '<li><a href="#'+entry.id+'">'+escape(p.title[i])+'</a> · <time datetime="'+entry.date+'">'+escape(localeDate(entry.date,languages[i]))+'</time></li>').join('')+'</ul></div>';
}
function recordModel(r,i){
 const story=storyByUrl.get(identity(r.url));
 const l=labels[i], c=copy[i], key=identity(r.url), isSyntropic=key==='linkedin:7467929437817462784';
 const isEmpower=key==='report.at/markt/amerikanische-handelskammer-start-von-talente-programm';
 // These two named cases have organiser-verified venues and editorial context below the metadata.
 const venue=selectedByUrl.get(r.url)?.places?.[i]||(isSyntropic?'Hilton Vienna Plaza':isEmpower?'Webster Vienna Private University':
  key==='becsinaplo.at/post/xxvii-becsi-magyar-tanchaztalalkozo'?'Festsaal Längenfeldgasse':
  key==='flickr-album:72177720337226963'?['Embassy of Hungary in Vienna','Ungarische Botschaft in Wien','Magyarország bécsi nagykövetsége'][i]:'');
 const description=[venue,types[reviewByUrl.get(r.url)?.photo.scope==='embedded'?'press':r.kind][i]].filter(Boolean).join(' · ');
 const dateLabel=r.date?escape(r.dateKind==='event'?l.eventDate:l.publicDate)+': <time datetime="'+r.date+'">'+escape(localeDate(r.date,languages[i]))+'</time>'+(r.primaryPublicationDate?' · '+escape(l.publicDate)+': <time datetime="'+r.primaryPublicationDate+'">'+escape(localeDate(r.primaryPublicationDate,languages[i]))+'</time>':''):'';
 const photoCredit=r.credit||(r.url===origoFoodReference?reviewByUrl.get(r.url)?.photo.creditText:null);
 const archiveOwner=archiveCases.get(identity(r.url));
 const printed=timelineGroups.get(r.url);
 const galleryCaption=printed?.archiveLabels?.[0]?.[i]||archiveOwner?.primaryLabels?.[i]||selectedByUrl.get(r.url)?.primaryLabels?.[i]||(curatedAlb.has(identity(r.url))?l.gallery:l.link);
 const languagePrimary=printed?.printedPage?r.url+'#page='+printed.printedPage:r.url===newArchiveCase.url?archiveOwner?.links.slice(1)[i]?.url:null;
 const originalSource=externalMedia(languagePrimary||printed?.archiveMirrors?.[r.url]||r.url,galleryCaption);
 const linkedAlbumSlug=r.url.includes('7534142063668326401')?'amcham-retail-battleground':r.url.includes('7440776079557939200')?'amcham-power-of-art':r.url.includes('7511696380088700929')||r.url.includes('report.at/markt/amerikanische-handelskammer-start-von-talente-programm')?'amcham-empowerus-launch':'';
 const linkedAlbum=featured.find(x=>x.slug===linkedAlbumSlug);
 const verifiedRelated=linkedAlbum?.cover?.albumCover?{image:linkedAlbum.cover.url,photoUrl:linkedAlbum.cover.source,width:linkedAlbum.cover.width,height:linkedAlbum.cover.height,credit:linkedAlbum.cover.credit}:null;
 const sameEventCover=verifiedRelated?albumCoverMarkup(verifiedRelated,i,linkedAlbum.name[i]):r.url.includes('7467929437817462784')?albumCoverMarkup(coverByAlbum.get('flickr-album:72177720333954919'),i,['May business breakfast only','Nur das Business Breakfast im Mai','Csak a májusi üzleti reggeli'][i]):'';
 const contextLinks=selectedByUrl.get(r.url)?.spotlight?'':(selectedByUrl.get(r.url)?.sources||[]).filter(u=>u!=='https://at.linkedin.com/company/ukkv').map((u,k)=>'<a href="'+escape(u)+'" target="_blank" rel="noopener noreferrer">'+escape(selectedByUrl.get(r.url)?.sourceLabels?.[i]?.[k+1]||(u.includes('flickr.com')?l.gallery:l.context))+'</a>').join(' ');
 const illustration=(selectedByUrl.get(r.url)?.spotlight?'':renderStory(r,i))+archivedKnownCover(r,i)+sameEventCover;
 const figures=illustration.match(/<figure\b[\s\S]*?<\/figure>/g)||[];
 const ordinaryLead=illustration.replace(/<figure\b[\s\S]*?<\/figure>/g,'');
 const breakfast=[
  'The May business breakfast focused on moving discoveries from research to industry. The post also discusses the separate AmCham general meeting; the photo shown here belongs only to the breakfast.',
  'Beim Business Breakfast im Mai ging es um den Weg von der Forschung in die Wirtschaft. Der Beitrag erwähnt auch die getrennte AmCham-Generalversammlung; das hier gezeigte Foto gehört nur zum Frühstück.',
  'A májusi üzleti reggelin arról beszélgettek, hogyan jutnak el a kutatási eredmények az üzleti világba. A beszámoló a külön megtartott AmCham-közgyűlést is említi; az itt látható fotó a reggelin készült.'
 ][i];
 const lead=isSyntropic?'<p class="event-reference-story">'+escape(breakfast)+'</p>':ordinaryLead;
 return {variant:figures.length?'illustrated':'unillustrated',classes:figures.length?'reference-legacy-card':'',
  media:figures.join(''),title:escape(isSyntropic?['From research to market: AmCham business breakfast','Vom Labor zum Markt: AmCham Business Breakfast','Kutatásból piacra: AmCham üzleti reggeli'][i]:
   isEmpower?['EmpowerUs 2026/27 season opening','Auftakt der EmpowerUs-Saison 2026/27','Az EmpowerUs 2026/27-es évadnyitója'][i]:
   selectedByUrl.get(r.url)?.titles[i]||reviewByUrl.get(r.url)?.titles[i]||story?.title||r.title),label:referenceSourceLabel[i],
  meta:[(description||dateLabel)?'<p class="event-reference-meta">'+dateLabel+(description&&dateLabel?' · ':'')+escape(description)+'</p>':'',
   photoCredit?'<p class="event-reference-credit">'+escape(c.photo)+': '+escape(photoCredit)+'</p>':''],
  summary:lead+renderConsolidatedPeople(r,i),publication:referencePublicationLine(r.publisher,languagePrimary||r.url,i),primary:[originalSource,contextLinks],sources:renderSheArt(r,i)};
}
for(const [i,path] of paths.entries()){
 const file=path.slice(1)+'index.html';
 let src=fs.readFileSync(file,'utf8');
 const featuredStart='<!-- BEGIN reviewed reference spotlights -->';
 const featuredEnd='<!-- END reviewed reference spotlights -->';
 const firstSpot=src.indexOf(featuredStart), lastSpot=src.indexOf(featuredEnd);
 if(firstSpot>=0&&lastSpot>=firstSpot)src=src.slice(0,firstSpot)+src.slice(lastSpot+featuredEnd.length).replace(/^\n/,'');
 const eventStart='<!-- EVENT-PUBLICATION-TIMELINE:START -->', eventEnd='<!-- EVENT-PUBLICATION-TIMELINE:END -->';
 const illustrated=new Map(eventReferenceCardModels(publicEventRows,i).map(model=>{
  const id=model.attributes.match(/^id="([^"]+)"/)?.[1];
  if(!id)throw Error('Missing published anchor');
  return [id,model];
 }));
 for(const row of selectedReferences.filter(x=>x.spotlight)){
  const r=timelineItems.find(x=>x.url===row.url);
  if(!r)throw Error('Missing spotlight source '+row.url);
  const model=recordModel(r,i),verified=renderStory(r,i);
  model.titleId=row.spotlight+'-title';
  model.attributes='id="'+escape(row.spotlight)+'" aria-labelledby="'+escape(model.titleId)+'"';
  model.media=(verified.match(/<figure\b[\s\S]*?<\/figure>/g)||[]).join('');
  model.summary=verified.replace(/<figure\b[\s\S]*?<\/figure>/g,'');
  model.primary=[externalMedia(r.url,labels[i].link),...row.sources.map((u,j)=>externalMedia(u,row.sourceLabels[i][j+1]||labels[i].context))];
  illustrated.set(row.spotlight,model);
 }
 const wikiSchema=schemaTag(referenceSearchProjection(addExactPhotoAttribution(wikiGallerySchema(base,path,i),photoAttribution)));
 const l=labels[i], c=copy[i];
 const dated=timelineItems.filter(x=>x.date), undated=timelineItems.filter(x=>!x.date);
 const years=[...new Set([...dated.map(x=>x.date.slice(0,4)),...wikiRecords.map(x=>x.uploadDate.slice(0,4)),...filmYears.keys()].filter(x=>x!=='undated'))].sort((a,b)=>b.localeCompare(a));
 const f=archiveCopy[i], reference=referenceGraph(path,i,years,undated.length||filmYears.has('undated'));
 const canonical=base+path;
 const richCards=new Map(reference.graph['@graph'].filter(x=>x['@id']).map(x=>[x['@id'].split('#').at(-1),x]));
 const hasRichCard=new Set(richCards.keys());
 const renderedAlbums=new Set(), renderedRelationships=new Set();
 const entryNodes=[], yearNodes=[], renderedHero=[];
 let replaced=0;
 src=src.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,(script,body)=>{
  const page=JSON.parse(body);
  if(page['@type']!=='CollectionPage'||page.url!==canonical)return script;
  replaced++;
  return schemaTag({...page,mainEntity:{'@id':canonical+'#public-reference-catalog'},...reference.supplements,relatedLink:referenceServicePaths[i].map(route=>base+route)});
 });
 if(replaced!==1)throw Error('Missing unique reference CollectionPage schema: '+file);
 const feeds=['Public references and sources','Öffentliche Referenzen und Quellen','Nyilvános referenciák és források'];
 src=src.replace(/<link rel="alternate" href="\/public-reference-catalog\.json" type="application\/json" title="[^"]*">\n?/g,'')
  .replace(/<link rel="alternate" href="\/reference-archive-facts\.json" type="application\/json" title="[^"]*">\n?/g,'')
  .replace('</head>','<link rel="alternate" href="/public-reference-catalog.json" type="application/json" title="'+escape(feeds[i])+'">\n<link rel="alternate" href="'+archiveFactsRoute+'" type="application/json" title="'+escape(['Historical reference facts','Historische Referenzdaten','Történeti referenciaadatok'][i])+'">\n</head>');
 src=src.replace(/<link rel="alternate" href="\/public-reference-relationships\.json" type="application\/json" title="[^"]*">\n?/g,'')
   .replace('</head>','<link rel="alternate" href="'+relationshipRoute+'" type="application/json" title="'+escape(publicRelationships.document.name[languages[i]])+'">\n</head>');
 const block=(heading,rs,id,films,open=false)=>{
   const wikis=wikiRecords.filter(r=>r.uploadDate.slice(0,4)===heading);
   const timeline=[
    ...rs.filter(r=>!projectSources.has(identity(r.url))).map(r=>({date:r.date||'',html:archiveRow(r,i,illustrated)})),
    ...films.filter(r=>!projectFilms.has(r.video.id)).map(r=>({date:r.date||'',html:renderHistoricalFilm(r,i,escape)})),
    ...wikis.filter(r=>!projectWiki.has(r.id)).map(r=>({date:r.primaryDate||r.uploadDate,html:timelineWiki(r,i,r.photoDate||(r.id==='azahriah'?'2026-04-10':undefined))})),
    ...curatedProjectGroups.filter(p=>p.sortDate.slice(0,4)===heading).map(p=>({date:p.sortDate,html:renderProject(p,i,illustrated)}))
   ].sort((a,b)=>b.date.localeCompare(a.date));
   const display=timeline.map(r=>uniqueReferenceLinks(r.html,canonical,normalize));
   const cards=display.map(x=>referenceElement(x,canonical,languages[i],{referenceLinkKey,ignoreIds:hasRichCard,firstPartyAlbumKeys}));
   const withRelationships=display.map((html,k)=>addVisibleRelationships(html,cards[k],publicRelationships,languages[i],canonical,referenceLinkKey,renderedRelationships,escape));
   const oldIndex=reference.graph['@graph'][0];
   const parent=oldIndex.itemListElement.find(x=>x.url===canonical+'#'+id);
   if(!parent)throw Error('Missing reference chronology item '+id);
   const itemListElement=cards.map((card,k)=>{
     const node=card.schema||richCards.get(card.id);
     if(!card.schema&&card.mentions.length){
       const previous=[node.mentions||[]].flat();
       const existing=new Set(previous.map(person=>JSON.stringify([person.name,person.subjectOf?.url])));
       node.mentions=[...previous,...card.mentions.filter(person=>!existing.has(JSON.stringify([person.name,person.subjectOf.url])))];
     }
     const ownAlbum=firstPartyAlbumByAnchor.get(card.id);
     if(ownAlbum){
       // A licensed gallery photograph and a text-only screenshot are different assets.
       // Do not infer the excerpt's photographer, event date or authorship from the album credit.
       const owner=ownerCoverByUrl.get(ownAlbum.url);
       const verified=owner?ownerCoverImage(owner,i):firstPartyAlbumImage(ownAlbum,i);
       if(node.image?.contentUrl!==verified.contentUrl)throw Error('Incorrect schema visual for '+card.id);
       node.image={...node.image,...verified};
     }
     const imagePath=node.image?.contentUrl&&new URL(node.image.contentUrl).pathname;
     if(supplementalCoverByPath.has(imagePath))node.image={...node.image,...supplementalImage(supplementalCoverByPath.get(imagePath),i)};
     if(ownerCoverByPath.has(imagePath))node.image=ownerCoverImage(ownerCoverByPath.get(imagePath),i);
     if(archiveVisualByPath.has(imagePath))node.image=archiveVisualImage(archiveVisualByPath.get(imagePath),i);
     if(card.albums.length){
       const citations=Array.isArray(node.citation)?node.citation:node.citation?[node.citation]:[];
       node.citation=[...citations,...card.albums.map(url=>{
         const identity=referenceLinkKey(url,canonical);
         if(renderedAlbums.has(identity))throw Error('Duplicate public album card identity '+identity);
         renderedAlbums.add(identity);
         return {'@type':'Collection',url,name:flickrAlbumLabel[i]};
       })];
     }
     if(card.id===latestHero?.anchor){
       const cover=node.image;
       if(!date(timeline[k].date)||(!cover?.contentUrl&&!latestHero.sourceOnly)||cover&&(!cover.width||!cover.height))throw Error('No dated eligible hero reference: '+card.id);
       const asset=cover?.contentUrl ? new URL(cover.contentUrl,base) : null;
       if(asset&&(asset.origin!==base||!asset.pathname.startsWith('/assets/img/')||!fs.existsSync(asset.pathname.slice(1))))throw Error('Nonlocal reference hero visual');
       renderedHero.push({name:card.name,id:card.id,asset:asset?.pathname,width:cover?.width,height:cover?.height,date:timeline[k].date});
     }
     const imageRights=exactReferenceCoverRights.get(node.image?.contentUrl);
     if(imageRights)node.image={...node.image,...imageRights};
     const wiki=wikiRecords.find(r=>'wikipedia-'+r.id===card.id);
     if(wiki&&node.image){
       const verified=wikiPortraitImageSchema(wiki,base,i);
       if(node.image.contentUrl!==verified.contentUrl)throw Error('Incorrect original Wikipedia portrait on card: '+card.id);
       node.image=verified;
     }
     const commissioned=commissionById.get(card.id);
     if(commissioned){
       const image=commissionImage(commissioned,i);
       if(node.image?.contentUrl!==image.contentUrl||!card.visibleSourceURLs.includes(commissioned.source))
         throw Error('Commission and source screenshot must both be visible: '+card.id);
       node.image=image;
       node.about=commissionTopic(commissioned,i);
     }
     const book=bookByAnchor.get(card.id);
     if(book){if(node.about)throw Error('Book cannot replace an existing topic: '+card.id);
       for(const source of book.externalSources||[])if(!card.visibleSourceURLs.some(url=>referenceLinkKey(url,canonical)===referenceLinkKey(source.url,canonical)))throw Error('Book citation is not visible on its reference card: '+source.url);
       node.about=bookTopic(book,i);}
     if(card.id===referenceRecordAnchor(identity('https://uniside.hu/service-design-day-uniside-kerekasztal-sziget-vakvarju-elte-szolgaltatas/'))){
       const extra=timelineGroups.get('https://uniside.hu/service-design-day-uniside-kerekasztal-sziget-vakvarju-elte-szolgaltatas/').related.map(r=>r.url);
       for(const url of extra)if(!card.visibleSourceURLs.includes(url))throw Error('UNIside source not visible: '+url);
       node.citation=[...new Set([...(node.citation||[]),...extra])];
     }
     const archiveFilm=rawFilmById.get(card.id.replace('reference-film-',''))?.video;
     for(const source of archiveFilm?.archivalSources||[]){
       if(!card.visibleSourceURLs.includes(source.url))throw Error('Missing archival film: '+source.url);
       node.citation=[...new Set([...[node.citation||[]].flat(),source.url])];
     }
     attachPublicFacts(node,card,i,canonical);
     const archiveMedia=archiveMediaByAnchor.get(card.id);
     if(archiveMedia){
       const video={'@type':'VideoObject',name:archiveMedia.title[i],description:archiveMedia.description[i],url:archiveMedia.url,
         uploadDate:archiveMedia.archiveUploadDate,thumbnailUrl:base+archiveMedia.image.path,publisher:{'@type':'Organization',name:archiveMedia.publisher}};
       node.subjectOf=[...[node.subjectOf||[]].flat(),video];
       node.image={...node.image,isBasedOn:archiveMedia.image.source};
     }
     if(card.schema)entryNodes.push(card.schema);
     const url=canonical+'#'+card.id;
     return {'@type':'ListItem',position:k+1,name:card.name,url,item:{'@id':url}};
   });
   const url=canonical+'#'+id;
   parent.item={'@id':url};
   yearNodes.push({'@type':'ItemList','@id':url,url,name:heading,inLanguage:languages[i],
     itemListOrder:'https://schema.org/ItemListOrderDescending',numberOfItems:cards.length,itemListElement});
   return '<details class="public-reference-group event-context-disclosure" name="reference-year" id="'+id+'"'+(open?' open':'')+'><summary><span>'+escape(heading)+'</span> <span aria-hidden="true">•</span> <span class="public-reference-count">'+timeline.length+'</span></summary>\n'+
     '<ul class="reference-work-list">'+withRelationships.join('\n')+'</ul>'+projectYearLinks(heading,i)+'</details>';
 };
 const yearLabel=['Jump to year','Zum Jahr wechseln','Ugrás egy évhez'][i];
 const yearOptions=years.map(y=>'<option value="'+y+'"'+(y==='2026'?' selected':'')+'>'+y+'</option>').join('')+(undated.length||filmYears.has('undated')?'<option value="undated">'+escape(l.path)+'</option>':'');
 const yearPicker='<label class="reference-year-picker" hidden>'+escape(yearLabel)+' <select data-reference-year-select><option value="" disabled>'+escape(yearLabel)+'</option>'+yearOptions+'</select></label>';
 const html=marker+'\n'+renderWikiPortraitIndex(i,escape)+'\n<section class="public-reference-catalog section event-publication-section" id="public-reference-catalog" aria-labelledby="public-reference-title" data-service-evidence="event-registry">\n'+
   '<div class="container wrap"><span id="reference-source-archive" data-reference-legacy tabindex="-1"></span><h2 id="public-reference-title">'+escape(f.title)+'</h2><p class="public-reference-intro">'+escape(f.intro)+'</p>'+
   yearPicker+'\n'+years.map(year=>block(year,dated.filter(r=>r.date.startsWith(year)),'public-reference-'+year,filmYears.get(year)||[],year==='2026')).join('\n')+'\n'+(undated.length||filmYears.has('undated')?block(l.path,undated,'public-reference-undated',filmYears.get('undated')||[]):'')+
   '\n</div></section>\n'+schemaTag(projectArchiveGraph({...reference.graph,'@graph':[...reference.graph['@graph'],...yearNodes,...entryNodes]},i))+'\n'+wikiSchema+'\n<script src="/assets/js/reference-explorer.js?v=one-source-fold-20261221" defer></script>\n'+end;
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
 const referenceJump='<nav class="reference-menu" id="reference-menu" tabindex="-1" aria-label="'+escape(menuLabel)+'"><a class="btn btn-link" href="#wikipedia-uses">'+escape(wikiPortraitTitle[i])+'</a></nav>';
 const origin=[
  ['Our photographs had appeared in many places before, but we had not kept a systematic record. That changed in 2026. ', 'One of our photographs', ' made its way into the international press. It prompted us to bring earlier and newer publications together in one archive.'],
  ['Unsere Fotos wurden schon früher an vielen Stellen veröffentlicht. Wir hatten diese Veröffentlichungen nur nicht systematisch gesammelt. Das änderte sich 2026. ', 'Eines unserer Fotos', ' ging durch die internationale Presse. Das gab den Anstoß, frühere und neue Veröffentlichungen an einem Ort zu sammeln.'],
  ['Korábban is sok helyen megjelentek a képeink, csak nem gyűjtöttük rendszeresen a megjelenéseket. Ez 2026-ban változott meg. Az ', 'egyik képünk', ' bejárta a világsajtót. Ez adta a lendületet ahhoz, hogy a korábbi és az új megjelenéseket egy helyen gyűjtsük össze.']
 ][i];
 const originCopy='<p class="reference-origin-copy">'+escape(origin[0])+'<a href="#peter-magyar-portrait-sources">'+escape(origin[1])+'</a>'+escape(origin[2])+'</p>';
 if(latestHero&&renderedHero.length!==1)throw Error('Hero pick must resolve to one canonical project: '+latestHero.anchor);
 const pick=renderedHero[0];
 const previewLabel=['Latest reference','Neueste Referenz','Legfrissebb referencia'][i];
 const previewLink=['View the reference','Zur Referenz','A referencia megnyitása'][i];
 const previewImage=pick?.asset?'<img src="'+escape(pick.asset)+'" width="'+escape(pick.width)+'" height="'+escape(pick.height)+'" alt="" decoding="async" fetchpriority="low"/>':'';
 const preview=pick?'<aside class="reference-hero-preview" aria-labelledby="latest-reference-title">'+
  '<p class="reference-hero-kicker">'+escape(previewLabel)+'</p><a class="reference-hero-preview-link" href="#'+escape(pick.id)+'">'+previewImage+
  '<h2 id="latest-reference-title">'+escape(pick.name)+'</h2><time datetime="'+escape(pick.date)+'">'+escape(localeDate(pick.date,languages[i]))+'</time><span>'+escape(previewLink)+'</span></a></aside>':'';
 // A personal year-end moment belongs in the introduction, never in the project graph.
 const yearEnd=[
  ['A personal year-end note','At the AmCham Austria Christmas Gala','We closed out 2026 at the gala as guests. In her year-end post, Vikó Speier reflects on the connections we made through AmCham in Vienna, the trust that grew through photographing events during the year, and the people sharing their experience through EmpowerUs.','Read more on LinkedIn'],
  ['Ein persönlicher Jahresausklang','Bei der Weihnachtsgala der AmCham Austria','Bei der Gala ließen wir das Jahr 2026 als Gäste ausklingen. Vikó Speier blickt in ihrem Beitrag auf die Begegnungen bei AmCham in Wien zurück, auf das Vertrauen, das bei unseren Fotoeinsätzen übers Jahr gewachsen ist, und auf den Austausch im Mentoringprogramm EmpowerUs.','Mehr auf LinkedIn'],
  ['Személyes évzáró','Az AmCham Austria karácsonyi gáláján','A gálán vendégként zártuk 2026-ot. Speier Vikó az évzáró posztjában arról ír, milyen kapcsolatokat hozott a bécsi AmCham-közösség, hogyan épült a bizalom az év közbeni fotózásokon, és mit adott neki az EmpowerUs mentorprogram.','Bővebben a LinkedInen']
 ][i];
 const yearEndImage='/assets/img/references/editorial/amcham-christmas-gala-2026.webp';
 const yearEndPost='https://www.linkedin.com/posts/vikospeier_the-amcham-austria-christmas-gala-was-a-great-ugcPost-7539208761354256385-iJFY/';
 const yearEndAlt=[
  'Three photographs of guests at the AmCham Austria Christmas Gala',
  'Drei Fotos von Gästen bei der Weihnachtsgala der AmCham Austria',
  'Három felvétel az AmCham Austria karácsonyi gálájának vendégeiről'
 ][i];
 const personalNote='<aside class="reference-hero-preview" id="reference-entry-29a64634706cb382bdde" aria-labelledby="reference-year-end-title">'+
  '<p class="reference-hero-kicker">'+escape(yearEnd[0])+'</p><h2 id="reference-year-end-title">'+escape(yearEnd[1])+'</h2>'+
  '<p>'+escape(yearEnd[2])+'</p><img src="'+escape(yearEndImage)+'" width="1290" height="1284" alt="'+escape(yearEndAlt)+'" loading="lazy" decoding="async" class="reference-year-end-photo"/>'+
  '<a class="reference-year-end-link" href="'+escape(yearEndPost)+'" target="_blank" rel="noopener noreferrer">'+escape(yearEnd[3])+'</a></aside>';
 const heroAside='<!-- REFERENCE-HERO-PREVIEW:START -->'+preview+personalNote+'<!-- REFERENCE-HERO-PREVIEW:END -->';
 const hero=src.match(/<section[^>]*event-reference-site-hero[^>]*>[\s\S]*?<\/section>/)?.[0];
 if(hero){
  const revised=hero
   .replace(/<!-- REFERENCE-HERO-PREVIEW:START -->[\s\S]*?<!-- REFERENCE-HERO-PREVIEW:END -->/g,'')
   .replace(/<div class="reference-hero-copy">([\s\S]*?)<\/div>(?=<\/div>\s*<\/section>)/,'$1')
   .replace(/<p class="reference-topic-copy">[\s\S]*?<\/p>/g,'')
   .replace(/<p class="reference-origin-copy">[\s\S]*?<\/p>/g,'')
   .replace(/(<p class="lead">[\s\S]*?<\/p>)/,(_,lead)=>lead+originCopy)
   .replace(/<nav class="reference-menu"[^>]*>[\s\S]*?<\/nav>/g,'')
   .replace(/<a\b[^>]*href="(?:\/(?:event-photography|de-at\/eventfotografie|hu\/rendezvenyfotozas)\/|#(?:public-reference-catalog|wikipedia-uses))"[^>]*>[^<]*<\/a>/g,'')
   .replace(/<\/div>\s*<\/section>$/,topicCopy+referenceJump+'</div></section>')
   .replace(/(<div class="wrap">)([\s\S]*)(<\/div>\s*<\/section>)$/,'$1<div class="reference-hero-copy">$2</div>'+heroAside+'$3');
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
 const startSupplement='<!-- BEGIN supplementary reference sources -->', endSupplement='<!-- END supplementary reference sources -->';
 const aSupplement=src.indexOf(startSupplement), bSupplement=src.indexOf(endSupplement);
 if(aSupplement>=0||bSupplement>=0){
  if(aSupplement<0||bSupplement<aSupplement)throw Error('Incomplete archived source collection: '+file);
  src=src.slice(0,aSupplement)+src.slice(bSupplement+endSupplement.length).replace(/^\s*<\/details>\s*/,'\n');
 }
 if(!src.includes(eventStart)||!src.includes(eventEnd))throw Error('Missing publication timeline: '+file);
 src=src.replace(eventEnd,eventEnd+'\n'+html);
 if((html.match(/class="public-reference-row"/g)||[]).length!==timelineItems.length-projectPrimaryCount||
   (html.match(/data-reference-date=/g)||[]).length!==dated.length-projectPrimaryCount||
   (undated.length&&html.slice(html.indexOf('id="public-reference-undated"')).includes('data-reference-date=')))throw Error(file+' reference/date parity error');
 const visibleFilmIds=[...html.matchAll(/data-archive-film="([0-9A-Za-z_-]{11})"/g)].map(m=>m[1]);
 if(visibleFilmIds.length!==[...filmYears.values()].flat().reduce((n,x)=>n+(x.groupedVideos?.length||(x.alternate?2:1)),0)||new Set(visibleFilmIds).size!==visibleFilmIds.length)throw Error(file+' historical film chronology parity error');
 if(renderedAlbums.size!==firstPartyAlbumKeys.size)throw Error('Public Flickr collection and linked reference graph disagree: '+file+' missing '+[...firstPartyAlbumKeys].filter(k=>!renderedAlbums.has(k)).join(', '));
 checkVisibleRelationships(publicRelationships,renderedRelationships,languages[i]);
 const publicIndex=reference.graph['@graph'][0];
 json.subjectOf[i]={'@type':'CollectionPage','@id':canonical+'#webpage',url:canonical+'#public-reference-catalog',
  inLanguage:languages[i],relatedLink:referenceServicePaths[i].map(route=>base+route),mainEntity:{...publicIndex,inLanguage:languages[i],
   itemListElement:publicIndex.itemListElement.map((year,k)=>({...year,item:{
    '@type':'ItemList','@id':yearNodes[k]['@id'],numberOfItems:yearNodes[k].numberOfItems,
    itemListElement:yearNodes[k].itemListElement.map(({position,item})=>({'@type':'ListItem',position,item}))
   }}))}};
 save(file,src);
}
// The consolidated partner page no longer repeats projects; preserve the
// localized ART source in the canonical reference data as well as visible links.
for(const row of json.itemListElement){
 const context=timelineGroups.get(row.item.url)?.archiveContext;
 if(context)row.item.citation=[...new Set([...(Array.isArray(row.item.citation)?row.item.citation:row.item.citation?[row.item.citation]:[]),...context.urls])];
}
save('public-reference-catalog.json',JSON.stringify(projectReferenceIllustrations(addExactPhotoAttribution(json,photoAttribution),0),null,2)+'\n');
save(archiveFactsRoute.slice(1),JSON.stringify(archiveFacts,null,2)+'\n');
save(relationshipRoute.slice(1),JSON.stringify(publicRelationships.document,null,2)+'\n');
