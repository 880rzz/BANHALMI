import fs from "node:fs";
import path from "node:path";

const ROOT=process.cwd();
const PERSON="https://www.banhalmi.art/#about";
const EXPECTED_CREDIT="Bánhalmi Norbert / Norbert Banhalmi / BANHALMI Photography";
const EXPECTED_NOTICE="© Bánhalmi Norbert / Norbert Banhalmi / BANHALMI Photography. All rights reserved.";
const EXPECTED_NOTICE_CC="© Bánhalmi Norbert / Norbert Banhalmi / BANHALMI Photography. All rights reserved. Use requires prior written permission.";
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
 if(x.copyrightNotice!==EXPECTED_NOTICE && x.copyrightNotice!==EXPECTED_NOTICE_CC && x.copyrightNotice!==`© ${EXPECTED_CREDIT}. Minden jog fenntartva.` && x.copyrightNotice!==`© ${EXPECTED_CREDIT}. Alle Rechte vorbehalten.`) fail(`${key} copyrightNotice drift`);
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
         for(const field of ["creator","copyrightHolder","copyrightNotice","creditText","license","acquireLicensePage"]) if(!media?.[field]) fail(`${path.relative(ROOT,f)} gallery ImageObject missing ${field}: ${media.contentUrl||media.url||"unknown"}`);
         if(media.copyrightHolder?.["@id"]!==PERSON) fail(`${path.relative(ROOT,f)} gallery copyrightHolder drift: ${media.contentUrl||media.url||"unknown"}`);
       }
     }
     if((v["@type"]==="ImageObject"||(Array.isArray(v["@type"])&&v["@type"].includes("ImageObject"))) && (v.license||v.acquireLicensePage||v.copyrightNotice)){
       if(!v.copyrightHolder) fail(`${path.relative(ROOT,f)} ImageObject missing copyrightHolder: ${v["@id"]||v.contentUrl||v.url||"unknown"}`);
     }
     Object.values(v).forEach(visit);
   };visit(d);
 }
}
if(errors.length){console.error("Image licensing audit failed:\n- "+errors.join("\n- "));process.exit(1);}
console.log(`Image licensing audit passed: ${items.length} catalog images, ${media.length} fine-art archive records, ${html.length} HTML files checked.`);
