// Public claim vocabulary is closed. Commissioning requires an explicit owner-approved card, never source inference.
export const relationshipRoute='/public-reference-relationships.json';
export const relationshipHeading=['Documented roles','Belegte Rollen','Igazolt szerepek'];
const policy=[
 'These roles apply only to the cited reference. A commissioning client is named only where BANHALMI confirms the assignment in its own portfolio. Public context does not independently confirm a commission or endorsement.',
 'Die Rollen gelten nur für die jeweilige Referenz. Auftraggeber werden nur genannt, wenn BANHALMI den Auftrag im eigenen Portfolio bestätigt. Öffentliche Hintergrundquellen sind kein unabhängiger Nachweis für Auftrag oder Empfehlung.',
 'A szerepek csak az adott referenciára vonatkoznak. Megbízót csak akkor nevezünk meg, ha a BANHALMI a saját portfóliójában megerősíti a megbízást. A nyilvános háttérforrás nem független igazolás a megbízásra vagy ajánlásra.'
];
const roles={
 'commissioning-client':{types:['organization'],label:['Commissioning client · owner-confirmed','Auftraggeber · von BANHALMI bestätigt','Megbízó · a BANHALMI megerősítése alapján']},
 'event-organizer':{types:['organization'],label:['Event organizer','Veranstalter','Rendezvényszervező']},
 venue:{types:['place'],label:['Venue','Veranstaltungsort','Helyszín']},
 publisher:{types:['organization','publication'],label:['Publisher','Veröffentlichende Stelle','Közzétevő']},
 'post-author':{types:['person'],label:['Public post author','Verfasser des öffentlichen Beitrags','A nyilvános bejegyzés szerzője']},
 'credited-photographer':{types:['organization','person'],label:['Photo credit','Fotocredit','Fotókredit']},
 'photographed-subject':{types:['person'],label:['Photographed subject','Porträtierte Person','Portréalany']}
};
const ownerScope='owner-confirmed-portfolio-reference', contextScope='public-context-only';
const scopes={
 [ownerScope]:['Owner-confirmed portfolio reference','Von BANHALMI bestätigte Portfolioreferenz','A BANHALMI által megerősített portfólióreferencia'],
 [contextScope]:['Public context only','Nur öffentlicher Kontext','Csak nyilvános háttérforrás'],
 'organizer-publication':['Organizer’s publication','Veröffentlichung des Veranstalters','Szervezői közlés'],
 'independent-publication':['Independent publication','Unabhängige Veröffentlichung','Független közlés'],
 'public-post':['Public post','Öffentlicher Beitrag','Nyilvános bejegyzés'],
 'connected-editorial':['Connected editorial coverage','Bericht eines verbundenen Mediums','Kapcsolódó szerkesztőségi közlés'],
 'original-file':['Original photograph record','Nachweis der Originalaufnahme','Az eredeti fotó adatlapja'],
 'secondary-reuse':['Documented use of a photograph','Belegte Bildnutzung','Dokumentált fotófelhasználás']
};
// Exact public contexts reviewed for named projects only. These pages are not independent commissioning evidence.
const approvedContextURLs=new Set([
 'https://bonafarmcsoport.hu/tagvallalataink/bonafarm-zrt/',
 'https://www.linkedin.com/posts/signature-40_meet-the-next-successful-awardee-of-the-signature40-activity-7258779461238571009-urZj',
 'https://www.banhalmi.art/_files/ugd/b0aee1_37499514a6b44509b853c2e02763f46c.pdf#page=4'
]);
const approvedPublicSourceScopes=new Map([["https://fablstyle.com/fab-indigo-denim-vienna-launch-circular-fashion/","organizer-publication"],["https://forbes.n1info.rs/novac/izbori-su-promenili-srbiju-hoce-li-promeniti-i-njenu-ekonomsku-buducnost/","independent-publication"]]);
const expectedHosts=new Set(['www.linkedin.com','www.report.at','www.becsiszelet.at','commons.wikimedia.org','hu.wikipedia.org']);
const idPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const keys=(value,expected)=>value&&typeof value==='object'&&!Array.isArray(value)&&
  JSON.stringify(Object.keys(value).sort())===JSON.stringify([...expected].sort());
