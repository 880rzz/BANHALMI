/* BANHALMI responsive navigation: described groups with shared Contact actions.
   One runtime; no nested loader or click replay. */
(function(){'use strict';
var C={
en:{label:'Navigation',close:'Close menu',menu:'Open menu',workTitle:'References',workDesc:'Look at the work first.',primary:[['https://www.banhalmi.art/#works','Gallery','Selected commissioned and author-led photography.'],['/archive/','Art Archive','A gateway to BANHALMI ART: works, exhibitions and source material. Bookings and current prices stay here.'],['/partners/','Partners','Professional memberships, institutional relationships and selected partners.'],['/references/','Published references','Press coverage, partner posts and public photo albums.']],servicesTitle:'Services',servicesDesc:'Pick the kind of photography you need.',services:[['/portrait/','Portrait Photography','CV photos and headshots, personal social-media portraits and magazine-level executive portraits for job seekers, private clients, professionals and leaders.'],['/lifestyle/','Brand Photography','Brand imagery and portfolios for companies, entrepreneurs, leaders, artists, performers, models and athletes.'],['/event-photography/','Event Photography','Corporate, cultural, sporting, political and charity events, conferences, galas and private celebrations.']],pricingTitle:'Pricing · Quote',supportTitle:'About · Contact',journalTitle:'Journal & expert guides',journalToggle:'Show blog categories',journalHide:'Hide blog categories',journalDesc:'Articles and practical notes from the blog.',support:[['/about/','About BANHALMI','Norbert Bánhalmi — photography since 1999, memberships and background.'],['/faq/','FAQ','Preparation, process, delivery and usage rights.'],['/contact/','Contact','Vienna, Budapest and direct project coordination.'],['https://www.linkedin.com/company/banhalmi','News','Updates from BANHALMI Photography on LinkedIn.']],journal:[['https://blog.banhalmi.art/en/blog/categories/portrait-portfolio-photography','Portfolio & fashion photography','Portfolio planning, fashion-oriented shoots and visual presentation.'],['https://blog.banhalmi.art/en/blog/categories/portrait-portfolio-photography','Photography with a stylist','Editorial and brand shoots developed together with professional styling.'],['https://blog.banhalmi.art/en/blog/categories/portrait-headshot-photography','Portrait photography','Practical and strategic articles about portrait photography and visual presence.'],['https://blog.banhalmi.art/en/blog/categories/fine-art-nude-photography','Artistic nude photography','Context, approach and stories behind artistic nude photography.'],['https://blog.banhalmi.art/en/blog/categories/vipach-photography-community','Professional articles','Expert notes on photography, visual positioning, process and practice.']],cta:'Pricing & packages',ctaDesc:'See starting prices and request a quote.',tail:'Photographer since 1999',tailDesc:'Executive portraits · Brand photography · Event photography · Fine art'},
hu:{label:'Navigáció',close:'Menü bezárása',menu:'Menü megnyitása',workTitle:'Referenciák',workDesc:'Előbb a képek, aztán a magyarázat.',primary:[['https://www.banhalmi.art/hu/#works','Galéria','Válogatás megbízásos és szerzői fotográfiákból.'],['/hu/archivum/','Művészeti archívum','Átjáró a BANHALMI ART oldalra: művek, kiállítások és források. Megrendelés és aktuális árak itt.'],['/hu/partnerek/','Partnerek','Szakmai tagságok, intézményi kapcsolatok és válogatott partnerek.'],['/hu/referenciak/','Megjelent referenciák','Sajtómegjelenések, partnerposztok és nyilvános fotóalbumok.']],servicesTitle:'Szolgáltatások',servicesDesc:'Válassza ki, milyen fotózásra van szüksége.',pricingTitle:'Árak · Ajánlat',services:[['/hu/portre/','Portréfotózás','CV- és headshot fotó, személyes közösségimédia-portré és magazinszintű executive portré magánszemélyeknek, álláskeresőknek, szakembereknek és vezetőknek.'],['/hu/brand/','Brandfotózás','Márkaépítés és portfólió cégeknek, vállalkozóknak, vezetőknek, művészeknek, előadóknak, modelleknek és sportolóknak.'],['/hu/rendezvenyfotozas/','Rendezvényfotózás','Céges, kulturális, sport-, politikai és jótékonysági rendezvények, konferenciák, gálák és családi ünnepek.']],supportTitle:'Rólam · Kapcsolat',journalTitle:'Szakmai tudástár',journalToggle:'Blog kategóriák megnyitása',journalHide:'Blog kategóriák bezárása',journalDesc:'Cikkek és gyakorlati jegyzetek a blogról.',support:[['/hu/eletmu/','Rólam / BANHALMI','Bánhalmi Norbert — fotózás 1999 óta, tagságok és háttér.'],['/hu/gyik/','GYIK','Felkészülés, folyamat, átadás és felhasználási jogok.'],['/hu/kapcsolat/','Kapcsolat','Bécs, Budapest és közvetlen projektkoordináció.'],['https://www.linkedin.com/company/banhalmi','Hírek','A BANHALMI Photography hírei a LinkedInen.']],journal:[['https://blog.banhalmi.art/blog/categories/lifestyle-es-portfoliofotozas','Portfólió- és divatfotózás','Portfólióépítés, divatfotózás és tudatos vizuális bemutatkozás.'],['https://blog.banhalmi.art/blog/categories/lifestyle-es-portfoliofotozas','Fotózás stylisttal','Szerkesztett portré- és brandfotózás professzionális stylinggal.'],['https://blog.banhalmi.art/blog/categories/portre-es-headshotfotozas','Portréfotózás','Gyakorlati és stratégiai írások portréfotózásról és vizuális jelenlétről.'],['https://blog.banhalmi.art/blog/categories/aktfotozas-muveszi-szemmel','Művészi aktfotózás','Háttér, megközelítés és történetek a művészi aktfotózásról.'],['https://blog.banhalmi.art/blog/categories/vipach-fotografiai-kozosseg','Szakmai blogok','Fotográfiai, vizuális pozicionálási és munkafolyamat-szakmai írások.']],cta:'Árak és csomagajánlatok',ctaDesc:'Induló árak és árajánlatkérés.',tail:'Fotográfus 1999 óta',tailDesc:'Executive portré · Brandfotózás · Rendezvényfotózás · Művészi fotográfia'},
de:{label:'Navigation',close:'Menü schließen',menu:'Menü öffnen',workTitle:'Referenzen',workDesc:'Zuerst die Bilder ansehen.',primary:[['https://www.banhalmi.art/de-at/#works','Galerie','Eine Auswahl aus Auftragsarbeiten und autorengeführter Fotografie.'],['/de-at/archiv/','Kunstarchiv','Zugang zu BANHALMI ART: Werke, Ausstellungen und Quellen. Buchung und aktuelle Preise bleiben hier.'],['/de-at/partner/','Partner','Fachmitgliedschaften, institutionelle Beziehungen und ausgewählte Partner.'],['/de-at/referenzen/','Veröffentlichte Referenzen','Presseberichte, Partnerbeiträge und öffentliche Fotoalben.']],servicesTitle:'Leistungen',servicesDesc:'Wählen Sie die Fotografie, die Sie brauchen.',pricingTitle:'Preise · Angebot',services:[['/de-at/portrait/','Porträtfotografie','Bewerbungsfotos, Headshots, private Social-Media-Porträts und Executive-Porträts auf Magazinniveau für Privatpersonen, Jobsuchende, Fach- und Führungskräfte.'],['/de-at/brand/','Brandfotografie','Markenbilder und Portfolios für Firmen, Selbstständige, Führungskräfte, Kunstschaffende, Models und Sportler.'],['/de-at/eventfotografie/','Eventfotografie','Firmen-, Kultur-, Sport-, Politik- und Benefizveranstaltungen, Konferenzen, Galas und private Feiern.']],supportTitle:'Über BANHALMI · Kontakt',journalTitle:'Wissen & Journal',journalToggle:'Blog-Kategorien öffnen',journalHide:'Blog-Kategorien schließen',journalDesc:'Artikel und praktische Hinweise aus dem Blog.',support:[['/de-at/werk/','Über BANHALMI','Norbert Bánhalmi, die Praxis seit 1999, belegte Mitgliedschaften und professioneller Kontext.'],['/de-at/faq/','FAQ','Vorbereitung, Ablauf, Lieferung und Nutzungsrechte.'],['/de-at/kontakt/','Kontakt','Wien, Budapest und direkte Projektkoordination.'],['https://www.linkedin.com/company/banhalmi','Aktuelles','Neuigkeiten von BANHALMI Photography auf LinkedIn.']],journal:[['https://blog.banhalmi.art/de/blog/categories/portraet-portfoliofotografie','Portfolio- & Modefotografie','Portfolioaufbau, modeorientierte Shootings und visuelle Präsentation.'],['https://blog.banhalmi.art/de/blog/categories/portraet-portfoliofotografie','Fotografie mit Stylist','Editorial- und Brand-Shootings mit professionellem Styling.'],['https://blog.banhalmi.art/de/blog/categories/portraet-headshotfotografie','Porträtfotografie','Praxisnahe und strategische Beiträge über Porträtfotografie und visuelle Präsenz.'],['https://blog.banhalmi.art/de/blog/categories/kuenstlerische-aktfotografie','Künstlerische Aktfotografie','Kontext, Arbeitsweise und Geschichten hinter künstlerischer Aktfotografie.'],['https://blog.banhalmi.art/de/blog/categories/vipach-fotografie-community','Fachartikel','Fachbeiträge über Fotografie, visuelle Positionierung und professionelle Praxis.']],cta:'Preise & Pakete',ctaDesc:'Startpreise ansehen und ein Angebot anfragen.',tail:'Fotograf seit 1999',tailDesc:'Executive-Porträts · Brandfotografie · Eventfotografie · Fine Art'}};
var BOOKS=[{isbn:'9789631286632',hu:'Ébredés – az Új kezdet!',en:'Awakening: The New Beginning!',de:'Erwachen – Der neue Anfang!'},{isbn:'9786155596766',hu:'Szösszenetek',en:'Snippets',de:'Fragmente'},{isbn:'9786150018294',hu:'A Nő világa',en:'The World of Woman',de:'Die Welt der Frau'}];
var EDITORIAL={en:{heading:'Further reading from the BANHALMI journal',intro:'Selected articles add practical context to the service: preparation, visual decisions and the thinking behind the photographs.',portrait:[2,4],brand:[0,1,4],event:[]},hu:{heading:'Kapcsolódó írások a BANHALMI szakmai blogból',intro:'A válogatott cikkek gyakorlati hátteret adnak a szolgáltatáshoz: felkészülés, vizuális döntések és a képek mögötti szakmai gondolkodás.',portrait:[2,4],brand:[0,1,4],event:[]},de:{heading:'Weiterführende Beiträge aus dem BANHALMI Journal',intro:'Ausgewählte Beiträge ergänzen die Leistung um praktische Hintergründe zu Vorbereitung, visuellen Entscheidungen und der fotografischen Arbeitsweise.',portrait:[2,4],brand:[0,1,4],event:[]}};
function lang(){var l=String(document.documentElement.lang||'en').toLowerCase();return l.indexOf('hu')===0?'hu':l.indexOf('de')===0?'de':'en';}
// One concise description for each submenu item, localized at every width.
var COMPACT={
  en:{services:['CV photos and headshots, personal social-media portraits and magazine-level executive portraits for job seekers, private clients, professionals and leaders.','Brand imagery and portfolios for companies, entrepreneurs, leaders, artists, performers, models and athletes.','Corporate, cultural, sporting, political and charity events, conferences, galas and private celebrations.'],pricing:['Starting prices and a quote for a single shoot.','Planned photo hours for Vienna teams.'],work:['Selected photographs.','Works and exhibitions.','Memberships and partners.','Press coverage, partner posts and photo albums.'],journalTitle:'Articles & practical guides.',journal:['Planning photo portfolios.','Editorial styling for shoots.','Portrait tips and practice.','Context and creative process.','Insights from photo practice.'],support:['Norbert’s work since 1999.','Process, delivery and rights.','Based in Vienna; also available in Budapest.','Updates on LinkedIn.']},
  hu:{services:['CV- és headshot fotó, személyes közösségimédia-portré és magazinszintű executive portré magánszemélyeknek, álláskeresőknek, szakembereknek és vezetőknek.','Márkaépítés és portfólió cégeknek, vállalkozóknak, vezetőknek, művészeknek, előadóknak, modelleknek és sportolóknak.','Céges, kulturális, sport-, politikai és jótékonysági rendezvények, konferenciák, gálák és családi ünnepek.'],pricing:['Induló árak és ajánlat egy fotózásra.','Tervezhető fotózás bécsi cégeknek.'],work:['Válogatott fotográfiák.','Művek és kiállítások.','Tagságok és együttműködések.','Sajtómegjelenések, partnerposztok és fotóalbumok.'],journalTitle:'Cikkek és gyakorlati útmutatók.',journal:['Portfóliók megtervezése.','Styling fotózásokhoz.','Portréfotós tippek és gyakorlat.','Háttér és alkotói folyamat.','Szakmai fotós tapasztalatok.'],support:['Norbert munkái 1999 óta.','Folyamat, átadás és jogok.','Bécsi bázis, fotózás Budapesten is.','Hírek a LinkedInen.']},
  de:{services:['Bewerbungsfotos, Headshots, private Social-Media-Porträts und Executive-Porträts auf Magazinniveau für Privatpersonen, Jobsuchende, Fach- und Führungskräfte.','Markenbilder und Portfolios für Firmen, Selbstständige, Führungskräfte, Kunstschaffende, Models und Sportler.','Firmen-, Kultur-, Sport-, Politik- und Benefizveranstaltungen, Konferenzen, Galas und private Feiern.'],pricing:['Startpreise und Angebot für ein einzelnes Shooting.','Planbare Fotostunden für Wiener Firmen.'],work:['Ausgewählte Fotografien.','Werke und Ausstellungen.','Mitgliedschaften und Partner.','Presseberichte, Partnerbeiträge und Fotoalben.'],journalTitle:'Artikel und praktische Leitfäden.',journal:['Fotografie-Portfolios planen.','Styling für Fotoshootings.','Tipps für Porträtfotografie.','Hintergrund und Gestaltung.','Einblicke in die Fotopraxis.'],support:['Norberts Arbeit seit 1999.','Ablauf, Lieferung und Rechte.','Standort Wien; Fotografie auch in Budapest.','Neuigkeiten auf LinkedIn.']}
};
var descriptionId=0;
function makeLink(d, cls){
  var link=document.createElement('a');
  link.href=d[0];
  link.className='bn-mega-link'+(cls?' '+cls:'');
  link.textContent=d[1];
  return link;
}
function submenuItem(d,copy){
  var row=document.createElement('li');
  row.className='bn-mega-item';
  var link=makeLink(d,'');
  var desc=document.createElement('p');
  desc.className='bn-mega-desc';
  desc.id='bn-mega-desc-'+(++descriptionId);
  desc.textContent=copy||d[2];
  link.setAttribute('aria-describedby',desc.id);
  row.append(link,desc);
  return row;
}
function menuGroup(title,kind,entries,copy){
  var disclosure=document.createElement('details');
  disclosure.className='bn-mega-group';
  disclosure.dataset.menuGroup=kind;
  var toggle=document.createElement('summary');
  toggle.className='bn-mega-row';
  toggle.textContent=title;
  var list=document.createElement('ul');
  list.className='bn-mega-submenu';
  list.setAttribute('role','list');
  entries.forEach(function(entry,i){list.append(submenuItem(entry,copy[i]));});
  disclosure.append(toggle,list);
  return disclosure;
}
function normalizePath(value){var p=String(value||'/').replace(/\/index\.html$/,'/').replace(/\.html$/,'/').replace(/\/+$/,'');return p||'/';}
function markCurrent(root){var here=normalizePath(window.location.pathname);root.querySelectorAll('a.bn-mega-link[href]').forEach(function(a){try{var u=new URL(a.getAttribute('href'),window.location.href);if(u.origin===window.location.origin&&normalizePath(u.pathname)===here){a.classList.add('active');a.setAttribute('aria-current','page');}}catch(e){}});}
function replaceBookTitle(root,book,l){var variants=[book.hu,book.en,book.de,book.hu+' / '+book.en];var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);var n;while((n=walker.nextNode())){var parent=n.parentElement;if(!parent||parent.closest('script,style,noscript,template'))continue;var value=n.nodeValue||'';variants.forEach(function(v){if(v&&value.indexOf(v)!==-1)value=value.split(v).join(book[l]);});n.nodeValue=value;}}
function localizeBooks(){var l=lang(),main=document.querySelector('main')||document.body;BOOKS.forEach(function(book){var candidates=[].slice.call(main.querySelectorAll('article,li,section,div'));var card=candidates.find(function(el){return el.childElementCount<18&&(el.textContent||'').indexOf(book.isbn)!==-1;});if(card)replaceBookTitle(card,book,l);});}
function serviceEditorialType(){var p=normalizePath(window.location.pathname);if(['/portrait','/hu/portre','/de-at/portrait'].indexOf(p)!==-1)return'portrait';if(['/lifestyle','/hu/brand','/de-at/brand'].indexOf(p)!==-1)return'brand';if(['/event-photography','/hu/rendezvenyfotozas','/de-at/eventfotografie'].indexOf(p)!==-1)return'event';return'';}
function injectServiceEditorial(){if(document.getElementById('service-editorial'))return;var type=serviceEditorialType();if(!type)return;var main=document.querySelector('main');if(!main)return;var l=lang(),t=C[l],copy=EDITORIAL[l],indexes=copy[type]||[];if(!indexes.length)return;var section=document.createElement('section');section.id='service-editorial';/* Injected after main.js builds its static .reveal NodeList, so never use bare
   .reveal here — it stays opacity:0 and reads as a white band above the footer. */
section.className='section';section.setAttribute('aria-labelledby','service-editorial-title');var wrap=document.createElement('div');wrap.className='container';var h=document.createElement('h2');h.id='service-editorial-title';h.textContent=copy.heading;var p=document.createElement('p');p.className='lead';p.textContent=copy.intro;var actions=document.createElement('div');actions.className='hero-actions service-editorial-actions';indexes.forEach(function(i){var item=t.journal[i];if(!item)return;var a=document.createElement('a');a.className='btn btn-ghost';a.href=item[0];a.textContent=item[1];a.setAttribute('rel','external');actions.append(a);});wrap.append(h,p,actions);section.append(wrap);main.append(section);}
function build(initialOpen){
  localizeBooks();
  injectServiceEditorial();
  var header=document.querySelector('.site-header');
  var nav=header&&header.querySelector('.nav');
  var btn=nav&&nav.querySelector('.menu-btn');
  if(!header||!nav||!btn||document.getElementById('bn-mega-menu'))return;
  var l=lang(),t=C[l],compact=COMPACT[l];
  var o=document.createElement('div');
  o.id='bn-mega-menu';
  o.className='bn-mega-menu';
  o.hidden=true;
  o.setAttribute('aria-hidden','true');
  o.setAttribute('data-bn-menu','responsive-groups-v34');
  var panel=document.createElement('div');
  panel.className='bn-mega-panel';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-modal','true');
  panel.setAttribute('aria-label',t.label);
  var menu=document.createElement('nav');
  menu.className='bn-mega-stack';
  menu.setAttribute('aria-label',t.label);
  var pricing={
    en:{title:'Prices',links:[['/requestaquote/','One-off quote'],['/monthly-photography/','Monthly photography']]},
    hu:{title:'Árak',links:[['/hu/ajanlatkeres/','Alkalmi ajánlatkérés'],['/hu/havi-ceges-fotokeret/','Havi fotócsomag']]},
    de:{title:'Preise',links:[['/de-at/anfrage/','Einmaliges Angebot'],['/de-at/fotografie-monatskontingent/','Monatliches Fotokontingent']]}
  }[l];
  var about={en:'About & resources',hu:'Rólunk és tudnivalók',de:'Über uns & Wissenswertes'};
  var leadership={
    en:[['/about/','Norbert Bánhalmi – founder','Photographer since 1999; visual strategy and professional photography.'],['/speier-viko/','Vikó Speier – Creative Production Lead','Photographer and AmCham Austria liaison.']],
    hu:[['/hu/eletmu/','Bánhalmi Norbert – alapító','Fotográfus 1999 óta; vizuális stratégia és professzionális fotográfia.'],['/hu/speier-viko/','Speier Vikó – kreatív produkciós vezető','Fotográfus és AmCham Austria-kapcsolattartó.']],
    de:[['/de-at/werk/','Norbert Bánhalmi – Gründer','Fotograf seit 1999; visuelle Strategie und professionelle Fotografie.'],['/de-at/speier-viko/','Vikó Speier – kreative Produktionsleitung','Fotografin und AmCham Austria-Ansprechpartnerin.']]
  }[l];
  var contactTitle={en:'Contact & leadership',hu:'Kapcsolat és vezetőség',de:'Kontakt & Leitung'}[l];
  var contactHint={en:'Contact form and direct leadership contacts.',hu:'Kapcsolatfelvételi űrlap és közvetlen vezetői elérhetőségek.',de:'Kontaktformular und direkter Kontakt zur Leitung.'}[l];
  // Keep the category available to editorial surfaces, not in commercial navigation.
  var journalEntries=t.journal.map(function(entry,i){return [entry,compact.journal[i]];})
    .filter(function(pair){return !/\/(?:fine-art-nude-photography|aktfotozas-muveszi-szemmel|kuenstlerische-aktfotografie)\/?$/.test(pair[0][0]);});
  var groups=[
    menuGroup(t.servicesTitle,'services',t.services,compact.services),
    menuGroup(pricing.title,'prices',pricing.links,compact.pricing),
    menuGroup(t.workTitle,'work',[t.primary[3],t.primary[2],t.primary[0],t.primary[1]],
      [compact.work[3],compact.work[2],compact.work[0],compact.work[1]]),
    menuGroup(t.journalTitle,'journal',journalEntries.map(function(pair){return pair[0];}),journalEntries.map(function(pair){return pair[1];})),
    menuGroup(about[l],'about',[leadership[0],leadership[1],t.support[1],t.support[3]],
      [leadership[0][2],leadership[1][2],compact.support[1],compact.support[3]])
  ];
  var contact=menuGroup(contactTitle,'contact',[t.support[2]],[contactHint]);
  groups.push(contact);
  var contactList=contact.querySelector('.bn-mega-submenu');
  function syncContact(){
    if(!window.BANHALMI_CONTACT_ACTIONS)return;
    contactList.replaceChildren(...window.BANHALMI_CONTACT_ACTIONS.map(function(entry){
      var item=submenuItem(entry,entry[3]==='form'?contactHint:entry[2]);
      var action=item.querySelector('a');
      action.dataset.menuContactRole=entry[3];
      if(entry[3]==='booking'||entry[3]==='whatsapp'){
        action.target='_blank';
        action.rel='noopener noreferrer';
      }
      return item;
    }));
    markCurrent(contact);
    if(contact.querySelector('[aria-current="page"]'))contact.dataset.currentGroup='true';
  }
  syncContact();
  if(!window.BANHALMI_CONTACT_ACTIONS)document.addEventListener('banhalmi-contact-actions-ready',syncContact,{once:true});
  var seal=document.createElement('span');
  seal.className='bn-mega-seal';
  seal.dataset.since={hu:'Fotográfus 1999 óta',de:'Fotograf seit 1999',en:'Photographer since 1999'}[l];
  var signature=document.createElement('span');
  signature.className='bn-mega-signature';
  signature.textContent={hu:'A jelenlét művészete. Láthatóvá tenni, ami számít.',de:'Die Kunst der Präsenz. Sichtbar machen, was zählt.',en:'The Art of Presence. Making what matters visible.'}[l];
  var since=document.createElement('span');
  since.className='bn-mega-since';
  since.textContent={hu:'1999 óta',de:'Seit 1999',en:'Since 1999'}[l];
  seal.append(signature,since);
  // Keep the visual reading and keyboard order identical in both layouts.
  [[groups[0],groups[1]],[groups[2]],[groups[3]],[groups[4],groups[5]]].forEach(function(entries){
    var column=document.createElement('div');
    column.className='bn-mega-column';
    column.append(...entries);
    menu.append(column);
  });
  var wideMenu=window.matchMedia('(min-width: 960px)');
  function setGroupMode(){
    var wide=wideMenu.matches;
    o.dataset.menuLayout=wide?'wide':'accordion';
    // Keep an open chapter (especially the focused one) when narrowing to one column.
    var active=document.activeElement;
    var keep=groups.find(function(group){return group.open&&group.contains(active);})||
      groups.find(function(group){return group.open;});
    groups.forEach(function(group){
      if(wide)group.removeAttribute('name');
      else{
        if(group!==keep)group.open=false;
        group.setAttribute('name','banhalmi-navigation-groups');
      }
    });
  }
  setGroupMode();
  wideMenu.addEventListener('change',function(){
    setGroupMode();
    alignMenuRail();
  });
  panel.append(menu,seal);
  o.append(panel);
  markCurrent(o);
  groups.forEach(function(group){
    group.addEventListener('toggle',alignMenuRail);
    if(group.querySelector('[aria-current="page"]'))group.dataset.currentGroup='true';
    group.querySelector('summary').addEventListener('click',function(){
      if(group.open||wideMenu.matches)return;
      // Backstop native exclusive-details behavior on older WebKit.
      groups.forEach(function(other){if(other!==group)other.open=false;});
      // Opening a different chapter can move its summary above the current scroll.
      // Keep that summary visible without moving keyboard focus or animating.
      requestAnimationFrame(function(){
        if(group.open)group.querySelector('summary').scrollIntoView({block:'nearest'});
      });
    });
  });
  document.body.append(o);
panel.tabIndex=-1;
var closeControl=document.createElement('button');
closeControl.type='button';
closeControl.className='skip-link bn-mega-keyboard-close';
closeControl.textContent=t.close;
panel.append(closeControl);

var madeInert=[];
function hideBackground(v){
  if(v){
    Array.from(document.body.children).forEach(function(el){
      // Keep the existing header hamburger pointer control usable.
      if(el===o||el===header||el.contains(btn)||el.matches('.cookie')||el.hasAttribute('inert')||el.matches('script,style,link,template,noscript'))return;
      el.setAttribute('inert','');
      madeInert.push(el);
    });
  }else{
    madeInert.forEach(function(el){el.removeAttribute('inert');});
    madeInert=[];
  }
}
function focusStops(){
  // A visible consent banner remains an independent, user-owned control above
  // the mobile menu. Keep its two choices inside the active focus cycle.
  var consent=document.querySelector('.cookie.show');
  var controls=Array.from(panel.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]'));
  if(consent)controls=controls.concat(Array.from(consent.querySelectorAll('a[href],button')));
  return controls.filter(function(el){
    return el.tabIndex>=0&&!el.matches(':disabled')&&!el.closest('[inert],[hidden]')&&el.getClientRects().length&&getComputedStyle(el).visibility==='visible';
  });
}
function focusEdge(backwards){
  var stops=focusStops(),edge=backwards?stops[stops.length-1]:stops[0];
  (edge||panel).focus();
}
function alignMenuRail(){
  if(o.hidden)return;
  if(wideMenu.matches){
    o.style.removeProperty('--bn-menu-rail-gap');
    o.style.removeProperty('--bn-menu-seal-offset');
    return;
  }
  var box=btn.getBoundingClientRect(), viewport=o.getBoundingClientRect(), css=getComputedStyle(o);
  var panelEdge=parseFloat(css.getPropertyValue('--bn-menu-panel-edge'))||20;
  var arrowHalf=(parseFloat(css.getPropertyValue('--bn-menu-arrow-size'))||10)/2;
  var gap=Math.max(0,viewport.left+o.clientWidth-box.left-box.width/2-panelEdge-arrowHalf);
  o.style.setProperty('--bn-menu-rail-gap',gap+'px');
  var sealBox=seal.getBoundingClientRect();
  if(sealBox.width)o.style.setProperty('--bn-menu-seal-offset',(viewport.left+o.clientWidth/2-sealBox.left-sealBox.width/2)+'px');
}
window.addEventListener('resize',alignMenuRail,{passive:true});
if('ResizeObserver' in window)new ResizeObserver(alignMenuRail).observe(o);
function open(v,keyboard){
  if(v===!o.hidden)return;
  document.body.classList.toggle('bn-mega-open',v);
  o.hidden=!v;
  o.setAttribute('aria-hidden',v?'false':'true');
  btn.setAttribute('aria-expanded',v?'true':'false');
  btn.setAttribute('aria-label',v?t.close:t.menu);
  hideBackground(v);
  if(!v)groups.forEach(function(group){group.open=false;});
  if(v){o.scrollTop=0;alignMenuRail();panel.focus({preventScroll:true});}
  if(v&&keyboard)requestAnimationFrame(function(){
    if(!o.hidden&&document.activeElement===panel)focusEdge(false);
  });
  else if(!v)btn.focus({preventScroll:true});
}
btn.setAttribute('aria-controls','bn-mega-menu');btn.setAttribute('aria-label',t.menu);
btn.addEventListener('click',function(e){e.preventDefault();e.stopImmediatePropagation();open(!document.body.classList.contains('bn-mega-open'),e.detail===0);},true);
closeControl.addEventListener('click',function(){open(false,false);});
o.addEventListener('click',function(e){if(e.target===o)open(false,false);});
document.addEventListener('focusin',function(e){
  if(!o.hidden&&!panel.contains(e.target)&&!e.target.closest('.cookie.show'))focusEdge(false);
});
document.addEventListener('keydown',function(e){
  if(o.hidden)return;
  if(e.key==='Escape'){
    e.preventDefault();
    open(false,false);
    return;
  }
  if(e.key!=='Tab'||e.altKey||e.ctrlKey||e.metaKey)return;
  var stops=focusStops(),active=stops.indexOf(document.activeElement);
  if(active===-1||(e.shiftKey?active===0:active===stops.length-1)){
    e.preventDefault();
    // Includes links in open disclosures, not their hidden content.
    var edge=e.shiftKey?stops[stops.length-1]:stops[0];
    (edge||panel).focus();
  }
});
if(initialOpen)open(true,false);}
function init(){build(false);}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();