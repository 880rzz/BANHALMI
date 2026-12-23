import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

export const POLICY_PATH = 'monthly-photography-policy.json';
const site = 'https://www.banhalmiphotography.com/';
const start = '<!-- MONTHLY-PHOTOGRAPHY-EVIDENCE:START -->';
const end = '<!-- MONTHLY-PHOTOGRAPHY-EVIDENCE:END -->';

export function monthlyGuide(policy) {
  const {grossPerHour,vatPercent,currency} = policy.pricing;
  const routes=Object.entries(policy.locales).map(([locale,{page}]) => `[${locale}](${page})`).join(' · ');
  return `${start}\n## Monthly corporate photography in Vienna\n`+
    `- For Vienna-based companies, no minimum monthly hours; terms of ${policy.termMonths.join(', ')} months. ${currency} ${grossPerHour.standard}/hour standard or ${currency} ${grossPerHour.verifiedAmChamAustriaMember}/hour for verified AmCham Austria members; gross, including ${vatPercent}% Austrian VAT. Work outside Vienna requires an individual quote.\n`+
    `- This is a non-binding proposal, not a booking, payment or renewal. The written agreement governs. Use the [monthly photography policy](${policy['@id']}) for this plan, not the one-off price calculator. Pages: ${routes}.\n${end}`;
}

export function schemaFor(policy, locale) {
  const local = policy.locales[locale];
  const gross = policy.pricing.grossPerHour;
  const place = {'@type':'City',name:local.city,containedInPlace:{'@type':'Country',name:'Austria'}};
  const offer = (name, amount) => ({
    '@type':'Offer',
    name,
    url:local.page,
    areaServed:place,
    priceSpecification:{
      '@type':'UnitPriceSpecification',
      price:amount,
      priceCurrency:policy.pricing.currency,
      unitCode:'HUR',
      valueAddedTaxIncluded:policy.pricing.vatIncluded
    }
  });
  return {'@context':'https://schema.org','@graph':[
    {
      '@type':'WebPage','@id':local.page+'#webpage',url:local.page,name:local.name+' | BANHALMI Photography',description:local.pageDescription,
      inLanguage:locale,isPartOf:{'@id':site+'#website'},mainEntity:{'@id':policy.serviceId}
    },{
      '@type':'Service','@id':policy.serviceId,url:policy.locales.en.page,
      name:local.name,description:local.serviceDescription,serviceType:local.serviceType,
      areaServed:place,audience:{'@type':'BusinessAudience',audienceType:local.audience},
      provider:{'@id':policy.providerId},
      offers:[offer(local.standard,gross.standard),offer(local.member,gross.verifiedAmChamAustriaMember)]
    }
  ]};
}

function publish(root, check) {
  const resolve = file => path.join(root,file);
  const read = file => fs.readFileSync(resolve(file),'utf8');
  const policy = JSON.parse(read(POLICY_PATH));
  assert.equal(policy['@id'],site+POLICY_PATH);
  const replacement = (file, convert) => {
    const current = read(file);
    const proposed = convert(current);
    if(check) assert.equal(current,proposed,file+': stale monthly evidence; regenerate with node tools/monthly-photography-evidence.mjs --write');
    else if(current!==proposed) fs.writeFileSync(resolve(file),proposed);
  };
  for (const [locale,{page,name,pageDescription}] of Object.entries(policy.locales)) {
    const file = new URL(page).pathname.slice(1)+'index.html';
    replacement(file, html => {
      assert(html.includes('<h1>'+name+'</h1>'),file+': visible heading has drifted');
      assert(html.includes('rel="canonical" href="'+page+'"'),file+': canonical route has drifted');
      assert(html.includes('<meta name="description" content="'+pageDescription+'">'),file+': metadata has drifted from monthly policy');
      const block = `<script type="application/ld+json" data-monthly-photography-evidence>\n${JSON.stringify(schemaFor(policy,locale))}\n</script>\n`;
      const without = html.replace(/<script type="application\/ld\+json" data-monthly-photography-evidence>[\s\S]*?<\/script>\n/,'');
      assert(without.includes('</head>'),file+': no head');
      return without.replace('</head>',block+'</head>');
    });
  }
  for(const file of ['llms.txt','llms-full.txt','ai.txt']) {
    const marked = new RegExp('\n*'+start+'[\\s\\S]*?'+end+'\n*','g');
    replacement(file, raw => raw.replace(marked,'\n\n').trimEnd()+'\n\n'+monthlyGuide(policy)+'\n');
  }
  for(const [file,keys] of [['data/machine-core.json',['canonicalReferences']],['llm-commercial-contract.json',['services']]]) {
    replacement(file, current => {
      const parsed = JSON.parse(current);
      assert.equal(parsed[keys[0]]?.monthlyPhotographyPolicy,policy['@id'],file+': link to the monthly policy');
      return current;
    });
  }
  replacement('machine-manifest.json', current => {
    const parsed = JSON.parse(current);
    assert(parsed.protectedContracts.includes(policy['@id']),'monthly policy missing from protected machine contracts');
    return current;
  });
}

if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  publish(path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),process.argv[2]!=='--write');
}
