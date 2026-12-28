import fs from 'node:fs';
import {renderReferenceCard,referenceSourceLabel,referencePublicationLine,referencePersonAnchor} from './reference-card-content.mjs';
const expected=new Map([['hipstudio',14],['werk',14],['rise',9],['snow',9],['roxy',16],['monster',19],['coke',49]]);
export const archiveFilms=JSON.parse(fs.readFileSync('data/reference-historical-films.json','utf8'));
const id=/^[0-9A-Za-z_-]{11}$/;
const validDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value);
const knownProduction=new Set(['studio-record','credited-video','current-archive','studio-upload','mixed-source']);
// The provider's selected same-video source frame cannot change the film identity.
const exactVideoImage=(m,id)=>m.source==='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'||
 m.frameSelection==='owner-channel-exact-frame'&&/^[a-f0-9]{64}$/.test(m.frameSourceSha256)&&
 ['hq1.jpg','hq2.jpg','hq3.jpg'].some(n=>m.source==='https://i.ytimg.com/vi/'+id+'/'+n);
const frameLabel=(m,i,otherwise)=>m.frameSelection?['Original frame from the video','Originalbild aus dem Video','Az eredeti film képkockája'][i]:otherwise;
const seen=new Set();
for(const collection of archiveFilms){
 if(seen.has(collection.id)||collection.videos.length!==expected.get(collection.id)||
    !/^https:\/\/www\.youtube\.com\/playlist\?list=PL[0-9A-Za-z_-]{32}$/.test(collection.url))
  throw Error('A verified public playlist is missing or incomplete: '+collection.id);
 seen.add(collection.id);
 const videos=new Set();
 for(const v of collection.videos){
  if(videos.has(v.id)||!id.test(v.id)||!v.title||!v.uploader||!knownProduction.has(v.production)||
     !Array.isArray(v.brands)||(!v.brands.length&&v.brandRole!=='not-identified')||
     !exactVideoImage(v.thumb,v.id)||
     v.thumb.path!=='/assets/img/references/film-archive/yt-'+v.id+'.webp'||
     !fs.existsSync(v.thumb.path.slice(1))||v.thumb.width<400||v.thumb.height<260||
     v.art&&!/^[a-z0-9-]+$/.test(v.art)||
     v.artistPublication&&(!/^https:\/\/www\.youtube\.com\/watch\?v=[0-9A-Za-z_-]{11}$/.test(v.artistPublication.url)||
       v.artistPublication.url.endsWith('='+v.id)||!validDate(v.artistPublication.date)||!v.eventDate||v.artistPublication.date<=v.eventDate)||
     v.supportingPublication&&(v.id!=='KeLVKz1jmgg'||v.supportingPublication.url!=='https://mkik.hu/download/160/ue7-ws-2019-szeptember#page=2'||v.supportingPublication.date!=='2019-09'||!Array.isArray(v.supportingPublication.labels)||v.supportingPublication.labels.length!==3||!v.supportingPublication.labels.every(x=>typeof x==='string'&&x.trim()))||
     v.archivalSources&&(!Array.isArray(v.archivalSources)||v.archivalSources.some(x=>!/^https:\/\/www\.youtube\.com\/watch\?v=[0-9A-Za-z_-]{11}$/.test(x.url)||x.url.endsWith('='+v.id)||!validDate(x.date)||!Array.isArray(x.labels)||x.labels.length!==3||!x.labels.every(t=>typeof t==='string'&&t.trim()))||new Set(v.archivalSources.map(x=>x.url)).size!==v.archivalSources.length)||
     v.scopeNote&&(!Array.isArray(v.scopeNote)||v.scopeNote.length!==3||!v.scopeNote.every(x=>typeof x==='string'&&x.trim()))||
     v.historicalContext&&(!v.eventDate||v.historicalContext.venue!==undefined&&(typeof v.historicalContext.venue!=='string'||!v.historicalContext.venue.trim())||!['city','labels','story',...(v.historicalContext.projectTitles?['projectTitles']:[])].every(key=>Array.isArray(v.historicalContext[key])&&v.historicalContext[key].length===3&&v.historicalContext[key].every(x=>typeof x==='string'&&x.trim()))||!Array.isArray(v.historicalContext.people)||v.historicalContext.people.some(person=>!person.name||!/^https:\/\//.test(person.url)||v.historicalContext.story.some(story=>story.split('{'+person.name+'}').length!==2)))||
     v.eventDateEnd&&(!v.eventDate||!validDate(v.eventDateEnd)||v.eventDateEnd<v.eventDate)||
     v.eventDateLabels&&(!Array.isArray(v.eventDateLabels)||v.eventDateLabels.length!==3||!v.eventDateLabels.every(x=>typeof x==='string'&&x.trim()))||
     v.eventDate&&(!validDate(v.eventDate)||!/^https:\/\//.test(v.eventDateSource)||v.uploadDate&&v.eventDate>v.uploadDate))
   throw Error('A historical film is missing a source, role or verified image: '+v.id);
  videos.add(v.id);
 }
}
if(seen.size!==expected.size)throw Error('Missing archived playlist');
const labels=[
 {heading:'Film and behind-the-scenes archives', intro:'The Budapest HIPStudio-era projects are separated from later BANHALMI Photography and ART films. An original publisher, a featured brand and a production credit are not the same thing.', brand:'Brand or project named in the source', unknown:'No external brand identified in the source', uploader:'Original YouTube publisher', period:'Archive period', uploaded:'Uploaded', dated:'Date in the title', playlist:'Open the complete playlist', thumbnail:'Original YouTube thumbnail', art:'View on BANHALMI ART', book:'Photobook on BANHALMI ART', role:'Production context', other:'Other published credit'},
 {heading:'Film- und Making-of-Archiv', intro:'Die Budapester HIPStudio-Projekte aus jener Zeit bleiben getrennt von späteren Filmen von BANHALMI Photography und ART. Kanal, im Film genannte Marke und Produktionscredit sind unterschiedliche Angaben.', brand:'Im Original genanntes Projekt oder Marke', unknown:'Keine externe Marke in der Quelle genannt', uploader:'Originaler YouTube-Kanal', period:'Archivzeitraum', uploaded:'Hochgeladen', dated:'Datum im Titel', playlist:'Vollständige Playlist öffnen', thumbnail:'Originales YouTube-Titelbild', art:'Auf BANHALMI ART ansehen', book:'Fotobuch bei BANHALMI ART', role:'Produktionskontext', other:'Weiterer veröffentlichter Credit'},
 {heading:'Filmek és werkfilmek archívuma', intro:'A budapesti HIPStudio-időszak anyagai külön szerepelnek a későbbi BANHALMI Photography- és ART-filmektől. A feltöltő, a filmben szereplő márka és a készítői kredit külön adat.', brand:'A forrásban szereplő márka vagy projekt', unknown:'A forrás nem nevez meg külső márkát', uploader:'Eredeti YouTube-feltöltő', period:'Archív időszak', uploaded:'Feltöltve', dated:'A címben szereplő dátum', playlist:'A teljes lejátszási lista', thumbnail:'Eredeti YouTube-előkép', art:'Megnézem a BANHALMI ART-on', book:'A fotókönyv a BANHALMI ART-on', role:'Készítői háttér', other:'További eredeti kredit'}
];
const descriptions={
 'hipstudio':[
  'Selected archive films documenting Budapest HIPStudio-era projects, including photography by Norbert Bánhalmi and his team. The project or brand named in a title is not proof of a contract or individual video-production credit.',
  'Ausgewählte Archivfilme dokumentieren Projekte der Budapester HIPStudio-Zeit, darunter die Fotografie von Norbert Bánhalmi und seinem Team. Genannte Projekte und Marken belegen allein weder ein Auftragsverhältnis noch einen individuellen Filmproduktionscredit.',
  'Válogatott archív filmek a budapesti HIPStudio-időszak projektjeiről, köztük Bánhalmi Norbert és csapata fotós munkáiról. A filmekben megnevezett márka vagy projekt önmagában nem bizonyít megbízást vagy egyéni filmgyártási kreditet.'
 ],
 'werk':[
  'The BANHALMI Photography archive collects exhibition films and behind-the-scenes photography. Later artist projects and retrospective uploads are not labelled as HIPStudio productions without a specific credit.',
  'Das BANHALMI-Photography-Archiv zeigt Ausstellungsfilme und Einblicke hinter die Kulissen. Spätere Kunstprojekte und Archiv-Uploads gelten ohne konkreten Credit nicht als HIPStudio-Produktionen.',
  'A BANHALMI Photography archívuma kiállítási filmeket és fotós werkanyagokat gyűjt. A későbbi művészeti filmeket és archív feltöltéseket külön kredit nélkül nem nevezzük HIPStudio-produkciónak.'
 ],
 'rise':[
  'RISE FM’s radio and event archive includes the presenters’ cover shoot and NiteRise events. Norbert Bánhalmi and his team worked with Budapest-based HIPStudio on the project photography.',
  'Das Radio- und Veranstaltungsarchiv von RISE FM umfasst ein Cover-Shooting und NiteRise-Abende. Norbert Bánhalmi und sein Team arbeiteten für die Projektfotografie mit dem Budapester HIPStudio.',
  'A RISE FM archívumában a műsorvezetők címlapfotózása és a NiteRise-események szerepelnek. A projektek fotós anyagain Bánhalmi Norbert és csapata a budapesti HIPStudióval dolgozott.'
 ],
 'snow':[
  'The 2011 Snowattack archive brings together Fundango, Red Bull and event footage. Norbert Bánhalmi and his Budapest HIPStudio team worked on the visual coverage; separately uploaded material remains credited to its original channels.',
  'Das Snowattack-Archiv 2011 verbindet Fundango, Red Bull und Veranstaltungsaufnahmen. Norbert Bánhalmi und sein Budapester HIPStudio-Team arbeiteten an der visuellen Begleitung; Beiträge anderer Kanäle bleiben getrennt gekennzeichnet.',
  'A 2011-es Snowattack gyűjteményben a Fundango és a Red Bull is megjelenik. Bánhalmi Norbert és budapesti HIPStudio-csapata a vizuális dokumentációban dolgozott; más csatornák feltöltéseit külön jelöljük.'
 ],
 'roxy':[
  'A selection from the 96.4 Roxy Radio era, including the Aréna Plaza studio opening and crew photography. Norbert Bánhalmi and his team worked with Budapest HIPStudio on this coverage.',
  'Material aus der Zeit von 96.4 Roxy Rádió, darunter die Studioeröffnung in der Aréna Plaza und das Team-Shooting. Norbert Bánhalmi und sein Team arbeiteten mit dem Budapester HIPStudio an dieser Dokumentation.',
  'Válogatás a 96.4 Roxy Rádió időszakából, az Aréna Plaza-i látványstúdió indulásával és stábfotózással. A dokumentáción Bánhalmi Norbert és csapata a budapesti HIPStudióval dolgozott.'
 ],
 'monster':[
  'HIPStudio was the Budapest festival’s media partner in 2011. Norbert Bánhalmi and his team contributed as part of that collaboration. FridgeTVofficial is the publisher of the playlist films; an individual production role is named only where the source credits it.',
  'HIPStudio war 2011 Medienpartner des Festivals in Budapest. Norbert Bánhalmi und sein Team wirkten in dieser Zusammenarbeit mit. Herausgeber der Filme ist FridgeTVofficial; Einzelcredits werden nur ausgewiesen, wenn sie im Original belegt sind.',
  'A HIPStudio a 2011-es budapesti fesztivál médiapartnere volt. Bánhalmi Norbert és csapata ebben az együttműködésben dolgozott. A filmek feltöltője a FridgeTVofficial; külön készítői kreditet ott jelölünk, ahol a forrás ezt igazolja.'
 ],
 'coke':[
  'The Siófok archive documents the historical Coke Club collaboration: Norbert Bánhalmi and his Budapest HIPStudio team contributed to the photography and event media. Keep each original publisher and any separate production credits.',
  'Das Siófok-Archiv dokumentiert die damalige Coke-Club-Zusammenarbeit: Norbert Bánhalmi und sein Budapester HIPStudio-Team wirkten bei Fotografie und Veranstaltungsmedien mit. Originalkanäle und weitere Credits bleiben sichtbar.',
  'A siófoki archívum a korabeli Coke Club-együttműködést dokumentálja: Bánhalmi Norbert és budapesti HIPStudio-csapata a fotós és rendezvénymédiás munkában vett részt. A feltöltőket és a külön készítői krediteket megőrizzük.'
 ]
};
const productionLabels={
 'studio-record':['Budapest HIPStudio era · Norbert Bánhalmi and team','Budapester HIPStudio-Zeit · Norbert Bánhalmi und Team','Budapesti HIPStudio-időszak · Bánhalmi Norbert és csapata'],
 'credited-video':['HIPStudio credited in the original','HIPStudio im Original genannt','HIPStudio, az eredeti videó kreditje szerint'],
 'studio-upload':['Studio archive upload in the historical collection','Archiv-Upload des Studios in der historischen Sammlung','A stúdió archív feltöltése a korabeli gyűjteményben'],
 'current-archive':['BANHALMI Photography archive, no blanket HIPStudio credit','BANHALMI-Photography-Archiv, kein pauschaler HIPStudio-Credit','BANHALMI Photography-archívum, nem automatikus HIPStudio-kredit'],
 'mixed-source':['Archive selection from another uploader; individual authorship not claimed','Archivauswahl eines anderen Kanals; keine individuelle Urheberschaft beansprucht','Más csatorna archív felvétele; nem állítunk egyéni szerzőséget']
};
const sourceFilmURL=id=>'https://www.youtube.com/watch?v='+id;
export function historicalFilmGroups(excludedIds){
 const years=new Map(), seen=new Set(excludedIds);
 const representative=new Set();
 const alternateGymnastics=archiveFilms.flatMap(c=>c.videos).find(v=>v.id==='V8ukNSqlFQU');
 if(!alternateGymnastics?.eventDate)throw Error('Missing rhythmic gymnastics photo-film source');

 for(const collection of archiveFilms){
  if(collection.id==='snow'){
   const available=collection.videos.filter(v=>!seen.has(v.id));
   if(available.length!==9||!collection.projectEvidence)throw Error('Missing complete Snowattack playlist evidence');
   const video=available.find(v=>v.id==='gfE5Nrh5dGg');
   for(const v of available)seen.add(v.id);
   if(!years.has('2011'))years.set('2011',[]);
   years.get('2011').push({collection,video,date:collection.projectEvidence.startDate,carriesPlaylist:true,groupedVideos:available});
   continue;
  }
  for(const video of collection.videos){
   if(seen.has(video.id)||video.id===alternateGymnastics.id)continue;
   seen.add(video.id);
   // An exact one-year project may supply grouping, but does not date a video upload.
   const date=validDate(video.eventDate)?video.eventDate:validDate(video.listedDate)?video.listedDate:validDate(video.uploadDate)?video.uploadDate:null;
   const year=date?.slice(0,4)||(/^\d{4}$/.test(collection.period||'')?collection.period:'undated');
   if(!years.has(year))years.set(year,[]);
   const carriesPlaylist=!representative.has(collection.id);
   representative.add(collection.id);
   years.get(year).push({collection,video,date,carriesPlaylist,...(video.id==='KsIfME9_Euw'?{alternate:alternateGymnastics}:{})});
  }
 }
 for(const records of years.values())records.sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 return years;
}
const names=[['Archival films','Archivfilme','Archív filmek'],['Project period','Projektzeitraum','A projekt időszaka']];
export function renderHistoricalFilm({collection,video:v,date:timelineDate,carriesPlaylist,alternate,groupedVideos},i,e,subordinate=false,onNarrative){
 if(collection.id==='snow'&&groupedVideos){
  const ev=collection.projectEvidence;
  const link=(u,t)=>'<a href="'+e(u)+'" target="_blank" rel="noopener noreferrer">'+e(t)+'</a>';
  const afro=referencePersonAnchor('Afrojack',ev.performers[0].profile);
  const krafty=referencePersonAnchor('Krafty Kuts',ev.performers[2].profile);
  const title='Fundango Snowattack 2011';
  const date=['29 January – 5 February 2011','29. Jänner – 5. Februar 2011','2011. január 29. – február 5.'][i];
  const story=[
   'At the week-long ski, snowboard and music festival in the French Alps, Norbert Bánhalmi and his Budapest HIPStudio team worked as the official event photographers in collaboration with <strong>Red Bull</strong> and <strong>MEEX</strong>. International performers included '+afro+', the Dutch DJ and producer, <strong>Pendulum (DJ set)</strong>, the Australian drum and bass act, and '+krafty+', the British breakbeat DJ and producer.',
   'Beim einwöchigen Ski-, Snowboard- und Musikfestival in den französischen Alpen dokumentierten Norbert Bánhalmi und sein Budapester HIPStudio-Team die Veranstaltung als offizielle Fotografen in Zusammenarbeit mit <strong>Red Bull</strong> und <strong>MEEX</strong>. Zu den internationalen Acts zählten '+afro+', niederländischer DJ und Produzent, <strong>Pendulum (DJ-Set)</strong>, der australische Drum-and-Bass-Act, und '+krafty+', britischer Breakbeat-DJ und Produzent.',
   'A francia Alpokban rendezett egyhetes sí-, snowboard- és zenei fesztiválon Bánhalmi Norbert és budapesti HIPStudio-csapata hivatalos rendezvényfotósként dolgozott a <strong>Red Bull</strong> és a <strong>MEEX</strong> együttműködésével. A nemzetközi fellépők között volt '+afro+' holland DJ és producer, az ausztrál drum and bass formáció, a <strong>Pendulum (DJ-set)</strong>, valamint '+krafty+' brit breakbeat DJ és producer.'
  ][i];
  const sourceLabel=frameLabel(v.thumb,i,['Original YouTube thumbnail','Originales YouTube-Titelbild','Eredeti YouTube-előkép'][i]);
  const media='<figure><img src="'+e(v.thumb.path)+'" width="'+v.thumb.width+'" height="'+v.thumb.height+'" alt="'+e(sourceLabel+': '+v.title)+'" loading="lazy" decoding="async"><figcaption>'+link(v.thumb.source,sourceLabel)+'</figcaption></figure>';
  const meta='<p class="event-reference-meta"><time datetime="'+ev.startDate+'">'+e(date)+'</time> · Puy Saint Vincent · '+['France','Frankreich','Franciaország'][i]+'</p><p><strong>'+['Photography','Fotografie','Fotó'][i]+':</strong> '+['Norbert Bánhalmi and the HIPStudio team','Norbert Bánhalmi und das HIPStudio-Team','Bánhalmi Norbert és a HIPStudio csapata'][i]+'</p>';
  const ids=groupedVideos.filter(x=>x.id!==v.id);
  const aliases=ids.map(x=>'<span data-reference-legacy id="reference-film-'+e(x.id)+'" data-archive-film="'+e(x.id)+'" tabindex="-1"></span>').join('');
  const card=renderReferenceCard({variant:'film',attributes:'id="reference-film-'+e(v.id)+'"',media,title:e(title),meta,summary:'<p class="event-reference-story">'+story+'</p>',
   publication:referencePublicationLine('Brand Art X HIPStudio / CityTakeover / DjSunnyJunkie',collection.url,i),label:referenceSourceLabel[i],
   primary:[link(collection.url,['YouTube · complete Snowattack playlist','YouTube · vollständige Snowattack-Playlist','YouTube · teljes Snowattack-lejátszási lista'][i]),link(ev.programme,['Pulzar · 2011 festival programme','Pulzar · Festivalprogramm 2011','Pulzar · 2011-es fesztiválprogram'][i]),link(ev.lineup,['Partyflock · festival archive','Partyflock · Festivalarchiv','Partyflock · fesztiválarchívum'][i]),link('https://www.pulzar.hu/partyfotok/2011/02/02/snowattack-2011-4-nap',['Pulzar · MEEX organizer and event coverage','Pulzar · MEEX-Veranstalter und Veranstaltungsbericht','Pulzar · MEEX szervező és rendezvénytudósítás'][i]),link('https://www.pzmedia.hu/references/video/creative-commercials/snowattack-2011-gerilla-ad.html',['PZMedia · separate Red Bull campaign credit','PZMedia · separater Red-Bull-Kampagnencredit','PZMedia · külön Red Bull-kampány kredit'][i]),link(ev.performers[1].profile,['Pendulum · official DJ biography','Pendulum · offizielle DJ-Biografie','Pendulum · hivatalos DJ-bemutatkozás'][i]),...groupedVideos.map(x=>link(sourceFilmURL(x.id),'YouTube · '+x.uploader+' · '+x.title))],
   aliases});
  return '<li class="historical-film-card" data-archive-film="'+e(v.id)+'" data-timeline-date="'+ev.startDate+'">'+card+'</li>';
 }
 const l=labels[i],prefix=['','/de-at','/hu'][i];
 const link=(u,t)=>'<a href="'+e(u)+'" target="_blank" rel="noopener noreferrer">'+e(t)+'</a>';
   const brand=v.brands.length?v.brands.join(' · '):l.unknown;
   const heading=v.historicalContext?.projectTitles?.[i]||(alternate?['Rhythmic Gymnastics European Championships · Budapest','Europameisterschaften der Rhythmischen Sportgymnastik · Budapest','Ritmikus gimnasztika Európa-bajnokság · Budapest'][i]:v.title);
   const sourceWithDate=(source,label)=>link(sourceFilmURL(source.id),label)+' <span class="reference-source-date"><time datetime="'+e(source.uploadDate)+'">'+e(source.uploadDate)+'</time></span>';

   const isRhythmicChampionship=['KsIfME9_Euw','V8ukNSqlFQU'].includes(v.id);
   const eventLabel=(v.eventDateLabels||(isRhythmicChampionship?['Championship opening day','Erster Wettkampftag','Az Európa-bajnokság első napja']:v.artistPublication?['Event date · PRAE.HU','Veranstaltungsdatum · PRAE.HU','Az esemény dátuma · PRAE.HU']:['Exhibition opening','Ausstellungseröffnung','Kiállításmegnyitó']))[i];
   const historical=v.historicalContext;
   const formatEventDate=day=>e(new Intl.DateTimeFormat(['en','de-AT','hu-HU'][i],{dateStyle:'long',timeZone:'UTC'}).format(new Date(day+'T00:00:00Z')));
   const eventDate=v.eventDate?(historical?'':link(v.eventDateSource,eventLabel)+' ')+'<time datetime="'+e(v.eventDate)+'">'+formatEventDate(v.eventDate)+'</time>'+(v.eventDateEnd?' – <time datetime="'+e(v.eventDateEnd)+'">'+formatEventDate(v.eventDateEnd)+'</time>':'')+(historical?' · '+[historical.venue,historical.city[i]].filter(Boolean).map(e).join(' · '):''):'';
   const dateLabel=v.artistPublication?'':v.listedDate?l.dated:v.uploadDate?l.uploaded:historical?'':collection.period?names[1][i]:'';
   const dateValue=v.listedDate||v.uploadDate||collection.period;
   const date=dateLabel?e(dateLabel)+': '+(validDate(dateValue)?'<time datetime="'+e(dateValue)+'">'+e(dateValue)+'</time>':e(dateValue)):'';
   const p=v.art?link('https://www.banhalmi.art'+prefix+'/exhibitions/'+v.art+'.html',l.art)+(v.art==='ebredes'?' · '+link('https://www.banhalmi.art'+prefix+'/books/book-ebredes.html',l.book):''):'';
   const media='<figure><img src="'+e(v.thumb.path)+'" width="'+v.thumb.width+'" height="'+v.thumb.height+'" alt="'+e(frameLabel(v.thumb,i,l.thumbnail)+': '+v.title)+'" loading="lazy" decoding="async"><figcaption>'+link(v.thumb.source,frameLabel(v.thumb,i,l.thumbnail))+'</figcaption></figure>';
   const meta='<p class="event-reference-meta">'+e(names[0][i])+(eventDate?' · '+eventDate:'')+(date&&!alternate?' · '+date:'')+'</p>'+
    (subordinate?'<p><strong>'+e(l.uploader)+':</strong> '+e(v.uploader)+'</p>':'')+
    (v.brands.length?'<p><strong>'+e(l.brand)+':</strong> '+e(brand)+'</p>':'');
   const artistLink=v.artistPublication?referencePersonAnchor('Paul van Dyk','https://www.grammy.com/news/paul-van-dyks-new-era-of-remixing/'):'';
   const eventStory=v.artistPublication?[
    artistLink+', a German trance DJ and Grammy-nominated producer, performed at Coke Club in Siófok. The version on his official channel shows the HIPStudio logo.',
    artistLink+', deutscher Trance-DJ und Grammy-nominierter Produzent, trat im Coke Club in Siófok auf. Die Fassung auf seinem offiziellen Kanal zeigt das HIPStudio-Logo.',
    'A siófoki Coke Clubban '+artistLink+' német trance DJ és Grammy-jelölt producer lépett fel. A hivatalos csatornáján közzétett változatban látható a HIPStudio logója.'
   ][i]:'';
   let contextualStory=historical?e(historical.story[i]):'';
   for(const person of historical?.people||[])contextualStory=contextualStory.replace(e('{'+person.name+'}'),referencePersonAnchor(person.name,person.url));
   const summary='<p class="event-reference-story">'+e(v.scopeNote?.[i]||productionLabels[v.production][i])+'</p>'+
    (eventStory?'<p class="event-reference-story">'+eventStory+'</p>':'')+(contextualStory?'<p class="event-reference-story">'+contextualStory+'</p>':'');
   const playlistContext=carriesPlaylist?'<p>'+e(descriptions[collection.id][i])+'</p>':'';
   const details=v.otherCredit?'<details class="reference-publication-links project-story"><summary>'+e(['Project details','Projektdetails','A projekt részletei'][i])+'</summary><p>'+e(l.other+': '+v.otherCredit)+'</p></details>':'';
   const card=renderReferenceCard({variant:'film',attributes:subordinate?'':'id="reference-film-'+e(v.id)+'"',media,title:e(heading),meta,summary,details,publication:referencePublicationLine(v.uploader,sourceFilmURL(v.id),i),subordinate,onNarrative,label:referenceSourceLabel[i],
    primary:[alternate?sourceWithDate(v,['YouTube · HIPStudio event film','YouTube · HIPStudio-Veranstaltungsfilm','YouTube · HIPStudio rendezvényfilm'][i]):link(sourceFilmURL(v.id),['Original video','Originalvideo','Eredeti videó'][i]),alternate?sourceWithDate(alternate,['YouTube · BANHALMI Photography photo archive','YouTube · BANHALMI Photography Fotoarchiv','YouTube · BANHALMI Photography fotóarchívum'][i]):'',
v.artistPublication?link(v.artistPublication.url,['YouTube · Paul van Dyk’s official channel','YouTube · Offizieller Kanal von Paul van Dyk','YouTube · Paul van Dyk hivatalos csatornája'][i])+
      ' <span class="reference-source-date"><time datetime="'+e(v.artistPublication.date)+'">'+e(v.artistPublication.date)+'</time></span>':'',
 v.supportingPublication?link(v.supportingPublication.url,v.supportingPublication.labels[i])+' <span class="reference-source-date"><time datetime="'+e(v.supportingPublication.date)+'">'+e(v.supportingPublication.date)+'</time></span>':'',
 carriesPlaylist?link(collection.url,collection.title):'',historical?link(v.eventDateSource,historical.labels[i]):'',...(v.archivalSources||[]).map(x=>link(x.url,x.labels[i])+' <span class="reference-source-date"><time datetime="'+e(x.date)+'">'+e(x.date)+'</time></span>'),p],
    sources:playlistContext,
    aliases:(alternate?'<span data-reference-legacy id="reference-film-'+e(alternate.id)+'" data-archive-film="'+e(alternate.id)+'" tabindex="-1"></span>':'')+(carriesPlaylist&&collection.id==='hipstudio'?'<span data-reference-legacy id="historical-film-archive" tabindex="-1"></span><span data-reference-legacy id="historical-film-heading" tabindex="-1"></span>':'')});
   return '<li class="historical-film-card" data-archive-film="'+e(v.id)+'"'+(validDate(timelineDate)?' data-timeline-date="'+e(timelineDate)+'"':'')+'>'+card+'</li>';
}
