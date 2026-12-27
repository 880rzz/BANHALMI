// The reference archive is a collection of historical work and citations, not
// an event-booking site, discussion platform, or video watch page. Project
// the existing evidence into the types appropriate to the actual page; retain
// the original exact source entities in the linked machine evidence feed.
export const archiveFactsRoute='/reference-archive-facts.json';
const archivedTypes=new Set(['Event','SocialMediaPosting','VideoObject']);
const oneOrMany=x=>x==null?[]:Array.isArray(x)?x:[x];
export function hasArchiveType(value){
 if(Array.isArray(value))return value.some(hasArchiveType);
 return !!value&&typeof value==='object'&&(archivedTypes.has(value['@type'])||Object.values(value).some(hasArchiveType));
}
function commonsPage(value){
 return oneOrMany(value).find(x=>typeof x==='string'&&/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(x));
}
function imageMetadata(node){
 // The grant is source-specific. Never treat a screenshot, an unknown
 // third-party thumbnail, or a photo credit as a grant or copyright title.
 if(!node.license)return node;
 const holder=node.copyrightHolder;
 const owner=holder&&typeof holder==='object'&&holder.name;
 if(owner&&!node.copyrightNotice)node.copyrightNotice='© '+owner;
 const commons=commonsPage(node.url)||commonsPage(node.isBasedOn)||commonsPage(node.isBasedOn?.url);
 if(commons&&!node.acquireLicensePage&&/^https:\/\/creativecommons\.org\/licenses\/(?:by|by-sa)\/4\.0\/$/.test(node.license))node.acquireLicensePage=commons;
 return node;
}
export function referenceSearchProjection(value){
 if(Array.isArray(value))return value.map(referenceSearchProjection);
 if(!value||typeof value!=='object')return value;
 const node=Object.fromEntries(Object.entries(value).map(([k,v])=>[k,referenceSearchProjection(v)]));
 switch(node['@type']){
 case 'Event': {
  const {startDate,endDate,location,performer,organizer,attendee,offers,eventStatus,eventAttendanceMode,...rest}=node;
  const mentions=[...oneOrMany(rest.mentions),...oneOrMany(performer),...oneOrMany(organizer),...oneOrMany(attendee)];
  return {...rest,'@type':'CreativeWork',genre:'Historical event record',...(startDate?{temporalCoverage:endDate?`${startDate}/${endDate}`:startDate}:{}),...(location?{contentLocation:location}:{}),...(mentions.length?{mentions}:{} )};
 }
 case 'SocialMediaPosting':return {...node,'@type':'CreativeWork',genre:'External social media publication'};
 case 'VideoObject': {
  const {uploadDate,embedUrl,contentUrl,...rest}=node;
  return {...rest,'@type':'CreativeWork',genre:'External archival video',...(uploadDate?{datePublished:uploadDate}:{}),...(embedUrl||contentUrl?{associatedMedia:{'@type':'MediaObject',...(embedUrl?{embedUrl}:{}),...(contentUrl?{contentUrl}:{})}}:{})};
 }
 case 'ImageObject':return imageMetadata(node);
 default:return node;
 }
}
