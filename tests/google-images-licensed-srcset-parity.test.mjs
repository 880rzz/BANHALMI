import assert from 'node:assert/strict';
import fs from 'node:fs';
const routes=["portrait/index.html","hu/portre/index.html","de-at/portrait/index.html","lifestyle/index.html","hu/brand/index.html","de-at/brand/index.html","fine-art/index.html","hu/muveszi-fotografia/index.html","de-at/fine-art/index.html","event-photography/index.html","hu/rendezvenyfotozas/index.html","de-at/eventfotografie/index.html"];
for(const rel of routes){
 const html=fs.readFileSync(rel,'utf8');
 const valid=new Set();
 for(const s of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  const walk=v=>{if(Array.isArray(v))return v.forEach(walk);if(v&&typeof v==='object'){if((v['@type']==='ImageObject'||Array.isArray(v['@type'])&&v['@type'].includes('ImageObject'))&&v.license&&v.contentUrl)valid.add(v.contentUrl.replace('https://www.banhalmiphotography.com',''));for(const [k,x] of Object.entries(v))if(k!=='@context')walk(x)}};
  try{walk(JSON.parse(s[1]))}catch{}
 }
 let matched=0;
 for(const m of html.matchAll(/<img\b[^>]*>/g)){
  const tag=m[0];const src=tag.match(/\bsrc="([^"]+)"/)?.[1]||'';const srcset=tag.match(/\bsrcset="([^"]+)"/)?.[1]||'';
  if(!srcset||!src.startsWith('/assets/img/'))continue;
  if(src.endsWith('-480w.webp')){
   const ori=src.replace(/-480w\.webp$/,'.webp');
   assert.ok(!valid.has(ori),rel+': licensed original must be src fallback instead of -480w variant '+src);
  }
  if(valid.has(src)&&srcset.includes(src+' '))matched++;
 }
 assert.ok(matched>=3,rel+': source/schema/srcset parity lost');
}
console.log('Professional 12/12 licensed canonical image fallback / responsive srcset source parity PASS');

// The selected panel image and the former sports hero retain separate source identities.
for (const [home,page] of [
 ['index.html','event-photography/index.html'],
 ['hu/index.html','hu/rendezvenyfotozas/index.html'],
 ['de-at/index.html','de-at/eventfotografie/index.html']
]){
 const homeHtml=fs.readFileSync(home,'utf8');
 const pageHtml=fs.readFileSync(page,'utf8');
 const panel='/assets/img/events/gallery/events-gallery-14';
 const race='/assets/img/events/hero/events-hero';
 const hero=pageHtml.match(/<figure[^>]+class="service-hero-image editorial-hero"[^>]*>[\s\S]*?<\/figure>/)?.[0]||'';
 const gallery=pageHtml.match(/<button[^>]+data-lightbox-src="\/assets\/img\/events\/hero\/events-hero\.webp"[^>]*>[\s\S]*?<\/button>/g)||[];
 assert.ok(homeHtml.includes(panel+'-480w.webp'),home+': selected image used for the card');
 assert.ok(hero.includes('src="'+panel+'.webp"'),page+': selected photo must be the actual hero fallback');
 assert.ok(!hero.includes(race),page+': former hero must not appear in the responsive hero set');
 assert.equal(gallery.length,1,page+': former hero appears once in the photo gallery');
 assert.ok(gallery[0].includes('src="'+race+'.webp"'),page+': gallery opens the same old photo it shows');
 assert.ok(!pageHtml.includes('data-lightbox-src="'+panel+'.webp"'),page+': selected photo no longer duplicated in the gallery');
}

// Share previews identify the same photograph actually rendered by the service hero.
for(const rel of routes){
 const html=fs.readFileSync(rel,'utf8');
 const figure=html.match(/<figure[^>]+(?:service-hero-image|editorial-hero)[^>]*>[\s\S]*?<\/figure>/)?.[0];
 const img=figure?.match(/<img\b[^>]*>/)?.[0];
 const src=img?.match(/\bsrc="([^"]+)"/)?.[1];
 assert.ok(src,rel+': a local hero photograph exists');
 const metadata=new Map([...html.matchAll(/<meta\b[^>]*>/g)].map(([tag])=>{
  const key=tag.match(/\b(?:property|name)="([^"]+)"/)?.[1];
  return [key,tag.match(/\bcontent="([^"]*)"/)?.[1]];
 }));
 const address='https://www.banhalmiphotography.com'+src;
 assert.equal(metadata.get('og:image'),address,rel+': Open Graph uses current hero');
 assert.equal(metadata.get('twitter:image'),address,rel+': X preview uses current hero');
 assert.ok(metadata.get('og:image:alt')?.length>10,rel+': descriptive image alternative');
}
