import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const origin='https://www.banhalmiphotography.com';
const read=p=>readFileSync(p,'utf8');
const triples=[
 ['/fine-art/','/portrait/','/lifestyle/','/event-photography/','/','/services-2027/','/event-references/','https://www.banhalmi.art/#works'],
 ['/hu/muveszi-fotografia/','/hu/portre/','/hu/brand/','/hu/rendezvenyfotozas/','/hu/','/hu/szolgaltatasok-2027/','/hu/rendezvenyreferenciak/','https://www.banhalmi.art/hu/#works'],
 ['/de-at/fine-art/','/de-at/portrait/','/de-at/brand/','/de-at/eventfotografie/','/de-at/','/de-at/leistungen-2027/','/de-at/eventreferenzen/','https://www.banhalmi.art/de-at/#works']
];
const body=p=>read(p.slice(1)+'index.html');
const sitemap=read('sitemap.xml');
const navigation=read('assets/js/mega-menu.js');
for(const [legacy,portrait,brand,event,home,overview,refs,art] of triples){
 test(`Three localized commercial routes and a safe retirement bridge: ${home}`,()=>{
  const retired=body(legacy), active=body(home), guide=body(overview);
  assert(retired.includes(`<link rel="canonical" href="${origin+portrait}">`));
  assert(retired.includes(`<meta http-equiv="refresh" content="0;url=${portrait}">`));
  assert(!sitemap.includes(`<loc>${origin+legacy}</loc>`));
  assert.doesNotMatch(retired,/application\/ld\+json|quote-calculator|<form\b/);
  const fragments=retired.match(/<script>([^<]+)<\/script>/)[1];
  for(const [hash,target] of [['#art-directed-concept',brand+'#art-directed-concept'],['#professional-portfolio',portrait+'#professional-portfolio'],['#personal-fine-art',art],['#archive-references',refs],['#toString',undefined],['#javascript:alert(1)',undefined],['',undefined]]){
   let changed;
   runInNewContext(fragments,{location:{hash,replace(value){changed=value;}}});
   assert.equal(changed,target);
  }
  assert(body(portrait).includes('id="professional-portfolio"'));
  assert(body(brand).includes('id="art-directed-concept"'));
  const services=active.match(/<section id="services"[^>]*>[\s\S]*?<\/section>/)[0];
  const cards=[...services.matchAll(/<a class="card reveal" href="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(cards,[portrait,brand,event]);
  for(const page of [active,guide]){
   assert(!page.includes(`href="${legacy}"`));
   assert(page.includes('https://www.banhalmi.art'));
  }
  assert(!navigation.includes(`['${legacy}'`));
 });
}
