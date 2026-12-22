import assert from 'node:assert/strict';
import fs from 'node:fs';
import {test} from 'node:test';

const routes={
  en:{pages:['portrait/index.html','lifestyle/index.html'],terms:'/terms-conditions/',quote:'/requestaquote/'},
  hu:{pages:['hu/portre/index.html','hu/brand/index.html'],terms:'/hu/aszf/',quote:'/hu/ajanlatkeres/'},
  'de-AT':{pages:['de-at/portrait/index.html','de-at/brand/index.html'],terms:'/de-at/agb/',quote:'/de-at/anfrage/'},
};
const curated=[
  [
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-alley-beige-coat-portrait.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-table-violin-portrait.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-low-key-eyewear-portrait.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-straw-hat-portrait.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-branches-portrait.webp",
    "/assets/img/fine-art/archive-extended/banhalmi-art-archive-12-woman-red-classic-car.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-warm-sunglasses-portrait.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-windblown-close-up-portrait.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-flat-cap-portrait.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-red-umbrella-portrait.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-colourful-night-portrait.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-seated-eyewear-portrait.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-knit-hat-and-cup-portrait.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-pink-haired-street-portrait.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-tree-side-portrait.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-curly-haired-upward-gaze-portrait.webp"
  ],
  [
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-beach-dance.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-study-18-vertical-deep.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-black-dress-stone-window.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-study-15-horizontal-balanced.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-study-04-horizontal-balanced.webp",
    "/assets/img/fine-art/service-gallery/banhalmi-fine-art-longboard-city-portrait.webp"
  ]
];
const host='https://www.banhalmiphotography.com';
const rightsId='https://www.banhalmi.art/#about';
const sitemap=fs.readFileSync('sitemap.xml','utf8');
const attr=(html,key)=>html.match(new RegExp(`(?:^|\\s)${key}="([^"]*)"`))?.[1]??'';
const decode=value=>String(value??'').replace(/&(amp|quot|lt|gt|#x27|#39);/g,(_,name)=>({amp:'&',quot:'"',lt:'<',gt:'>','#x27':"'",'#39':"'"}[name]));

for(const [lang,{pages,terms,quote}] of Object.entries(routes)){
  test(`${lang}: former Fine Art images have one correct service destination and matching gallery rights`,()=>{
    pages.forEach((f,i)=>{
      const s=fs.readFileSync(f,'utf8');
      const section=s.match(/<section[^>]*data-service-gallery[^>]*>[\s\S]*?<\/section>/)?.[0];
      assert.ok(section,f);
      const gallery=JSON.parse(s.match(/<script[^>]*data-banhalmi-image-gallery[^>]*>([\s\S]*?)<\/script>/)[1]);
      const ids=[...section.matchAll(/<figure\b[^>]*>[\s\S]*?<\/figure>/g)].map(m=>m[0]);
      const moved=ids.filter(fig=>attr(fig,'data-lightbox-src').startsWith('/assets/img/fine-art/'));
      assert.deepEqual(moved.map(fig=>attr(fig,'data-lightbox-src')),curated[i]);
      const sitemapEntry=sitemap.split('<url>').find(entry=>entry.includes('<loc>'+host+'/'+f.replace(/index\.html$/,'')+'</loc>'));
      const listed=[...sitemapEntry.matchAll(/<image:loc>https:\/\/www\.banhalmiphotography\.com(\/assets\/img\/fine-art\/[^<]+)<\/image:loc>/g)].map(m=>m[1]);
      assert.deepEqual(listed,curated[i],f+': migrated photos appear once under the active page in the image sitemap');
      const schemaMoved=gallery.associatedMedia.filter(x=>new URL(x.contentUrl).pathname.startsWith('/assets/img/fine-art/'));
      assert.deepEqual(schemaMoved.map(x=>new URL(x.contentUrl).pathname),curated[i]);
      for(const [j,fig] of moved.entries()){
        const img=fig.match(/<img\b[^>]*>/)[0];
        const src=attr(img,'src'),alt=decode(attr(img,'alt'));
        const id=schemaMoved[j];
        assert.equal(src,attr(fig,'data-lightbox-src'));
        assert.ok(fs.existsSync('.'+src));
        for(const candidate of attr(img,'srcset').split(',').map(a=>a.trim().split(/\s+/)[0]).filter(Boolean)){
          assert.ok(fs.existsSync('.'+candidate),candidate);
        }
        assert.equal(id['@id'],host+src+'#image');
        assert.equal(id.inLanguage,lang);
        assert.equal(id.isPartOf['@id'],gallery['@id']);
        assert.deepEqual(id.name,{'@value':alt,'@language':lang});
        const caption=decode(fig.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/)[1]);
        assert.equal(id.caption,caption);
        assert.equal(id.description,caption);
        assert.equal(decode(attr(fig,'data-lightbox-cap')),caption);
        assert.ok(caption.startsWith(alt+' · '));
        assert.equal(id.width,Number(attr(img,'width')));
        assert.equal(id.height,Number(attr(img,'height')));
        assert.ok(id.width>0&&id.height>0);
        assert.equal(id.creator['@id'],rightsId);
        assert.equal(id.copyrightHolder['@id'],rightsId);
        assert.match(id.copyrightNotice,/All rights reserved\.$/);
        assert.match(id.creditText,/Bánhalmi Norbert/);
        assert.equal(attr(fig,'data-lightbox-link-1'),terms);
        assert.equal(attr(fig,'data-lightbox-link-2'),quote);
        assert.equal(id.license,host+terms);
        assert.equal(id.acquireLicensePage,host+quote);
      }
    });
  });
}
