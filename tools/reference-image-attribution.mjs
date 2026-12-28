// Named photo credits are not licence grants. Only exact, reviewed photo
// paths may inherit an author; ambiguous team credits, posters, book covers,
// article screenshots, and video stills are deliberately excluded.
const people = new Map([
 ['Bánhalmi Norbert', ['Bánhalmi Norbert','https://www.banhalmi.art/#about']],
 ['Norbert Bánhalmi', ['Bánhalmi Norbert','https://www.banhalmi.art/#about']],
 ['Vikó Speier', ['Vikó Speier','https://www.banhalmiphotography.com/speier-viko/#person']],
 ['Viko Speier', ['Vikó Speier','https://www.banhalmiphotography.com/speier-viko/#person']],
 ['Speier Vikó', ['Vikó Speier','https://www.banhalmiphotography.com/speier-viko/#person']],
 ['Speier Viktória', ['Vikó Speier','https://www.banhalmiphotography.com/speier-viko/#person']],
 ['Viktória Speier', ['Vikó Speier','https://www.banhalmiphotography.com/speier-viko/#person']],
 ['Halász-Kovács Kevin', ['Halász-Kovács Kevin']],
 ['Ádám Bernadett', ['Ádám Bernadett']]
]);
const namedCredit = credit => people.get((credit||'').replace(/\s+(?:\/|\||·)\s+(?:BANHALMI Photography|VIPACH|Wikimedia Commons|Bécsi Magyar Iskola)$/,''));
export function buildPhotoAttribution(read,base) {
 const result=new Map();
 function add(path,credit,originalCredit=credit) {
  const who=namedCredit(credit);
  if (!who||!/^\/assets\/img\//.test(path||'')) return;
  const url=base+path, creator={'@type':'Person',name:who[0],...(who[1]?{'@id':who[1]}:{})};
  const prev=result.get(url);
  if(prev&&prev.creator.name!==creator.name)throw Error('Conflicting exact photo attribution '+path);
  if(!prev)result.set(url,{creator,creditText:originalCredit});
 }
 for(const i of read('data/flickr-reference-covers.json'))
  if(/^https:\/\/www\.flickr\.com\/photos\/vipach\/\d+\/$/.test(i.photoUrl))add(i.image,i.credit);
 for(const i of read('data/reference-owner-selected-covers.json'))
  if(i.kind==='photo')add(i.path,i.credit);
 for(const i of read('data/reference-priority-covers.json'))
  if(i.photoSource&&!i.bookCover&&!/book-cover/.test(i.path)){
   if(i.photoEvidence){if(i.photoEvidence.author)add(i.path,i.photoEvidence.author,i.photoEvidence.credit);}
   else add(i.path,i.credit);
  }
 for(const c of read('data/reference-archive-transfer.json').cases)
  if(c.sourceCapture?.kind==='published-sample-photo')add(c.sourceCapture.path,c.sourceCapture.photoAuthor,c.sourceCapture.photoCredit);
 for(const {photo:i} of read('data/verified-press-reference-stories.json'))
  if(i?.source&&i.scope!=='issue-cover'&&!/\.pdf(?:#|$)/i.test(i.source))add(i.path,i.creditText);
 for(const {image:i} of read('data/reference-media.json'))
  if(i&&['archival-portrait','flickr-cover','publication-photo','owned-project'].includes(i.kind)&&
    !/montage|owner-edition|poster|cover(?!\.webp)/.test(i.path))add(i.path,i.credit);
 return result;
}
export function addExactPhotoAttribution(value,records){
 if(Array.isArray(value))return value.map(v=>addExactPhotoAttribution(v,records));
 if(!value||typeof value!=='object')return value;
 const node=Object.fromEntries(Object.entries(value).map(([k,v])=>[k,addExactPhotoAttribution(v,records)]));
 if(node['@type']!=='ImageObject')return node;
 const exact=records.get(node.contentUrl);
 if(!exact)return node;
 // Never overwrite explicit creator or published credit; never assert rights.
 return {...node,...(!node.creator?{creator:exact.creator}:{}),...(!node.creditText?{creditText:exact.creditText}:{})};
}
