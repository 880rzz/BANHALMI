import {test} from 'node:test';
import assert from 'node:assert/strict';
import {referenceLinkKey,uniqueReferenceLinks} from '../tools/reference-link-identity.mjs';

test('Equivalent references collapse without guessing unknown aliases',()=>{
 const a='https://www.flickr.com/photos/vipach/albums/72177720336845983/';
 assert.equal(referenceLinkKey(a),referenceLinkKey('https://flic.kr/s/aHBqjDbbcr'));
 assert.equal(referenceLinkKey(a),referenceLinkKey('https://www.flickr.com/photos/vipach/sets/72177720336845983'));
 assert.notEqual(referenceLinkKey(a),referenceLinkKey('https://www.flickr.com/photos/vipach/55688765412/in/album-72177720336845983/'));
 assert.equal(referenceLinkKey('https://www.flickr.com/photos/vipach/55688765412/in/album-72177720336845983/'),referenceLinkKey('https://www.flickr.com/photos/vipach/55688765412'));
 assert.notEqual(referenceLinkKey(a),referenceLinkKey('https://flic.kr/s/another'));
 assert.equal(referenceLinkKey('https://news.example/article/?b=4&a=1&utm_source=test'),referenceLinkKey('https://news.example/article?a=1&b=4'));
 assert.notEqual(referenceLinkKey('https://news.example/article?id=27'),referenceLinkKey('https://news.example/article?id=29'));
 assert.notEqual(referenceLinkKey('https://www.youtube.com/watch?v=JPgM6Bo9ukU&t=55'),referenceLinkKey('https://youtu.be/JPgM6Bo9ukU'));
 assert.notEqual(referenceLinkKey('https://en.wikipedia.org/wiki/Azahriah#mwqw'),referenceLinkKey('https://en.wikipedia.org/wiki/Azahriah'));
 assert.notEqual(referenceLinkKey('https://en.wikipedia.org/w/index.php?title=Azahriah&oldid=1378062236'),referenceLinkKey('https://en.wikipedia.org/w/index.php?title=Azahriah&oldid=1378062250'));
});
test('Source links appear once and image provenance, dated evidence and old targets remain',()=>{
 const x='https://news.example/article';
 const license='https://creativecommons.org/licenses/by-sa/4.0/';
 const r=uniqueReferenceLinks('<article><figure><figcaption><a href="'+x+'">Publisher photo context</a> · <a href="'+license+'" rel="license">License for this photo</a></figcaption></figure>'+
 '<h3><a class="public-reference-name" href="'+x+'?utm_source=footer">Actual title</a></h3>'+
 '<div class="event-reference-sources"><a href="'+x+'">Read more</a></div>'+
 '<ul><li><a href="'+x+'">Repeated citation</a></li><li id="legacy"><a href="'+x+'">Published</a> <time datetime="2026-03-15">15 March</time></li></ul>'+
 '<figure><figcaption><a href="'+license+'" rel="license">License for distinct photo</a></figcaption></figure></article>');
 assert.equal([...r.matchAll(/href="https:\/\/news\.example\/article/g)].length,1);
 assert.match(r,/Publisher photo context/);
 assert.match(r,/<li id="legacy">Published <time datetime="2026-03-15">/);
 assert.doesNotMatch(r,/Read more|Repeated citation|data-repeat-reference/);
 assert.equal([...r.matchAll(/rel="license"/g)].length,2);
});

test('removes only the heading of a fully deduplicated source group',()=>{
 const a='https://en.wikipedia.org/wiki/P%C3%A9ter_Magyar';
 const b='https://example.com/publication';
 const r=uniqueReferenceLinks(`<article><div class="event-reference-sources"><a data-reference-primary href="${a}">Wikipedia</a></div><h4>Already listed</h4><ul><li><a href="${a}">Repeated</a></li></ul><h4>Additional source</h4><ul><li><a href="${b}">Publisher</a></li></ul></article>`);
 assert.doesNotMatch(r,/Already listed|Repeated/);
 assert.match(r,/Additional source/);
 assert.equal((r.match(/<a\b/g)||[]).length,2);
});
