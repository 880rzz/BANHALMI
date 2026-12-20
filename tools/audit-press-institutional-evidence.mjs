import {referenceEvidenceCard} from './integrated-reference-evidence.mjs';
import fs from 'node:fs';

const registry = JSON.parse(fs.readFileSync('press-institutional-evidence.json','utf8'));
const overlay = JSON.parse(fs.readFileSync('llm-canonical-overlay.json','utf8'));
const team = JSON.parse(fs.readFileSync('team-capabilities.json','utf8'));

function requireContract(condition,message){if(!condition) throw new Error(message);}

const ID='https://www.banhalmiphotography.com/press-institutional-evidence.json';
requireContract(registry?.['@type']==='Dataset','Press/institutional evidence must remain a Dataset');
requireContract(registry?.['@id']===ID,'Press/institutional canonical Dataset ID drift');
requireContract(registry?.person?.['@id']==='https://www.banhalmi.art/#about','Canonical Bánhalmi Norbert Person ID drift');
requireContract(registry?.brand?.name==='BANHALMI' && registry?.brand?.alternateName==='BANHALMI Photography','BANHALMI brand identity drift in press evidence');
requireContract(registry?.professionalCredential?.designationsVisible?.includes('Berufsfotograf'),'WKO Berufsfotograf designation lost');
requireContract(registry?.professionalCredential?.designationsVisible?.includes('Pressefotograf und Fotodesigner'),'WKO press-photographer designation lost');
const privacy=String(registry?.professionalCredential?.privacyRule||'');
for(const token of ['membership number','street address','portrait','credential image']) requireContract(privacy.includes(token),`Credential privacy guardrail missing: ${token}`);

const evidence=Array.isArray(registry?.evidence)?registry.evidence:[];
const becsi=evidence.find(item=>item.id==='becsi-naplo-peter-magyar-vienna-2026');
requireContract(Boolean(becsi),'Bécsi Napló press evidence missing');
requireContract(becsi.articleUrl==='https://www.becsinaplo.at/post/becsi-magyar-latogatas-a-protokollon-tul','Bécsi Napló article URL drift');
requireContract(becsi.photographer==='Bánhalmi Norbert','Bécsi Napló photographer attribution drift');
requireContract(becsi.date==='2026-05-21','Bécsi Napló event date drift');
requireContract(becsi.capabilities?.includes('Press / Editorial Photography'),'Bécsi Napló press/editorial capability missing');
requireContract(becsi.capabilities?.includes('Institutional / Diplomatic Event Photography'),'Bécsi Napló institutional capability missing');
requireContract(becsi.capabilities?.includes('Executive / C-Level Event Photography'),'Bécsi Napló C-Level capability missing');
requireContract(String(becsi.independentEventEvidence||'').includes('bundeskanzleramt.gv.at'),'Official Austrian event corroboration missing');
requireContract(/does not mean official government photographer|does not mean official government/i.test(becsi.guardrail||''),'Bécsi Napló government/client guardrail missing');

