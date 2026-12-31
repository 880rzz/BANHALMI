/**
 * Migration-era CSS priority budget. The 2026-10-16 reduction removed 14
 * earlier identical declarations where selector and at-rule context matched.
 * Do not replace one specificity war with
 * another . Reduce limits when a verified component is simplified.
 * One canonical source; the priority budget covers all component rules.
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';

const budgets={
 'assets/css/site.css':0,
 'assets/css/quote-runtime.css':0 // Generated exact projection; it cannot add priority debt.
};
const cssFiles=fs.readdirSync('assets/css').filter(name=>name.endsWith('.css'))
 .map(name=>'assets/css/'+name).sort();
assert.deepEqual(cssFiles,Object.keys(budgets).sort(),'Unreviewed new CSS source detected');
let total=0;
for(const [file,budget]of Object.entries(budgets)){
 const source=fs.readFileSync(file,'utf8').replace(/\/\*[\s\S]*?\*\//g,' ');
 const count=(source.match(/!important\b/g)||[]).length;
 assert.ok(count<=budget,file+': '+count+' priorities exceed '+budget+' baseline; remove stale overrides first');
 total+=count;
 console.log('CSS priority authority: '+file+' '+count+'/'+budget+' ');
}
assert.ok(total<=0,'CSS priority debt increased beyond verified migration baseline');
console.log('CSS priority budget PASS: '+total+' canonical source  (pre-migration: 0).');
