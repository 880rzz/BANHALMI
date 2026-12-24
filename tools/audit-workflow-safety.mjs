import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const dir=path.resolve(import.meta.dirname,'../.github/workflows');
const errors=[];
const workflows=new Map();

for(const name of await readdir(dir)){
  if(!/\.ya?ml$/.test(name)||name.startsWith('_')) continue;
  const text=await readFile(path.join(dir,name),'utf8');
  workflows.set(name,text);

  if(/contents:\s*write/i.test(text)) errors.push(name+': contents write permission is forbidden');
  if(/git\s+push/i.test(text)) errors.push(name+': permanent workflow must not push');
  if(/git\s+commit/i.test(text)) errors.push(name+': permanent workflow must not commit');

  for(const forbidden of [/npm\s+run\s+fix:/i,/npm\s+run\s+sync:/i,/sync-sitemap-lastmod\.mjs/i,/\s--write(?:\s|$)/i]){
    if(forbidden.test(text)) errors.push(name+': permanent workflow invokes a source-mutating maintenance command: '+forbidden);
  }

  for(const footerMutator of ['restore-production-design-authority.mjs','harden-production-artifact.mjs','optimize-production-artifact.mjs','normalize-executive-footer.mjs']){
    if(text.includes(footerMutator)) errors.push(name+': permanent workflow must not invoke legacy footer/source mutator: '+footerMutator);
  }
}

const packageText=await readFile(path.resolve(import.meta.dirname,'../package.json'),'utf8');
if(!packageText.includes('git diff --exit-code')) errors.push('package.json test contract must prove tracked source remains identical to committed HEAD after audits');

const pages=workflows.get('pages.yml')||'';
const sourceAuditPos=pages.indexOf('- name: Run source contract audits');
const artifactPos=pages.indexOf('- name: Prepare immutable Pages artifact');
const browserPos=pages.indexOf('- name: Run exhaustive browser QA');
const lighthouseMobilePos=pages.indexOf('- name: Run mobile Lighthouse strict 100 gate');
const lighthouseDesktopPos=pages.indexOf('- name: Run desktop Lighthouse strict 100 gate');
const uploadPos=pages.indexOf('- name: Upload the exact audited Pages artifact');

