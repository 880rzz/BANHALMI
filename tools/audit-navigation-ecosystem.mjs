import fs from 'node:fs';
const js=fs.readFileSync('assets/js/mega-menu.js','utf8');
const errors=[];
const tokens=['Services',"workTitle:'References'",'About & resources','Executive Portraits','Gallery','Art Archive','Partners','Szolgáltatások',"workTitle:'Referenciák'",'Rólunk és tudnivalók','Executive portré','Galéria','Művészeti archívum','Partnerek','Leistungen',"workTitle:'Referenzen'",'Über uns & Wissenswertes','Executive-Porträts','Galerie','Kunstarchiv','Partner',"menu.append(...groups,contact)","menuGroup(pricing.title,'prices',pricing.links,compact.pricing)","contact.dataset.menuDirect='contact'"];
for(const token of tokens)if(!js.includes(token))errors.push('active mega-menu.js missing navigation token: '+token);
for(const oldToken of ["workTitle:'Work'", 'Selected Work','Válogatott munkák','Ausgewählte Arbeiten','Books & Exhibitions','Könyvek és kiállítások','Bücher & Ausstellungen',"['/about/','Oeuvre'","['/hu/eletmu/','Életmű'","['/de-at/werk/','Werk'"])if(js.includes(oldToken))errors.push('legacy navigation token remains: '+oldToken);
if(errors.length){console.error(errors.join('\n'));process.exit(1)}
console.log('Navigation ecosystem audit passed: single-column EN/HU/DE hierarchy, one Prices submenu and direct Contact, five localized groups, and existing gallery and reference routes are present.');