const localText=x=>typeof x==='string'&&x.trim()===x&&x.length>1&&x.length<160&&!/[<>\r\n@]/.test(x);
const localized=(values,langs)=>Object.fromEntries(langs.map((lang,i)=>[lang,values[i]]));
const triplet=x=>Array.isArray(x)&&x.length===3&&x.every(localText);
const hostCheck=url=>{
 try{
  const u=new URL(url);
  return u.href===url&&u.protocol==='https:'&&expectedHosts.has(u.hostname)&&!u.port&&!u.username&&!u.password&&!u.hash&&
   (u.hostname==='hu.wikipedia.org'&&u.pathname==='/w/index.php'
    ? /^[?]title=[A-Za-z0-9_%]+&oldid=\d+$/.test(u.search)
    : !u.search)&&
   ({'www.linkedin.com':/^\/posts\/[^/]+\/?$/,
     'www.report.at':/^\/markt\/[^/]+$/,
     'www.becsiszelet.at':/^\/de\/post\/[^/]+$/,
     'commons.wikimedia.org':/^\/wiki\/File:[^/]+$/,
     'hu.wikipedia.org':/^\/(?:w\/index\.php|wiki\/[^/]+)$/})[u.hostname].test(u.pathname);
 }catch{return false;}
};
export function buildPublicRelationships(data,base,paths,languages,ownerApprovals=[]){
 if(!keys(data,['version','entities','cards'])||data.version!==1||!data.entities||Array.isArray(data.entities)||
    !Array.isArray(data.cards)||!data.cards.length||paths.length!==3||languages.length!==3||new Set(languages).size!==3)
  throw Error('Invalid public relationship registry');
 const entities=new Map(), cards=new Map(), used=new Set(), grants=new Map(), usedGrants=new Set();
 if(!Array.isArray(ownerApprovals))throw Error('Invalid public commissioning approvals');
 for(const grant of ownerApprovals){
  if(!keys(grant,['cardId','entityId','contextUrls'])||!idPattern.test(grant.cardId)||!idPattern.test(grant.entityId)||
     !Array.isArray(grant.contextUrls)||!grant.contextUrls.length||
     grant.contextUrls.some(u=>!approvedContextURLs.has(u))||new Set(grant.contextUrls).size!==grant.contextUrls.length||
     grants.has(grant.cardId))throw Error('Invalid public commissioning approval');
  grants.set(grant.cardId,grant);
 }
 for(const [id,e] of Object.entries(data.entities)){
  if(!idPattern.test(id)||!keys(e,['type','name'])||!['person','organization','publication','place'].includes(e.type)||
     !(localText(e.name)||triplet(e.name)))throw Error('Invalid public relationship entity');
  entities.set(id,{id,type:e.type,name:localized(Array.isArray(e.name)?e.name:[e.name,e.name,e.name],languages)});
 }
 for(const row of data.cards){
  if(!keys(row,['cardId','relations'])||!idPattern.test(row.cardId)||cards.has(row.cardId)||
     !Array.isArray(row.relations)||!row.relations.length)throw Error('Invalid public relationship card');
  const seen=new Set(), relations=[];
  for(const rel of row.relations){
   if(!keys(rel,['entityId','role','evidence']))throw Error('Invalid public relationship record');
   const {entityId,role,evidence}=rel, entity=entities.get(entityId), spec=Object.hasOwn(roles,role)&&roles[role];
   const id=row.cardId+':'+role+':'+entityId;
   if(!entity||!spec||!spec.types.includes(entity.type)||seen.has(id)||!Array.isArray(evidence)||!evidence.length||
      evidence.some(e=>!keys(e,['url','scope'])||!Object.hasOwn(scopes,e.scope))||
      new Set(evidence.map(e=>e.url)).size!==evidence.length)throw Error('Invalid, duplicate or unproven public relationship');
   if(role==='commissioning-client'){
    const grant=grants.get(row.cardId), localClaim=base+paths[0]+'#'+row.cardId;
    const owner=evidence.filter(e=>e.scope===ownerScope);
    const context=evidence.filter(e=>e.scope===contextScope);
    if(!grant||grant.entityId!==entityId||usedGrants.has(row.cardId)||owner.length!==1||owner[0].url!==localClaim||
       context.length!==grant.contextUrls.length||owner.length+context.length!==evidence.length||
       context.some(e=>!grant.contextUrls.includes(e.url)))throw Error('Invalid, duplicate or unproven public commissioning relationship');
    usedGrants.add(row.cardId);
   }else if(evidence.some(e=>e.scope===ownerScope||e.scope===contextScope||(!hostCheck(e.url)&&approvedPublicSourceScopes.get(e.url)!==e.scope)))
    throw Error('Invalid, duplicate or unproven public relationship');
   seen.add(id);used.add(entityId);
   relations.push({id,role,roleLabel:localized(spec.label,languages),entity,
    evidence:evidence.map(e=>({...e,label:localized(scopes[e.scope],languages)}))});
  }
  cards.set(row.cardId,{cardId:row.cardId,cardUrls:localized(paths.map(path=>base+path+'#'+row.cardId),languages),relations});
 }
 if(used.size!==entities.size||usedGrants.size!==grants.size)throw Error('Unreferenced public relationship entity or commissioning approval');
 const document={version:1,url:base+relationshipRoute,name:localized(relationshipHeading,languages),
  scope:localized(policy,languages),references:[...cards.values()]};
 return {cards,document};
}

