// Account verification endpoints are exact public responses, not rendered pages.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

const verification = new Map([
  ['openai-business-profile-11e6ddbe8082631ccf2ae7d11dd747c66472952a13970db09b3778b9edf17e92.html', '106ac28e325fc27c17bb2b9f46776d2098bbeda8655eeaeb0544bb381e98cc1c']
]);

export function isPublicVerificationArtifact(file, root = '.') {
  const relative = path.relative(path.resolve(root), path.resolve(file)).split(path.sep).join('/');
  const prescribedDigest = verification.get(relative);
  if (!prescribedDigest) return false;
  const bytes = fs.readFileSync(file);
  if (createHash('sha256').update(bytes).digest('hex') !== prescribedDigest)
    throw new Error('Public account verification artifact does not match the reviewed original.');
  return true;
}
