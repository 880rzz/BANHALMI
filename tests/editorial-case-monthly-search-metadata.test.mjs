import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
const base='https://www.banhalmiphotography.com';
const get=route=>read(route.slice(1)+'index.html','utf8');
const schemas=html=>[...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(([,body])=>{const s=JSON.parse(body);return s['@graph']||[s];});
const contains=(html,expected,key)=>{assert.ok([...html.matchAll(/<meta[^>]+>/g)].some(([m])=>m.includes('"'+key+'"')&&m.includes('content="'+expected+'"')),key);};
for(const [route,title,desc] of [["/case-studies/peter-magyar-portrait-2026/", "Péter Magyar Portrait 2026 | Media Use Case Study", "How Norbert Bánhalmi’s 2026 portrait of Péter Magyar was openly licensed, documented and used by international media."], ["/hu/esettanulmanyok/magyar-peter-portre-2026/", "Magyar Péter 2026-os portréja | Médiamegjelenések", "Bánhalmi Norbert 2026-os Magyar Péter-portréja: az eredeti kép története, nyílt licence és felhasználása a nemzetközi sajtóban."], ["/de-at/fallstudien/peter-magyar-portraet-2026/", "Péter-Magyar-Porträt 2026 | Redaktionelle Nutzung", "Wie Norbert Bánhalmis Péter-Magyar-Porträt von 2026 offen lizenziert, dokumentiert und in internationalen Medien verwendet wurde."]]){
 const html=get(route), graph=schemas(html);
 assert.ok(html.includes('<title>'+title+'</title>'));
 for(const key of ['og:title','twitter:title'])contains(html,title,key);
 for(const key of ['description','og:description','twitter:description'])contains(html,desc,key);
 contains(html,'article','og:type');
 contains(html,'1351','og:image:width'); contains(html,'1800','og:image:height');
 contains(html,base+'/assets/img/portraits/service-gallery/peter-magyar-portrait-2026-by-norbert-banhalmi.webp','og:image');
 assert.ok(html.includes('https://creativecommons.org/licenses/by-sa/4.0/'));
 assert.doesNotMatch(html,/<meta[^>]+(?:Executive Portrait Case Study|Vezetői portré esettanulmány|Leadership-Porträt)/i);
 const article=graph.find(n=>n['@id']===base+route+'#article');
 assert.equal(article['@type'],'Article'); assert.equal(article.name,title); assert.equal(article.description,desc);
 assert.equal(article.datePublished,'2026-07-12');
}
for(const [route,desc,serviceDesc,markers] of [["/monthly-photography/", "Monthly photography for Vienna-based companies, with no minimum hours. €200 per hour, or €150 for verified AmCham Austria members, including VAT.", "For companies based in Vienna: 3-, 6- or 12-month photography arrangements with no minimum monthly hours. €200/hour, or €150/hour for verified AmCham Austria members, including 20% VAT. Request dates at least 14 days in advance; each appointment is confirmed separately.", ["no minimum monthly commitment", "14 days ahead", "confirmed separately"]], ["/hu/havi-ceges-fotokeret/", "Havi fotókeret bécsi cégeknek kötelező óraszám nélkül. Bruttó 200 €/óra, igazolt AmCham Austria-tagoknak 150 €/óra.", "Bécsi székhelyű cégek havi fotókerete 3, 6 vagy 12 hónapra, kötelező havi óraszám nélkül. Bruttó 200 €/óra, igazolt AmCham Austria-tagoknak 150 €/óra, 20% áfával. Az időpontot legalább 14 nappal előre kell kérni; minden alkalmat külön igazolunk vissza.", ["Nincs havi minimum", "Legalább 14 nappal", "visszaigazol"]], ["/de-at/fotografie-monatskontingent/", "Fotokontingent für Wiener Unternehmen ohne Mindeststunden. 200 €/Std., für bestätigte AmCham-Austria-Mitglieder 150 €/Std., inkl. USt.", "Fotokontingent für Unternehmen mit Sitz in Wien, für 3, 6 oder 12 Monate ohne monatliche Mindestabnahme. 200 €/Std., für bestätigte AmCham-Austria-Mitglieder 150 €/Std., jeweils inkl. 20 % USt. Termine mindestens 14 Tage im Voraus anfragen; jeder Termin wird separat bestätigt.", ["keine monatliche Mindestabnahme", "mindestens 14 Tage", "Jeder Termin wird separat bestätigt"]]]){
 const html=get(route), graph=schemas(html);
 for(const key of ['description','og:description','twitter:description'])contains(html,desc,key);
 const page=graph.find(n=>n['@id']===base+route+'#webpage');
 const service=graph.find(n=>n['@id']===base+'/monthly-photography/#service');
 assert.equal(page.description,desc);
 assert.equal(page.mainEntity['@id'],service['@id']);
 assert.equal(service.description,serviceDesc);
 const visible=html.split('<main',2)[1].split('</main>',1)[0].replace(/<[^>]+>/g,'');
 assert.ok(markers.every(m=>visible.includes(m)));
 assert.deepEqual(service.offers.map(x=>[x.priceSpecification.price,x.priceSpecification.currency||x.priceSpecification.priceCurrency,x.priceSpecification.valueAddedTaxIncluded]),[[200,'EUR',true],[150,'EUR',true]]);
}
console.log('Case study editorial metadata and sourced monthly commercial terms: EN/HU/DE-AT PASS');
