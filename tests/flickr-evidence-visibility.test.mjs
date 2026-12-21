import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const evidence = JSON.parse(readFileSync("external-photography-evidence.json", "utf8"));
const ids = ["72177720336279769","72177720336267626","72177720336284361","72177720336290536","72177720336292582"];
const verifiedPortfolio = JSON.parse(readFileSync("event-portfolio-index.json", "utf8"));
const previouslyHeldContexts = new Map([
  ["72177720336284361", "https://fablstyle.com/fab-indigo-denim-vienna-launch-circular-fashion/"],
  ["72177720336290536", "https://at.linkedin.com/company/amcham-austria"],
  ["72177720336292582", "https://culture.hu/hu/wien/hirek/70-jahre-ungarnaufstand-1956-2-2"],
]);
const records = evidence.flickrArchive?.selectedEventAlbums ?? [];
assert.equal(records.length, 7, "seven selected evidence records: five existing albums plus two Embassy references");
const legacyRecords = records.filter(record => ids.some(id => record.url.includes(id)));
assert.equal(legacyRecords.length, 5);
assert.deepEqual(legacyRecords.map(record => record.url), ids.map(id => "https://www.flickr.com/photos/vipach/albums/" + id));
const wreathRecord = records.find(record => record.url.includes("72177720336659851"));
assert.ok(wreathRecord, "1956 Palais Trautson event gallery is recorded");
assert.match(wreathRecord.independentPhotoCredit, /facebook\.com\/share\/p\/1RoKCXdWAu/);
assert.match(wreathRecord.attributionStatus, /supplied screenshot/);
const schoolCentenaryRecord = records.find(record => record.url === "https://flic.kr/s/aHBqjDbbcr");
assert.ok(schoolCentenaryRecord, "Hungarian School Association centenary gallery is recorded");
assert.match(schoolCentenaryRecord.independentPhotoCredit, /facebook\.com\/share\/p\/1RsLBTp2Kq/);
assert.match(schoolCentenaryRecord.attributionStatus, /supplied screenshot/);
assert.equal(evidence.flickrArchive.url, "https://www.flickr.com/photos/vipach/albums");
for (const [index,record] of legacyRecords.entries()) {
  if (index === 0) {
    assert.match(record.attributionStatus, /credited by the embassy/);
    assert.match(record.independentPhotoCredit, /facebook\.com\/HunEmbassy\.Becs\/posts\//);
  } else if (index === 1) {
    assert.match(record.attributionStatus, /credited by AMAPED/);
    assert.match(record.independentPhotoCredit, /story_fbid=pfbid0FqThBkyrTS3sxkhAYt3YxoiuzYEYPpRRGU2j22QmcxAVpYVJj6HkWbvrdfNtCQnhl/);
    assert.match(record.name, /70 Years of Remembrance/);
  } else assert.match(record.attributionStatus, /team-level/);
  assert.match(record.relationshipGuardrail, /endorsement/);
}
for (const [path, destination] of [
  ["event-photography/index.html","event-references/index.html"],
  ["hu/rendezvenyfotozas/index.html","hu/rendezvenyreferenciak/index.html"],
  ["de-at/eventfotografie/index.html","de-at/eventreferenzen/index.html"],
]) {
  const event = readFileSync(path, "utf8");
  const html = readFileSync(destination, "utf8");
  assert.doesNotMatch(event, /id="event-flickr-gallery"/);
  assert.doesNotMatch(event, /href="#event-flickr-gallery"/);
  assert.doesNotMatch(event, /external-proof-card/);
  const serviceMain = event.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] || '';
  const archive = '/' + destination.replace(/index\.html$/, '');
  assert.match(serviceMain, /data-service-approach/);
  assert.doesNotMatch(serviceMain, /data-service-project-link|href="https:\/\/www\.flickr\.com\/photos\/vipach\/albums\/\d+/);
  const albumAction = 'href="https://www.flickr.com/photos/vipach/albums"';
  assert.equal(serviceMain.split(albumAction).length,2,'one general Flickr album call to action, not an individual event');
  const eventHero = serviceMain.match(/<section\b[^>]*data-event-hero[^>]*>[\s\S]*?<\/section>/)?.[0] || '';
  assert.match(eventHero, /data-event-album-action[^>]*><a[^>]*class="btn btn-primary"[^>]*href="https:\/\/www\.flickr\.com\/photos\/vipach\/albums"/);
  assert.equal(serviceMain.split('href="' + archive + '"').length, 2, 'one complete local archive link');
  for (const id of ['55548217073', '55547083552']) {
    assert.equal(serviceMain.split('href="https://www.flickr.com/photos/vipach/' + id + '/"').length, 2);
    assert.ok(serviceMain.match(/class="service-photo-sources"[\s\S]*?<\/aside>/)?.[0].includes(id), 'retain individual image source inside gallery credit');
  }
  assert.ok(html.includes("/albums/" + ids[0]), path + " must link the embassy-credit album");
  assert.ok(html.includes("/albums/" + ids[1]), path + " must link the AMAPED-credit album");
  assert.ok(html.includes("https://flic.kr/s/aHBqjDbbcr"), path + " must link the Embassy school-centenary gallery");
  assert.ok(html.includes("https://www.flickr.com/photos/vipach/albums/72177720336659851/"), path + " must link the Palais Trautson event gallery");
  for (const id of ids.slice(2)) {
    const url = "https://www.flickr.com/photos/vipach/albums/" + id;
    const entry = verifiedPortfolio.hasPart.find(row => row.url === url);
    const section = html.split('id="curated-event-albums"')[1]?.split('</section>')[0] || '';
    assert.equal(entry?.creditSource, url, "Previously held albums need public named-credit readback");
    assert.equal(entry?.creditText, "Norbert Bánhalmi / BANHALMI Photography");
    assert.equal(entry?.citation, previouslyHeldContexts.get(id), "Previously held albums need verified external event context");
    assert.match(entry?.creditEvidence, /Public album with named credit/);
    if (id !== "72177720336290536") assert.match(entry.creditEvidence, /context only/);
    assert.ok(section.includes('href="' + url + '"'), path + " verified reference must remain a visible link");
    assert.ok(!html.replace(section, '').includes('href="' + url + '"'), path + " must not reintroduce a highlighted hero or duplicate for a portfolio-only album");
  }
}
const llms = readFileSync("llms.txt", "utf8");
assert.match(llms, /flickrArchive\.selectedEventAlbums/);
const overlay = JSON.parse(readFileSync("llm-canonical-overlay.json", "utf8"));
assert.match(overlay.eventAlbumEvidenceRule, /seven selected|Seven selected/);
console.log("Flickr evidence, public UX, LLM routing: PASS");
