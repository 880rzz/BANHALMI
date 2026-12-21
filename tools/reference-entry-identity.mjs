import {createHash} from 'node:crypto';

// Display name, locale, sorting date and scope never influence this deep link.
// Existing explicit project/media anchors remain authoritative. If the source
// changes identity rather than merely spelling/parameter form, keep the old ID
// as an explicit alias so inbound references survive.
export function referenceRecordAnchor(sourceIdentity) {
 if(typeof sourceIdentity!=='string'||!sourceIdentity.trim())throw Error('Missing canonical reference source identity');
 return 'reference-entry-'+createHash('sha256').update(sourceIdentity).digest('hex').slice(0,20);
}