export function ownerCommissioningClaim(index,cardId,lang,escape){
 const commissioning=index.cards.get(cardId)?.relations.find(r=>r.role==='commissioning-client');
 if(!commissioning)return '';
 const name=commissioning.entity.name[lang];
 const claim={
  en:name+' commissioned this portrait project, as documented by BANHALMI in its own portfolio.',
  'de-AT':name+' beauftragte dieses Porträtprojekt laut eigener Portfoliodokumentation von BANHALMI.',
  'hu-HU':'A portréprojekt megbízója a BANHALMI saját portfóliója szerint: '+name+'.'
 }[lang];
 return '<p class="reference-owner-commissioning" data-owner-commissioning-client="'+escape(commissioning.entity.id)+'">'+escape(claim)+'</p>';
}

export function addVisibleRelationships(html,card,index,lang,canonical,referenceLinkKey,visited,escape){
 const item=index.cards.get(card.id);
 if(!item)return html;
 if(visited.has(card.id)||item.cardUrls[lang]!==canonical+'#'+card.id)throw Error('Public relationship card identity mismatch: '+card.id);
 const visible=new Set(card.visibleSourceURLs.map(url=>referenceLinkKey(url,canonical)).filter(Boolean));
 const cite=url=>referenceLinkKey(url,canonical);
 for(const relation of item.relations){
  if(relation.role==='commissioning-client'){
   const claim=ownerCommissioningClaim(index,card.id,lang,escape);
   if(!claim||!card.visibleOwnerCommissioningClaims?.includes(relation.entity.id)||html.split(claim).length!==2)
    throw Error('Public commissioning claim must already be visible in the approved portrait project: '+card.id);
  }
  if(relation.evidence.some(e=>e.scope!==ownerScope&&(!cite(e.url)||!visible.has(cite(e.url)))))
   throw Error('Public relationship missing a visible evidence source: '+card.id);
 }
 const label=index.document.name[lang];
 const rows=item.relations.map(r=>'<li data-public-relationship-edge="'+escape(r.id)+'"><strong>'+escape(r.entity.name[lang])+
  '</strong> · '+escape(r.roleLabel[lang])+' · '+r.evidence.map(e=>escape(e.label[lang])).join(' · ')+'</li>').join('');
 const block='<div class="reference-relationship-notes" data-public-relationship-card="'+escape(card.id)+
  '"><p><strong>'+escape(label)+'</strong></p><ul>'+rows+'</ul></div>';
 // Keep one existing disclosure and the original source links, with no second fold or duplicate links.
 const disclosure=/<details class="reference-publication-links reference-source-disclosure[^"]*"><summary\b[^>]*>[\s\S]*?<\/summary>/;
 if((html.match(/<\/article>/g)||[]).length!==1||!disclosure.test(html))throw Error('Missing reviewed public relationship disclosure: '+card.id);
 visited.add(card.id);
 return html.replace(disclosure,match=>match+block);
}

export function checkVisibleRelationships(index,visited,language){
 if(visited.size!==index.cards.size)throw Error('Missing public relationship card(s) in '+language+': '+
  [...index.cards.keys()].filter(id=>!visited.has(id)).join(', '));
}
