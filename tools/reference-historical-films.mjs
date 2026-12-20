import fs from 'node:fs';
const expected=new Map([['hipstudio',14],['werk',14],['rise',9],['snow',9],['roxy',16],['monster',19],['coke',49]]);
export const archiveFilms=JSON.parse(fs.readFileSync('data/reference-historical-films.json','utf8'));
const id=/^[0-9A-Za-z_-]{11}$/;
const knownProduction=new Set(['studio-record','credited-video','current-archive','studio-upload','mixed-source']);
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
     v.thumb.source!=='https://i.ytimg.com/vi/'+v.id+'/hqdefault.jpg'||
     v.thumb.path!=='/assets/img/references/film-archive/yt-'+v.id+'.webp'||
     !fs.existsSync(v.thumb.path.slice(1))||v.thumb.width<400||v.thumb.height<260||
     v.art&&!/^[a-z0-9-]+$/.test(v.art))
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
  'Selected project films made during the Budapest HIPStudio era by Norbert Bánhalmi and his team. The project or brand is named per title; that is not by itself a contracting record.',
  'Ausgewählte Projektfilme aus der Budapester HIPStudio-Zeit, entstanden mit Norbert Bánhalmi und seinem Team. Genannte Projekte und Marken belegen allein kein Auftragsverhältnis.',
  'Válogatott referenciafilmek a budapesti HIPStudio-időszakból, Bánhalmi Norbert és csapata munkái. A forrásban szereplő márkát vagy projektet filmenként jelöljük; ez önmagában nem megbízási igazolás.'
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
export function renderHistoricalFilms(i,e){
 const l=labels[i],prefix=['','/de-at','/hu'][i];
 const link=(u,t)=>'<a href="'+e(u)+'" target="_blank" rel="noopener noreferrer">'+e(t)+'</a>';
 const rows=(v)=>{
  const o='https://www.youtube.com/watch?v='+v.id;
  const brand=v.brands.length?v.brands.join(' · '):l.unknown;
  const date=v.listedDate?l.dated+': '+v.listedDate:v.uploadDate?l.uploaded+': '+v.uploadDate:'';
  const p=v.art?link('https://www.banhalmi.art'+prefix+'/exhibitions/'+v.art+'.html',l.art)+(v.art==='ebredes'?' · '+link('https://www.banhalmi.art'+prefix+'/books/book-ebredes.html',l.book):''):'';
  return '<li class="historical-film-card"><figure><img src="'+e(v.thumb.path)+'" width="'+v.thumb.width+'" height="'+v.thumb.height+'" alt="'+e(l.thumbnail+': '+v.title)+'" loading="lazy" decoding="async"><figcaption>'+link(v.thumb.source,l.thumbnail)+'</figcaption></figure><div><h3>'+link(o,v.title)+'</h3><p><strong>'+e(l.brand)+':</strong> '+e(brand)+'</p><p>'+e(l.uploader+': '+v.uploader+(date?' · '+date:''))+'</p><p>'+e(productionLabels[v.production][i])+'</p>'+(v.otherCredit?'<p>'+e(l.other+': '+v.otherCredit)+'</p>':'')+(p?'<p>'+p+'</p>':'')+'</div></li>';
 };
 const playlist=(c,videos,suffix='',open=false)=>'<details class="historical-film-playlist" id="historical-films-'+c.id+suffix+'"'+(open?' open':'')+'><summary>'+e(c.title+(suffix?' · 2026':c.id==='werk'?[' · Earlier uploads',' · Ältere Uploads',' · Korábbi feltöltések'][i]:''))+' <span aria-hidden="true">·</span> '+videos.length+'</summary><div class="historical-film-context"><p>'+e(suffix?['Three videos added to the 2026 BANHALMI Photography archive, including the TOUCH exhibition films. The upload year is not a production date.','Drei neue Uploads im BANHALMI-Photography-Archiv 2026, darunter die TOUCH-Ausstellungsfilme. Das Uploaddatum ist kein Produktionsdatum.','A BANHALMI Photography 2026-os feltöltései: három videó, köztük a TOUCH kiállítási filmjei. A feltöltés éve nem a készítés dátuma.'][i]:descriptions[c.id][i])+'</p><p>'+link(c.url,l.playlist)+'</p></div><ul>'+videos.map(rows).join('\n')+'</ul></details>';
 const body=archiveFilms.map(c=>c.id==='werk'?playlist(c,c.videos.filter(v=>v.uploadDate?.startsWith('2026')),'-2026',true)+playlist(c,c.videos.filter(v=>!v.uploadDate?.startsWith('2026'))):playlist(c,c.videos)).join('\n');
 return '<section class="section event-publication-section historical-films" id="historical-film-archive" aria-labelledby="historical-film-heading"><div class="wrap"><h2 id="historical-film-heading">'+e(l.heading)+'</h2><p>'+e(l.intro)+'</p>'+body+'</div></section>';
}
