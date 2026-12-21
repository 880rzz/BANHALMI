import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {createHash} from "node:crypto";
const pages=["fine-art/index.html","de-at/fine-art/index.html","hu/muveszi-fotografia/index.html"];
const expectedHero="/assets/img/fine-art/hero/fine-art-hero-960.webp";
const expectedImageCount=31;
const suppliedStems=["beach-dance","black-dress-stone-window","waterfront-dance","fence-fashion-portrait","tree-side-portrait","low-key-eyewear-portrait","flat-cap-portrait","seated-eyewear-portrait","woman-and-child-portrait","branches-portrait","knit-hat-and-cup-portrait","straw-hat-portrait","colourful-night-portrait","closed-eyes-portrait","open-hoodie-studio-portrait","fractured-reflection-portrait","warm-sunglasses-portrait","violet-eyewear-portrait"];
const supplied=suppliedStems.map(name=>"/assets/img/fine-art/service-gallery/banhalmi-fine-art-"+name+".webp");
const removedPublic=[
 "/assets/img/fine-art/archive-extended/banhalmi-art-archive-19-monochrome-intimate-portrait.webp",
 ...["06-vertical-deep","08-vertical-balanced","10-vertical-deep","22-vertical-deep"].map(name=>"/assets/img/fine-art/service-gallery/banhalmi-fine-art-study-"+name+".webp"),
];
let baseline=null;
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
 const publicGallery=section.match(/<div[^>]*data-universal-gallery-scope="public-art"[^>]*>([\s\S]*?)<\/div>/)?.[1]||"";
 assert.ok(publicGallery,page+": missing single public gallery");
 assert.equal((section.match(/data-universal-gallery-scope=/g)||[]).length,1,page+": only one gallery scope belongs on the service page");
 assert.doesNotMatch(html,/data-age-restricted|adult-artistic-work|scope="adult-art"|\/age-preview\/|"requiredMinAge":18|"contentRating":"18\+"|>18\+<|aria-labelledby="age-verification-title"/,page+": service HTML still offers age-gated content");
 const paths=[...publicGallery.matchAll(/data-lightbox-src="([^"]+)"/g)].map(m=>m[1]);
 const sources=[...section.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gi)].map(m=>m[1]);
 assert.equal(paths.length,expectedImageCount,page+": selected public roster count changed");
 assert.equal(createHash("sha256").update(paths.join("\n")).digest("hex"),"99ce57b3d41997e1dd41b85cac25494ebe9b608e010688825ca276d126f900a1",page+": reviewed public lightbox order changed");
 assert.doesNotMatch(html,/SN 365_7_23_01_07|COMMIT TO SOMETHING|9E0E9A75-15BF-48E8-A7C7-1B16E301A3AC/,page+": held artwork and the skipped duplicate upload must stay out");
 assert.deepEqual(sources,paths,page+": public image source and lightbox order diverge");
 assert.deepEqual(paths.filter(path=>supplied.includes(path)).toSorted(),supplied.toSorted(),page+": owner-supplied photographs must each appear once");
 assert.doesNotMatch(paths.map(path=>supplied.includes(path)?"N":"O").join(""),/NNN|OOO/,page+": newer and earlier portraits should remain mixed");
 const expectedOlder=["study-03","study-04","study-15","study-18","study-01","archive-04","archive-05","archive-12","archive-13","archive-14","archive-15","archive-16","archive-21"];
 const olderPaths=paths.filter(path=>!supplied.includes(path));
 assert.deepEqual(olderPaths.map(path=>path.match(/\b(?:archive|study)-\d+/)?.[0]).toSorted(),expectedOlder.toSorted(),page+": reviewed set of earlier people-led compositions changed");
 for(const n of ["02","06","08","10","11","20","23","24","25","26","27","28","29","31"]){
  assert.ok(!html.includes("/assets/img/fine-art/archive-extended/banhalmi-art-archive-"+n+"-"),page+": scene-led photo still appears in HTML or meta data");
 }
 for(const path of supplied){
  const thumbnail=[...publicGallery.matchAll(/<img\b[^>]*>/g)].map(m=>m[0]).find(tag=>tag.includes('src="'+path+'"'));
  assert.ok(thumbnail&&thumbnail.includes('loading="lazy"')&&/width="\d+" height="\d+" alt="[^"]+"/.test(thumbnail),page+": supplied photo must keep native geometry and accessible copy");
  const native=Number(thumbnail.match(/\bwidth="(\d+)"/)?.[1]);
 for(const size of [480,800]){
   const file=path.replace(/\.webp$/,"-"+size+"w.webp");
   assert.equal(thumbnail.includes(file+" "+size+"w"),size<native,page+": must provide responsive widths without upscaling "+file);
  }
 }

 for(const path of paths)assert.ok(existsSync(path.slice(1)),page+": missing public image "+path);
 for(const path of removedPublic){
  assert.ok(!html.includes(path.slice(0,-".webp".length)),page+": removed image still present in page metadata or HTML: "+path);
  assert.ok(existsSync(path.slice(1)),page+": change must not remove the stored source asset: "+path);
 }
 if(!baseline)baseline=paths;
 else assert.deepEqual(paths,baseline,page+": gallery order differs across languages");
 const graphs=[...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
 const heroSchema=graphs.find(x=>x["@type"]==="ImageObject"&&x.representativeOfPage);
 assert.equal(new URL(heroSchema.contentUrl).pathname,"/assets/img/fine-art/hero/fine-art-hero.webp",page+": representative hero must remain intact");
 const og=html.match(/<meta\b(?=[^>]*\bproperty="og:image")[^>]*>/)?.[0].match(/\bcontent="([^"]+)"/)?.[1];
 assert.equal(new URL(og).pathname,expectedHero,page+": OG hero must remain intact");
 const galleryGraphs=graphs.filter(x=>x["@type"]==="ImageGallery");
 assert.equal(galleryGraphs.length,2,page+": both public structured selections must remain");
 const graphPaths=galleryGraphs.flatMap(g=>g.associatedMedia.map(x=>new URL(x.contentUrl).pathname));
 assert.equal(graphPaths.length,29,page+": retained gallery graph inventory changed");
 assert.equal(new Set(graphPaths).size,29,page+": gallery graph media duplicated");
 for(const path of graphPaths)assert.ok(paths.includes(path),page+": structured gallery contains media not in the visible roster: "+path);
 console.log(page+": 31 people-led public images, hero, structured media and locale parity verified");
}

