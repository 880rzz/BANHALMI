import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
export const videoPlaylist='https://www.youtube.com/playlist?list=PLwsdxt-KFeDgsRO_a_fSUTJ3RZvivWRgr';
const approvedKinds=new Set(['interview','report','archive-video','podcast','community','photography','authored-article','membership','participation','photo-reuse']);
const visualKinds=new Set(['video-thumbnail','programme-cover','flickr-cover','owned-project','archival-portrait','publication-photo','public-screenshot','archival-studio','publication-graphic']);
const art=/^\/(?:exhibitions|books)\/[a-z0-9-]+\.html(?:#[a-z0-9-]+)?$/;
const triple=v=>Array.isArray(v)&&v.length===3&&v.every(x=>typeof x==='string'&&x.trim().length>0);
const url=x=>{try {const u=new URL(x); return u.protocol==='https:'&&!u.username&&!u.password&&u.href===x;}catch{return false;}};
const keys=new Set();
export const projects=new Map(read('data/reference-media-projects.json').map(p=>{
 if(!/^[a-z0-9-]+$/.test(p.id)||keys.has(p.id)||!triple(p.name)||!p.art.every(x=>art.test(x)))throw Error('Invalid public media project: '+p.id);
 keys.add(p.id);return [p.id,p];
}));
export const mediumLabels={
 'participation':['Selected artist','Ausgewählter Künstler','Beválogatott művész'],
 'authored-article':['Article by the photographer','Beitrag der Fotografin','A fotós saját cikke'],
 'membership':['Personal professional membership','Persönliche berufliche Mitgliedschaft','Személyes szakmai tagság'],
 'interview':['Interview','Interview','Interjú'],
 'report':['Editorial report','Redaktioneller Bericht','Szerkesztőségi riport'],
 'archive-video':['Video in the BANHALMI archive','Video im BANHALMI-Archiv','Videó a BANHALMI archívumában'],
 'podcast':['Podcast','Podcast','Podcast'],
 'community':['Team exhibition','Gemeinschaftsausstellung','Csapatkiállítás'],
 'photo-reuse':['Documented public photo use','Belegte öffentliche Fotonutzung','Igazolt nyilvános képfelhasználás'],
 'photography':['Partner-published photo work','Von Partnern veröffentlichte Fotoarbeit','Partner által közölt fotós munka']
};
export const visualLabels={
 'archival-studio':['Studio archive image, not an event photograph','Studioarchiv, kein Veranstaltungsfoto','Stúdióarchívumi kép, nem eseményfotó'],
 'video-thumbnail':['Original video thumbnail','Titelbild des Originalvideos','Az eredeti videó előképe'],
 'programme-cover':['Official programme image','Offizielles Programmbild','A hivatalos program képe'],
 'flickr-cover':['Official Flickr album cover','Offizielles Flickr-Albumtitelbild','Hivatalos Flickr-albumborító'],
 'owned-project':['Image from the project archive, not from the article','Bild aus dem Projektarchiv, nicht aus dem Artikel','Kép a projekt archívumából, nem a cikkből'],
 'archival-portrait':['Archival portrait, not the article photograph','Archivporträt, nicht das Artikelfoto','Archív portré, nem a cikk fényképe'],
 'publication-graphic':['Original published graphic · photo credit','Veröffentlichte Originalgrafik · Fotocredit','Az eredeti közzétett grafika · fotókredit'],
 'publication-photo':['Photo in the original publication','Foto des Originalbeitrags','Az eredeti poszt fényképe'],
 'public-screenshot':['Screenshot of the public publication','Screenshot der öffentlichen Veröffentlichung','Képernyőkép a nyilvános megjelenésről']
};
export const mediaRows=read('data/reference-media.json');
const exactVideoImage=(m,id)=>m.source==='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'||
 m.frameSelection==='owner-channel-exact-frame'&&/^[a-f0-9]{64}$/.test(m.frameSourceSha256)&&
 ['hq1.jpg','hq2.jpg','hq3.jpg'].some(n=>m.source==='https://i.ytimg.com/vi/'+id+'/'+n);
const seen=new Set(), playlistIds=new Set();
for(const e of mediaRows){
 const m=e.image;
 const key=e.videoId?'youtube:'+e.videoId:e.url;
 if(seen.has(key)||!url(e.url)||!projects.has(e.project)||!triple(e.title)||!triple(e.description)||!approvedKinds.has(e.kind)||
    e.relatedLabels&&(!Array.isArray(e.related)||!Array.isArray(e.relatedLabels)||e.relatedLabels.length!==e.related.length||!e.relatedLabels.every(triple))||
    typeof e.publisher!=='string'||e.publisherPerson&&!url(e.publisherPerson)||e.originalSource&&!url(e.originalSource)||e.profileIdentifier&&!/^[A-Z0-9]+$/.test(e.profileIdentifier)||
    e.relatedEvent&&(!e.originalSource||!triple(e.relatedEvent.text)||!/^\d{4}-\d{2}-\d{2}$/.test(e.relatedEvent.date)||!e.relatedEvent.name)||e.date&&!/^\d{4}(?:-\d\d(?:-\d\d)?)?$/.test(e.date)||
    e.archiveUploadDate&&(!e.videoId||e.dateKind!=='event'||!/^\d{4}-\d{2}-\d{2}$/.test(e.archiveUploadDate))||
    e.people&&(!Array.isArray(e.people)||e.people.some(p=>!triple(p.names)||!url(p.url)||p.names.some((name,i)=>!e.description[i].includes(name))))||
    !m||!visualKinds.has(m.kind)||!url(m.source)||!triple(m.alt)||!/^(?:\/assets\/img\/(?:references\/media|events\/reference-covers))\/[A-Za-z0-9_-]+\.(?:webp|jpg)$/.test(m.path)||
    !fs.existsSync(m.path.slice(1))||!Number.isInteger(m.width)||m.width<250||!Number.isInteger(m.height)||m.height<(m.kind==='public-screenshot'?70:170))
  throw Error('A public media entry is missing its source, project, date or visual provenance: '+e.url);
 if(e.videoId&&(!/^[0-9A-Za-z_-]{11}$/.test(e.videoId)||e.url!==('https://www.youtube.com/watch?v='+e.videoId)||
     !exactVideoImage(m,e.videoId)||m.kind!=='video-thumbnail'))
  throw Error('Thumbnail is not from the exact published video: '+e.url);
 if(e.playlist){if(!e.videoId||playlistIds.has(e.videoId))throw Error('Missing/duplicate playlist video: '+e.url);playlistIds.add(e.videoId);}
 seen.add(key);
}
if(playlistIds.size!==22)throw Error('Expected all 22 public videos from the official media playlist, received '+playlistIds.size);
export function artLinks(project,i){
 const prefix=['','/de-at','/hu'][i];
 return project.art.map(p=>({url:'https://www.banhalmi.art'+prefix+p,title:p.startsWith('/books/')?['Book on BANHALMI ART','Buch bei BANHALMI ART','A könyv a BANHALMI ART-on'][i]:['Project on BANHALMI ART','Projekt bei BANHALMI ART','A projekt a BANHALMI ART-on'][i]}));
}
