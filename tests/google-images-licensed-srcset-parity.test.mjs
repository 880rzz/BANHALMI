import assert from 'node:assert/strict';
import fs from 'node:fs';
const routes=["portrait/index.html","hu/portre/index.html","de-at/portrait/index.html","lifestyle/index.html","hu/brand/index.html","de-at/brand/index.html","event-photography/index.html","hu/rendezvenyfotozas/index.html","de-at/eventfotografie/index.html"];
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
console.log(`Professional ${routes.length}/${routes.length} active service pages: licensed canonical image fallback / responsive srcset source parity PASS`);

// The owner-supplied square homepage image stays separate from the existing
// Event social preview and native local reel thumbnail.
for (const [home,page] of [
 ['index.html','event-photography/index.html'],
 ['hu/index.html','hu/rendezvenyfotozas/index.html'],
 ['de-at/index.html','de-at/eventfotografie/index.html']
]){
 const homeHtml=fs.readFileSync(home,'utf8');
 const pageHtml=fs.readFileSync(page,'utf8');
 const panel='/assets/img/events/gallery/events-gallery-14';
 const race='/assets/img/events/hero/events-hero';
 const hero=pageHtml.match(/<section\b[^>]*data-event-hero[^>]*>[\s\S]*?<\/section>/)?.[0]||'';
 const gallery=pageHtml.match(/<button[^>]+data-lightbox-src="\/assets\/img\/events\/hero\/events-hero\.webp"[^>]*>[\s\S]*?<\/button>/g)||[];
 const newCard='/assets/img/events/homepage/event-homepage-square-960.webp';
 const homeCard=homeHtml.match(/<img[^>]*event-homepage-square-960\.webp[^>]*>/)?.[0]||'';
 const rawRights=homeHtml.match(/<script[^>]+data-banhalmi-home-event-rights="true"[^>]*>([\s\S]*?)<\/script>/)?.[1];
 assert.ok(rawRights,home+': home event rights graph exists');
 const rights=JSON.parse(rawRights)['@graph'];
 assert.equal(rights.length,2,home+': both actual responsive photo files are licensed');
 for(const size of [480,960]){
  const imgPath='/assets/img/events/homepage/event-homepage-square-'+size+'.webp';
  const record=rights.find(x=>x.contentUrl==='https://www.banhalmiphotography.com'+imgPath);
  assert.ok(record&&record.width===size&&record.height===size,home+': exact responsive dimensions');
  assert.equal(record.license,'https://www.banhalmiphotography.com/terms-conditions/');
  assert.equal(record.acquireLicensePage,'https://www.banhalmiphotography.com/requestaquote/');
  assert.equal(record.creator['@id'],'https://www.banhalmi.art/#about');
  assert.equal(record.copyrightHolder['@id'],'https://www.banhalmi.art/#about');
  const bytes=fs.readFileSync(imgPath.slice(1)).toString('utf8');
  assert.ok(bytes.includes('<xmpRights:WebStatement>'+record.license+'</xmpRights:WebStatement>')&&bytes.includes('<plus:LicensorURL>'+record.acquireLicensePage+'</plus:LicensorURL>'),home+': exact embedded XMP license metadata');
 }

 assert.ok(homeCard.includes('src="'+newCard+'"')&&homeCard.includes('width="960" height="960"')&&homeCard.includes('event-homepage-square-480.webp 480w'),home+': approved square homepage photo and responsive fallback');
 const poster='/assets/img/video/banhalmi-event-showreel-poster.webp';
 const mp4='/assets/video/banhalmi-event-showreel.mp4';
 const video=hero.match(/<video\b[^>]*data-event-native-player[^>]*>/)?.[0]||'';
 assert.ok(hero.includes('id="event-film"')&&video.includes('poster="'+poster+'"'),page+': the uploaded poster occupies the event hero');
 for(const mode of ['controls','playsinline','preload="none"']) assert.ok(video.includes(mode),page+': native control '+mode);
 assert.doesNotMatch(video,/\b(?:autoplay|disablepictureinpicture|controlslist)\b/,page+': no autoplay or hidden fullscreen controls');
 assert.ok(hero.includes('<source src="'+mp4+'" type="video/mp4">'),page+': own MP4 source');
 assert.doesNotMatch(pageHtml,/WtcqlkGnmmY|event-showreel-dialog|event-showreel\.js/,page+': the superseded YouTube modal is not mounted');
 const film=JSON.parse(pageHtml.match(/<script[^>]+data-banhalmi-event-film="true"[^>]*>([\s\S]*?)<\/script>/)[1]);
 assert.equal(film.thumbnailUrl,'https://www.banhalmiphotography.com'+poster,page+': structured poster');
 assert.equal(film.contentUrl,'https://www.banhalmiphotography.com'+mp4,page+': structured native media');
 assert.ok(!hero.includes(panel)&&!hero.includes(race),page+': neither static photo should occupy the reel hero slot');
 assert.match(pageHtml,/<link[^>]*data-banhalmi-lcp-preload[^>]*href="\/assets\/img\/video\/banhalmi-event-showreel-poster\.webp"/,page+': only the actual new hero poster is preloaded');
 assert.equal(gallery.length,1,page+': former hero appears once in the photo gallery');
 assert.ok(gallery[0].includes('src="'+race+'.webp"'),page+': gallery opens the same old photo it shows');
 assert.ok(!pageHtml.includes('data-lightbox-src="'+panel+'.webp"'),page+': selected photo no longer duplicated in the gallery');
}

// Share previews track static hero photos; Event retains its approved panel still for social cards.
for(const rel of routes){
 const html=fs.readFileSync(rel,'utf8');
 const figure=html.match(/<figure[^>]+(?:service-hero-image|editorial-hero)[^>]*>[\s\S]*?<\/figure>/)?.[0];
 const img=figure?.match(/<img\b[^>]*>/)?.[0];
 const src=html.includes('data-event-hero-showreel')?'/assets/img/events/gallery/events-gallery-14.webp':img?.match(/\bsrc="([^"]+)"/)?.[1];
 assert.ok(src,rel+': a local social preview image exists');
 const metadata=new Map([...html.matchAll(/<meta\b[^>]*>/g)].map(([tag])=>{
  const key=tag.match(/\b(?:property|name)="([^"]+)"/)?.[1];
  return [key,tag.match(/\bcontent="([^"]*)"/)?.[1]];
 }));
 const address='https://www.banhalmiphotography.com'+src;
 assert.equal(metadata.get('og:image'),address,rel+': Open Graph uses the service preview image');
 assert.equal(metadata.get('twitter:image'),address,rel+': X uses the same service preview image');
 assert.ok(metadata.get('og:image:alt')?.length>10,rel+': descriptive image alternative');
}
