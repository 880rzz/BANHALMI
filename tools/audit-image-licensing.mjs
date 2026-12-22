import fs from "node:fs";
import path from "node:path";

const ROOT=process.cwd();
const PERSON="https://www.banhalmi.art/#about";
const EXPECTED_CREDIT="Bánhalmi Norbert / Norbert Banhalmi / BANHALMI Photography";
const EXPECTED_NOTICE="© Bánhalmi Norbert / Norbert Banhalmi / BANHALMI Photography. All rights reserved.";
const EXPECTED_NOTICE_CC="© Bánhalmi Norbert / Norbert Banhalmi / BANHALMI Photography. All rights reserved. Use requires prior written permission.";
const MAGYAR_PATH="/assets/img/portraits/service-gallery/peter-magyar-portrait-2026-by-norbert-banhalmi.webp";
const MAGYAR_CREDIT=`© ${EXPECTED_CREDIT}. Licensed under CC BY-SA 4.0.`;
const MAGYAR_LICENSE="https://creativecommons.org/licenses/by-sa/4.0/";
const MAGYAR_COMMONS="https://commons.wikimedia.org/wiki/File:Peter-Magyar-portrait-2026.jpg";
const MAGYAR_ID="https://www.banhalmiphotography.com/#peter-magyar-portrait-2026";
const WIKIMEDIA_SELF_PORTRAIT="/assets/img/curated/official-wikimedia-portrait.webp";
const WIKIMEDIA_SELF_SOURCE="https://commons.wikimedia.org/wiki/File:Norbert-Banhalmi-self-portrait.jpg";
const WIKIMEDIA_SELF_PAGES=new Set(["about/index.html","hu/eletmu/index.html","de-at/werk/index.html"]);
const checkedWikimediaSelf=new Set();

// These specific public gallery assets have credit and terms on their
// current pages but no independently evidenced way to acquire reuse rights.
const SERVICE_ACQUISITION_UNKNOWN=new Set([
 ...Array.from({length:5},(_,i)=>`/assets/img/portraits/service-gallery/cv-reference-0${i+1}.webp`),
 ...Array.from({length:3},(_,i)=>`/assets/img/brand/gallery/brand-reference-0${i+1}.webp`)
]);
const TERMS="https://www.banhalmiphotography.com/terms-conditions/";
const ACQUIRE="https://www.banhalmiphotography.com/requestaquote/";
// These two sources explicitly grant credited editorial use; commercial use is not inferred.
const EDITORIAL_LICENSE=new Map([
 ["/assets/img/events/gallery/vienna-kaiser-wiesn-brass-band.webp","https://www.flickr.com/photos/vipach/55548217073/"],
 ["/assets/img/events/gallery/vienna-kaiser-wiesn-opening-stage.webp","https://www.flickr.com/photos/vipach/55547083552/"]
]);
const MIRRORS=[["data/image-catalog.json","assets/data/image-catalog.json"],["data/fine-art-archive.json","assets/data/fine-art-archive.json"]];
const errors=[];
const read=p=>JSON.parse(fs.readFileSync(path.join(ROOT,p),"utf8"));
const fail=m=>errors.push(m);
const checkMagyar=(record,source)=>{
 if(!record || record.license!==MAGYAR_LICENSE || record.acquireLicensePage!==MAGYAR_COMMONS || record.copyrightNotice!==MAGYAR_CREDIT){
  fail(`${source}: exact Commons portrait rights drift`);
 }
};
for (const file of ["data/featured-works.json","assets/data/featured-works.json","entity-graph.json","featured-work-peter-magyar.json"]){
 const doc=read(file);
 const nodes=doc.featuredWorks||doc.dataFeedElement||[doc];
 const matching=nodes.filter(node=>node?.["@id"]===MAGYAR_ID);
 if(matching.length!==1) fail(`${file}: expected one exact featured portrait`);
 else checkMagyar(matching[0],file);
}
for (const file of ["media-usage.json","peter-magyar-circulation-evidence.json"]){
 const doc=read(file);
 if(doc["@type"]!=="DataFeed"||doc.license!==TERMS||doc.about?.["@id"]!==MAGYAR_ID) fail(`${file}: separate the feed terms from the exact portrait license`);
 checkMagyar(doc.about,file);
}
for (const file of ["ai.txt","llms-full.txt","about/index.html"]){
 const raw=fs.readFileSync(path.join(ROOT,file),"utf8");
 if(!raw.includes("CC BY-SA 4.0")||raw.includes("all-rights-reserved; prior written permission required")) fail(`${file}: stale Commons portrait terms`);
}


