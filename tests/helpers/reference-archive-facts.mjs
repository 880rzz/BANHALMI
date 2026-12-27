import fs from 'node:fs';
const locales=JSON.parse(fs.readFileSync('reference-archive-facts.json','utf8')).locales;
const records=new Map(Object.values(locales).flatMap(x=>x.records).map(n=>[n['@id'],n]));
// Tests of historical roles and source timestamps use the exact linked evidence
// record, rather than expecting the Google-facing collection page to be a
// ticket listing, social platform or video watch page.
export const sourceEvidenceNode=node=>records.get(node?.['@id'])||node;
export const sourceEvidenceGraph=graph=>graph.map(sourceEvidenceNode);
