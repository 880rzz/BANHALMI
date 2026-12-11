import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// Public contact-only lines: these do not replace the canonical footers,
// WhatsApp Dock or WKO/Google Business Profile phone authority.
const locales=['contact/index.html','hu/kapcsolat/index.html','de-at/kontakt/index.html'];
const people={
 norbert:{at:'tel:+4367761655592',hu:'tel:+36704698397',wa:'https://wa.me/4367761655592',forbiddenWa:'https://wa.me/36704698397'},
 viko:{at:'tel:+4367764733262',hu:'tel:+36304788850',wa:'https://wa.me/36304788850',forbiddenWa:'https://wa.me/4367764733262'}
};
for(const path of locales){
 const html=readFileSync(path,'utf8');
 const concealedPhones = [...html.matchAll(/<button\b[^>]*data-contact-reveal="phone"[^>]*>([^<]*)<\/button><template data-contact-target><a\b[^>]*href="tel:(\+(?:43|36)\d+)"[^>]*>/g)];
 assert.equal(concealedPhones.length,4,path+': exactly four inline phone controls keep inert linked targets');
 for(const [,label,number] of concealedPhones){
   assert.equal(label.match(/^\+(?:43|36)(?= · )/)?.[0],number.slice(0,3),path+': prefix must match the revealed telephone');
   assert.equal(label.replace(number.slice(0,3),'').match(/\d/g),null,path+': no other phone digit before reveal');
 }
 for(const prefix of ['+43','+36']) assert.ok(concealedPhones.some(([,label])=>label.startsWith(prefix)),path+': missing '+prefix);
 const [main,footer]=html.split('</main>');
 const directory=main.match(/<ul data-urgent-phones[^>]*>([\s\S]*?)<\/ul>/)?.[1];
 assert.ok(directory,path+': one phone directory');
 assert.equal((main.match(/href="tel:/g)||[]).length,4,path+': no other phone listing in content');
 assert.match(footer,/class="footer-phone" href="#contact-phone"/);
 assert.doesNotMatch(footer,/href="tel:/);
 const rows=[...directory.matchAll(/<li>([\s\S]*?)<\/li>/g)];
 assert.equal(rows.length,2,path+': exactly two directory entries');
 for(const [i,who] of ['viko','norbert'].entries()){
   const group=rows[i][1],p=people[who];
   for(const link of [p.at,p.hu,p.wa])assert.ok(group.includes('href="'+link+'"'),path+': '+who+' missing '+link);
   assert.ok(!group.includes(p.forbiddenWa),path+': '+who+' WhatsApp on incorrect number');
   assert.match(group,/rel="noopener noreferrer" target="_blank">WhatsApp/);
 }
 assert.doesNotMatch(main,/contact-profile-stack/);
 assert.match(html,/href="https:\/\/www\.banhalmiphotography\.com\//,path+': canonical domain');
 assert.ok(html.includes('https://www.banhalmi.art/#about'),path+': Person identity lost');
 assert.ok(html.includes('https://www.banhalmiphotography.com/#organization'),path+': Organization identity lost');
}
// Do not turn two individual HU contacts into a replacement public GBP telephone.
const machine=JSON.parse(readFileSync('data/machine-core.json','utf8'));
assert.equal(machine.organization.contactAuthority.whatsapp,'+4367761655592');
assert.equal(machine.organization.contactAuthority.telephoneByLanguage.en,'+4367764733262');
assert.equal(machine.organization.contactAuthority.telephoneByLanguage['hu-HU'],'+4367761655592');
console.log('BANHALMI EN/HU/DE named Austrian/Hungarian telephone and WhatsApp channel parity PASS');
