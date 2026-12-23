// Canonical keys applied only within one rendered project. These are not redirects.
const flickrAlbumAlias = new Map([
  // Public redirect: flic.kr -> short_urls.gne -> VIPACH sets/72177720336845983/.
  ['aHBqjDbbcr','72177720336845983']
]);
const tracking = /^(?:utm_.+|gclid|fbclid|mibextid|mc_cid|mc_eid|igsh|trk|trackingId|refId|rcm)$/i;
const decode = s => s.replace(/&(?:amp|quot|apos|#39);/g,x=>({'&amp;':'&','&quot;':'"','&apos;':"'",'&#39;':"'"})[x]);
export function referenceLinkKey(input, page='https://www.banhalmiphotography.com/', canonicalize=x=>x){
  if (typeof input!=='string' || !input.trim()) return null;
  let url;
  try {
    url=new URL(decode(input),page);
    const canonical=canonicalize(url.href);
    if(canonical) url=new URL(canonical);
  } catch {return null;}
  if (!['https:','http:'].includes(url.protocol)) return null;
  const host=url.hostname;
  if (host==='flic.kr') {
    const short=url.pathname.match(/^\/s\/([a-zA-Z0-9]+)\/?$/)?.[1];
    if(short&&flickrAlbumAlias.has(short)&&!url.hash)return 'flickr-album:'+flickrAlbumAlias.get(short);
  }
  if (/^(?:www\.)?flickr\.com$/.test(host)&&!url.hash) {
    const album=url.pathname.match(/^\/photos\/[^/]+\/(?:sets|albums)\/(\d+)\/?$/)?.[1];
    const photo=url.pathname.match(/^\/photos\/[^/]+\/(\d+)(?:\/in\/album-\d+)?\/?$/)?.[1];
    if(album)return 'flickr-album:'+album;
    if(photo)return 'flickr-photo:'+photo;
  }
  if (/^(?:[\w-]+\.)?linkedin\.com$/.test(host) && !url.hash && url.pathname.startsWith('/posts/')) {
    const post=url.pathname.match(/(?:activity|ugcPost)-(\d{10,})/)?.[1];
    if(post)return 'linkedin-post:'+post;
  }
  if (/^(?:www\.)?youtu\.be$/.test(host)||/^(?:www\.|m\.)?youtube\.com$/.test(host)) {
    const id=host.endsWith('youtu.be')?url.pathname.match(/^\/([A-Za-z0-9_-]{11})\/?$/)?.[1]:
      url.pathname==='/watch'?url.searchParams.get('v'):null;
    const keys=[...url.searchParams.keys()].filter(k=>!tracking.test(k)&&!['v','si','feature'].includes(k));
    // A deliberately timed or chapter-specific video link is not just the watch link.
    if(id&&/^[A-Za-z0-9_-]{11}$/.test(id)&&!url.hash&&!keys.length)return 'youtube-video:'+id;
  }
  for(const name of [...url.searchParams.keys()])if(tracking.test(name))url.searchParams.delete(name);
  url.searchParams.sort();
  const normalizedPath=url.pathname.replace(/\/$/,'')||'/';
  return url.protocol+'//'+url.host+normalizedPath+url.search+url.hash;
}
const anchors=/<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
const marker=/<del data-repeat-reference>([\s\S]*?)<\/del>/g;
const attribute=(attrs,key)=>attrs.match(new RegExp('(?:^|\\s)'+key+'=(["\'])(.*?)\\1','i'))?.[2];
const isLicence=attrs=>attribute(attrs,'rel')?.split(/\s+/).includes('license');
// Preserve visible captions, dates, roles and anchors when a source is already clickable elsewhere on the card.
export function uniqueReferenceLinks(html, page, canonicalize){
  // The explicitly linked Fotósviadal play preview and its named source are distinct affordances.
  const juryPreview=(attrs)=>/\bdata-reference-play-preview\b/.test(attrs)&&attribute(attrs,'href')==='https://www.instagram.com/reel/DX3nrW0iNoM/';

  const best=new Map();
  for(const match of html.matchAll(anchors)){
    if(isLicence(match[1])||juryPreview(match[1]))continue; // Legal attribution belongs to each individual image, not the reference list.
    const key=referenceLinkKey(attribute(match[1],'href'),page,canonicalize);
    if(!key)continue;
    const rank=/\bdata-reference-person\b/.test(match[1])?4:/\bdata-reference-primary\b/.test(match[1])?3:/\bpublic-reference-name\b/.test(attribute(match[1],'class')||'')?2:1;
    if(!best.has(key)||rank>best.get(key).rank)best.set(key,{at:match.index,rank});
  }
  let out=html.replace(anchors,(anchor,attrs,content,at)=>{
    const key=referenceLinkKey(attribute(attrs,'href'),page,canonicalize);
    if(!key||isLicence(attrs)||juryPreview(attrs)||best.get(key)?.at===at)return anchor;
    const id=attribute(attrs,'id');
    return id?'<span id="'+id+'">'+content+'</span>':'<del data-repeat-reference>'+content+'</del>';
  });
  // These generated containers are evidence-link lists, not editorial prose.
  const sourceClass=/\b(?:event-reference-sources|reference-primary-publication|public-reference-direct-post)\b/;
  out=out.replace(/<(p|div)\b([^>]*)>((?:(?!<\/?(?:p|div)\b)[\s\S])*?)<\/\1>/gi,(block,tag,attrs,body)=>{
    if(!sourceClass.test(attribute(attrs,'class')||''))return block;
    const content=body.replace(marker,'')
      .replace(/^(?:\s*<span aria-hidden="true">·<\/span>|\s*[·|])+\s*/,'')
      .replace(/(?:\s*<span aria-hidden="true">·<\/span>|\s*[·|])+\s*$/,'')
      .replace(/(?:<span aria-hidden="true">·<\/span>\s*){2,}/g,'<span aria-hidden="true">·</span> ')
      .trim();
    return content?'<'+tag+attrs+'>'+content+'</'+tag+'>':'';
  });
  // If a list item had no evidence beyond the duplicate link, remove the redundant row too.
  out=out.replace(/<li>\s*<del data-repeat-reference>(?:(?!<\/del>)[\s\S])*<\/del>\s*<\/li>/gi,'')
    // If all sources in a labelled group were duplicates, remove its orphan heading too.
    .replace(/<h4\b[^>]*>(?:(?!<\/h4>)[\s\S])*<\/h4>\s*<ul>\s*<\/ul>/gi,'')
    .replace(/<ul>\s*<\/ul>/gi,'')
    .replace(marker,'$1')
    .replace(/<div data-reference-slot="sources"[^>]*>\s*<\/div>/gi,'');
  return out;
}