// Only sanitized WebP is published, never the owner's source JPEG or embedded EXIF/GPS/IPTC/XMP.
for(const path of supplied)for(const suffix of (path.endsWith("closed-eyes-portrait.webp")?["","-480w"]:["","-480w","-800w"])){
 const file=path.replace(/\.webp$/,suffix+".webp");
 const bytes=readFileSync(file.slice(1));
 if(path.endsWith("closed-eyes-portrait.webp"))assert.ok(!existsSync(path.replace(/\.webp$/,"-800w.webp").slice(1)),file+": 745px source must not be upscaled");
 assert.equal(bytes.toString("ascii",0,4),"RIFF",file);
 assert.equal(bytes.toString("ascii",8,12),"WEBP",file);
 for(let offset=12;offset+8<=bytes.length;){
  const tag=bytes.toString("ascii",offset,offset+4), span=bytes.readUInt32LE(offset+4);
  assert.ok(!["EXIF","XMP ","ICCP","IPTC"].includes(tag),file+": unintended embedded metadata "+tag);
  offset+=8+span+(span%2);
 }
}
// Ensure gallery navigation and keyboard shortcuts cannot bypass the 18+ gate.
const lightboxScript=readFileSync("assets/js/main.js","utf8");
assert.match(lightboxScript,/activeGallery=g\.hasAttribute\('data-universal-gallery-scope'\)\?g:null/, "scoped gallery selection must be opt-in");
assert.match(lightboxScript,/activeGallery\?\[activeGallery\]:galleries/, "public lightbox navigation must stay in the same scope");
const manifest=JSON.parse(readFileSync("data/fine-art-archive.json","utf8"));
const corrected=manifest.associatedMedia.find(x=>x.id==="fine-art-archive-19");
assert.equal(corrected?.file,removedPublic[0],"manifest must retain the source path independent of the service gallery");
assert.ok(!corrected.ageRestricted&&!corrected.previewFile,"service gallery cut must not reclassify the source archive portrait");
assert.equal(manifest.associatedMedia.filter(x=>x.ageRestricted).length,2,"other protected archive pictures must remain protected");
assert.match(readFileSync("glamour/index.html","utf8"),/window\.location\.replace\("https:\/\/www\.banhalmiphotography\.com\/fine-art\/"\+window\.location\.hash\)/,"old English gallery fragment must survive the redirect");
assert.match(lightboxScript,/function requestOpen\(index,trigger\)[\s\S]*?isRestricted\(items\[index\]\)&&!ageVerified[\s\S]*?showAgeDialog\(index,trigger\|\|items\[index\]\)/,"restricted image must be gated before opening");
assert.match(lightboxScript,/universal-lightbox-next[^\n]*requestOpen\(current\+1\)/,"next control must pass through age gate");
assert.match(lightboxScript,/universal-lightbox-prev[^\n]*requestOpen\(current-1\)/,"previous control must pass through age gate");
assert.match(lightboxScript,/e\.key===\x27ArrowRight\x27\)requestOpen\(current\+1\)/,"keyboard next must pass through age gate");
assert.match(lightboxScript,/e\.key===\x27ArrowLeft\x27\)requestOpen\(current-1\)/,"keyboard previous must pass through age gate");
console.log("Independent archive manifest and existing shared lightbox safeguards verified");
