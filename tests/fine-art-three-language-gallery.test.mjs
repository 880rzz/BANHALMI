import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {createHash} from "node:crypto";
const pages=["fine-art/index.html","de-at/fine-art/index.html","hu/muveszi-fotografia/index.html"];
const expectedHero="/assets/img/fine-art/hero/fine-art-hero-960.webp";
const expectedImageCount=46;
const expectedRestrictedCount=14;
const clearedPaths=[
 "/assets/img/fine-art/archive-extended/banhalmi-art-archive-19-monochrome-intimate-portrait.webp",
 "/assets/img/fine-art/service-gallery/banhalmi-fine-art-study-22-vertical-deep.webp",
];
let baseline=null;
let restrictedBaseline=null;
for(const page of pages){
 const html=readFileSync(page,"utf8");
 const hero=html.match(/<img\b[^>]*fetchpriority="high"[^>]*>/i)?.[0]||"";
 assert.ok(hero.includes(expectedHero),page+": unexpected hero");
 assert.ok(existsSync(expectedHero.slice(1)),page+": missing hero asset");
 const section=html.match(/<section\b[^>]*class="[^"]*service-gallery-section[^"]*"[^>]*>[\s\S]*?<\/section>/i)?.[0]||"";
 assert.ok(section,page+": missing visible gallery section");
 assert.match(section,/id="fine-art-selected-work"/,page+": published gallery anchor must resolve");
 assert.ok(html.indexOf("data-service-approach")<html.indexOf("data-service-decisions"),page+": approach precedes service decisions");
 assert.ok(html.indexOf("data-service-decisions")<html.indexOf('id="fine-art-selected-work"'),page+": decisions must remain before the gallery");
 assert.ok(html.includes('href="#fine-art-selected-work"'),page+": accessible gallery shortcut missing");
 const restore=(kind)=>section.match(new RegExp(`<div[^>]*data-universal-gallery-scope="${kind}"[^>]*>([\\s\\S]*?)<\\/div>`))?.[1]||"";
 const publicGallery=restore("public-art"), adultGallery=restore("adult-art");
 assert.ok(publicGallery&&adultGallery,page+": split gallery scopes missing");
 assert.doesNotMatch(publicGallery,/data-age-restricted|\/age-preview\//,page+": public gallery must not contain guarded items");
 const paths=[...publicGallery.matchAll(/data-lightbox-src="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(paths.length,32,page+": historical public gallery count must match reviewed roster");
 assert.equal(createHash("sha256").update(paths.join("\n")).digest("hex"),"d51304b9d00ee8fa38b1032e13f7eb53b52f327cfb19069ec25d09f121df2c91",page+": historic public original order changed");
 for(const src of clearedPaths){assert.ok(paths.includes(src)&&publicGallery.includes('src="'+src+'"'),page+": restored original missing "+src);}
 assert.equal((adultGallery.match(/data-age-restricted="true"/g)||[]).length,14,page+": every adult tile must still be gated");
 const sources=[...section.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gi)].map(m=>m[1]);
 assert.equal(sources.length,expectedImageCount,page+": gallery image count regression");
 const buttons=[...section.matchAll(/<button\b[^>]*\bdata-lightbox-src="([^"]+)"[^>]*>/gi)];
 assert.equal(buttons.length,expectedImageCount,page+": gallery/lightbox trigger count mismatch");
 const restricted=buttons.filter(m=>/data-age-restricted="true"/.test(m[0]));
 assert.equal(restricted.length,expectedRestrictedCount,page+": age-gated count regression");
 for(const m of buttons){
  const src=m[1];
  if(src.startsWith("/"))assert.ok(existsSync(src.slice(1)),page+": missing full-resolution gallery image "+src);
 }
 for(const m of restricted){
  const src=m[1];
  assert.ok(!src.includes("/age-preview/"),page+": age-gated lightbox points to preview rather than full image");
 }
 const previewSources=sources.filter(src=>src.includes("/age-preview/"));
 assert.equal(previewSources.length,expectedRestrictedCount,page+": restricted previews missing");
 if(!restrictedBaseline)restrictedBaseline=restricted.map(m=>m[1]);
 else assert.deepEqual(restricted.map(m=>m[1]),restrictedBaseline,page+": age-gated full-image order differs across languages");
 for(const src of sources)if(src.startsWith("/"))assert.ok(existsSync(src.slice(1)),page+": missing gallery image "+src);
 if(!baseline)baseline=sources;
 else assert.deepEqual(sources,baseline,page+": gallery image order differs across languages");
 console.log(page+": gallery "+sources.length+" images, "+restricted.length+" age-gated, hero and parity verified");
}

// Ensure gallery navigation and keyboard shortcuts cannot bypass the 18+ gate.
const lightboxScript=readFileSync("assets/js/main.js","utf8");
assert.match(lightboxScript,/activeGallery=g\.hasAttribute\('data-universal-gallery-scope'\)\?g:null/, "scoped gallery selection must be opt-in");
assert.match(lightboxScript,/activeGallery\?\[activeGallery\]:galleries/, "public lightbox navigation must stay in the same scope");
const manifest=JSON.parse(readFileSync("data/fine-art-archive.json","utf8"));
const corrected=manifest.associatedMedia.find(x=>x.id==="fine-art-archive-19");
assert.equal(corrected?.file,clearedPaths[0],"manifest must retain the exact original path for restored public art");
assert.ok(!corrected.ageRestricted&&!corrected.previewFile,"manifest must not classify the restored public archive portrait as adult");
assert.equal(manifest.associatedMedia.filter(x=>x.ageRestricted).length,2,"other protected archive pictures must remain protected");
assert.match(readFileSync("glamour/index.html","utf8"),/window\.location\.replace\("https:\/\/www\.banhalmiphotography\.com\/fine-art\/"\+window\.location\.hash\)/,"old English gallery fragment must survive the redirect");
assert.match(lightboxScript,/function requestOpen\(index,trigger\)[\s\S]*?isRestricted\(items\[index\]\)&&!ageVerified[\s\S]*?showAgeDialog\(index,trigger\|\|items\[index\]\)/,"restricted image must be gated before opening");
assert.match(lightboxScript,/universal-lightbox-next[^\n]*requestOpen\(current\+1\)/,"next control must pass through age gate");
assert.match(lightboxScript,/universal-lightbox-prev[^\n]*requestOpen\(current-1\)/,"previous control must pass through age gate");
assert.match(lightboxScript,/e\.key===\x27ArrowRight\x27\)requestOpen\(current\+1\)/,"keyboard next must pass through age gate");
assert.match(lightboxScript,/e\.key===\x27ArrowLeft\x27\)requestOpen\(current-1\)/,"keyboard previous must pass through age gate");
console.log("18+ gate and gallery navigation source contracts verified");