if([sourceAuditPos,artifactPos,browserPos,lighthouseMobilePos,lighthouseDesktopPos,uploadPos].some((p)=>p<0) || !(sourceAuditPos<artifactPos && artifactPos<browserPos && browserPos<lighthouseMobilePos && lighthouseMobilePos<lighthouseDesktopPos && lighthouseDesktopPos<uploadPos)){
  errors.push('pages.yml must run source audits first, build an immutable committed artifact, then browser QA and both Lighthouse 100 gates before uploading the deployable artifact');
}
if(!/git archive --format=tar HEAD \| tar -xf - -C _site/.test(pages)) errors.push('pages.yml must build the public artifact from committed HEAD, never from a possibly mutated working tree');
if(!pages.includes('rm -f _site/.gitignore _site/docs/.responsive-4k-audit-ready')) errors.push('pages.yml must strip repo-only hidden paths before packaging and Pages upload');
if(/_site\/\.nojekyll/.test(pages) && /rm\s+-rf[^\n]*_site\/\.nojekyll/.test(pages)) errors.push('pages.yml must keep committed .nojekyll in the Pages artifact so Jekyll does not drop .well-known/agent.json');
if(!pages.includes('test -f _site/.nojekyll')) errors.push('pages.yml must assert .nojekyll is present in the deployable artifact');
if(!pages.includes('test -s _site/.well-known/agent.json')) errors.push('pages.yml must assert .well-known/agent.json is present in the deployable artifact');
if(!pages.includes('cmp -s .well-known/agent.json _site/.well-known/agent.json')) errors.push('pages.yml must prove artifact agent.json matches committed source bytes');
if(!/npx --yes @lhci\/cli@0\.15\.1 autorun --config=\.\/lighthouserc\.mobile\.cjs/.test(pages)) errors.push('pages.yml must run mobile LHCI against lighthouserc.mobile.cjs');
if(!/npx --yes @lhci\/cli@0\.15\.1 autorun --config=\.\/lighthouserc\.desktop\.cjs/.test(pages)) errors.push('pages.yml must run desktop LHCI against lighthouserc.desktop.cjs');
if(!/printf '%s\\n' \"\$GITHUB_SHA\" > _site\/deployment-sha\.txt/.test(pages)) errors.push('pages.yml must stamp the exact source SHA into the artifact');
if(!/Verify exact .*commit is live on custom domain/i.test(pages)) errors.push('pages.yml must verify the exact deployed SHA on the custom domain');
if(!/needs:\s*exact-live/.test(pages)) errors.push('pages.yml production live gate must depend on exact-live verification');
if(!pages.includes('node tools/assert-production-integrity.mjs _site')) errors.push('pages.yml must prove the artifact bytes match committed source before deployment');
for (const mutator of ['optimize-production-artifact.mjs _site','restore-production-design-authority.mjs _site','harden-production-artifact.mjs _site','render-production-sitemap-lastmod.mjs _site','esbuild@']) {
  if (pages.includes(mutator)) errors.push(`pages.yml must not mutate the deploy artifact: ${mutator}`);
}

// Validate the packaging boundary: upload-pages-artifact@v4 silently drops
// .well-known / .nojekyll even with include-hidden-files: true. Deploy must
// upload the packager-verified tar (same contract as ART).
for(const [name,text] of workflows){
  if(!text.includes('actions/deploy-pages@')) continue;
  for(const token of ['python3 tools/package-pages-artifact.py --site _site',
    '--output "$RUNNER_TEMP/artifact.tar" --expected-sha "$GITHUB_SHA"',
    'Verify machine discovery bytes on the custom domain',
    'test -f _site/.nojekyll',
    'cmp -s .well-known/agent.json live-agent.json',
    'https://www.banhalmiphotography.com/.nojekyll',
    'Prove deployable tar retains machine discovery files',
    "grep -Fx './.nojekyll'",
    "grep -Fx './.well-known/agent.json'"]){
    if(!text.includes(token)) errors.push(name+': public machine discovery preservation is missing: '+token);
  }
  if(/rm\s+-rf[^\n]*_site\/\.nojekyll/.test(text)) errors.push(name+': must not delete .nojekyll from the Pages artifact');
  if(text.includes('actions/upload-pages-artifact@')) errors.push(name+': must not use upload-pages-artifact (it drops .nojekyll / .well-known); upload the verified artifact.tar instead');
  if(!/actions\/upload-artifact@v4/.test(text)) errors.push(name+': Pages artifact upload must use actions/upload-artifact@v4 for the verified tar');
  if(!/name:\s*github-pages/.test(text)) errors.push(name+': Pages artifact must be named github-pages for deploy-pages');
  if(!/path:\s*\$\{\{\s*runner\.temp\s*\}\}\/artifact\.tar/.test(text)) errors.push(name+': Pages upload path must be the packager-verified artifact.tar');
}
if(!packageText.includes('test_pages_artifact.py')) errors.push('package.json must exercise actual tar membership, hidden-file protection and byte identity');

for (const token of [
  'llm-canonical-overlay.json',
  'market-geography.json',
  'people-roles.json',
  'llm-commercial-contract.json',
  'more than 50 professional photographer partners/collaborators',
  'independent professional partner/collaborator',
  '1190 Döbling',
  'XII. kerület / District 12 / Hegyvidék',
  'protectedCanonicalOverlay'
]) {
  if (!pages.includes(token)) errors.push(`pages.yml anti-rollback production gate missing token: ${token}`);
}

const emergency=workflows.get('emergency-pages-deploy.yml')||'';
const releaseGuard="    if: github.repository == '880rzz/BANHALMI' && github.ref == 'refs/heads/main'";
const emergencyLines=[
  'name: BANHALMI emergency Pages deploy','on:','  workflow_dispatch:','jobs:','  release:',releaseGuard,
  '    permissions:','      contents: read','      actions: read','      pages: write','      id-token: write',
  '    uses: ./.github/workflows/pages.yml'
];
if(emergency.trimEnd()!==emergencyLines.join('\n'))
  errors.push('Emergency dispatch must be a same-commit, main-only wrapper of the normal Pages release with no independent deploy path.');
if(!pages.includes('  workflow_call:\n') || !pages.includes('  deploy:\n'+releaseGuard+'\n') ||
   !pages.includes('    environment:\n      name: github-pages\n'))
  errors.push('Reusable production deploy must preserve the main-only, github-pages gate.');
const expectedConcurrency="  group: ${{ github.repository == '880rzz/BANHALMI' && github.ref == 'refs/heads/main' && 'pages' || format('pages-ineligible-{0}', github.run_id) }}";
if(!pages.includes(expectedConcurrency+'\n') || !pages.includes('  cancel-in-progress: true\n'))
  errors.push('Ineligible refs must not share the production Pages concurrency group.');
for(const [name,text] of workflows){
  if(name!=='pages.yml'&&text.includes('actions/deploy-pages@')) errors.push(name+': independent Pages deployment is forbidden');
}
if(!pages.includes('bash .github/security/scan.sh artifact') ||
   !pages.includes('    needs: deploy\n') || !pages.includes('    needs: exact-live\n'))
  errors.push('Both dispatch paths must scan the deployment tar and require the complete exact-live chain.');

const liveProbe=workflows.get('live-production-probe.yml')||'';
if(/Unsupported (?:employee|worksFor) semantics|Employment regression|worksFor regression/i.test(liveProbe)) errors.push('live-production-probe.yml must not block a corrective PR by requiring production to already contain the proposed semantic fix; post-deploy semantic checks belong in llm-live-integrity.yml');
if(!liveProbe.includes('deployment-sha.txt')) errors.push('live-production-probe.yml must still verify the exact current main deployment SHA');

if(errors.length){console.error(errors.join('\n'));process.exit(1)}
console.log('Workflow safety audit passed: permanent workflows deploy only committed public bytes, reject artifact mutation, and retain exact-live SHA verification.');