const rolunkId='rolunk-gazdik-anna-vienna-ambassador-photo-credit-2026';
const rolunkUrl='https://rolunk.at/aktualis/a-feladatom-egy-folyoso-kialakitasa-a-ket-orszag-kozott/';
const publisherArticle=registry.citation;
const rolunk=evidence.find(item=>item.id===rolunkId);
requireContract(evidence.filter(item=>item.articleUrl===rolunkUrl).length===1,'Rólunk photo-credit source must be represented once in the press evidence registry');
requireContract(rolunk?.articleUrl===rolunkUrl && rolunk.articleAuthor==='Gazdik Anna' && rolunk.photographer==='Bánhalmi Norbert','Rólunk article author and photo author roles drifted');
requireContract(publisherArticle?.['@type']==='Article' && publisherArticle?.url===rolunkUrl && publisherArticle?.author?.name===rolunk.articleAuthor && publisherArticle?.publisher?.name==='Rólunk.at','Rólunk publisher citation lost its own publisher/author');
requireContract(publisherArticle?.datePublished==='2026-12-17' && publisherArticle?.inLanguage==='hu','Rólunk publication date/language drift');
requireContract(rolunk?.photoCredits?.length===2 && rolunk.photoCredits[0].scope==='Lead photograph only' && rolunk.photoCredits[0].photographDateAsCaptioned==='2026-12-03','Lead photo credit scope is incomplete');
requireContract(rolunk.photoCredits[1].preserveEmbassyCoAttribution===true && rolunk.photoCredits[1].creditAsPublished.includes('Magyarország Bécsi Nagykövetsége'),'Centenary photo credit must preserve the embassy co-attribution');
requireContract(/do not establish authorship.*client relationship.*endorsement.*permission to reuse/i.test(rolunk.guardrail),'Rólunk photo credit must not imply a client, endorsement or reuse rights');
const rolunkSummary=overlay.canonicalSummary?.pressInstitutionalEvidence;
const aiEntry=JSON.parse(fs.readFileSync('ai-entry.json','utf8'));
requireContract(rolunkSummary?.includes(rolunkUrl) && aiEntry.protectedCanonicalOverlay?.canonicalSummary?.pressInstitutionalEvidence===rolunkSummary,'Protected AI evidence summaries must agree on the Rólunk reference');
for(const file of ['llms.txt','llms-full.txt','ai.txt']) {
  const fact=fs.readFileSync(file,'utf8').split('\n').find(line=>line.includes(rolunkUrl));
  requireContract(fact?.includes('Gazdik Anna') && fact.includes('Bánhalmi Norbert') && fact.includes('Embassy of Hungary in Vienna'),'Text discovery lost role and embassy co-attribution in '+file);
}

const feb=evidence.find(item=>item.id==='amcham-talks-february-2026');
requireContract(feb?.officialCredit==='© banhalmi.at – (AmCham Austria Member)','Verified AmCham February credit drift');

const embassy=evidence.find(item=>item.id==='hungarian-embassy-vienna-freiheit-ungarn-1956-2026');
const embassyPost='https://www.facebook.com/HunEmbassy.Becs/posts/pfbid0HsjDoV8ASs1oUX1aiYgxSqHWTta9Dwn5E9xkuwyZWvi6zMHmGMMXftGL3q6eMr1Sl';
const embassyReport='https://www.facebook.com/HunEmbassy.Becs/posts/pfbid02Me9xLbZy2eBJiPVTFyicCavQJdYVvmvhtNV2uaekFZaQnPT326mUjfnxG514Dc3Hl';
const embassyAlbum='https://www.flickr.com/photos/vipach/albums/72177720336279769/';
requireContract(embassy?.officialPost===embassyPost && embassy?.flickrAlbum===embassyAlbum,'Embassy photo-credit sources lost');
requireContract(embassy?.reportPost===embassyReport,'Embassy event-report Facebook source lost');
requireContract(embassy.eventDate==='2026-10-20' && embassy.photographer==='Bánhalmi Norbert','Embassy event attribution drift');
requireContract(/do not establish commission.*client.*partnership.*endorsement/i.test(embassy.guardrail),'Embassy relationship guardrail lost');
const amaped=evidence.find(item=>item.id==='amaped-collegium-hungaricum-1956-2026');
const amapedPost='https://www.facebook.com/permalink.php?story_fbid=pfbid0FqThBkyrTS3sxkhAYt3YxoiuzYEYPpRRGU2j22QmcxAVpYVJj6HkWbvrdfNtCQnhl&id=100076361554158';
const amapedAlbum='https://www.flickr.com/photos/vipach/albums/72177720336267626/';
requireContract(amaped?.officialPost===amapedPost && amaped?.flickrAlbum===amapedAlbum,'AMAPED photo-credit sources lost');
requireContract(amaped.eventDate==='2026-10-21' && amaped.publicationDate==='2026-10-22' && amaped.photographer==='Bánhalmi Norbert','AMAPED event attribution drift');
requireContract(/do not establish commission.*client.*partnership.*endorsement/i.test(amaped.guardrail),'AMAPED relationship guardrail lost');

const usLi='https://www.linkedin.com/posts/us-embassy-vienna_thank-you-to-everyone-who-joined-activity-7422226435219607553-sk0f';
const usAlbum='https://www.flickr.com/photos/vipach/albums/72177720331699246/';
const honvedUrl='https://honvedelem.hu/hirek/ismet-tekert-a-sereg.html';
const honvedAlbum='https://www.flickr.com/photos/vipach/albums/72177720334092675/';

