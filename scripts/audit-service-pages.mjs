#!/usr/bin/env node
// BANHALMI service-page release guard. Read-only, no external dependencies.
import fs from 'node:fs';
import assert from 'node:assert/strict';

const groups = [
  ['portrait/index.html','hu/portre/index.html','de-at/portrait/index.html'],
  ['lifestyle/index.html','hu/brand/index.html','de-at/brand/index.html'],
  ['event-photography/index.html','hu/rendezvenyfotozas/index.html','de-at/eventfotografie/index.html']
];
const origin='https://www.banhalmiphotography.com';
const errors=[];
// Portfolio PDF is shared by Portrait and Brand across all three languages.
const rapidReference='/references/portfolio.pdf';

const check=(ok,message)=>{if(!ok)errors.push(message)};
for(const group of groups){
  const urls=group.map(p=>origin+'/'+p.replace(/index.html$/,''));
  for(let i=0;i<group.length;i++){
    const path=group[i],s=fs.readFileSync(path,'utf8');
    const tag=(re)=>[...s.matchAll(re)];
    check(tag(/<title>[^<]+<\/title>/gi).length===1,path+': title');
    check(tag(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi).length===1,path+': exactly one H1');
    check(/<meta\b[^>]*\bname="description"/i.test(s),path+': meta description');
    const canonical=s.match(/<link\b[^>]*\brel="canonical"[^>]*>/i)?.[0]||'';
    check(canonical.includes(urls[i]),path+': canonical URL');
    for(const [lang,index] of [['en',0],['hu-HU',1],['de-AT',2]]){
      check(s.includes('hreflang="'+lang+'"') && s.includes(urls[index]),path+': hreflang '+lang);
    }
    check(s.includes('hreflang="x-default"'),path+': x-default');
    check(/privacy|datenschutz|adatvédelem/i.test(s),path+': privacy notice link');
    check(/cookie|consent/i.test(s),path+': cookie/consent reference (manual compliance review still required)');
    const blocks=tag(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi);
    check(blocks.length>0,path+': JSON-LD present');
    const nodes=[];
    for(const b of blocks){
      try{const obj=JSON.parse(b[1]);nodes.push(...(obj['@graph']||[obj]));}
      catch(e){errors.push(path+': invalid JSON-LD '+e.message)}
    }
    const types=new Set(nodes.flatMap(n=>n?.['@type']||[]));
    for(const type of ['Person','Organization','WebPage','Service','BreadcrumbList'])check(types.has(type),path+': missing schema '+type);
    check(s.includes('Q56391118'),path+': verified person identifier');
    check(/Wien|Vienna|Bécs/.test(s)&&/Budapest/.test(s),path+': Vienna/Budapest intent');
    const main=s.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] || '';
    const archive=['/event-references/','/hu/rendezvenyreferenciak/','/de-at/eventreferenzen/'][i];
    check(main.split('href="'+archive+'"').length===2 && !main.includes('href="'+archive+'#'),path+': exactly one complete localized reference archive link');
    check(!main.includes('href="'+rapidReference+'"'),path+': no additional reference download on the service page');
    check(fs.existsSync(rapidReference.slice(1)) && fs.statSync(rapidReference.slice(1)).size>0,path+': retained reference PDF resource exists and is nonempty');
    const order=['data-service-pain','data-service-approach','data-service-decisions','data-service-gallery'].map(id=>main.indexOf(id));
    check(order.every((x,j)=>x>=0 && (!j || x>order[j-1])),path+': common service order before the gallery');
    const rows=[...main.matchAll(/<details\b[^>]*>/g)].map(m=>m[0]);
    check(rows.length===5 && rows.every((tag,j)=>tag.includes('data-service-decision="'+(j+1)+'"') && !/\bopen[\s=>]/.test(tag)),path+': five closed native decision rows only');
    const images=tag(/<img\b[^>]*>/gi);
    check(images.length>0,path+': service image audit must inspect real tags');
    for(const image of images){
      check(/\balt\s*=/.test(image[0]),path+': image missing alt attribute');
    }
    check(!/data-lightbox-src="[^"]*brand-gallery-39\.webp"/.test(s),path+': removed gallery asset');
    if(groups.indexOf(group)===1){
      const heroSrc='/assets/img/brand/hero/brand-hero.webp';
      const hero=nodes.find(node=>node['@type']==='ImageObject'&&node.contentUrl===origin+heroSrc);
      const unescape=(value='')=>value.replace(/&(?:amp|quot|apos|lt|gt|#39);/g, ch=>({'&amp;':'&','&quot;':'"','&apos;':"'",'&#39;':"'",'&lt;':'<','&gt;':'>'}[ch]));
      const heroAlt=images.find(([image])=>image.includes('src="'+heroSrc+'"'))?.[0].match(/\balt="([^"]+)"/)?.[1];
      check(Boolean(heroAlt)&&hero?.description===unescape(heroAlt),path+': representative image description must match its descriptive alternative text');
      const gallery=nodes.find(node=>node['@type']==='ImageGallery');
      const captions=new Map();
      for(const [figure] of tag(/<figure\b[^>]*>[\s\S]*?<\/figure>/gi)){
        const src=figure.match(/data-lightbox-src="([^"]+)"/)?.[1];
        const caption=figure.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1];
        if(src&&caption) captions.set(origin+src,unescape(caption));
      }
      check(captions.size>0&&gallery?.associatedMedia?.length===captions.size,path+': gallery must cover the published figures');
      for(const image of gallery?.associatedMedia||[]){
        const caption=captions.get(image.contentUrl);
        check(Boolean(caption)&&image.caption===caption&&image.description===caption,path+': caption and description must match the published figure '+image.contentUrl);
      }
      const sitemap=fs.readFileSync('sitemap.xml','utf8');
      const pageEntry=sitemap.split('<url>').find(entry=>entry.includes('<loc>'+urls[i]+'</loc>'));
      check(pageEntry?.includes('<image:loc>'+origin+heroSrc+'</image:loc>'),path+': hero must appear on its matching image sitemap entry');
    }
  }
}
if(errors.length){console.error(errors.join('\n'));process.exitCode=1}
else console.log('PASS: 9 active service pages and retirement redirects, 3 languages, SEO/geo/schema/trust structural checks. GDPR consent behavior, factual evidence, live rendering and LLM visibility require independent verification.');

const sitemapUrls=fs.readFileSync('sitemap.xml','utf8');
for(const [old,targetSource] of ['fine-art/','hu/muveszi-fotografia/','de-at/fine-art/'].map((old,i)=>[old,groups[0][i]])){
 const bridge=fs.readFileSync(old+'index.html','utf8');
 const target=origin+'/'+targetSource.replace(/index.html$/,'');
 assert(bridge.includes('rel="canonical" href="'+target+'"'));
 assert(bridge.includes('http-equiv="refresh" content="0;url='+new URL(target).pathname+'"'));
 assert(!/application\/ld\+json|quote-calculator|€/.test(bridge));
 assert(!sitemapUrls.includes('<loc>'+origin+'/'+old+'</loc>'));
}

// Exercise the full two-city scope in the existing pull-request gate.
await import("../tools/audit-intent-location-language.mjs");
