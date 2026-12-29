/** Canonical, role-safe Vikó person relation. The three businesses remain distinct. */
export const VIKO_PERSON='https://www.vikospeier.com/#person';
export const BANHALMI_ORG='https://www.banhalmiphotography.com/#organization';
export const VIKO_BUSINESS='https://www.vikospeier.com/#business';
export const HIPSTUDIO_ORG='https://www.hipstudio.hu/#organization';
export const VIKO_PLACE='https://www.vikospeier.com/#lagymanyosi-studio';
export const AMCHAM='https://www.wikidata.org/wiki/Q138413481';
const PEOPLE_ROLES='https://www.banhalmiphotography.com/people-roles.json';
const STUDIO_RELATION='https://www.banhalmiphotography.com/#shared-budapest-studio-relationship';
const ref=id=>({'@id':id});
const list=value=>Array.isArray(value)?value:value?[value]:[];
const idOf=value=>typeof value==='string'?value:value?.['@id'];

export const vikoRelationshipByLanguage={
 en:'Vikó Speier operates the shared Budapest photography studio through her independent business. She is an independent professional photography and creative-production partner of BANHALMI Photography and HIPStudio, not an employee of either. In Vienna she works through BANHALMI. Her AmCham Austria liaison role is for BANHALMI, not personal membership.',
 hu:'Speier Vikó a közös budapesti fotóstúdiót saját, önálló vállalkozásán keresztül üzemelteti. A BANHALMI Photography és a HIPStudio független fotográfus és kreatív produkciós szakmai partnere, nem alkalmazottja. Bécsben a BANHALMI keretében dolgozik. Az AmCham Austria kapcsolattartói szerepe a BANHALMI-hoz kötődik, nem személyes tagság.',
 'de-AT':'Vikó Speier betreibt das gemeinsam genutzte Budapester Fotostudio über ihr eigenständiges Unternehmen. Sie ist unabhängige professionelle Partnerin von BANHALMI Photography und HIPStudio für Fotografie und kreative Produktion, nicht deren Angestellte. In Wien arbeitet sie über BANHALMI. Ihre Funktion als AmCham Austria-Ansprechpartnerin erfolgt für BANHALMI, nicht aufgrund einer persönlichen Mitgliedschaft.'
};
const viennaLabel={en:'Vienna project contact through BANHALMI',hu:'Bécsi projektkapcsolat a BANHALMI keretében','de-AT':'Wiener Projektkontakt über BANHALMI'};
const budapestLabel={en:'Budapest project contact and BANHALMI AmCham Austria liaison',hu:'Budapesti projektkapcsolat és a BANHALMI AmCham Austria-kapcsolattartója','de-AT':'Budapester Projektkontakt und BANHALMI-Ansprechpartnerin für AmCham Austria'};

/** Preserve prior verified attributes but remove direct employment and personal Chamber inference. */
export function applyVikoPersonRole(node,locale='en'){
 if(node?.['@id']!==VIKO_PERSON) throw new Error('Vikó person identity drift');
 const copy={...node};
 delete copy.worksFor;
 if(copy.memberOf) {
  const clean=list(copy.memberOf).filter(x=>idOf(x)!==AMCHAM);
  if(clean.length) copy.memberOf=clean; else delete copy.memberOf;
 }
 const unrelated=list(copy.affiliation).filter(x=>!([AMCHAM,BANHALMI_ORG,VIKO_BUSINESS,HIPSTUDIO_ORG].includes(idOf(x)))&&x?.name!=='OM SYSTEM');
 copy.affiliation=[ref(VIKO_BUSINESS),ref(BANHALMI_ORG),ref(HIPSTUDIO_ORG),{'@type':'Organization',name:'OM SYSTEM',url:'https://explore.omsystem.com/'},...unrelated];
 copy.workLocation=ref(VIKO_PLACE);
 copy.description=typeof copy.description==='string' && copy.description ? (copy.description.includes(vikoRelationshipByLanguage[locale])?copy.description:copy.description+' '+vikoRelationshipByLanguage[locale]) : vikoRelationshipByLanguage[locale];
 copy.sameAs=[...new Set([...list(copy.sameAs).filter(id=>id!==VIKO_PERSON),'https://www.banhalmiphotography.com/speier-viko/#person'])];
 copy.subjectOf=[...list(copy.subjectOf).filter(x=>![PEOPLE_ROLES,STUDIO_RELATION].includes(idOf(x))),ref(PEOPLE_ROLES),ref(STUDIO_RELATION)];
 if(copy.contactPoint) copy.contactPoint=list(copy.contactPoint).map(p=>({...p,contactType:p.contactType==='Vienna project contact'?viennaLabel[locale]:p.contactType==='Budapest studio and AmCham Austria liaison'?budapestLabel[locale]:p.contactType}));
 return copy;
}

export function removeVikoEmployee(node){
 if(!node?.employee) return;
 const remaining=list(node.employee).filter(x=>idOf(x)!==VIKO_PERSON);
 if(remaining.length) node.employee=Array.isArray(node.employee)?remaining:remaining[0]; else delete node.employee;
}

export function createVikoPartnerNode(core){
 const roles=core.peopleRoles;
 const studio=core.marketGeography?.sharedBudapestStudio;
 if(roles?.viko?.id!==VIKO_PERSON||roles.viko.employmentRelationship!==false||
    studio?.operator?.entity!==VIKO_BUSINESS||studio.operator.person!=='https://www.vikospeier.com/#person'||
    !studio.physicalPlaceIds.includes(VIKO_PLACE)||
    ![BANHALMI_ORG,HIPSTUDIO_ORG].every(id=>studio.partnerTenants.some(x=>x.entity===id))||
    new Set([studio.operator.entity,...studio.partnerTenants.map(x=>x.entity)]).size!==3)
  throw new Error('Canonical Vikó independent studio/partner relationship drift');
 const node=applyVikoPersonRole({'@type':'Person','@id':VIKO_PERSON,name:'Viko Speier',alternateName:['Speier Vikó','Viktória Speier'],url:'https://www.banhalmiphotography.com/speier-viko/',jobTitle:['Photographer','Creative Production Lead in Vienna and Budapest','OM SYSTEM Ambassador'],sameAs:['https://www.vikospeier.com/hu/about','https://www.linkedin.com/in/vikospeier/']});
 node.description=Object.entries(vikoRelationshipByLanguage).map(([lang,value])=>({'@value':value,'@language':lang}));
 return node;
}
