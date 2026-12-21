#!/usr/bin/env node
// Project the three Fine Art SSR galleries into one localized graph per page.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const origin='https://www.banhalmiphotography.com';
const routes=[
  {file:'fine-art/index.html',path:'/fine-art/',lang:'en',name:'Portraits, dance and editorial fashion',license:'/terms-conditions/',quote:'/requestaquote/'},
  {file:'hu/muveszi-fotografia/index.html',path:'/hu/muveszi-fotografia/',lang:'hu',name:'Portrék, tánc és szerkesztőségi divatfotók',license:'/hu/aszf/',quote:'/hu/ajanlatkeres/'},
  {file:'de-at/fine-art/index.html',path:'/de-at/fine-art/',lang:'de-AT',name:'Porträts, Tanz und redaktionelle Modefotografie',license:'/de-at/agb/',quote:'/de-at/anfrage/'},
];
const json=path=>JSON.parse(fs.readFileSync(path,'utf8'));
const decode=value=>String(value??'').replace(/&(amp|quot|lt|gt|#x27|#39);/g,(_,name)=>({amp:'&',quot:'"',lt:'<',gt:'>','#x27':"'",'#39':"'"})[name]);
const attr=(tag,name)=>decode(tag.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1]);
const text=(value,lang)=>({'@value':value,'@language':lang});
const ownerProfile=json('data/image-rights-owner-policy.json').copyrightHolder;
const owner=ownerProfile.personId;
const evidence=new Map();
for(const photo of [
  ...json('data/image-catalog.json').dataFeedElement.map(entry=>entry.item),
  ...json('data/fine-art-archive.json').associatedMedia
]){
  const path=new URL(photo.contentUrl??photo.file,origin).pathname;
  if(photo.creator?.['@id']===owner && photo.copyrightHolder?.['@id']===owner &&
     photo.license===origin+'/terms-conditions/' && /All rights reserved\.$/.test(photo.copyrightNotice??'') && photo.creditText) {
    evidence.set(path,photo);
  }
}
const existingUnattributed='/assets/img/fine-art/service-gallery/banhalmi-fine-art-study-01-horizontal-light.webp';
const write=process.argv.includes('--write');
const galleryPattern=/<div[^>]*data-universal-gallery-scope="public-art"[^>]*>([\s\S]*?)<\/div>/;
let baseline;
for(const route of routes){
  const html=fs.readFileSync(route.file,'utf8');
  const page=origin+route.path, galleryId=page+'#image-gallery';
  const markup=html.match(galleryPattern)?.[1];
  assert.ok(markup,route.file+': missing public gallery');
  const photos=[...markup.matchAll(/<figure\b[^>]*>([\s\S]*?)<\/figure>/g)].map(([,h])=>{
    const button=h.match(/<button\b[^>]*>/)?.[0]??'', img=h.match(/<img\b[^>]*>/)?.[0]??'';
    const src=attr(img,'src'), caption=attr(img,'alt');
    assert.match(src,/^\/assets\/img\/fine-art\/(?:archive-extended|service-gallery)\/[\w.-]+\.webp$/,route.file+': unexpected gallery source');
    assert.equal(attr(button,'data-lightbox-src'),src,route.file+': displayed file and full image must be identical');
    assert.ok(caption.length>12,src+': supply meaningful translated alt');
    const shown=attr(button,'data-lightbox-cap');
    assert.ok(shown.startsWith(caption),src+': lightbox caption diverges');
    assert.equal(decode(h.match(/<figcaption[^>]*>([^<]*)<\/figcaption>/)?.[1]),shown,src+': figure caption diverges');
    const width=Number(attr(img,'width')),height=Number(attr(img,'height'));
    assert.ok(Number.isInteger(width)&&width>0&&Number.isInteger(height)&&height>0,src+': set intrinsic image dimensions');
    const contentUrl=origin+src, rights=evidence.get(src);
    const photo={'@type':'ImageObject','@id':contentUrl+'#image',contentUrl,url:contentUrl,
      name:text(caption,route.lang),caption:text(caption,route.lang),width,height,isPartOf:{'@id':galleryId}};
    if(rights){
      assert.ok(shown!==caption,src+': readers should see the verified credit in the lightbox');
      assert.equal(attr(button,'data-lightbox-link-1'),route.license,src+': missing localized rights link');
      assert.equal(attr(button,'data-lightbox-link-2'),route.quote,src+': missing localized rights inquiry');
      Object.assign(photo,{creator:{'@id':owner,'@type':'Person',name:ownerProfile.legalName},copyrightHolder:{'@id':rights.copyrightHolder['@id']},
        creditText:rights.creditText,copyrightNotice:rights.copyrightNotice,license:origin+route.license,acquireLicensePage:origin+route.quote});
    }else{
      assert.equal(src,existingUnattributed,src+': new or unattributed photo needs rights review');
      assert.equal(shown,caption,src+': do not invent credit');
      assert.equal(attr(button,'data-lightbox-link-1'),'',src+': do not assign unsupported rights');
    }
    return photo;
  });
  const ids=photos.map(photo=>photo['@id']);
  assert.ok(photos.length>0&&new Set(ids).size===ids.length,route.file+': empty or duplicate public roster');
  if(baseline)assert.deepEqual(ids,baseline,'localized pages have different gallery order');
  else baseline=ids;
  const refs=ids.map(id=>({'@id':id}));
  const gallery={'@context':'https://schema.org','@graph':[
    {'@type':'ImageGallery','@id':galleryId,url:page+'#fine-art-selected-work',
     name:text(route.name,route.lang),inLanguage:route.lang,isPartOf:{'@id':page+'#webpage'},
     publisher:{'@id':origin+'/#organization'},hasPart:refs,associatedMedia:refs},
    ...photos,
  ]};
  const canonical='<script type="application/ld+json" data-fine-art-gallery-graph="">'+JSON.stringify(gallery)+'</script>';
  let inserted=false;
  const projected=html.replace(/(<script\b[^>]*\btype="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/g,(block,open,body,close)=>{
    const data=JSON.parse(body);
    if(data['@type']==='WebPage'&&data['@id']===page+'#webpage'){
      return open+JSON.stringify({...data,mainEntity:{'@id':galleryId}})+close;
    }
    if(!open.includes('data-fine-art-gallery-graph')&&data['@type']!=='ImageGallery')return block;
    if(inserted)return '';
    inserted=true;
    return canonical;
  });
  assert.ok(inserted,route.file+': missing prior gallery schema anchor');
  if(write)fs.writeFileSync(route.file,projected);
  else assert.equal(projected,html,route.file+': regenerate the Fine Art gallery graph with --write');
  console.log(route.file+': '+photos.length+' ordered canonical ImageObjects, '+photos.filter(x=>x.license).length+' rights verified');
}
