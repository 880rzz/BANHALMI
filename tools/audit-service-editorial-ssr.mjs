#!/usr/bin/env node
import fs from 'node:fs';
import {assertRetiredCreativeBridges} from './retired-creative-routes.mjs';
assertRetiredCreativeBridges();

const pages = [
  'portrait/index.html','hu/portre/index.html','de-at/portrait/index.html',
  'lifestyle/index.html','hu/brand/index.html','de-at/brand/index.html',
];
const failures = [];
for (const file of pages) {
  const body = fs.readFileSync(file, 'utf8').match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || '';
  if (!body.includes('id="service-editorial"')) failures.push(file+': legacy editorial fragment must resolve without injecting a block');
  if (/data-service-editorial(?:-|=)|blog\.banhalmi\.art\/[^"']*\/(?:post|categories)\//.test(body)) failures.push(file+': retire standalone reading and publication project blocks on the service surface');
}

const menu = fs.readFileSync('assets/js/mega-menu.js', 'utf8');
for(const group of menu.matchAll(/services:\[\[.*?\]\]/g)){
  if(/['"]\/(?:fine-art|hu\/muveszi-fotografia|de-at\/fine-art|glamour)\//.test(group[0])) failures.push('mega-menu: retired service must not reappear');
}
if (!menu.includes("return'event'")) failures.push('mega-menu: event serviceEditorialType missing');
if (!menu.includes('event:[]')) failures.push('mega-menu: event editorial must stay empty (no blog block)');
for (const file of ['event-photography/index.html', 'hu/rendezvenyfotozas/index.html', 'de-at/eventfotografie/index.html']) {
  const html = fs.readFileSync(file, 'utf8');
  if (html.includes('id="service-editorial"')) failures.push(`${file}: event page must not keep the journal/blog SSR block`);
}

const teamFiles = [
  ['about/index.html', 'may independently photograph'],
  ['hu/eletmu/index.html', 'önállóan is fotózhat'],
  ['de-at/werk/index.html', 'selbstständig fotografieren'],
  ['speier-viko/index.html', 'may photograph, coordinate and lead Budapest'],
  ['hu/speier-viko/index.html', 'önállóan is fotózhat, koordinálhat'],
  ['de-at/speier-viko/index.html', 'selbstständig fotografieren, koordinieren'],
];
for (const [file, needle] of teamFiles) {
  const html = fs.readFileSync(file, 'utf8');
  if (!html.includes(needle)) {
    failures.push(`${file}: team role copy missing Budapest photography agency (${needle})`);
  }
  if (
    /Norbert remains the photographer and creative lead for commissioned BANHALMI work|A megbízott BANHALMI-munkák fotográfiai és kreatív vezetője Norbert marad|Fotografische und kreative Leitung beauftragter BANHALMI-Projekte bleibt bei Norbert/.test(
      html
    )
  ) {
    failures.push(`${file}: overclaiming sole-photographer sentence still present`);
  }
}

if (failures.length) {
  console.error('audit-service-editorial-ssr FAILED');
  for (const f of failures) console.error(' -', f);
  process.exit(1);
}
console.log('audit-service-editorial-ssr passed: SSR service↔blog anchors + team role Budapest agency');
