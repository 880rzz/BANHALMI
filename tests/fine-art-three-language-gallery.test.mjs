import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
// Execute the exact migrated roster + localized published/license/schema parity contracts.
import "./retired-fine-art-gallery-migration.test.mjs";

const host="https://www.banhalmiphotography.com";
const migrations=[
  ["fine-art/index.html","/portrait/","/lifestyle/","https://www.banhalmi.art/#works"],
  ["hu/muveszi-fotografia/index.html","/hu/portre/","/hu/brand/","https://www.banhalmi.art/hu/#works"],
  ["de-at/fine-art/index.html","/de-at/portrait/","/de-at/brand/","https://www.banhalmi.art/de-at/#works"]
];
const keepStoredButNeverPublish=[
 "/assets/img/fine-art/archive-extended/banhalmi-art-archive-19-monochrome-intimate-portrait.webp",
 ...["06-vertical-deep","08-vertical-balanced","10-vertical-deep","22-vertical-deep","01-horizontal-light"].map(name=>"/assets/img/fine-art/service-gallery/banhalmi-fine-art-study-"+name+".webp"),
];
for(const filename of keepStoredButNeverPublish)assert.ok(existsSync(filename.slice(1)),filename+": the archived binary must not be deleted or reclassified by service retirement");
for(const [bridge,portrait,brand,archive] of migrations){
 const html=readFileSync(bridge,"utf8");
 const fallback=html.match(/<meta\s+http-equiv="refresh"\s+content="0;url=([^"]+)"/i)?.[1];
 assert.equal(new URL(fallback,host).href,host+portrait,bridge+": legacy path must reach the same-language Portrait service");
 assert.ok(html.includes('rel="canonical" href="'+host+portrait+'"'),bridge+": canonical destination mismatch");
 assert.doesNotMatch(html,/application\/ld\+json|data-service-gallery|data-age-restricted|adult-artistic-work|\/age-preview\/|[?&]service=fine-art/,bridge+": old commercial gallery or booking cannot remain");
 const mapping=JSON.parse(html.match(/var d=(\{[^\n]*?\});if\(Object/)[1]);
 for(const key of ["#professional-portfolio","#artist-packages-guide"]){
  const destination=new URL(mapping[key],host);
  assert.equal(destination.href,host+portrait+"#professional-portfolio");
  assert.ok(readFileSync(portrait.slice(1)+"index.html","utf8").includes('id="professional-portfolio"'));
 }
 for(const key of ["#art-directed-concept","#art-directed-concept-title"]){
  const destination=new URL(mapping[key],host);
  assert.equal(destination.href,host+brand+"#art-directed-concept");
  assert.ok(readFileSync(brand.slice(1)+"index.html","utf8").includes('id="art-directed-concept"'));
 }
 for(const key of ["#private-conversation","#personal-fine-art","#selected-artistic-work","#fine-art-selected-work","#extended-archive"]){
  assert.equal(mapping[key],archive,bridge+": archive fragment must keep its independent localized ART destination");
 }
 for(const page of [portrait,brand]){
  const active=readFileSync(page.slice(1)+"index.html","utf8");
  for(const path of keepStoredButNeverPublish)assert.ok(!active.includes(path.slice(0,-5)),page+": a withheld image must not appear in active gallery or schema "+path);
  assert.doesNotMatch(active,/SN 365_7_23_01_07|COMMIT TO SOMETHING|banhalmi-fine-art-woman-and-child-portrait|IMG_7168\.jpg|9E0E9A75-15BF-48E8-A7C7-1B16E301A3AC/,page+": privacy-held or duplicate upload must stay out");
 }
}
assert.match(readFileSync("glamour/index.html","utf8"),/window\.location\.replace\("https:\/\/www\.banhalmiphotography\.com\/portrait\/"\+window\.location\.hash\)/,"old English gallery fragment must survive the localized redirect");
assert.ok(!existsSync("assets/img/fine-art/service-gallery/banhalmi-fine-art-woman-and-child-portrait.webp"),"the privacy-held family portrait must not enter the published tree");
const suppliedStems=["beach-dance","black-dress-stone-window","waterfront-dance","fence-fashion-portrait","tree-side-portrait","low-key-eyewear-portrait","flat-cap-portrait","seated-eyewear-portrait","pink-haired-street-portrait","branches-portrait","knit-hat-and-cup-portrait","straw-hat-portrait","colourful-night-portrait","closed-eyes-portrait","open-hoodie-studio-portrait","fractured-reflection-portrait","warm-sunglasses-portrait","violet-eyewear-portrait","table-violin-portrait","curve-of-light-portrait","backlit-profile-portrait","red-umbrella-portrait","alley-beige-coat-portrait","windblown-close-up-portrait","longboard-city-portrait","curly-haired-upward-gaze-portrait"];
const supplied=suppliedStems.map(name=>"/assets/img/fine-art/service-gallery/banhalmi-fine-art-"+name+".webp");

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
assert.equal(corrected?.file,keepStoredButNeverPublish[0],"manifest must retain the source path independent of the service gallery");
assert.ok(!corrected.ageRestricted&&!corrected.previewFile,"service gallery cut must not reclassify the source archive portrait");
assert.equal(manifest.associatedMedia.filter(x=>x.ageRestricted).length,2,"other protected archive pictures must remain protected");
assert.match(lightboxScript,/function requestOpen\(index,trigger\)[\s\S]*?isRestricted\(items\[index\]\)&&!ageVerified[\s\S]*?showAgeDialog\(index,trigger\|\|items\[index\]\)/,"restricted image must be gated before opening");
assert.match(lightboxScript,/universal-lightbox-next[^\n]*requestOpen\(current\+1\)/,"next control must pass through age gate");
assert.match(lightboxScript,/universal-lightbox-prev[^\n]*requestOpen\(current-1\)/,"previous control must pass through age gate");
assert.match(lightboxScript,/e\.key===\x27ArrowRight\x27\)requestOpen\(current\+1\)/,"keyboard next must pass through age gate");
assert.match(lightboxScript,/e\.key===\x27ArrowLeft\x27\)requestOpen\(current-1\)/,"keyboard previous must pass through age gate");
console.log("Independent archive manifest and existing shared lightbox safeguards verified");
