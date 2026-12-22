import fs from 'node:fs';
import assert from 'node:assert/strict';
import {assertRetiredCreativeBridges} from './retired-creative-routes.mjs';
assertRetiredCreativeBridges();
const read=p=>fs.readFileSync(p,'utf8');
const prose=html=>html.replace(/<\/?strong(?:\s[^>]*)?>/gi,'');
const copy=JSON.parse(read('tools/content/audience-journeys-20261006.json'));
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#x27;');
for(const [lang,d] of Object.entries(copy)){
 const h=read(d.home),portrait=read(d.portrait),quote=read(d.quote.slice(1)+'index.html');
 assert.equal((h.match(/data-homepage-quote-cta="true"/g)||[]).length,0,lang+' homepage no longer keeps a redundant services quote CTA');
 assert.ok(!h.includes('services-quote-cta')&&!h.includes('client-decision-bridge')&&!h.includes('presence-thesis'),lang+' homepage filler sections removed');
 assert.ok(h.includes('href="'+d.quote+'"')&&h.includes(esc(d.quoteCta)),lang+' homepage hero quote CTA uses the shared quote label and route');
 assert.ok(!h.includes('data-persona-path="everyday-portrait"'),lang+' homepage no longer shows a detached everyday-portrait price row');
 assert.ok(portrait.includes('id="portrait-options"')&&prose(portrait).includes(esc(d.portraitLead)),lang+' non-executive meaning is visible');
 assert.ok(portrait.includes('?service=portrait&amp;portrait_mode=headshotcv'),lang+' explicit CV link selects CV, not executive pricing');
 assert.ok(portrait.includes('id="professional-portfolio"'),lang+' performer intent belongs to Portrait');
 assert.ok(portrait.includes(d.quote+'?service=portrait#quote-calculator'),lang+' performer uses standard Portrait estimate');
 assert.doesNotMatch(quote,/<input[^>]*(?:id="art_type-performer"|value="fine-art")/i,lang+' no retired selectable package');
 assert.match(quote,/\/assets\/js\/quote-calculator\.js\?v=20261222-retired-service-bridge-v1/,lang+' updated calculator is cache-safe');
}
for(const [file,key] of [['customer-intent-model.json','intents'],['customer-needs.json','needs']]){
 const d=JSON.parse(read(file));assert.ok(d[key].some(i=>i.id==='everyday-personal-portrait'));
 for(const item of d[key])for(const [lang,url] of Object.entries(item.visibleEntryPoints||{})){
  const u=new URL(url);
  if(u.origin==='https://www.banhalmiphotography.com'){
   const text=read(u.pathname.slice(1)+'index.html');
   if(u.hash)assert.ok(text.includes('id="'+u.hash.slice(1)+'"'),file+' '+item.id+' has a real '+lang+' anchor');
   else assert.ok(/<link[^>]*rel="canonical"/.test(text)&&text.includes(u.origin+u.pathname),file+' '+item.id+' has a real '+lang+' canonical destination');
  }else{
   assert.equal(u.origin,'https://www.banhalmi.art',file+' '+item.id+' must route private commission to ART');
   assert.ok(/private-photography\.html|\/exhibitions\/ebredes\.html$/.test(u.pathname),file+' '+item.id+' has an ART destination');
  }
 }
}
const needs=JSON.parse(read('customer-needs.json')).needs;
assert.ok(!needs.find(n=>n.id==='fast-cv-linkedin-headshot').routingRule.includes('30-minute executive'));
const ecosystem=JSON.parse(read('ecosystem.json'));
const consultation=ecosystem.canonicalConsultation;
assert.deepEqual(ecosystem.quoteServiceContext.audienceParameters.portrait_mode.allowedValues,['headshotcv','quick30','guided60','guided120']);
assert.equal(consultation.durationMinutes,15);
assert.ok(consultation.interpretation.includes('not a photography session')&&!/30.minute Executive/i.test(consultation.interpretation),'orientation call is not an Executive session');
const p=JSON.parse(read('pricing.json'));
assert.ok(!p.services.some(service=>service.id==='fine-art'),'pricing contains only active types');
assert.ok(!ecosystem.fineArtPrivateJourney,'machine model must not restore retired journey');
const runtime=read('assets/js/quote-calculator.js');
for(const token of ['applyAudienceSelection','syncAudienceSelectionUrl','portrait_mode','brand_duration','art_type','ensureBrandDurationDefault'])assert.ok(runtime.includes(token));
assert.deepEqual(ecosystem.quoteServiceContext.audienceParameters.brand_duration.allowedValues,['brand60','brand120']);
assert.equal(ecosystem.quoteServiceContext.audienceParameters.event_duration.requiresService,'event');
const eventDurationValues=['eventBusiness','event60','event120','event180','event240','eventFullDay'];
assert.deepEqual(ecosystem.quoteServiceContext.audienceParameters.event_duration.allowedValues,eventDurationValues);
for (const [lang, d] of Object.entries(copy)) {
  const quote = read(d.quote.slice(1)+'index.html');
  const durations = [...quote.matchAll(/<input[^>]+name="event_duration"[^>]+value="([^"]+)"/g)].map(match=>match[1]);
  assert.deepEqual(durations,eventDurationValues,lang+' exact event option values match public locale handoff; DOM IDs are not package values');
}
assert.ok(runtime.includes('values:['+eventDurationValues.map(code=>"'"+code+"'").join(',')+']'),'runtime event handoff preserves every published package code');
console.log('Audience journey contract PASS: three-language visible paths, independent ART boundary, real machine anchors and allowlisted quote handoff.');
