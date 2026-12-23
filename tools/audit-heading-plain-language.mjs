import fs from 'node:fs';

const failures=[];
const clean=s=>s.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
const headings=file=>{
  const html=fs.readFileSync(file,'utf8');
  return {
    h1:[...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(m=>clean(m[1])),
    h2:[...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map(m=>clean(m[1])),
    text:clean(html)
  };
};
const expected={
  'index.html':{h1:'Photography and visual positioning, built around you.'},
  'hu/index.html':{h1:'Fotózás és vizuális pozicionálás az Ön céljaihoz.'},
  'de-at/index.html':{h1:'Fotografie und visuelle Positionierung für Ihre Ziele.'},
  'portrait/index.html':{h1:'Personal portraits, headshots and executive portraits',h2:['Portraits for LinkedIn, websites, press and public profiles.','Choosing the main portrait for your profile']},
  'hu/portre/index.html':{h1:'Személyes, üzleti és executive portréfotózás',h2:['Portrék LinkedInhez, weboldalhoz, sajtóhoz és szakmai bemutatkozáshoz.','A fő portré kiválasztása']},
  'de-at/portrait/index.html':{h1:'Persönliche Porträts, Headshots und Executive-Porträts',h2:['Porträts für LinkedIn, Website, Presse und berufliche Profile.','Das Hauptporträt auswählen']},
  'lifestyle/index.html':{h1:'Brand photography for portfolios, press and campaigns',h2:['A consistent set of photographs for different channels.']},
  'hu/brand/index.html':{h1:'Brandfotózás portfólióhoz, sajtóhoz és kampányokhoz',h2:['Egységes képanyag a különböző felületekre.']},
  'de-at/brand/index.html':{h1:'Brandfotografie für Portfolios, Presse und Kampagnen',h2:['Einheitliches Bildmaterial für unterschiedliche Kanäle.']},
  'event-photography/index.html':{h1:'Event photography for business, culture and private celebrations',h2:['Speakers, guests, atmosphere and key moments.']},
  'hu/rendezvenyfotozas/index.html':{h1:'Rendezvényfotózás céges, kulturális és családi alkalmakra',h2:['Előadók, vendégek, hangulat és fontos pillanatok.']},
  'de-at/eventfotografie/index.html':{h1:'Eventfotografie für Unternehmen, Kultur und private Feiern',h2:['Redner:innen, Gäste, Atmosphäre und wichtige Momente.']},
  'about/index.html':{h1:'Norbert Bánhalmi',h2:['How I work with people in front of the camera.','Turning points in my work.','Studios and office in Vienna and Budapest']},
  'hu/eletmu/index.html':{h1:'Norbert Bánhalmi',h2:['Hogyan dolgozom azokkal, akiket fényképezek.','Szakmai fordulópontok.','Stúdiók és iroda Bécsben és Budapesten']},
  'de-at/werk/index.html':{h1:'Norbert Bánhalmi',h2:['Wie ich mit Menschen vor der Kamera arbeite.','Wichtige Wendepunkte meiner Arbeit.','Studios und Büro in Wien und Budapest']}
};
const forbidden=[
  'Portrait photography and visual presence — Vienna and Budapest.',
  'Portréfotózás és vizuális pozicionálás — Bécs és Budapest.',
  'Porträtfotografie und visuelle Präsenz — Wien und Budapest.',
  'A business portrait that represents you.',
  'Üzleti portré, amely Önt képviseli.',
  'Ein Business-Porträt, das Sie vertritt.',
  'Don’t think in separate pictures.',
  'Ne különálló képekben gondolkodjunk.',
  'Denken Sie nicht in einzelnen Bildern.',
  'Stage presence has its own face.',
  'A színpadi jelenlétnek saját arca van.',
  'Bühnenpräsenz hat ein eigenes Gesicht.'
];
for(const [file,contract] of Object.entries(expected)){
  if(!fs.existsSync(file)){failures.push(`${file}: missing`);continue;}
  const got=headings(file);
  if(got.h1.length!==1)failures.push(`${file}: expected exactly one H1, got ${got.h1.length}`);
  if(got.h1[0]!==contract.h1)failures.push(`${file}: H1 mismatch: "${got.h1[0]||''}"`);
  for(const h2 of contract.h2||[])if(!got.h2.includes(h2))failures.push(`${file}: required plain-language H2 missing: ${h2}`);
  for(const phrase of forbidden)if(got.text.includes(phrase))failures.push(`${file}: retired abstract/marketing heading remains: ${phrase}`);
}
// Preserve exactly one useful, translated heading on each moved service address.
const retiredBridges=[
  ['fine-art/index.html','The Photography service has moved','/portrait/'],
  ['hu/muveszi-fotografia/index.html','A fotózási szolgáltatás új helyre költözött','/hu/portre/'],
  ['de-at/fine-art/index.html','Die Fotoleistung ist umgezogen','/de-at/portrait/']
];
for(const [file,title,dest] of retiredBridges){
  const got=headings(file);
  const html=fs.readFileSync(file,'utf8');
  if(got.h1.length!==1||got.h1[0]!==title)failures.push(`${file}: localized move heading missing`);
  if(got.h2.length)failures.push(`${file}: retired address must not restore commercial sections`);
  for(const phrase of forbidden)if(got.text.includes(phrase))failures.push(`${file}: retired abstract/marketing heading remains: ${phrase}`);
  const host='https://www.banhalmiphotography.com';
  const target=host+dest;
  const refresh=html.match(/<meta\s+http-equiv="refresh"\s+content="0;url=([^"]+)"/i)?.[1];
  if(!html.includes(`<link rel="canonical" href="${target}">`)||!refresh||URL.parse(refresh,host)?.href!==target){
    failures.push(`${file}: same-language Portrait canonical and fallback redirect required`);
  }
}
if(failures.length){console.error(failures.join('\n'));process.exit(1);}
console.log(`Plain-human heading gate PASS: ${Object.keys(expected).length} Professional EN/HU/DE priority routes use concrete H1/H2 copy and retired abstract headings cannot return.`);
