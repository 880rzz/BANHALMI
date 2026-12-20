import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderReferenceCard,referenceSlotOrder} from '../tools/reference-card-content.mjs';
test('Shared reference card has the same semantic order and only renders supplied data',()=>{
 const full=renderReferenceCard({title:'One project',media:'<figure><img alt="Exact photo"><figcaption>Photo by Author <a href="https://example.com/image">Exact file</a> <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="license">License</a></figcaption></figure>',
  meta:'<p>Organisation <time datetime="2026-12-20">20 December</time></p>',summary:'<p>Verified summary</p>',details:'<details><summary>More</summary><p>Verified context</p></details>',primary:['<a href="https://example.com/report">Original report</a>']});
 assert.deepEqual([...full.matchAll(/data-reference-slot="([^"]+)"/g)].map(x=>x[1]),referenceSlotOrder);
 assert.match(full,/<figcaption>Photo by Author Exact file <a .*rel="license">License<\/a><\/figcaption>/);
 assert.match(full,/data-reference-slot="sources".*href="https:\/\/example.com\/image"/);
 const bare=renderReferenceCard({title:'Archival project',primary:['<a href="https://example.com">Source</a>']});
 assert.deepEqual([...bare.matchAll(/data-reference-slot="([^"]+)"/g)].map(x=>x[1]),['title','sources']);
});
