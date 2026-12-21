import {renderReferenceCard,referenceSourceLabel,referencePublicationLine} from './reference-card-content.mjs';
export const locale=['en','de-AT','hu-HU'];
const city={en:'Vienna','de-AT':'Wien','hu-HU':'Bécs'};
export const meta=[
 { nav:'On this page',film:'Event film',title:'References from original posts',original:'Original post',official:'Organizer gallery',album:'Flickr album',source:'Programme and date',credit:'Photo credit',boundary:'A publication or photo credit confirms the work shown here, not an endorsement or an official appointment. VIPACH and BANHALMI Photography are separate entities.' },
 { nav:'Auf dieser Seite',film:'Eventfilm',title:'Referenzen aus Originalbeiträgen',original:'Originalbeitrag',official:'Galerie des Veranstalters',album:'Flickr-Album',source:'Programm und Datum',credit:'Fotocredit',boundary:'Ein Beitrag oder Fotocredit belegt die hier gezeigte Arbeit, keine Empfehlung oder offizielle Beauftragung. VIPACH und BANHALMI Photography sind getrennte Entitäten.' },
 { nav:'Ezen az oldalon',film:'Rendezvényfilm',title:'Referenciák az eredeti posztokból',original:'Eredeti poszt',official:'A szervező galériája',album:'Flickr-album',source:'Program és dátum',credit:'Fotós kredit',boundary:'A megjelenés vagy a fotós kredit az itt bemutatott munkát igazolja, nem jelent ajánlást vagy hivatalos kinevezést. A VIPACH és a BANHALMI Photography két külön entitás.' }
];
export const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const link=(url, label)=>'<a class="editorial-inline-link" rel="external noopener noreferrer" href="'+escape(url)+'">'+escape(label)+'</a>';
export function eventReferenceCardModels(rows,i){
 const m=meta[i],l=locale[i];
 const formatDate=date=>new Intl.DateTimeFormat(l,{...(date.length===10?{day:'numeric'}:{}),month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(date.length===10?date:date+'-01'));
 return rows.map(row=>{
   const label=row.source.url?.includes('linkedin')?'LinkedIn':'Facebook';
   const coverImage=row.cover?'<img class="event-reference-cover" src="'+escape(row.cover.url)+'"'+(row.cover.srcset?' srcset="'+escape(row.cover.srcset)+'" sizes="(max-width:740px) calc(100vw - 40px), (max-width:1400px) 42vw, 550px"':'')+' width="'+row.cover.width+'" height="'+row.cover.height+'" loading="lazy" decoding="async" alt="'+escape(row.cover.alts?.[i]||'')+'"/>':'';
   const cover=row.cover?.identifyCover?'<figure class="event-reference-cover-figure">'+coverImage+'<figcaption class="event-reference-credit">'+escape((row.cover.albumCover?['Flickr album cover','Flickr-Albumtitelbild','A Flickr-album borítója']:['Cover photo','Titelfoto','Borítókép'])[i])+': '+escape(row.cover.credit)+' · '+link(row.cover.source,['Image source','Bildquelle','Képforrás'][i])+'</figcaption></figure>':coverImage;
   const attributes='id="'+escape(row.anchor||('published-'+row.slug))+'"'+(row.evidenceMarker?' data-event-evidence="'+escape(row.evidenceMarker)+'"':'');
   const people=row.people?.length?'<p class="event-reference-people">'+row.people.map(([name,roles])=>'<strong>'+escape(name)+'</strong>, <strong class="reference-person-role">'+escape(roles[i])+'</strong>').join('; ')+'.</p>':'';
   const org=[row.city===false?'':(row.cityName||city[l]),row.type[i]].filter(Boolean).join(' · ');
   const metaHtml='<p class="event-reference-meta"><time datetime="'+row.date+'">'+escape(formatDate(row.date))+'</time> <span>'+escape(org)+'</span></p><p class="event-reference-credit">'+escape(m.credit)+': <strong>'+escape(row.credit)+'</strong></p>';
   return {variant:'featured',attributes,classes:'reference-featured-row',contentClasses:'event-reference-card-copy',media:cover&&row.cover.identifyCover?cover:cover?'<figure>'+cover+'</figure>':'',
     title:escape(row.name[i]),meta:metaHtml,publication:referencePublicationLine(row.source.publisherOrSubject,row.source.url,i),summary:'<p class="event-reference-story">'+escape(row.description[i])+'</p>'+people,label:referenceSourceLabel[i],
     primary:[row.source.url?link(row.source.url,m.original+' · '+label):'',row.album||row.source.eventArchive?link(row.album||row.source.eventArchive,m.album):'',
       row.dateSource?link(row.dateSource,m.source):'',row.source.organizerGallery?link(row.source.organizerGallery,m.official):'',...(row.relatedPosts||[]).map(post=>link(post.url,post.name))]};

 });
}

export function renderEventReferenceCards(rows,i){return eventReferenceCardModels(rows,i).map(renderReferenceCard);}