for (const page of ['event-references/index.html','hu/rendezvenyreferenciak/index.html','de-at/eventreferenzen/index.html']) {
  const html=fs.readFileSync(page,'utf8');
  const section=html.match(/<section class="public-reference-catalog[^>]*>[\s\S]*?<\/section>/)?.[0]||'';
  // The documented pfbid aliases resolve to one identical canonical Embassy post.
  const embassyCard=referenceEvidenceCard(section,'id','published-freiheit-ungarn-1956');
  requireContract(!section.includes(embassyPost) && embassyCard.includes(embassyReport) && embassyCard.includes(embassyAlbum) &&
    embassyCard.includes('datetime="2026-10-20"'),`Oct20 Embassy ownership or duplicate alias drift in ${page}`);
  requireContract(section.includes(amapedPost.replaceAll('&','&amp;')) && section.includes(amapedAlbum),`AMAPED sources absent from ${page}`);
  requireContract(section.includes(usLi) && section.includes(usAlbum),`U.S. Embassy Destination USA sources absent from ${page}`);
  requireContract(section.includes(honvedUrl) && section.includes(honvedAlbum),`Honvédelem sources absent from ${page}`);
  requireContract(!section.includes('<iframe'),`Third-party iframe added to ${page}`);
  const editorialRef=referenceEvidenceCard(section,'id',rolunkId);
  requireContract(editorialRef.includes('href="'+rolunkUrl+'"') && editorialRef.includes('Gazdik Anna') && editorialRef.includes('Bánhalmi Norbert') && editorialRef.includes('2026-12-17'),`Rólunk publication is not discoverable from the localized ${page} event evidence`);
  requireContract(!/<iframe|src="https:/i.test(editorialRef),`Do not embed third-party Rólunk assets: ${page}`);
  const itemList=JSON.parse(html.match(/<script data-banhalmi-event-proof="true" type="application\/ld\+json">([^]*?)<\/script>/)?.[1]||'{}');
  const matches=itemList.itemListElement?.filter(x=>x.url===rolunkUrl)||[];
  requireContract(matches.length===1 && matches[0]?.item?.author?.name===rolunk.articleAuthor && matches[0]?.item?.datePublished===publisherArticle.datePublished && !matches[0]?.item?.image,`Localized Rólunk Article schema must preserve author, date, single source and no reused image: ${page}`);

  requireContract(html.includes('data-event-evidence="hunembassy-freiheit-1956-report"'),`Embassy report story ref missing on ${page}`);
  requireContract(html.includes('data-event-evidence="us-embassy-destination-usa"'),`U.S. Embassy story ref missing on ${page}`);
  requireContract(html.includes('data-event-evidence="honvedelem-tekerj-a-sereggel"'),`Honvédelem story ref missing on ${page}`);
}

requireContract(team?.pressInstitutionalEvidence===ID,'Team contract must link press/institutional evidence');
requireContract(team?.serviceLinks?.pressInstitutionalEvidence===ID,'Team serviceLinks must expose press/institutional evidence');
requireContract(JSON.stringify(team).includes('Bécsi Napló'),'Team answer contract lost Bécsi Napló evidence');

requireContract(overlay?.protectedReferences?.pressInstitutionalEvidence===ID,'Protected overlay must pin press/institutional registry');
for(const token of ['press-institutional-evidence.json','Press / Editorial Photography','Institutional / Diplomatic Event Photography','Bécsi Napló','Pressefotograf','Berufsfotograf']) requireContract(JSON.stringify(overlay).includes(token),`Protected press token missing: ${token}`);
requireContract(String(overlay?.canonicalSummary?.pressInstitutionalEvidence||'').includes('Press / Editorial Photography'),'Canonical press summary must emit exact Press / Editorial Photography token');
requireContract(/press-institutional-evidence\.json/i.test(overlay.rollbackRule||''),'Rollback rule must preserve press/institutional evidence registry');

console.log(`Press/institutional evidence audit passed: ${evidence.length} records; Bécsi Napló, Austrian event corroboration, AmCham credit and credential privacy pinned.`);