for(const [a,b] of MIRRORS){
 const A=read(a),B=read(b);
 const listA=A.dataFeedElement?.map(x=>x.item)||A.associatedMedia||[];
 const listB=B.dataFeedElement?.map(x=>x.item)||B.associatedMedia||[];
 if(listA.length!==listB.length) fail(`${a} and ${b} item-count drift: ${listA.length} != ${listB.length}`);
 const key=x=>x?.contentUrl||x?.url||x?.file||x?.id||x?.["@id"];
 const byB=new Map(listB.map(x=>[key(x),x]));
 for(const x of listA){
   const k=key(x), y=byB.get(k);
   if(!y){fail(`${a} item missing from ${b}: ${k}`);continue;}
   for(const f of ["copyrightHolder","copyrightNotice","creditText","license","acquireLicensePage"]){
     if(JSON.stringify(x[f])!==JSON.stringify(y[f])) fail(`${k} licensing drift between ${a} and ${b}: ${f}`);
   }
 }
 if(A.associatedMedia&&B.associatedMedia){
   if(A.numberOfItems!==A.associatedMedia.length) fail(`${a} numberOfItems mismatch`);
   if(B.numberOfItems!==B.associatedMedia.length) fail(`${b} numberOfItems mismatch`);
 }
}
const catalog=read("data/image-catalog.json");
const items=(catalog.dataFeedElement||[]).map(x=>x.item).filter(Boolean);
const seen=new Map();
for(const x of items){
 if(x["@type"]!=="ImageObject") continue;
 const key=x.contentUrl||x.url||x["@id"];
 if(!key){fail("ImageObject missing contentUrl/url/@id");continue;}
 if(seen.has(key)) fail(`duplicate logical image record: ${key}`); seen.set(key,true);
 for(const f of ["creator","copyrightHolder","copyrightNotice","creditText","license","acquireLicensePage"]) if(!x[f]) fail(`${key} missing ${f}`);
 if(x.creator?.["@id"]!==PERSON) fail(`${key} creator drift`);
 if(x.copyrightHolder?.["@id"]!==PERSON) fail(`${key} copyrightHolder drift`);
 if(x.creditText!==EXPECTED_CREDIT) fail(`${key} creditText drift`);
 if(new URL(key).pathname===MAGYAR_PATH) checkMagyar(x,key);
 else if(x.copyrightNotice!==EXPECTED_NOTICE && x.copyrightNotice!==EXPECTED_NOTICE_CC && x.copyrightNotice!==`© ${EXPECTED_CREDIT}. Minden jog fenntartva.` && x.copyrightNotice!==`© ${EXPECTED_CREDIT}. Alle Rechte vorbehalten.`) fail(`${key} copyrightNotice drift`);
 if(typeof x.license!=="string"||!x.license.trim()) fail(`${key} empty license`);
 if(typeof x.acquireLicensePage!=="string"||!x.acquireLicensePage.trim()) fail(`${key} empty acquireLicensePage`);
 if(x.license===x.acquireLicensePage) fail(`${key} license and acquireLicensePage must differ`);
 const commons=/creativecommons\.org\/licenses\//.test(x.license)||/commons\.wikimedia\.org/.test(x.acquireLicensePage);
 if(commons){
   if(!/creativecommons\.org\/licenses\//.test(x.license)) fail(`${key} external/Commons record missing explicit CC license`);
 } else {
   const editorial=EDITORIAL_LICENSE.get(new URL(key).pathname);
   if(x.license!==(editorial||TERMS) || (editorial&&x.isBasedOn!==editorial)) fail(`${key} license-policy URL drift`);
   if(x.acquireLicensePage!==ACQUIRE) fail(`${key} commercial acquire-license URL drift`);
 }
}
const archive=read("data/fine-art-archive.json");
const media=archive.associatedMedia||[];
if(archive.numberOfItems!==media.length) fail(`fine-art archive count mismatch: numberOfItems=${archive.numberOfItems}, associatedMedia=${media.length}`);
for(const x of media){
 const key=x.file||x.id||"unknown archive item";
 for(const f of ["creator","copyrightHolder","copyrightNotice","creditText","license","acquireLicensePage"]) if(!x[f]) fail(`${key} missing ${f}`);
 if(x.creator?.["@id"]!==PERSON) fail(`${key} creator drift`);
 if(x.copyrightHolder?.["@id"]!==PERSON) fail(`${key} copyrightHolder drift`);
 if(x.creditText!==EXPECTED_CREDIT) fail(`${key} creditText drift`);
 if(x.copyrightNotice!==EXPECTED_NOTICE && x.copyrightNotice!==EXPECTED_NOTICE_CC && x.copyrightNotice!==`© ${EXPECTED_CREDIT}. Minden jog fenntartva.` && x.copyrightNotice!==`© ${EXPECTED_CREDIT}. Alle Rechte vorbehalten.`) fail(`${key} copyrightNotice drift`);
 if(x.license!==TERMS) fail(`${key} license-policy URL drift`);
 if(x.acquireLicensePage!==ACQUIRE) fail(`${key} acquire-license URL drift`);
}
const html=[];
const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){if(["node_modules",".git"].includes(e.name))continue;const p=path.join(d,e.name);if(e.isDirectory())walk(p);else if(e.name.endsWith(".html"))html.push(p);}};
walk(ROOT);
for(const f of html){
 const s=fs.readFileSync(f,"utf8");
 const blocks=[...s.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
 for(const raw of blocks){let d;try{d=JSON.parse(raw)}catch{continue}
   const visit=v=>{if(!v||typeof v!=="object")return;if(Array.isArray(v)){v.forEach(visit);return;}
     if(v["@type"]==="ImageGallery"&&Array.isArray(v.associatedMedia)){
       if(v.numberOfItems!==undefined&&v.numberOfItems!==v.associatedMedia.length) fail(`${path.relative(ROOT,f)} ImageGallery count mismatch: ${v.numberOfItems} != ${v.associatedMedia.length}`);
       for(const media of v.associatedMedia){
         if(media?.["@type"]!=="ImageObject") continue;
         const acquisitionUnknown=SERVICE_ACQUISITION_UNKNOWN.has(new URL(media.contentUrl||media.url||"/",TERMS).pathname);
         const fields=["creator","copyrightHolder","copyrightNotice","creditText","license"];
         if(acquisitionUnknown){
           if(media.acquireLicensePage) fail(`${path.relative(ROOT,f)} must not imply unsupported reuse acquisition: ${media.contentUrl}`);
           if(!Number.isInteger(media.width)||!Number.isInteger(media.height)||media.width<1||media.height<1) fail(`${path.relative(ROOT,f)} gallery image needs exact inherent dimensions: ${media.contentUrl}`);
         }else fields.push("acquireLicensePage");
         for(const field of fields) if(!media?.[field]) fail(`${path.relative(ROOT,f)} gallery ImageObject missing ${field}: ${media.contentUrl||media.url||"unknown"}`);
         if(media.copyrightHolder?.["@id"]!==PERSON) fail(`${path.relative(ROOT,f)} gallery copyrightHolder drift: ${media.contentUrl||media.url||"unknown"}`);
       }
     }
     if((v["@type"]==="ImageObject"||(Array.isArray(v["@type"])&&v["@type"].includes("ImageObject"))) && (v.license||v.acquireLicensePage||v.copyrightNotice)){
       if(path.relative(ROOT,f)==="about/index.html"&&v.contentUrl?.endsWith(MAGYAR_PATH)) checkMagyar(v,"about/index.html exact image");
       const file=path.relative(ROOT,f);
       if(WIKIMEDIA_SELF_PAGES.has(file)&&v.contentUrl?.endsWith(WIKIMEDIA_SELF_PORTRAIT)){
         if(checkedWikimediaSelf.has(file)||v.license!==MAGYAR_LICENSE||v.acquireLicensePage!==WIKIMEDIA_SELF_SOURCE||v.copyrightNotice!==MAGYAR_CREDIT) fail(`${file}: Wikimedia self-portrait rights must match exact Commons source`);
         const credit=s.match(/<p id="wikimedia-self-portrait-credit" data-wikimedia-self-portrait-credit>(.*?)<\/p>/)?.[1];
         if(!credit?.includes(WIKIMEDIA_SELF_SOURCE)||!credit?.includes(MAGYAR_LICENSE)) fail(`${file}: missing visible Wikimedia self-portrait credit`);
         checkedWikimediaSelf.add(file);
       }
       if(!v.copyrightHolder) fail(`${path.relative(ROOT,f)} ImageObject missing copyrightHolder: ${v["@id"]||v.contentUrl||v.url||"unknown"}`);
     }
     Object.values(v).forEach(visit);
   };visit(d);
 }
}
for(const file of WIKIMEDIA_SELF_PAGES) if(!checkedWikimediaSelf.has(file)) fail(`${file}: missing exact Wikimedia self-portrait schema`);
if(errors.length){console.error("Image licensing audit failed:\n- "+errors.join("\n- "));process.exit(1);}
console.log(`Image licensing audit passed: ${items.length} catalog images, ${media.length} fine-art archive records, ${html.length} HTML files checked.`);
