/* BANHALMI guided quote calculator — capacity-based, multilingual estimate logic. */
(function(){
  'use strict';
  var VAT=0.20;
  var DEFAULT_HUF_RATE=400;
  var pricesGross={};
  var pricingLoaded=false,pricingReady=false,pricingError='',pricingMeta={brandIncluded:0,artIncluded:0,hufRate:DEFAULT_HUF_RATE};
  var packageNames={en:{headshotcv:'Headshot CV',quick30:'30-minute headshot',guided60:'60-minute guided portrait',guided120:'120-minute guided portrait'},hu:{headshotcv:'Headshot CV',quick30:'30 perces headshot',guided60:'60 perces vezetett portré',guided120:'120 perces vezetett portré'},de:{headshotcv:'Headshot CV',quick30:'30-Minuten-Headshot',guided60:'Geführtes 60-Minuten-Porträt',guided120:'Geführtes 120-Minuten-Porträt'}};
  var copy={
    en:{net:'Net',vat:'VAT',gross:'Gross',vat20:'The orientation estimate includes 20% Austrian VAT. A 0% VAT treatment may apply only after verification of the company, VAT ID and applicable legal requirements.',reverse:'The orientation estimate continues to include 20% Austrian VAT. A 0% VAT treatment becomes valid only after the company, VAT ID and applicable legal requirements have been verified.',individual:'individual portrait',group:'group portrait',brand:'brand photography',art:'fine-art photography',event:'event photography',people:'people',person:'person',photographers:'photographer station(s)',retouches:'retouched images',perPerson:'per person',travel:'travel',vehicles:'vehicle(s)',instant:'immediate on-site retouching',hours:'started hour(s)',coordination:'date coordination requested',included:'included in package',mobileStudio:'mobile studio',crew:'crew members',addons:{stylist:'stylist',hair:'hair stylist',makeup:'make-up artist',express:'express delivery',artdirection:'art direction'}},
    hu:{net:'Nettó',vat:'ÁFA',gross:'Bruttó',vat20:'A forintösszegek rögzített 1 EUR = 400 HUF tervezési árfolyamon jelennek meg, és 20% osztrák ÁFÁ-t tartalmaznak. A 0%-os ÁFA csak ellenőrzés után válhat érvényessé.',reverse:'A forintösszegek rögzített 1 EUR = 400 HUF tervezési árfolyamon jelennek meg. A kalkuláció továbbra is 20% osztrák ÁFÁ-t tartalmaz; a 0%-os kezelés csak jogi és adószám-ellenőrzés után érvényes.',individual:'egyéni portré',group:'csoportos portré',brand:'brand fotózás',art:'művészi fotózás',event:'rendezvényfotózás',people:'fő',person:'fő',photographers:'fotósállomás',retouches:'retusált kép',perPerson:'személyenként',travel:'kiszállás',vehicles:'gépjármű',instant:'azonnali helyszíni retusálás',hours:'megkezdett óra',coordination:'időpont-egyeztetés kérése',included:'a csomagban foglalt',mobileStudio:'mobil stúdió',crew:'stábtag',addons:{stylist:'stylist',hair:'fodrász',makeup:'sminkes',express:'expressz átadás',artdirection:'művészeti irányítás'}},
    de:{net:'Netto',vat:'USt.',gross:'Brutto',vat20:'Die vorläufige Kalkulation enthält 20% österreichische USt. Eine 0%-Behandlung kann erst nach Prüfung des Unternehmens, der UID und der anwendbaren gesetzlichen Voraussetzungen gültig werden.',reverse:'Die vorläufige Kalkulation enthält weiterhin 20% österreichische USt. Die 0%-Behandlung wird erst nach Prüfung des Unternehmens, der UID und der anwendbaren gesetzlichen Voraussetzungen gültig.',individual:'Einzelporträt',group:'Gruppenporträt',brand:'Brand-Fotografie',art:'Fine-Art-Fotografie',event:'Eventfotografie',people:'Personen',person:'Person',photographers:'Fotostation(en)',retouches:'retuschierte Bilder',perPerson:'pro Person',travel:'Anfahrt',vehicles:'Fahrzeug(e)',instant:'sofortige Retusche vor Ort',hours:'begonnene Stunde(n)',coordination:'Terminabstimmung gewünscht',included:'im Paket enthalten',mobileStudio:'mobiles Studio',crew:'Teammitglieder',addons:{stylist:'Styling',hair:'Hair-Styling',makeup:'Make-up',express:'Expresslieferung',artdirection:'Art Direction'}}
  };
  function applyPricingJson(data){var p=data&&data.priceComponentsGrossEUR;if(!p)throw new Error('priceComponentsGrossEUR missing');var map={headshotcv:'headshotCvGross',quick30:'individualQuick30',guided60:'individualGuided60',guided120:'individualGuided120',groupSetup:'groupSetupLaterRetouching',groupPerson:'groupPerPersonLaterRetouching',brand60:'brandFastOneHour',brand120:'brandTwoHours',brand180:'brandThreeHours',brand240:'brandFourHours',art60:'fineArtOneHour',art120:'fineArtTwoHours',art180:'fineArtThreeHours',eventBusiness:'businessEventEntry',event60:'eventOneHour',event120:'eventTwoHours',event180:'eventThreeHours',event240:'eventFourHours',eventFullDay:'eventFullDay',retouchPortrait:'retouchedImagePortrait',retouchGroup:'retouchedImageGroup',retouchArt:'retouchedImageFineArt',stylist:'stylist',hair:'hair',makeup:'makeup',express:'expressDelivery',mobile:'mobileStudio',artdirection:'artDirection',instantretouch:'instantRetouchingPerStartedHourGross',travelVehicle:'travelPerVehicleGross',extraPhotographer:'additionalPhotographer',extraPhotographerEventHour:'additionalPhotographerEventPerHour'};var missing=[];Object.keys(map).forEach(function(k){var n=Number(p[map[k]]);if(!isFinite(n)||n<0)missing.push(map[k]);});if(missing.length)throw new Error('Missing/invalid price keys: '+missing.join(', '));Object.keys(map).forEach(function(k){pricesGross[k]=Number(p[map[k]]);});var services=Array.isArray(data.services)?data.services:[];var brand=services.find(function(x){return x&&x.id==='brand-visual-positioning';});var art=services.find(function(x){return x&&x.id==='fine-art';});pricingMeta.brandIncluded=Number(brand&&brand.includedRetouchedImages);pricingMeta.artIncluded=Number(art&&art.includedRetouchedImages);var fx=data&&data.fixedCurrencyConversions&&data.fixedCurrencyConversions.EUR_HUF;pricingMeta.hufRate=Number(fx&&fx.rate)||DEFAULT_HUF_RATE;if(!isFinite(pricingMeta.brandIncluded)||pricingMeta.brandIncluded<0||!isFinite(pricingMeta.artIncluded)||pricingMeta.artIncluded<0)throw new Error('Missing included-retouch metadata');if(!isFinite(pricingMeta.hufRate)||pricingMeta.hufRate<=0)throw new Error('Missing fixed EUR/HUF planning rate');pricingLoaded=true;pricingReady=true;pricingError='';}
  function pricingUiError(f){var l=lang(f);return l==='hu'?'Az árlista jelenleg nem tölthető be. Az ajánlat letöltése és elküldése átmenetileg nem lehetséges.':l==='de'?'Die Preisliste kann derzeit nicht geladen werden. Download und Versand des Angebots sind vorübergehend nicht möglich.':'The price list cannot be loaded right now. Quote download and submission are temporarily unavailable.';}function quoteRoot(f){return f.closest('[data-quote-root]')||f.closest('.smart-quote-layout')||f.parentElement;}function setPricingUi(ready,message){document.querySelectorAll('[data-download-quote-pdf]').forEach(function(b){b.disabled=!ready;b.setAttribute('aria-disabled',ready?'false':'true');});document.querySelectorAll('[data-smart-quote]').forEach(function(f){f.setAttribute('data-pricing-ready',ready?'true':'false');f.querySelectorAll('[type=submit]').forEach(function(b){b.disabled=!ready;});var scope=quoteRoot(f);var n=f.querySelector('[data-pricing-status]')||(scope&&scope.querySelector('[data-pricing-status]'));if(n){n.hidden=ready;n.textContent=ready?'':(message==='pricing-error'?pricingUiError(f):(message||n.getAttribute('data-loading-message')||n.textContent||''));}});}function loadPricing(){
    var embedded=window.BANHALMI_PRICING_DATA;
    if(embedded){
      try{
        applyPricingJson(embedded);
        document.querySelectorAll('[data-smart-quote]').forEach(paint);
        setPricingUi(true,'');
      }catch(embeddedError){
        pricingReady=false;
        pricingError=String(embeddedError&&embeddedError.message||embeddedError);
        console.error('[BANHALMI quote] embedded pricing data is invalid.',embeddedError);
      }
    }
    if(pricingReady)return Promise.resolve(true);
    setPricingUi(false,'');
    var protocol=String(window.location&&window.location.protocol||'');
    if(!window.fetch||protocol==='file:'){
      if(pricingReady)return Promise.resolve(true);
      setPricingUi(false,'pricing-error');
      return Promise.resolve(false);
    }
    return fetch('/pricing.json',{cache:'no-store'}).then(function(r){
      if(!r.ok)throw new Error('pricing.json unavailable');
      return r.json();
    }).then(function(d){
      applyPricingJson(d);
      document.querySelectorAll('[data-smart-quote]').forEach(paint);
      setPricingUi(true,'');
      return true;
    }).catch(function(err){
      pricingError=String(err&&err.message||err);
      if(pricingReady){
        console.warn('[BANHALMI quote] network pricing refresh failed; verified embedded pricing remains active.',err);
        setPricingUi(true,'');
        return true;
      }
      pricingReady=false;
      console.error('[BANHALMI quote] pricing unavailable; quote submission is blocked.',err);
      setPricingUi(false,'pricing-error');
      return false;
    });
  }
  var serviceContextToCategory={portrait:'individual',brand:'brand',event:'event','fine-art':'art'};
  var categoryToServiceContext={individual:'portrait',group:'portrait',brand:'brand',event:'event',art:'fine-art'};
  var quoteContextPaths=['/requestaquote/','/hu/ajanlatkeres/','/de-at/anfrage/'];
  var audienceSelections={portrait:{key:'portrait_mode',field:'individual_mode',values:['headshotcv','quick30','guided60','guided120']},brand:{key:'brand_duration',field:'brand_duration',values:['brand60','brand120']},event:{key:'event_duration',field:'event_duration',values:['eventBusiness','event60','event120','event180','event240','eventFullDay']},'fine-art':{key:'art_type',field:'art_type',values:['actor','dance','performer','model-editorial','artportrait','lingerie','nude','other']}};
  var audienceParamKeys=Object.keys(audienceSelections).map(function(service){return audienceSelections[service].key;}).concat('art_duration');
  function applyAudienceSelection(f,service){try{var rule=audienceSelections[service];if(!rule)return;var query=new URLSearchParams(window.location.search),value=query.get(rule.key);
    if(service==='fine-art'){
      var duration=f.querySelector('[name="art_duration"]'),requested=query.get('art_duration');
      if(duration)duration.value=['art60','art120','art180'].includes(requested)?requested:'art60';
    }
    if(!value&&service==='event')value='eventBusiness';
    if(rule.values.indexOf(value)<0)return;var field=f.querySelector('[name="'+rule.field+'"][value="'+value+'"]');if(field)field.checked=true;}catch(_){}}
  function ensureBrandDurationDefault(f,service){if(service!=='brand'||f.querySelector('[name="brand_duration"]:checked'))return;var field=f.querySelector('[name="brand_duration"][value="brand60"]');if(field)field.checked=true;}
  function syncAudienceSelectionUrl(url,f,service){audienceParamKeys.forEach(function(key){url.searchParams.delete(key);});var rule=audienceSelections[service];if(!rule||!f)return url;var category=f.querySelector('[name="category"]:checked');if(!category||category.value!==serviceContextToCategory[service])return url;var field=f.querySelector('[name="'+rule.field+'"]:checked');if(field&&rule.values.indexOf(field.value)>=0)url.searchParams.set(rule.key,field.value);
    var duration=service==='fine-art'&&f.querySelector('[name="art_duration"]');
    if(duration&&['art60','art120','art180'].includes(duration.value))url.searchParams.set('art_duration',duration.value);
    return url;}
  function requestedServiceContext(){try{var raw=(new URLSearchParams(window.location.search).get('service')||'').trim().toLowerCase();return Object.prototype.hasOwnProperty.call(serviceContextToCategory,raw)?raw:'';}catch(_){return '';}}
  function legacyPersonalArtDestination(){try{if(quoteContextPaths.indexOf(window.location.pathname)<0)return '';var value=(new URLSearchParams(window.location.search).get('art_type')||'').trim().toLowerCase();if(['artportrait','lingerie'].indexOf(value)>=0)return window.location.pathname.indexOf('/hu/')===0?'https://www.banhalmi.art/hu/private-photography.html':window.location.pathname.indexOf('/de-at/')===0?'https://www.banhalmi.art/de-at/private-photography.html':'https://www.banhalmi.art/private-photography.html';if(value==='nude')return window.location.pathname.indexOf('/hu/')===0?'https://www.banhalmi.art/hu/exhibitions/ebredes.html':window.location.pathname.indexOf('/de-at/')===0?'https://www.banhalmi.art/de-at/exhibitions/ebredes.html':'https://www.banhalmi.art/exhibitions/ebredes.html';return '';}catch(_){return '';}}
  function serviceContextField(f){var field=f.querySelector('input[name="service_context"]');if(field)return field;field=document.createElement('input');field.type='hidden';field.name='service_context';f.appendChild(field);return field;}
  function updateServiceContextLanguageLinks(service,f){document.querySelectorAll('.lang-switch a[hreflang]').forEach(function(link){try{var url=new URL(link.getAttribute('href'),window.location.origin);if(url.origin!==window.location.origin||quoteContextPaths.indexOf(url.pathname)<0)return;url.searchParams.set('service',service);syncAudienceSelectionUrl(url,f,service);link.setAttribute('href',url.pathname+url.search+url.hash);}catch(_){}});}
  function storeServiceContext(f,service,source,replaceUrl){if(!service||!Object.prototype.hasOwnProperty.call(serviceContextToCategory,service))return '';f.setAttribute('data-service-context',service);f.setAttribute('data-service-context-source',source||'selection');serviceContextField(f).value=service;updateServiceContextLanguageLinks(service,f);if(replaceUrl){try{var url=new URL(window.location.href);if(quoteContextPaths.indexOf(url.pathname)>=0){url.searchParams.set('service',service);syncAudienceSelectionUrl(url,f,service);window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash);}}catch(_){}}return service;}
  function applyRequestedServiceContext(f){var service=requestedServiceContext();if(!service)return '';var category=serviceContextToCategory[service],field=f.querySelector('[name="category"][value="'+category+'"]');if(!field)return '';field.checked=true;applyAudienceSelection(f,service);ensureBrandDurationDefault(f,service);return storeServiceContext(f,service,'url',false);}
  function syncServiceContextFromCategory(f,replaceUrl){var field=f.querySelector('[name="category"]:checked');if(!field)return '';var service=categoryToServiceContext[field.value]||'';ensureBrandDurationDefault(f,service);return storeServiceContext(f,service,'selection',!!replaceUrl);}
  function val(f,n,d){var checkedField=f.querySelector('[name="'+n+'"]:checked');if(checkedField)return checkedField.value;var field=f.querySelector('[name="'+n+'"]');if(!field)return d;if(field.type==='radio'||field.type==='checkbox')return d;return field.value;}
  function num(f,n,d){var e=f.querySelector('[name="'+n+'"]'),x=e?parseFloat(e.value):d;return isFinite(x)?x:d;}
  function checked(f,n){return Array.prototype.map.call(f.querySelectorAll('[name="'+n+'"]:checked'),function(e){return e.value;});}
  function money(v,currency,language){var n=Number(v);if(!isFinite(n))n=0;var code=currency||'EUR',locale=code==='HUF'?'hu-HU':language==='de'?'de-AT':language==='hu'?'hu-HU':'en-GB';return new Intl.NumberFormat(locale,{style:'currency',currency:code,minimumFractionDigits:code==='HUF'?0:2,maximumFractionDigits:code==='HUF'?0:2}).format(n);}
  function lang(f){var l=(f.getAttribute('data-lang')||'en').toLowerCase();return l.indexOf('hu')===0?'hu':l.indexOf('de')===0?'de':'en';}
  function isPrivateEvent(f){return !!f.querySelector('[name="category"][data-private-event="true"]:checked');}
  function privateEventPackage(f){
    if(!isPrivateEvent(f))return null;
    var data=window.BANHALMI_PRIVATE_EVENT_PRICING;
    var hours=({event60:1,event120:2,event180:3,event240:4})[val(f,'event_duration','')];
    var found=data&&Array.isArray(data.packages)&&data.packages.find(function(p){return p.durationHours===hours;});
    return found&&Number.isFinite(found.grossEUR)&&found.grossEUR>0?found:null;
  }
  function privateCity(f){
    if(!isPrivateEvent(f)||['vienna','budapest'].includes(val(f,'location','vienna')))return '';
    return val(f,'private_event_city','');
  }
  function cityTravelIncluded(f){
    var city=privateCity(f),country=val(f,'travel_country',''),data=window.BANHALMI_PRIVATE_EVENT_PRICING;
    return !!(val(f,'specific_location','').trim()&&data&&data.included&&((city==='vienna'&&country==='AT'&&data.included.viennaCityOnLocationCoverage)||(city==='budapest'&&country==='HU'&&data.included.budapestCityOnLocationCoverage)));
  }
  function eventServiceLabel(f,uiLang){if(isPrivateEvent(f))return window.BANHALMI_PRIVATE_EVENT_PRICING.name[uiLang==='de'?'de-AT':uiLang];return {"en":{"business":"Business Event Coverage","cLevel":"C-Level / Institutional Event Photography"},"hu":{"business":"Business rendezvényfotózás","cLevel":"C-Level / intézményi rendezvényfotózás"},"de":{"business":"Business-Eventfotografie","cLevel":"C-Level- / institutionelle Eventfotografie"}}[uiLang][val(f,'event_duration','eventBusiness')==='eventBusiness'?'business':'cLevel'];}
  function selectedHours(f,cat){if(cat==='group')return Math.max(1,num(f,'group_hours',1));if(cat==='brand')return({brand60:1,brand120:2,brand180:3,brand240:4})[val(f,'brand_duration','brand60')]||1;if(cat==='event')return({eventBusiness:1,event60:1,event120:2,event180:3,event240:4,eventFullDay:8})[val(f,'event_duration','eventBusiness')]||1;if(cat==='art')return({art60:1,art120:2,art180:3})[val(f,'art_duration','art60')]||1;return({headshotcv:1/6,quick30:.5,guided60:1,guided120:2})[val(f,'individual_mode','quick30')]||1;}
  function peopleCount(f,cat){if(cat==='group')return Math.max(1,num(f,'people_count',1));if(cat==='brand')return Math.max(1,num(f,'brand_people_count',1));return 1;}
  function requiredPhotographers(f,cat){if(cat==='group')return Math.max(1,Math.ceil(peopleCount(f,cat)/(6*selectedHours(f,cat))));if(cat==='event'){var guests=Math.max(1,num(f,'event_guest_count',1)),tracks=Math.max(1,num(f,'event_parallel_tracks',1)),manual=Math.max(0,Math.floor(num(f,'event_extra_photographers',0))),recommended=Math.max(0,tracks-1,Math.ceil(guests/250)-1);return 1+Math.max(manual,recommended);}return 1;}
  function instantAllowed(cat,mode){return cat==='group'||cat==='brand'||(cat==='individual'&&mode!=='headshotcv');}
  function requiredInstantHours(f,cat,retouchesPerPerson){if(!instantAllowed(cat,val(f,'individual_mode','quick30')))return 0;var people=peopleCount(f,cat),capacityPeople=cat==='brand'?2:5,capacityImages=cat==='brand'?5:2;var byPeople=Math.ceil(people/capacityPeople),byImagesPerPerson=Math.ceil(retouchesPerPerson/capacityImages);return Math.max(1,byPeople,byImagesPerPerson);}
  function setAddonState(f,code,enabled){f.querySelectorAll('[name="addons"][value="'+code+'"]').forEach(function(el){if(!enabled)el.checked=false;el.disabled=!enabled;var wrap=el.closest('label,[data-option]');if(wrap)wrap.setAttribute('aria-disabled',enabled?'false':'true');});}
  function updatePanels(f){var cat=val(f,'category','individual');f.querySelectorAll('[data-panel]').forEach(function(p){p.hidden=p.getAttribute('data-panel')!==cat;});var ev=f.querySelector('[data-event-details]');if(ev)ev.hidden=cat!=='event';updateHeadshotUi(f);updateAddonAvailability(f);updateLocationUi(f);updateRetouchUi(f);updateBillingUi(f);updateDateCoordinationUi(f);syncRequiredMarks(f);}
  function updateLocationUi(f){
    var cityField=f.querySelector('[name="private_event_city"]'),cityWrap=f.querySelector('[data-private-event-city]');
    var showCity=isPrivateEvent(f)&&!['vienna','budapest'].includes(val(f,'location','vienna'));
    if(cityWrap)cityWrap.hidden=!showCity;
    if(cityField){cityField.required=showCity;cityField.disabled=!showCity;cityField.setAttribute('aria-required',String(showCity));if(!showCity){cityField.value='';cityField.setCustomValidity('');}}
var loc=val(f,'location','vienna'),needs=loc!=='vienna'&&loc!=='budapest',w=f.querySelector('[data-exact-location]'),i=f.querySelector('[name="specific_location"]'),cw=f.querySelector('[data-travel-country]'),c=f.querySelector('[name="travel_country"]');if(w)w.hidden=!needs;if(cw)cw.hidden=!needs;if(i){i.required=needs;i.setAttribute('aria-required',needs?'true':'false');if(!needs){i.setCustomValidity('');}}if(c){c.required=needs;c.setAttribute('aria-required',needs?'true':'false');if(!needs){c.value='';c.setCustomValidity('');}}}
  function updateHeadshotUi(f){var is=val(f,'category','individual')==='individual'&&val(f,'individual_mode','quick30')==='headshotcv',locations=f.querySelectorAll('[name="location"]'),ret=f.querySelector('[name="retouched_images"]');if(ret&&is){ret.value='1';ret.min='1';ret.max='1';ret.readOnly=true;}else if(ret){ret.max='300';ret.readOnly=false;}if(is&&locations.length){var current=val(f,'location','vienna');if(current!=='vienna'&&current!=='budapest'){var vienna=f.querySelector('[name="location"][value="vienna"]');if(vienna){if(vienna.type==='radio'||vienna.type==='checkbox')vienna.checked=true;else vienna.value='vienna';}else if(locations[0].tagName==='SELECT'){locations[0].value='vienna';}}}}
  function updateAddonAvailability(f){var cat=val(f,'category','individual'),mode=val(f,'individual_mode','quick30');setAddonState(f,'instantretouch',instantAllowed(cat,mode));if(cat==='individual'&&mode==='headshotcv'){setAddonState(f,'mobile',false);setAddonState(f,'express',false);setAddonState(f,'artdirection',false);}else{setAddonState(f,'mobile',true);setAddonState(f,'express',true);setAddonState(f,'artdirection',true);}}
  var retouchGuidance={
    en:{
      none:{included:'Choose a service to see its included image count.',extra:''},
      individual:{included:'The package includes 1 retouched image.',extra:'Enter the total number you want delivered. Each additional image is €35 gross.'},
      group:{included:'The package includes 1 retouched image per person.',extra:'Enter the number per person. Each additional image is €29 gross per person.'},
      brand:{included:'The package includes 3 retouched images for the project.',extra:'Enter the total for the whole project. Each image beyond the 3 included costs €35 gross.'},
      art:{included:'The package includes 2 retouched images for the project.',extra:'Enter the project total. Each additional image is €45 gross.'},
      event:{included:'Event photographs are not charged per image for portrait retouching.',extra:'If you already know the number of event images you need, enter an estimate. Otherwise, leave it blank.'}
    },
    hu:{
      none:{included:'Válasszon szolgáltatást a csomagban foglalt képek számához.',extra:''},
      individual:{included:'A csomag 1 retusált képet tartalmaz.',extra:'A mezőben a teljes átadandó képszámot adja meg. További kép: 14 000 Ft bruttó.'},
      group:{included:'A csomag 1 retusált képet tartalmaz / fő.',extra:'A mező a képszámot személyenként jelzi. További kép: 11 600 Ft / fő bruttó.'},
      brand:{included:'Az alapcsomag összesen 3 retusált képet tartalmaz.',extra:'Adja meg a projekt teljes képszámát. A benne foglalt 3 képen felül minden további kép bruttó 14 000 Ft.'},
      art:{included:'Az alapcsomag összesen 2 retusált képet tartalmaz.',extra:'A mezőben a projekt teljes képszámát adja meg. További kép: 18 000 Ft bruttó.'},
      event:{included:'Eseményfotózásnál nincs portréretus-díj.',extra:'Ha már tudja, hány eseményképre van szüksége, írjon be egy becslést. Egyébként hagyja üresen.'}
    },
    de:{
      none:{included:'Wählen Sie eine Leistung, um die enthaltene Bildanzahl zu sehen.',extra:''},
      individual:{included:'Das Paket enthält 1 retuschiertes Bild.',extra:'Geben Sie die gewünschte Gesamtzahl an. Jedes weitere Bild kostet €35 brutto.'},
      group:{included:'Das Paket enthält 1 retuschiertes Bild pro Person.',extra:'Geben Sie die Anzahl pro Person an. Jedes weitere Bild kostet €29 brutto pro Person.'},
      brand:{included:'Das Basispaket enthält insgesamt 3 retuschierte Bilder.',extra:'Geben Sie die Gesamtzahl für das Projekt an. Jedes weitere Bild über die 3 inkludierten Bilder hinaus kostet €35 brutto.'},
      art:{included:'Das Basispaket enthält insgesamt 2 retuschierte Bilder.',extra:'Geben Sie die Gesamtzahl für das Projekt an. Jedes weitere Bild kostet €45 brutto.'},
      event:{included:'Bei Events berechnen wir keine Porträtretusche pro Bild.',extra:'Wenn Sie bereits wissen, wie viele Eventbilder Sie brauchen, geben Sie eine Schätzung ein. Sonst lassen Sie das Feld frei.'}
    }
  };
  function retouchMinimum(cat){
    if(cat==='event'||cat==='private-event')return 0;
    if(cat==='brand')return pricingReady?pricingMeta.brandIncluded:3;
    if(cat==='art')return pricingReady?pricingMeta.artIncluded:2;
    return 1;
  }
  function retouchContext(f){
    var cat=val(f,'category','');
    if(cat==='individual'&&val(f,'individual_mode','')==='headshotcv')return 'headshotcv';
    if(cat==='event'&&isPrivateEvent(f))return 'private-event';
    return cat;
  }
  function setRetouchDefault(f){
    var field=f.querySelector('[name="retouched_images"]');
    if(!field)return;
    var context=retouchContext(f);
    if(!context||context===f.getAttribute('data-retouch-context'))return;
    f.setAttribute('data-retouch-context',context);
    var marker=f.querySelector('[name="quote_retouch_scope"]'),key='project-total-v2:'+context;
    if(marker&&marker.value===key)return;
    if(marker)marker.value=key;
    field.value=retouchMinimum(context)===0?'':String(retouchMinimum(context));
  }
  function updateRetouchUi(f){var selected=f.querySelector('[name="category"]:checked'),cat=selected?selected.value:'none',label=f.querySelector('[data-retouch-label]'),input=f.querySelector('[name="retouched_images"]');if(label&&selected){label.textContent=label.getAttribute('data-label-'+cat)||label.textContent;}if(input&&selected){var limits={individual:20,group:5,brand:20,art:20,event:500};input.min=String(retouchMinimum(cat));input.max=String(input.readOnly?1:limits[cat]||20);if(Number(input.value)>Number(input.max))input.value=input.max;}var note=f.querySelector('[data-retouch-guidance]'),included=note&&note.querySelector('[data-retouch-included]'),extra=note&&note.querySelector('[data-retouch-extra]');if(note&&included&&extra){var raw=(f.getAttribute('data-lang')||document.documentElement.lang||'en').toLowerCase(),lang=raw.indexOf('hu')===0?'hu':raw.indexOf('de')===0?'de':'en',copy=(retouchGuidance[lang]||retouchGuidance.en)[cat]||retouchGuidance[lang].none;included.textContent=copy.included;extra.textContent=copy.extra;extra.hidden=!copy.extra;}}
  function updateBillingUi(f){var business=val(f,'customer_type','')==='business',country=String(val(f,'billing_country','')).toUpperCase(),eu=['BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE'];var company=f.querySelector('[name="company"]'),vat=f.querySelector('[name="vat_id"]');if(company){company.required=business;if(!business)company.value='';}if(vat){vat.required=business&&country!=='AT'&&eu.indexOf(country)>=0;if(!business)vat.value='';}}
  function updateDateCoordinationUi(f){var checked=!!f.querySelector('[name="date_coordination_requested"]:checked');f.querySelectorAll('[name^="preferred_date_"],[name^="preferred_daypart_"]').forEach(function(e){e.disabled=checked;if(checked)e.value=e.name.indexOf('preferred_daypart_')===0?'any':'';});}
  function syncRequiredMarks(form){
    ['company','vat_id','travel_country','specific_location','private_event_city'].forEach(function(name){
      var field=form.elements.namedItem(name), label=field&&field.labels&&field.labels[0];
      var mark=label&&label.querySelector('.quote-required-mark');
      if(mark)mark.hidden=!field.required||field.disabled||!!field.closest('[hidden]');
    });
  }
  function markQuoteErrors(form, dateMissing, report){
    var category=form.querySelector('[data-category-grid]');
    var firstCategory=category&&category.querySelector('input[name="category"]');
    var categoryMissing=firstCategory&&!category.querySelector('input:checked');
    var firstDate=form.elements.namedItem('preferred_date_1');
    var categoryError=form.querySelector('[data-category-validation]');
    if(report&&categoryMissing&&!categoryError){
      categoryError=document.createElement('p');
      categoryError.id='quote-category-error';
      categoryError.className='field-help form-validation-message';
      categoryError.setAttribute('data-category-validation','');
      categoryError.setAttribute('aria-live','polite');
      category.insertAdjacentElement('afterend',categoryError);
    }
    if(categoryError){
      categoryError.hidden=!categoryMissing;
      categoryError.textContent=categoryMissing?form.getAttribute('data-category-error'):'';
    }
    if(category){
      category.classList.toggle('is-invalid-group',!!categoryMissing);
      if(categoryMissing&&categoryError)category.setAttribute('aria-describedby',categoryError.id);
      else category.removeAttribute('aria-describedby');
    }
    var firstInvalid=null;
    Array.from(form.elements).forEach(function(field){
      var visible=field.willValidate&&!field.closest('[hidden]')&&field.name!=='website';
      var missingText=field.required&&['text','email','textarea','tel'].includes(field.type)&&!field.value.trim();
      var invalid=visible&&(!field.validity.valid||missingText||field===firstDate&&dateMissing||field===firstCategory&&categoryMissing);
      field.classList.toggle('is-invalid-field',!!invalid);
      if(invalid){field.setAttribute('aria-invalid','true');if(!firstInvalid)firstInvalid=field;}
      else if(field.hasAttribute('aria-invalid'))field.removeAttribute('aria-invalid');
    });
    if(firstInvalid&&report){
      firstInvalid.focus({preventScroll:true});
      firstInvalid.scrollIntoView({block:'center',behavior:'instant'});
    }
    return !firstInvalid;
  }
  function validationFeedback(form){
    var field=form.querySelector('[aria-invalid="true"]');
    var category=form.querySelector('[data-category-validation]:not([hidden])');
    if(category&&category.textContent)return category.textContent;
    var availability=form.querySelector('[data-availability-error]:not([hidden])');
    if(availability&&availability.textContent&&(!field||field.name.indexOf('preferred_date_')===0))return availability.textContent;
    if(!field)return '';
    var l=lang(form),messages={
      en:{privacy:'Please confirm the privacy notice before sending.',email:'Enter a valid email address.',check:'Check this field: '},
      hu:{privacy:'Küldés előtt fogadja el az adatkezelési tájékoztatót.',email:'Adjon meg érvényes e-mail-címet.',check:'Ellenőrizze ezt a mezőt: '},
      de:{privacy:'Bitte bestätigen Sie vor dem Senden den Datenschutzhinweis.',email:'Geben Sie eine gültige E-Mail-Adresse ein.',check:'Bitte prüfen Sie dieses Feld: '}
    }[l];
    if(field.name==='privacy_acknowledged')return messages.privacy;
    if(field.type==='email'&&field.validity.typeMismatch)return messages.email;
    if(field.validity.customError)return field.validationMessage;
    var label=field.labels&&field.labels[0];
    var labelText=label&&label.textContent.replace(/\s*\*\s*$/, '').trim();
    return labelText?messages.check+labelText:'';
  }
  function validate(f,report){updatePanels(f);var ok=pricingReady&&(!isPrivateEvent(f)||!!privateEventPackage(f)),cat=val(f,'category','individual'),loc=val(f,'location','vienna'),exact=f.querySelector('[name="specific_location"]');if(exact){var bad=loc!=='vienna'&&loc!=='budapest'&&!exact.value.trim();exact.setCustomValidity(bad?(f.getAttribute('data-location-error')||'Enter the exact location.'):'');ok=ok&&!bad;}var area=f.querySelector('[name="private_event_city"]');
    if(area&&!area.disabled){var city=privateCity(f),country=val(f,'travel_country','');var badCity=!['vienna','budapest','outside'].includes(city)||(city==='vienna'&&country!=='AT')||(city==='budapest'&&country!=='HU');area.setCustomValidity(badCity?(area.getAttribute('data-invalid-message')||'Select a matching area and country.'):'');ok=ok&&!badCity;}
    var travel=f.querySelector('[name="travel_country"]');if(travel){var travelBad=loc!=='vienna'&&loc!=='budapest'&&!travel.value;travel.setCustomValidity(travelBad?(f.getAttribute('data-travel-country-error')||'Select the travel country.'):'');ok=ok&&!travelBad;}
    var coordination=!!f.querySelector('[name="date_coordination_requested"]:checked');var dateEls=[1,2,3].map(function(i){return f.querySelector('[name="preferred_date_'+i+'"]');}).filter(Boolean);var dates=dateEls.map(function(e){return e.value;}).filter(Boolean).sort();var seen={};var dateInvalid=false;dateEls.forEach(function(e){if(!e.value){e.setCustomValidity('');return;}var d=new Date(e.value+'T00:00:00');var duplicate=!!seen[e.value];seen[e.value]=true;var bad=isNaN(d.getTime())||!!(e.min&&e.value<e.min)||duplicate;e.setCustomValidity(bad?(f.getAttribute('data-date-invalid-error')||'Use unique future dates.'):'');dateInvalid=dateInvalid||bad;});var err=f.querySelector('[data-availability-error]'),dateBad=!coordination&&!dates.length;if(err){err.hidden=!(dateInvalid||dateBad&&(report||f.dataset.quoteValidationAttempted==='true'));err.textContent=dateBad?(f.getAttribute('data-date-error')||'Enter a date or request coordination.'):(dateInvalid?(f.getAttribute('data-date-invalid-error')||'Use unique future dates.'):'');}ok=ok&&!dateBad&&!dateInvalid;
    if(cat==='individual'&&val(f,'individual_mode','quick30')==='headshotcv'&&(loc!=='vienna'&&loc!=='budapest'))ok=false;if(report)f.dataset.quoteValidationAttempted='true';
    if(f.dataset.quoteValidationAttempted==='true'){
      ok=markQuoteErrors(f,dateBad,report)&&ok;
      var note=f.querySelector('[data-form-note][data-state="invalid"]');
      if(note){
        if(ok){note.hidden=true;note.removeAttribute('data-state');}
        else {var feedback=validationFeedback(f);if(feedback)note.textContent=feedback;}
      }
    }
    return ok;
  }
  function setDateMins(f){var today=new Date();today.setHours(0,0,0,0);today.setDate(today.getDate()+1);var min=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');f.querySelectorAll('input[type="date"]').forEach(function(e){e.min=min;});}
  function tax(f,gross){var customer=val(f,'customer_type',''),country=String(val(f,'billing_country','AT')).toUpperCase(),vat=((f.querySelector('[name="vat_id"]')||{}).value||'').toUpperCase().replace(/[^A-Z0-9]/g,''),company=((f.querySelector('[name="company"]')||{}).value||'').trim();var eu=['BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE'];var prefix=vat.slice(0,2),eligible=customer==='business'&&country!=='AT'&&eu.indexOf(country)>=0&&company&&vat.length>=6&&(prefix===country||(country==='GR'&&prefix==='EL'));var total=Math.round(gross*100)/100,net=Math.round((total/(1+VAT))*100)/100,vat=Math.round((total-net)*100)/100;return{net:net,vat:vat,total:total,reverse:false,reverseEligible:!!eligible,mode:eligible?'at-vat-20-potential-zero-after-verification':'at-vat-20'};}
  function emptyEstimate(ready,mode){return{gross:0,grossBeforeVatMode:0,net:0,vat:0,baseCurrency:'EUR',displayCurrency:'EUR',displayRate:1,displayGross:0,displayNet:0,displayVat:0,reverse:false,reverseEligible:false,vatMode:mode||'at-vat-20',parts:'',category:'',photographerCount:0,peopleCount:0,retouchedImagesPerPerson:0,retouchedImagesTotal:0,instantRetouchHours:0,pricingSource:ready?(pricingLoaded?'pricing.json':'embedded'):'unavailable',pricingReady:!!ready,customTravel:false,travelCountry:'',eventRecommendedPhotographers:0,eventDeliveredImagesEstimate:0};}
  function calculate(f){if(!pricingReady)return emptyEstimate(false,'pricing-unavailable');var categoryField=f.querySelector('[name="category"]:checked');if(!categoryField)return emptyEstimate(true,'at-vat-20');var cat=categoryField.value;if((cat==='individual'&&!f.querySelector('[name="individual_mode"]:checked'))||(cat==='brand'&&!f.querySelector('[name="brand_duration"]:checked'))||(cat==='event'&&!f.querySelector('[name="event_duration"]:checked')))return emptyEstimate(true,'at-vat-20');var privateMode=isPrivateEvent(f),privatePackage=privateEventPackage(f);if(privateMode&&!privatePackage)return emptyEstimate(false,'private-pricing-unavailable');var uiLang=lang(f),l=copy[uiLang],gross=0,parts=[],ret=cat==='event'?Math.max(0,num(f,'retouched_images',0)):Math.max(retouchMinimum(cat),num(f,'retouched_images',retouchMinimum(cat))),people=peopleCount(f,cat),photographers=requiredPhotographers(f,cat),mode=val(f,'individual_mode','quick30');if(cat==='individual'){gross+=pricesGross[mode]||pricesGross.quick30;if(mode!=='headshotcv')gross+=Math.max(0,ret-1)*pricesGross.retouchPortrait;parts.push(l.individual+' — '+((packageNames[uiLang]||packageNames.en)[mode]||mode));}else if(cat==='group'){gross+=pricesGross.groupSetup+people*pricesGross.groupPerson+people*Math.max(0,ret-1)*pricesGross.retouchGroup;if(photographers>1)gross+=(photographers-1)*pricesGross.extraPhotographer;parts.push(l.group+': '+people+' '+l.people+', '+photographers+' '+l.photographers+', '+ret+' '+l.retouches+' '+l.perPerson);}else if(cat==='brand'){var bd=val(f,'brand_duration','brand60');gross+=pricesGross[bd];var brandTotal=ret;gross+=Math.max(0,brandTotal-pricingMeta.brandIncluded)*pricesGross.retouchPortrait;parts.push(l.brand+': '+people+' '+l.people+', '+ret+' '+l.retouches+'; '+pricingMeta.brandIncluded+' '+l.included);}else if(cat==='art'){var ad=val(f,'art_duration','art60');gross+=pricesGross[ad];gross+=Math.max(0,ret-pricingMeta.artIncluded)*pricesGross.retouchArt;parts.push(l.art+': '+ret+' '+l.retouches+'; '+pricingMeta.artIncluded+' '+l.included);}else{var ed=val(f,'event_duration','eventBusiness');gross+=privateMode?privatePackage.grossEUR:pricesGross[ed];photographers=requiredPhotographers(f,cat);gross+=(photographers-1)*selectedHours(f,cat)*pricesGross.extraPhotographerEventHour;parts.push(eventServiceLabel(f,uiLang)+': '+(ret?ret+' '+(uiLang==='hu'?'becsült átadott kép':uiLang==='de'?'voraussichtlich gelieferte Bilder':'estimated delivered images')+', ':'')+photographers+' '+l.photographers+' ('+(uiLang==='hu'?'előzetesen ajánlott minimum':uiLang==='de'?'vorläufig empfohlenes Minimum':'preliminarily recommended minimum')+')');}var addons=checked(f,'addons').filter(function(code){return code!=='instantretouch'||instantAllowed(cat,mode);});if(cat==='individual'&&mode==='headshotcv')addons=addons.filter(function(code){return ['stylist','hair','makeup'].indexOf(code)>=0;});addons.forEach(function(x){if(x==='instantretouch'){var ih=requiredInstantHours(f,cat,ret);gross+=ih*pricesGross.instantretouch;parts.push(l.instant+': '+ih+' '+l.hours);}else if(x==='mobile'){var studios=Math.max(1,photographers);gross+=studios*pricesGross.mobile;parts.push(l.mobileStudio+': '+studios);}else{gross+=pricesGross[x]||0;parts.push((l.addons&&l.addons[x])||x);}});var location=val(f,'location','vienna'),travelCountry=String(val(f,'travel_country','')).toUpperCase(),crew=photographers+(addons.includes('stylist')?1:0)+(addons.includes('hair')?1:0)+(addons.includes('makeup')?1:0)+(addons.includes('instantretouch')?1:0),customTravel=false,localIncluded=cityTravelIncluded(f),travelGross=0; if(localIncluded){parts.push({"en":"Local travel within the selected city is included.","hu":"A kiválasztott városon belüli kiszállás benne van az árban.","de":"Die Anfahrt innerhalb der gewählten Stadt ist enthalten."}[uiLang]);}if(location!=='vienna'&&location!=='budapest'&&!localIncluded){if(travelCountry==='AT'||travelCountry==='HU'){var vehicles=Math.max(1,Math.ceil(crew/4));travelGross=vehicles*pricesGross.travelVehicle;gross+=travelGross;parts.push(l.travel+': '+vehicles+' '+l.vehicles+', '+crew+' '+l.crew);}else{customTravel=true;parts.push(uiLang==='hu'?'Nemzetközi utazás: egyedi ajánlat':uiLang==='de'?'Internationale Anreise: individuelles Angebot':'International travel: custom quote required');}}var totalRetouched=cat==='group'?people*ret:ret,t=tax(f,gross),displayCurrency=uiLang==='hu'?'HUF':'EUR',displayRate=displayCurrency==='HUF'?pricingMeta.hufRate:1,displayGross=displayCurrency==='HUF'?Math.round(t.total*displayRate):t.total,displayNet=displayCurrency==='HUF'?Math.round(displayGross/(1+VAT)):t.net,displayVat=displayCurrency==='HUF'?displayGross-displayNet:t.vat;return{gross:t.total,grossBeforeVatMode:Math.round(gross*100)/100,net:t.net,vat:t.vat,baseCurrency:'EUR',displayCurrency,displayRate,displayGross,displayNet,displayVat,reverse:false,reverseEligible:t.reverseEligible,vatMode:t.mode,parts:parts.join('; '),category:cat,photographerCount:photographers,peopleCount:people,retouchedImagesPerPerson:cat==='brand'?null:ret,retouchedImagesTotal:totalRetouched,instantRetouchHours:addons.includes('instantretouch')?requiredInstantHours(f,cat,ret):0,pricingSource:privateMode?'private-event-pricing.json':(pricingLoaded?'pricing.json':'unavailable'),pricingReady,customTravel,travelCountry,serviceLabel:cat==='event'?eventServiceLabel(f,uiLang):'',eventPricingTier:cat==='event'?(privateMode?'private':val(f,'event_duration','')==='eventBusiness'?'business':'c-level'):'',serviceContext:privateMode?'private-event':(categoryToServiceContext[cat]||''),canonicalPackageCode:privateMode?privatePackage.code:'',privateEventCity:privateCity(f),cityTravelIncluded:localIncluded,travelGross:travelGross,travelPricingStatus:localIncluded?'city-included':customTravel?'custom-quote-required':travelGross>0?'standard-travel-added':'included-or-not-applicable',eventRecommendedPhotographers:cat==='event'?photographers:0,eventDeliveredImagesEstimate:cat==='event'?ret:0};}
  var recapCopy={
    en:{group:'Group portrait',executive:'Executive Portrait',brand:'Executive Personal Branding',library:'Visual Library',art:'Artists & Performers / Fine Art',hour:'hour',hours:'hours',minutes:'minutes',upTo:'up to ',pictures:'retouched images',picture:'retouched image',eventPictures:'estimated delivered event images',eventPicture:'estimated delivered event image',subtotal:'Estimated gross subtotal (excl. international travel)',gross:'Estimated gross total',vat:'includes 20% Austrian VAT'},
    hu:{group:'Csoportos portré',executive:'Executive portré',brand:'Executive személyes márkakép',library:'Visual Library',art:'Művészek és előadók / Művészi fotózás',hour:'óra',hours:'óra',minutes:'perc',upTo:'legfeljebb ',pictures:'retusált kép',picture:'retusált kép',eventPictures:'becsült átadott eseménykép',eventPicture:'becsült átadott eseménykép',subtotal:'Becsült bruttó részösszeg (nemzetközi utazás nélkül)',gross:'Becsült bruttó összeg',vat:'20% osztrák áfával'},
    de:{group:'Gruppenporträt',executive:'Executive Portrait',brand:'Executive Personal Branding',library:'Visual Library',art:'Künstler:innen & Auftretende / Fine Art',hour:'Stunde',hours:'Stunden',minutes:'Minuten',upTo:'bis zu ',pictures:'retuschierte Bilder',picture:'retuschiertes Bild',eventPictures:'voraussichtlich gelieferte Eventbilder',eventPicture:'voraussichtlich geliefertes Eventbild',subtotal:'Geschätzte Brutto-Zwischensumme (ohne internationale Anreise)',gross:'Geschätzter Bruttobetrag',vat:'inkl. 20 % österreichischer USt.'}
  };
  function quoteSelection(f,e){
    if(!e.pricingReady||!e.category)return null;
    var uiLang=lang(f), l=recapCopy[uiLang], cat=e.category, name='';
    if(cat==='individual')name=packageNames[uiLang][val(f,'individual_mode','')];
    if(cat==='group')name=l.group;
    if(cat==='brand'){var code=val(f,'brand_duration','');name=code==='brand60'?l.executive:code==='brand120'?l.brand:l.library;}
    if(cat==='art'){
      var item=f.querySelector('[name="art_type"]:checked');
      var label=item&&item.closest('label');
      if(label){var plain=label.cloneNode(true);plain.querySelectorAll('.info-tip').forEach(function(n){n.remove();});name=plain.textContent.trim();}
      if(!name)name=l.art;
    }
    if(cat==='event')name=e.serviceLabel;
    var hours=selectedHours(f,cat), upperBound=cat==='event' && e.serviceContext!=='private-event' && ['eventBusiness','eventFullDay'].indexOf(val(f,'event_duration',''))>=0;
    var duration=(upperBound?l.upTo:'')+(hours<1?Math.round(hours*60)+' '+l.minutes:hours+' '+(hours===1?l.hour:l.hours));
    var count=e.retouchedImagesTotal;
    var photos=count?count+' '+(cat==='event'?(count===1?l.eventPicture:l.eventPictures):(count===1?l.picture:l.pictures)):'';
    var prices=money(e.displayGross,e.displayCurrency,uiLang);
    if(uiLang==='hu')prices+=' ('+money(e.gross,'EUR',uiLang)+')';
    var amountPlain=(e.customTravel?l.subtotal:l.gross)+': '+prices;
    return {packageLabel:name,duration:duration,description:[name,duration,photos].filter(Boolean).join(' · '),amountPlain:amountPlain,amount:amountPlain+' ('+l.vat+')'};
  }
  function paintQuoteRecap(f,e,uiLang){
    var recap=f.querySelector('[data-quote-before-send]');
    if(!recap)return;
    var description=recap.querySelector('[data-quote-selection]'), amount=recap.querySelector('[data-quote-before-send-amount]'), note=recap.querySelector('[data-quote-before-send-note]'), travel=recap.querySelector('[data-quote-before-send-travel]'), selection=quoteSelection(f,e);
    if(!amount.hasAttribute('data-choice-prompt'))amount.setAttribute('data-choice-prompt',amount.textContent);
    description.hidden=!selection;
    note.hidden=!selection;
    travel.hidden=!selection||!e.customTravel;
    description.textContent=selection?selection.description:'';
    if(selection)renderAmount(amount,e,'gross',uiLang,f);
    else amount.textContent=e.pricingReady?amount.getAttribute('data-choice-prompt'):(pricingError?pricingUiError(f):amount.getAttribute('data-choice-prompt'));
  }
  function renderAmount(node,estimate,amountKey,uiLang,f){if(!node)return;node.replaceChildren();if(estimate.pricingReady&&!estimate.category){node.textContent='—';return;}if(!estimate.pricingReady){node.textContent=pricingError?pricingUiError(f):(uiLang==='hu'?'Számítás…':uiLang==='de'?'Berechnung…':'Calculating…');return;}function value(currency,amount){var span=document.createElement('span');span.className='quote-amount';span.setAttribute('data-currency',currency);span.textContent=money(amount,currency,uiLang);return span;}node.appendChild(value(estimate.displayCurrency,estimate[amountKey==='gross'?'displayGross':amountKey==='net'?'displayNet':'displayVat']));if(uiLang==='hu'){var euro=value('EUR',estimate[amountKey]);euro.classList.add('quote-euro-equivalent');euro.setAttribute('aria-label',(amountKey==='gross'?'Bruttó':amountKey==='net'?'Nettó':'ÁFA')+' euróban: '+money(estimate[amountKey],'EUR',uiLang));node.appendChild(euro);}}
  function paint(f){updatePanels(f);var e=calculate(f),uiLang=lang(f),l=copy[uiLang],root=quoteRoot(f),summary=f.querySelector('[data-estimate-summary]');if(summary)summary.value=e.parts;[['estimate_net',e.net],['estimate_vat',e.vat],['estimate_gross',e.gross],['estimate_vat_mode',e.vatMode],['estimate_summary',e.parts],['estimate_display_currency',e.displayCurrency],['estimate_display_rate',e.displayRate],['estimate_display_net',e.displayNet],['estimate_display_vat',e.displayVat],['estimate_display_gross',e.displayGross],['estimate_base_currency',e.baseCurrency]].forEach(function(pair){var x=f.querySelector('[name="'+pair[0]+'"]');if(x)x.value=pair[1];});var net=root.querySelector('[data-estimate-net]'),vat=root.querySelector('[data-estimate-vat]'),gross=root.querySelector('[data-estimate-gross]'),note=root.querySelector('[data-estimate-vat-note]')||root.querySelector('[data-vat-note]');renderAmount(net,e,'net',uiLang,f);renderAmount(vat,e,'vat',uiLang,f);renderAmount(gross,e,'gross',uiLang,f);paintQuoteRecap(f,e,uiLang);if(note)note.textContent=e.reverseEligible?l.reverse:l.vat20;var warning=root.querySelector('[data-custom-travel-warning]');if(warning)warning.hidden=!e.customTravel;return e;}
  function activatePortraitPackage(f,field){
    if(!field||field.name!=='individual_mode'||!field.checked||f.querySelector('[name="category"]:checked'))return false;
    var category=f.querySelector('[name="category"][value="individual"]');
    if(!category)return false;
    category.checked=true;
    return true;
  }
  function init(f){
    // Use the shared quote validator for both Send and PDF. Native validation remains until this script initializes.
    f.noValidate=true;
    if(!applyRequestedServiceContext(f)){
      // Repair an old draft with an explicit portrait package but no category.
      // The untouched default package must not populate a fresh quote.
      var restoredPackage=f.querySelector('[name="individual_mode"]:checked');
      if(restoredPackage&&!restoredPackage.defaultChecked&&activatePortraitPackage(f,restoredPackage)){
        syncServiceContextFromCategory(f,false);
      }
    }
    setRetouchDefault(f);
    setDateMins(f);
    f.addEventListener('reset',function(){
      f.removeAttribute('data-retouch-context');
      delete f.dataset.quoteValidationAttempted;
      f.querySelectorAll('.is-invalid-field').forEach(function(field){
        field.classList.remove('is-invalid-field');field.removeAttribute('aria-invalid');
      });
      var category=f.querySelector('[data-category-grid]');
      if(category){category.classList.remove('is-invalid-group');category.removeAttribute('aria-describedby');}
      f.querySelectorAll('[data-availability-error],[data-category-validation]').forEach(function(el){el.hidden=true;});
    });
    // A user can tap the pre-selected portrait option without emitting input/change.
    f.addEventListener('click',function(event){
      if(!activatePortraitPackage(f,event.target))return;
      setRetouchDefault(f);
      syncServiceContextFromCategory(f,true);
      paint(f);
      if(f.dataset.quoteValidationAttempted==='true')validate(f,false);
    });
    f.addEventListener('change',function(event){
      var name=event.target&&event.target.name;
      activatePortraitPackage(f,event.target);
      if(name==='category'||name==='individual_mode')setRetouchDefault(f);
      if(name==='retouched_images'&&retouchContext(f)!=='event'&&retouchContext(f)!=='private-event'){
        var minimum=retouchMinimum(val(f,'category',''));
        event.target.value=String(Math.max(minimum,num(f,name,minimum)));
      }
      if(['category','art_type','art_duration','individual_mode','brand_duration'].includes(name)||(name==='event_duration'&&!isPrivateEvent(f)))syncServiceContextFromCategory(f,true);
      paint(f);
      if(f.dataset.quoteValidationAttempted==='true')validate(f,false);
    });
    f.addEventListener('input',function(event){
      var name=event.target&&event.target.name;
      if(activatePortraitPackage(f,event.target))syncServiceContextFromCategory(f,true);
      if(name==='category'||name==='individual_mode')setRetouchDefault(f);
      paint(f);
      if(f.dataset.quoteValidationAttempted==='true')validate(f,false);
    });
  }
  function filledQuoteStart(disclosure){return disclosure.querySelector('[data-quote-root],.smart-quote-layout,form[data-smart-quote],.quote-intro')||disclosure;}
  function scrollToFilledQuote(disclosure){
    var target=filledQuoteStart(disclosure);
    function go(){
      try{
        var header=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h'))||64;
        var top=window.scrollY+target.getBoundingClientRect().top-header-16;
        if(!isFinite(top))throw new Error('bad-top');
        var smooth=true;
        try{smooth=!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);}catch(_){}
        window.scrollTo({top:Math.max(0,top),behavior:smooth?'smooth':'auto'});
      }catch(_){
        try{target.scrollIntoView(true);}catch(__){try{disclosure.scrollIntoView(true);}catch(___){}}
      }
    }
    // Native #quote-calculator hash scroll lands on the summary; wait one frame after open, then jump to the filled form.
    requestAnimationFrame(function(){requestAnimationFrame(function(){go();setTimeout(go,120);});});
  }
  function focusFilledQuoteBlock(){
    var disclosure=document.getElementById('quote-calculator');
    if(!disclosure)return;
    var wantsService=!!requestedServiceContext();
    var wantsHash=false;
    try{wantsHash=(window.location.hash||'')==='#quote-calculator';}catch(_){}
    if(!wantsService&&!wantsHash)return;
    try{if('scrollRestoration' in window.history)window.history.scrollRestoration='manual';}catch(_){}
    disclosure.open=true;
    try{
      var url=new URL(window.location.href);
      if(wantsService&&url.hash!=='#quote-calculator'){
        url.hash='quote-calculator';
        window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash);
      }
    }catch(_){}
    scrollToFilledQuote(disclosure);
  }
  function bindQuoteReopen(){
    document.querySelectorAll('a.quote-price-card').forEach(function(link){
      link.addEventListener('click',function(event){
        if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
        var target=new URL(link.href),current=new URL(window.location.href);
        // Same-document links do not run the initial deep-link setup again.
        if(target.origin!==current.origin||target.pathname!==current.pathname||target.search!==current.search||target.hash!=='#quote-calculator')return;
        event.preventDefault();
        focusFilledQuoteBlock();
      });
    });
  }
  document.addEventListener('DOMContentLoaded',function(){var legacyDestination=legacyPersonalArtDestination();if(legacyDestination){window.location.replace(legacyDestination);return;}document.querySelectorAll('[data-smart-quote]').forEach(init);bindQuoteReopen();focusFilledQuoteBlock();loadPricing();});window.BANHALMI_QUOTE={calculate:calculate,paint:paint,quoteSelection:quoteSelection,validate:validate,validationFeedback:validationFeedback,requiredPhotographers:requiredPhotographers,requiredInstantHours:requiredInstantHours,pricesGross:pricesGross,isPricingReady:function(){return pricingReady;},pricingError:function(){return pricingError;},requestedServiceContext:requestedServiceContext,applyRequestedServiceContext:applyRequestedServiceContext,syncServiceContextFromCategory:syncServiceContextFromCategory,legacyPersonalArtDestination:legacyPersonalArtDestination,focusFilledQuoteBlock:focusFilledQuoteBlock};
})();
