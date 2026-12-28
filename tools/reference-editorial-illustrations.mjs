import fs from 'node:fs';

// Individually reviewed archive exceptions. The artwork is an editorial aid,
// never source evidence, a reconstructed photograph, or a third-party image.
export const illustrationRows=JSON.parse(fs.readFileSync(new URL('../data/reference-editorial-illustrations.json',import.meta.url),'utf8'));
export const illustrationLabel=[
 'Illustration · original photo unavailable',
 'Illustration · Originalfoto nicht verfügbar',
 'Illusztráció · eredeti fotó nem elérhető'
];
export const sourcePhotoCreditLabel=['Publication photo credit:','Fotocredit der Veröffentlichung:','A megjelenés fotókreditje:'];
const paths=new Map(), ids=new Set();
for(const row of illustrationRows){
 if(ids.has(row.id)||paths.has(row.oldPath)||paths.has(row.path)||
   !/^\/assets\/img\/references\/illustrations\/[a-z-]+\.svg$/.test(row.path)||
   !fs.existsSync(new URL('..'+row.path,import.meta.url))||
   row.width!==960||row.height!==640||row.alt.length!==3||!row.alt.every(Boolean)||
   row.sourceStatus!=='original-photo-unavailable-or-rights-unresolved'||
   row.credit!=='BANHALMI Photography · AI-assisted original vector illustration')
  throw Error('Invalid original editorial illustration: '+row.id);
 ids.add(row.id);paths.set(row.oldPath,row);paths.set(row.path,row);
}
export function illustrationForPath(path){
 if(typeof path!=='string')return;
 try{return paths.get(new URL(path,'https://www.banhalmiphotography.com').pathname);}catch{return;}
}
export function illustrationForMedia(fragment){
 const src=fragment.match(/<img\b[^>]*\bsrc="([^"]+)"/i)?.[1];
 return illustrationForPath(src);
}
export function illustrationImage(row,i,base='https://www.banhalmiphotography.com'){
 return {'@type':'ImageObject',contentUrl:base+row.path,width:row.width,height:row.height,
  encodingFormat:'image/svg+xml',name:illustrationLabel[i]+': '+row.alt[i],caption:illustrationLabel[i],creditText:row.credit};
}
// Replace only the explicitly reviewed legacy placeholders in the machine
// projections. Original source credits remain on the publication records;
// no photo creator, license, source-isBasedOn or foreign thumbnail is
// inherited by the independently drawn graphic.
export function projectReferenceIllustrations(value,i){
 if(Array.isArray(value))return value.map(v=>projectReferenceIllustrations(v,i));
 if(!value||typeof value!=='object')return value;
 if(value['@type']==='ImageObject'){
  const row=illustrationForPath(value.contentUrl);
  if(row)return illustrationImage(row,i);
 }
 return Object.fromEntries(Object.entries(value).filter(([k,v])=>!(k==='thumbnailUrl'&&illustrationForPath(v)))
  .map(([k,v])=>[k,projectReferenceIllustrations(v,i)]));
}
