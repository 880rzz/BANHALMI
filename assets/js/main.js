/* BANHALMIPHOTOGRAPHY.COM — minimal interactions. No analytics loads before consent. */
(function () {
  "use strict";



  // Mobile menu
  var nav = document.querySelector(".nav");
  var btn = document.querySelector(".menu-btn");
  var navSubmenus = nav ? Array.prototype.slice.call(nav.querySelectorAll(".nav-submenu")) : [];
  function closeNavSubmenus() {
    navSubmenus.forEach(function (submenu) {
      submenu.removeAttribute("open");
    });
  }
  if (btn && nav) {
    btn.addEventListener("click", function () {
      nav.classList.toggle("open");
      var isOpen = nav.classList.contains("open");
      document.documentElement.classList.toggle("nav-open", isOpen);
      btn.setAttribute("aria-expanded", isOpen);
      if (!isOpen) closeNavSubmenus();
    });
    nav.querySelectorAll(".nav-links a,.lang-switch a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("open");
        document.documentElement.classList.remove("nav-open");
        btn.setAttribute("aria-expanded", "false");
        closeNavSubmenus();
      });
    });
  }



  // Production 2.3 navigation hardening: close on outside click and Escape.
  document.addEventListener("click", function (event) {
    if (!nav ||!btn ||!nav.classList.contains("open")) return;
    if (!nav.contains(event.target)) {
      nav.classList.remove("open");
      document.documentElement.classList.remove("nav-open");
      btn.setAttribute("aria-expanded", "false");
      closeNavSubmenus();
    }
  });
  document.addEventListener("keydown", function (event) {
    if (!nav ||!btn) return;
    if (event.key === "Escape" && nav.classList.contains("open")) {
      nav.classList.remove("open");
      document.documentElement.classList.remove("nav-open");
      btn.setAttribute("aria-expanded", "false");
      closeNavSubmenus();
      btn.focus();
    }
  });





  // Production audit: accessible Services submenu and gallery lightbox.

  // Footer groups are disclosures on compact screens and full information
  // columns on desktop. Keeping the source of truth here prevents a later
  // script from silently hiding the desktop footer content.
  // Shared footer authority signal: keep accepted Budapest Artineris artist participation
  // visible on every localized static page without duplicating page-specific markup logic.
  var membershipFooter = document.querySelector("details.footer-accordion[data-memberships-footer] ul");
  if (membershipFooter && !membershipFooter.querySelector('[data-artineris-participation]')) {
    var artinerisItem = document.createElement("li");
    var artinerisLink = document.createElement("a");
    var footerLang = (document.documentElement.lang || "en").toLowerCase();
    artinerisItem.setAttribute("data-artineris-participation", "artist");
    artinerisLink.href = "https://www.banhalmi.art" + (footerLang.indexOf("hu") === 0 ? "/hu" : footerLang.indexOf("de") === 0 ? "/de-at" : "") + "/writing.html#budapest-artineris";
    artinerisLink.target = "_blank";
    artinerisLink.rel = "noopener noreferrer";
    artinerisLink.textContent = footerLang.indexOf("hu") === 0 ? "Budapest Artineris — beválogatott művész" : footerLang.indexOf("de") === 0 ? "Budapest Artineris — ausgewählter Künstler" : "Budapest Artineris — selected artist";
    artinerisItem.appendChild(artinerisLink);
    membershipFooter.appendChild(artinerisItem);
  }

  // Desktop information columns; native mobile details, one responsive authority.
  var footerAccordions = Array.prototype.slice.call(document.querySelectorAll("details.footer-accordion"));
  if (footerAccordions.length) {
    var desktopFooter = window.matchMedia("(min-width: 721px)");
    function syncFooterMode() {
      footerAccordions.forEach(function (details) {
        var summary = details.querySelector("summary");
        if (!summary) return;
        details.open = desktopFooter.matches;
        summary.setAttribute("aria-expanded", details.open ? "true" : "false");
        if (desktopFooter.matches) summary.setAttribute("tabindex", "-1");
        else summary.removeAttribute("tabindex");
      });
    }
    footerAccordions.forEach(function (details) {
      var summary = details.querySelector("summary");
      if (!summary) return;
      details.setAttribute("data-footer-disclosure-runtime", "responsive-v1");
      summary.addEventListener("click", function (event) {
        if (desktopFooter.matches) event.preventDefault();
      });
      details.addEventListener("toggle", function () {
        if (desktopFooter.matches && !details.open) details.open = true;
        summary.setAttribute("aria-expanded", details.open ? "true" : "false");
      });
    });
    syncFooterMode();
    if (desktopFooter.addEventListener) desktopFooter.addEventListener("change", syncFooterMode);
    else if (desktopFooter.addListener) desktopFooter.addListener(syncFooterMode);
  }

  // Keep form feedback independent from the decorative entrance observer.
  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  // Versioned cookie/optional-service consent gate.
  var KEY = "banhalmi_consent_v3";
  var CONSENT_VERSION = "3.0";
  var CONSENT_TTL_MS = 180 * 24 * 60 * 60 * 1000;
  var bar = document.querySelector(".cookie");
  function readChoice() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) {
        ["banhalmi_consent", "banhalmi_consent_v2"].forEach(function (legacyKey) {
          if (localStorage.getItem(legacyKey)) localStorage.removeItem(legacyKey);
        });
        return null;
      }
      var data = JSON.parse(raw);
      if (!data || data.version !== CONSENT_VERSION || !data.savedAt || Date.now() - data.savedAt > CONSENT_TTL_MS) {
        localStorage.removeItem(KEY); return null;
      }
      return data.choice;
    } catch (e) { return null; }
  }
  function saveChoice(choice) {
    try { localStorage.setItem(KEY, JSON.stringify({choice:choice,version:CONSENT_VERSION,savedAt:Date.now(),expiresAt:Date.now()+CONSENT_TTL_MS})); } catch (e) {}
  }
  function hasReviewComponent() { return !!document.querySelector('[data-third-party-reviews="true"]'); }
  var reviewDetails = null;
  var reviewDetailsHandler = null;
  var reviewLoaderArmed = false;
  var reviewScriptsLoading = false;

  function findReviewDetails(target) {
    if (!target) return null;
    if (target.matches && target.matches("details")) return target;
    return target.querySelector("details.review-drawer") || target.querySelector("details") || target.closest("details");
  }

  function hasScriptSource(fragment) {
    return Array.prototype.some.call(document.scripts, function (script) {
      return String(script.src || "").indexOf(fragment) !== -1;
    });
  }

  function reviewCopy() {
    var lang = String(document.documentElement.lang || "en").toLowerCase();
    if (lang.indexOf("hu") === 0) return {
      note: "A Google-vélemények külső szolgáltatáson keresztül töltődnek be. A megjelenítéshez fogadja el az opcionális szolgáltatásokat.",
      button: "Süti-beállítások megnyitása",
      loading: "Az ügyfélvélemények betöltése…"
    };
    if (lang.indexOf("de") === 0) return {
      note: "Google-Bewertungen werden über einen externen Dienst geladen. Bitte akzeptieren Sie optionale Dienste, um sie anzuzeigen.",
      button: "Cookie-Einstellungen öffnen",
      loading: "Kundenstimmen werden geladen…"
    };
    return {
      note: "Google reviews are loaded through an external service. Please accept optional services to display them.",
      button: "Open cookie settings",
      loading: "Loading client reviews…"
    };
  }

  function getReviewWidget(details) {
    return details ? details.querySelector('[class*="elfsight-app-"]') : null;
  }

  function removeReviewConsentNote(details) {
    if (!details) return;
    var note = details.querySelector(".reviews-consent-note");
    if (note) note.remove();
  }

  function showReviewConsentNote(details) {
    if (!details || details.querySelector(".reviews-consent-note")) return;
    var copy = reviewCopy();
    var widget = getReviewWidget(details);
    var note = document.createElement("div");
    note.className = "reviews-consent-note";
    note.setAttribute("role", "status");
    var text = document.createElement("p");
    text.textContent = copy.note;
    var button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-ghost";
    button.textContent = copy.button;
    button.addEventListener("click", function () { openCookieSettings(); });
    note.appendChild(text);
    note.appendChild(button);
    if (widget) details.insertBefore(note, widget); else details.appendChild(note);
  }

  function setReviewLoading(details, isLoading) {
    if (!details) return;
    var widget = getReviewWidget(details);
    if (!widget) return;
    if (isLoading) {
      var copy = reviewCopy();
      widget.setAttribute("aria-busy", "true");
      widget.setAttribute("data-loading-label", copy.loading);
      details.classList.add("reviews-loading");
    } else {
      widget.removeAttribute("aria-busy");
      details.classList.remove("reviews-loading");
    }
  }

  function loadReviewScripts() {
    if (!hasReviewComponent() || reviewScriptsLoading) return;
    var target = document.querySelector('[data-third-party-reviews="true"]');
    var details = findReviewDetails(target);
    if (details && !details.open) return;

    reviewScriptsLoading = true;
    removeReviewConsentNote(details);
    setReviewLoading(details, true);

    // Wait until the opened <details> element has a measurable layout before
    // Elfsight scans the widget container.
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        if (document.querySelector('[class*="elfsight-app-"]') && !hasScriptSource("elfsightcdn.com/platform.js")) {
          var ef = document.createElement("script");
          ef.id = "elfsight-platform";
          ef.defer = true;
          ef.async = true;
          ef.src = "https://elfsightcdn.com/platform.js";
          ef.addEventListener("load", function () { setReviewLoading(details, false); });
          ef.addEventListener("error", function () {
            reviewScriptsLoading = false;
            setReviewLoading(details, false);
          });
          document.head.appendChild(ef);
        } else {
          setReviewLoading(details, false);
        }
      });
    });
  }

  function setupReviewLoader() {
    if (!hasReviewComponent() || reviewLoaderArmed) return;
    var target = document.querySelector('[data-third-party-reviews="true"]');
    reviewDetails = findReviewDetails(target);
    if (!reviewDetails) {
      reviewLoaderArmed = true;
      if (readChoice() === "all") loadReviewScripts();
      return;
    }

    reviewLoaderArmed = true;
    reviewDetailsHandler = function () {
      if (!reviewDetails || !reviewDetails.open) return;
      if (readChoice() === "all") loadReviewScripts();
      else {
        showReviewConsentNote(reviewDetails);
      }
    };
    reviewDetails.addEventListener("toggle", reviewDetailsHandler);
    if (reviewDetails.open) reviewDetailsHandler();
  }

  function grant() {
    if (window.BANHALMI_ANALYTICS && typeof window.BANHALMI_ANALYTICS.grant === "function") window.BANHALMI_ANALYTICS.grant();
    setupReviewLoader();
    removeReviewConsentNote(reviewDetails);
    if (reviewDetails && reviewDetails.open) loadReviewScripts();
  }

  function revokeThirdPartyScripts() {
    if (window.BANHALMI_ANALYTICS && typeof window.BANHALMI_ANALYTICS.revoke === "function") window.BANHALMI_ANALYTICS.revoke();
    reviewScriptsLoading = false;
    ["elfsight-platform"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    });
    document.querySelectorAll('iframe[src*="elfsight"],script[src*="elfsight"]').forEach(function (el) { el.remove(); });
    document.querySelectorAll('[class*="elfsight-app-"]').forEach(function (widget) {
      widget.innerHTML = "";
      widget.removeAttribute("aria-busy");
    });
    if (reviewDetails && reviewDetails.open) showReviewConsentNote(reviewDetails);
  }

  function openCookieSettings() {
    if (!bar) return;
    bar.classList.add("show");
    var first = bar.querySelector("button");
    if (first) first.focus({preventScroll:true});
  }

  setupReviewLoader();
  if (bar) {
    var initialChoice = readChoice();
    if (!initialChoice) bar.classList.add("show");
    else if (initialChoice === "all") grant();
    var accept = bar.querySelector("[data-accept]"), decline = bar.querySelector("[data-decline]");
    if (accept) accept.addEventListener("click", function () {
      saveChoice("all");
      bar.classList.remove("show");
      grant();
    });
    if (decline) decline.addEventListener("click", function () {
      var wasAll = readChoice() === "all";
      saveChoice("essential");
      revokeThirdPartyScripts();
      bar.classList.remove("show");
      if (wasAll) window.location.reload();
    });
  }
  // The estimate can become fixed on narrow screens only after consent
  // visibility is resolved. No storage or analytics behavior is changed.
  if (bar && document.querySelector("[data-quote-root]")) document.body.setAttribute("data-cookie-layout-ready", "true");
  document.querySelectorAll("[data-cookie-settings]").forEach(function (button) {
    button.addEventListener("click", function (event) {
      event.preventDefault();
      openCookieSettings();
    });
  });


  // Budget guidance for the guided quote builder
  document.querySelectorAll('[data-budget-select]').forEach(function(sel){
    var box = document.querySelector(sel.getAttribute('data-target'));
    var lang = sel.getAttribute('data-lang') || 'en';
    var copy = {
      en: {
        small:'This usually fits a focused 30-minute Executive Headshot: one strong portrait for LinkedIn, press or a website profile.',
        medium:'This usually fits a longer general portrait session with calmer preparation and guided image selection. Executive Portrait uses the separate Professional Presence route from €499.',
        large:'For broader strategic communication needs, use Executive Personal Branding — Positioning from €790 or an individually scoped Visual Library.',
        xlarge:'This range is suitable for team, event or corporate visual systems, depending on scope and usage rights.',
        custom:'For larger or mixed projects, a personal quote is the right way to define scope, licensing and delivery rhythm.',
        unsure:'If the budget is not clear yet, describe the result you need. I will recommend the smallest format that can honestly do the job.'
      },
      hu: {
        small:'Ez jellemzően egy fókuszált, 30 perces Executive Headshot keret: egy erős portré LinkedInre, sajtóhoz vagy weboldalra.',
        medium:'Ebbe általában egy hosszabb, általános portréfolyamat fér bele nyugodt előkészítéssel és irányított képkiválasztással. Az Executive Portrait külön Professional Presence útvonalon indul 199 600 Ft-tól.',
        large:'Szélesebb stratégiai kommunikációs igénynél Executive Personal Branding — Positioning 316 000 Ft-tól vagy egyedileg tervezett Visual Library szükséges.',
        xlarge:'Ez a tartomány csapat-, rendezvény- vagy vállalati vizuális rendszerhez illik, a terjedelemtől és felhasználási jogoktól függően.',
        custom:'Nagyobb vagy vegyes projektnél személyes ajánlat szükséges, hogy a terjedelem, jogok és átadási ritmus tiszta legyen.',
        unsure:'Ha még nem biztos a keret, írja le, milyen eredményre van szüksége. A legkisebb korrekt formátumot fogom javasolni.'
      },
      de: {
        small:'Das passt meist zu einem fokussierten 30-Minuten Executive Headshot: ein starkes Portrait für LinkedIn, Presse oder Website.',
        medium:'Das passt meist zu einer längeren allgemeinen Porträtsession mit ruhiger Vorbereitung und geführter Auswahl. Executive Portrait nutzt den separaten Professional-Presence-Weg ab €499.',
        large:'Für breitere strategische Kommunikationsanforderungen gilt Executive Personal Branding — Positionierung ab €790 oder eine individuell definierte Visual Library.',
        xlarge:'Dieser Rahmen eignet sich für Team-, Event- oder Corporate-Visual-Systeme, abhängig von Umfang und Nutzungsrechten.',
        custom:'Für größere oder gemischte Projekte ist ein persönliches Angebot sinnvoll, damit Umfang, Rechte und Lieferung klar sind.',
        unsure:'Wenn das Budget noch offen ist, beschreiben Sie das gewünschte Ergebnis. Ich empfehle das kleinste Format, das die Aufgabe ehrlich erfüllen kann.'
      }
    };
    function update(){
      if(!box) return;
      while(box.firstChild){ box.removeChild(box.firstChild); }
      var strong = document.createElement('strong');
      strong.textContent = (sel.options[sel.selectedIndex]? sel.options[sel.selectedIndex].text: '');
      box.appendChild(strong);
      box.appendChild(document.createElement('br'));
      box.appendChild(document.createTextNode((copy[lang][sel.value] || '')));
    }
    sel.addEventListener('change', update); update();
  });


  // Contact and quote forms — send JSON to the configured endpoint.
  // Forms require a verified JSON-capable endpoint. Use the first-party Worker route in site-config.js.
  function readField(form, name) {
    var checked = form.querySelector('[name="' + name + '"]:checked');
    if (checked) return String(checked.value || '').trim();
    var el = form.querySelector('[name="' + name + '"]');
    return el ? String(el.value || '').trim() : '';
  }
  function readChecked(form, name) {
    return Array.prototype.slice.call(form.querySelectorAll('[name="' + name + '"]:checked')).map(function (el) { return el.value; });
  }
  function readRadio(form, name) {
    var el = form.querySelector('[name="' + name + '"]:checked');
    return el? el.value: '';
  }
  function normalizeVatId(value) {
    return String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  }
  function isEuReverseChargeEligible(vatId, companyName, customerType, billingCountry) {
    var prefixes = ['BE','BG','CZ','DK','DE','EE','IE','EL','GR','ES','FR','HR','IT','CY','LV','LT','LU','HU','MT','NL','PL','PT','RO','SI','SK','FI','SE'];
    var raw = normalizeVatId(vatId);
    var country = String(billingCountry || '').toUpperCase();
    if (customerType !== 'business' || !companyName || raw.length < 4) return false;
    var prefix = raw.slice(0, 2);
    var normalizedCountry = country === 'GR' ? 'EL' : country;
    return prefix !== 'AT' && prefixes.indexOf(prefix) !== -1 && normalizedCountry === prefix;
  }
  function normalizeUiLanguage(lang) {
    var value = String(lang || 'en').toLowerCase();
    if (value.indexOf('hu') === 0) return 'hu';
    if (value.indexOf('de') === 0) return 'de';
    return 'en';
  }
  function cleanOptionLabel(label) {
    if (!label) return '';
    var clone = label.cloneNode(true);
    clone.querySelectorAll('.info-tip,[data-tooltip],[data-quote-option-price]').forEach(function (node) { node.remove(); });
    return (clone.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function selectedOptionText(form, name) {
    var field = form && form.elements ? form.elements[name] : null;
    if (!field) return '';
    if (field.tagName === 'SELECT' && field.selectedIndex >= 0) {
      return (field.options[field.selectedIndex].textContent || '').trim();
    }
    var checked = form.querySelector('[name="' + name + '"]:checked');
    if (checked) {
      var id = checked.id;
      var label = id ? form.querySelector('label[for="' + id.replace(/"/g, '\"') + '"]') : checked.closest('label');
      if (label) return cleanOptionLabel(label);
      return String(checked.value || '').trim();
    }
    return readField(form, name);
  }
  function addonLabel(code, lang) {
    var map = {
      en:{mobile:'Mobile studio',instantretouch:'Immediate on-site retouching',stylist:'Stylist',hair:'Hair stylist',makeup:'Make-up artist',express:'Express delivery',artdirection:'Art direction'},
      hu:{mobile:'Mobil stúdió',instantretouch:'Azonnali helyszíni retusálás',stylist:'Stylist',hair:'Fodrász',makeup:'Sminkes',express:'Expressz átadás',artdirection:'Művészeti irányítás'},
      de:{mobile:'Mobiles Studio',instantretouch:'Sofortige Retusche vor Ort',stylist:'Styling',hair:'Hair-Styling',makeup:'Make-up',express:'Expresslieferung',artdirection:'Art Direction'}
    };
    lang = normalizeUiLanguage(lang);
    return (map[lang] && map[lang][code]) || code;
  }
  function categoryLabel(category, lang) {
    lang = normalizeUiLanguage(lang);
    var map = {
      en: {individual:'Individual portrait', group:'Group portraits', brand:'Brand photography', art:'Fine art photography', event:'C-level event photography'},
      hu: {individual:'Egyéni portré', group:'Csoportos portré', brand:'Brand fotózás', art:'Művészi fotózás', event:'C-szintű rendezvényfotózás'},
      de: {individual:'Einzelporträt', group:'Gruppenporträts', brand:'Brand-Fotografie', art:'Fine-Art-Fotografie', event:'C-Level-Eventfotografie'}
    };
    return (map[lang] && map[lang][category]) || category;
  }

  function quoteLocalizedText(lang) {
    lang = normalizeUiLanguage(lang);
    return {
      en:{formTitle:'BANHALMI guided quote request',durations:{headshotcv:'10 minutes',quick30:'30 minutes',guided60:'1 hour',guided120:'2 hours',brand60:'Executive Portrait · Professional Presence',brand120:'Executive Personal Branding · Positioning',brand180:'Visual Library internal scope · 3 hours',brand240:'Visual Library internal scope · 4 hours',art60:'1 hour',art120:'2 hours',art180:'3 hours',eventBusiness:'Business Event · up to 1 hour',event60:'C-Level / Institutional · 1 hour',event120:'2 hours',event180:'3 hours',event240:'4 hours',eventFullDay:'full day / up to 8 hours'},retouch:{selected:'selected retouched images',instant:'immediate on-site retouching selected',later:'later retouching',brand:'image selection and retouching per selected image',art:'fine-art retouching per selected image',event:'estimated delivered event images; standard event selection and colour correction are included, detailed portrait retouching is quoted separately'},groupPackage:'Quality group portrait',hours:'hour(s)',amcham:'Professional Network Benefit',additional:'additional retouched images at no extra cost',total:'total',pending:'50% additional retouched images once the final image count is confirmed.'},
      hu:{formTitle:'BANHALMI vezetett árajánlatkérés',durations:{headshotcv:'10 perc',quick30:'30 perc',guided60:'1 óra',guided120:'2 óra',brand60:'Executive Portrait · Professzionális jelenlét',brand120:'Executive Personal Branding · Pozicionálás',brand180:'Visual Library belső scope · 3 óra',brand240:'Visual Library belső scope · 4 óra',art60:'1 óra',art120:'2 óra',art180:'3 óra',eventBusiness:'Business Event · legfeljebb 1 óra',event60:'C-Level / intézményi · 1 óra',event120:'2 óra',event180:'3 óra',event240:'4 óra',eventFullDay:'egész nap / legfeljebb 8 óra'},retouch:{selected:'kiválasztott retusált képek',instant:'azonnali helyszíni retusálás kiválasztva',later:'utólagos retusálás',brand:'képkiválasztás és retusálás kiválasztott képenként',art:'művészi retusálás kiválasztott képenként',event:'becsült átadott eseményképek; a standard válogatás és színkorrekció a csomag része, a részletes portréretus külön ajánlat'},groupPackage:'Minőségi csoportos portré',hours:'óra',amcham:'Professional Network Benefit',additional:'további retusált kép felár nélkül',total:'összesen',pending:'a végleges képszám jóváhagyása után 50% további retusált kép jár.'},
      de:{formTitle:'BANHALMI geführte Angebotsanfrage',durations:{headshotcv:'10 Minuten',quick30:'30 Minuten',guided60:'1 Stunde',guided120:'2 Stunden',brand60:'Executive Portrait · Professional Presence',brand120:'Executive Personal Branding · Positionierung',brand180:'Visual Library interner Scope · 3 Stunden',brand240:'Visual Library interner Scope · 4 Stunden',art60:'1 Stunde',art120:'2 Stunden',art180:'3 Stunden',eventBusiness:'Business Event · bis 1 Stunde',event60:'C-Level / institutionell · 1 Stunde',event120:'2 Stunden',event180:'3 Stunden',event240:'4 Stunden',eventFullDay:'ganzer Tag / bis zu 8 Stunden'},retouch:{selected:'ausgewählte retuschierte Bilder',instant:'sofortige Retusche vor Ort ausgewählt',later:'nachträgliche Retusche',brand:'Bildauswahl und Retusche je ausgewähltem Bild',art:'Fine-Art-Retusche je ausgewähltem Bild',event:'voraussichtlich gelieferte Eventbilder; Standardauswahl und Farbkorrektur sind enthalten, detaillierte Porträtretusche wird separat angeboten'},groupPackage:'Qualitatives Gruppenporträt',hours:'Stunde(n)',amcham:'Professional Network Benefit',additional:'zusätzliche retuschierte Bilder ohne Aufpreis',total:'insgesamt',pending:'50 % zusätzliche retuschierte Bilder nach Bestätigung der endgültigen Bildanzahl.'}
    }[lang];
  }
  function buildQuotePayload(form) {
    var lang = normalizeUiLanguage(form.getAttribute('data-lang') || document.documentElement.lang || 'en');
    var quoteEngine = window.BANHALMI_QUOTE;
    var estimate = quoteEngine && typeof quoteEngine.paint === 'function'? quoteEngine.paint(form): quoteEngine && typeof quoteEngine.calculate === 'function'? quoteEngine.calculate(form): null;
    var category = readRadio(form, 'category') || 'individual';
    var companyName = readField(form, 'company');
    var vatId = readField(form, 'vat_id');
    var customerType = readField(form, 'customer_type');
    var billingCountry = readField(form, 'billing_country');
    var reverseEligible = estimate ? !!estimate.reverseEligible : isEuReverseChargeEligible(vatId, companyName, customerType, billingCountry);
    var addons = readChecked(form, 'addons');
    var ql = quoteLocalizedText(lang);
    var payload = {
      language: lang,
      pageUrl: window.location.href,
      formType: 'quote',
      payloadVersion: 'banhalmi-quote-v5-full-audit',
      formTitle: ql.formTitle,
      category: estimate && estimate.serviceLabel ? estimate.serviceLabel : categoryLabel(category, lang),
      categoryCode: category,
      packageName: '',
      duration: '',
      peopleCount: '',
      retouchedImages: estimate? String(estimate.retouchedImagesTotal || readField(form, 'retouched_images')): readField(form, 'retouched_images'),
      retouchedImagesPerPerson: category==='brand'?'':readField(form, 'retouched_images'),
      retouchedImagesTotal: estimate? String(estimate.retouchedImagesTotal || readField(form, 'retouched_images')): readField(form, 'retouched_images'),
      instantRetouchHours: estimate? String(estimate.instantRetouchHours || 0): '0',
      retouchMode: '',
      photographerCount: estimate? String(estimate.photographerCount || 1): '1',
      projectGoals: readChecked(form, 'project_goals').join(', '),
      amchamMember:!!form.querySelector('[name="amcham_member"]:checked'),
      amchamCountry: readField(form, 'amcham_country'),
      amchamBenefit: '',
      locationType: readRadio(form, 'location') || readField(form, 'location'),
      locationDetails: readField(form, 'specific_location'),
      travelCountry: readField(form, 'travel_country'),
      eventPricingTier: estimate ? estimate.eventPricingTier : '',
      serviceContext: estimate ? estimate.serviceContext : readField(form, 'service_context'),
      service_context: estimate ? estimate.serviceContext : readField(form, 'service_context'),
      canonicalPackageCode: estimate ? estimate.canonicalPackageCode : '',
      pricingSource: estimate ? estimate.pricingSource : '',
      privateEventCity: estimate ? estimate.privateEventCity : '',
      cityTravelIncluded: !!(estimate && estimate.cityTravelIncluded),
      travelGrossAmount: estimate ? String(estimate.travelGross || 0) : '0',
      travelPricingStatus: estimate ? estimate.travelPricingStatus : 'included-or-not-applicable',
      displayedTotalExcludesInternationalTravel: !!(estimate && estimate.customTravel),
      preferredSlots: [1,2,3].map(function(i){
        var date = readField(form,'preferred_date_'+i);
        var daypartCode = readField(form,'preferred_daypart_'+i);
        var daypartLabel = selectedOptionText(form,'preferred_daypart_'+i);
        return date ? {date:date, daypartCode:daypartCode, daypartLabel:daypartLabel} : null;
      }).filter(Boolean).sort(function(a,b){return a.date.localeCompare(b.date);}),
      preferredDates: [1,2,3].map(function(i){ var d=readField(form,'preferred_date_'+i), t=selectedOptionText(form,'preferred_daypart_'+i); return d?{date:d,label:d+' ('+(t||'')+')'}:null; }).filter(Boolean).sort(function(a,b){return a.date.localeCompare(b.date);}).map(function(x){return x.label;}).join(', '),
      dateCoordinationRequested: !!form.querySelector('[name="date_coordination_requested"]:checked'),
      addons: addons.join(', '),
      addonLabels: addons.map(function(code){ return addonLabel(code, lang); }).join(', '),
      budget: readField(form, 'budget'),
      baseCurrency: 'EUR',
      netAmount: estimate? String(estimate.net): readField(form, 'estimate_net'),
      vatRate: '20%',
      potentialZeroVatAfterVerification: reverseEligible,
      vatAmount: estimate? String(estimate.vat): readField(form, 'estimate_vat'),
      grossAmount: estimate? String(estimate.gross): readField(form, 'estimate_gross'),
      displayCurrency: estimate? String(estimate.displayCurrency): (readField(form, 'estimate_display_currency') || (lang==='hu'?'HUF':'EUR')),
      displayExchangeRate: estimate? String(estimate.displayRate): (readField(form, 'estimate_display_rate') || (lang==='hu'?'400':'1')),
      displayNetAmount: estimate? String(estimate.displayNet): readField(form, 'estimate_display_net'),
      displayVatAmount: estimate? String(estimate.displayVat): readField(form, 'estimate_display_vat'),
      displayGrossAmount: estimate? String(estimate.displayGross): readField(form, 'estimate_display_gross'),
      reverseCharge: false,
      reverseChargeEligibilityPendingVerification: reverseEligible,
      vatLegalNote: lang==='hu'?'A 0%-os ÁFA csak a cég, a közösségi adószám és a vonatkozó jogszabályi feltételek ellenőrzése után lesz érvényes.':lang==='de'?'Die 0%-Behandlung wird erst nach Prüfung des Unternehmens, der UID und der anwendbaren gesetzlichen Voraussetzungen gültig.':'0% VAT becomes valid only after the company, VAT ID and applicable legal requirements have been verified.',
      euVatNumber: customerType === 'business' ? normalizeVatId(vatId) : '',
      name: readField(form, 'name'),
      email: readField(form, 'email'),
      phone: readField(form, 'phone'),
      customerType: customerType,
      billingCountry: billingCountry,
      companyName: customerType === 'business' ? companyName : '',
      message: readField(form, 'message'),
      privacyAcknowledged:!!form.querySelector('[name="privacy_acknowledged"]:checked'),
      sendCopy:!!form.querySelector('[name="send_copy"]:checked'),
      estimateSummary: estimate? estimate.parts: readField(form, 'estimate_summary'),
      estimateVatMode: estimate? estimate.vatMode: readField(form, 'estimate_vat_mode')
    };
    if (category === 'individual') {
      payload.packageName = readRadio(form, 'individual_mode');
      payload.packageCode = payload.packageName;
      var selection = estimate && quoteEngine && quoteEngine.quoteSelection ? quoteEngine.quoteSelection(form, estimate) : null;
      payload.packageLabel = selection ? selection.packageLabel : selectedOptionText(form, 'individual_mode');
      payload.durationCode = payload.packageName;
      payload.duration = ql.durations[payload.packageName] || '';
      payload.retouchMode = ql.retouch.selected;
    } else if (category === 'group') {
      payload.peopleCount = readField(form, 'people_count');
      payload.photographerCount = estimate? String(estimate.photographerCount || 1): '1';
      payload.retouchMode = readChecked(form,'addons').indexOf('instantretouch')>=0? ql.retouch.instant: ql.retouch.later;
      payload.packageCode = 'group-quality-portrait';
      payload.packageName = ql.groupPackage;
      payload.packageLabel = ql.groupPackage;
      payload.durationCode = readField(form, 'group_hours');
      payload.duration = readField(form, 'group_hours') + ' ' + ql.hours;
    } else if (category === 'brand') {
      payload.peopleCount = readField(form, 'brand_people_count');
      payload.packageName = readRadio(form, 'brand_duration');
      payload.packageCode = payload.packageName;
      payload.packageLabel = selectedOptionText(form, 'brand_duration') || payload.packageName;
      payload.durationCode = payload.packageName;
      payload.duration = ql.durations[payload.packageName] || '';
      payload.retouchMode = ql.retouch.brand;
    } else if (category === 'art') {
      payload.packageCode = [readRadio(form, 'art_type'), readField(form, 'art_duration') || 'art60'].filter(Boolean).join(' / ');
      payload.packageName = payload.packageCode;
      payload.packageLabel = [selectedOptionText(form, 'art_type'), selectedOptionText(form, 'art_duration')].filter(Boolean).join(' — ') || payload.packageCode;
      payload.durationCode = readField(form, 'art_duration') || 'art60';
      payload.duration = ql.durations[payload.durationCode] || '';
      payload.retouchMode = ql.retouch.art;
    } else if (category === 'event') {
      payload.packageName = readRadio(form, 'event_duration');
      payload.packageCode = payload.packageName;
      payload.packageLabel = selectedOptionText(form, 'event_duration') || payload.packageName;
      payload.durationCode = payload.packageName;
      payload.duration = ql.durations[payload.packageName] || '';
      payload.retouchMode = ql.retouch.event;
      payload.eventGuestCount = readField(form, 'event_guest_count');
      payload.eventParallelTracks = readField(form, 'event_parallel_tracks');
      payload.eventExtraPhotographers = readField(form, 'event_extra_photographers');
      payload.eventRecommendedPhotographerCount = estimate?String(estimate.eventRecommendedPhotographers||estimate.photographerCount||1):'1';
      payload.eventDeliveredImagesEstimate = estimate?String(estimate.eventDeliveredImagesEstimate||readField(form,'retouched_images')):readField(form,'retouched_images');
    }
    if(estimate && estimate.serviceContext === 'private-event'){payload.category=window.BANHALMI_PRIVATE_EVENT_PRICING.name[lang==='de'?'de-AT':lang];}
    var selectedRetouches = parseInt(payload.retouchedImagesTotal || payload.retouchedImages || '0', 10) || 0;
    if (payload.amchamMember && category !== 'event' && selectedRetouches > 0) {
      var extra = Math.ceil(selectedRetouches * 0.5);
      payload.amchamBenefit = ql.amcham + ': +' + extra + ' ' + ql.additional + ' (' + (selectedRetouches + extra) + ' ' + ql.total + ').';
    } else if (payload.amchamMember && category !== 'event') {
      payload.amchamBenefit = ql.amcham + ': ' + ql.pending;
    } else if (payload.amchamMember && category === 'event') {
      payload.amchamBenefit = lang==='hu'?'AmCham eseményprojektnél: a kedvezmény részletei a végleges ajánlatban kerülnek meghatározásra.':lang==='de'?'AmCham-Eventprojekt: Der konkrete Vorteil wird im finalen Angebot festgelegt.':'AmCham event project: the specific benefit is defined in the final offer.';
    }
    return payload;
  }
  var productionBriefCopy = {"en": {"subject": "Production brief", "labels": {"specific_location": "Location", "timeframe": "Timing", "budget": "Budget range", "production_usage": "Where and how will the images be used?", "production_support": "What should we organise?", "production_delivery": "What needs to be delivered?", "production_reference": "Visual reference link (optional)"}}, "hu": {"subject": "Produkciós brief", "labels": {"specific_location": "Helyszín", "timeframe": "Időzítés", "budget": "Költségkeret", "production_usage": "Hol és hogyan használják majd a képeket?", "production_support": "Mit szervezzünk meg?", "production_delivery": "Milyen anyagot szeretne átvenni?", "production_reference": "Vizuális referencia linkje (opcionális)"}}, "de": {"subject": "Produktionsbriefing", "labels": {"specific_location": "Ort", "timeframe": "Zeitrahmen", "budget": "Budgetrahmen", "production_usage": "Wo und wie werden die Bilder eingesetzt?", "production_support": "Was sollen wir organisieren?", "production_delivery": "Welche Bilder und Formate brauchen Sie?", "production_reference": "Link zu visuellen Referenzen (optional)"}}};
  function openProductionBriefFromHash() {
    if (window.location.hash !== '#production-brief') return;
    var section = document.querySelector('[data-production-brief]');
    if (section) section.open = true;
  }
  openProductionBriefFromHash();
  window.addEventListener('hashchange', openProductionBriefFromHash);
  function addProductionBrief(form, payload) {
    var section = form.querySelector('[data-production-brief]');
    var settings = productionBriefCopy[normalizeUiLanguage(payload.language)];
    if (!section || !section.open || !settings) return;
    var details = Object.keys(settings.labels).map(function (key) {
      var value = readField(form, key).replace(/\s+/g,' ').trim().slice(0,key === 'production_reference' ? 360 : 250);
      return value ? settings.labels[key] + ': ' + value : '';
    }).filter(Boolean);
    var subject = String(payload.subject || '').replace(/\s+/g,' ').trim().slice(0,140);
    payload.subject = '[' + settings.subject + ']' + (subject ? ' ' + subject : '');
    payload.message = [String(payload.message || '').trim()].concat(details).filter(Boolean).join('\n\n');
  }
  function buildGenericPayload(form) {
    var data = new FormData(form);
    var payload = { language: form.getAttribute('data-lang') || document.documentElement.lang || 'en', pageUrl: window.location.href, payloadVersion: 'banhalmi-contact-v2', formType: form.getAttribute('data-form-kind') || 'contact', formTitle: form.getAttribute('data-form-title') || 'BANHALMI contact form', category: form.getAttribute('data-form-kind') === 'contact'? 'Contact': '' };
    data.forEach(function (value, key) {
      if (key === 'website' || key.indexOf('production_') === 0 || /^(?:cf-turnstile-response|turnstileToken)$/i.test(key)) return;
      payload[key] = value;
    });
    payload.privacyAcknowledged =!!form.querySelector('[name="privacy_acknowledged"]:checked');
    delete payload.privacy_acknowledged;
    if (payload.formType === 'contact') addProductionBrief(form, payload);
    return payload;
  }

  var contactReceiptCopy = {
    en: {sent:'Your message was received. We sent a confirmation email.', noEmail:'Your message was received. We could not verify the confirmation email. You do not need to submit again.', id:'Request reference', privacy:'Privacy notice acknowledged', yes:'Yes'},
    de: {sent:'Ihre Nachricht ist eingegangen. Wir haben Ihnen eine Bestätigungs-E-Mail gesendet.', noEmail:'Ihre Nachricht ist eingegangen. Der Versand der Bestätigungs-E-Mail konnte nicht bestätigt werden. Sie brauchen die Anfrage nicht erneut zu senden.', id:'Referenznummer', privacy:'Datenschutzhinweise zur Kenntnis genommen', yes:'Ja'},
    hu: {sent:'Üzenetét megkaptuk. Visszaigazoló e-mailt küldtünk.', noEmail:'Üzenetét megkaptuk. A visszaigazoló e-mail küldését nem tudtuk megerősíteni. Nem kell újra elküldenie.', id:'Megkeresés azonosítója', privacy:'Az adatkezelési tájékoztatót tudomásul vette', yes:'Igen'}
  };

  function captureContactReceipt(form, payload) {
    var brief = form.querySelector('[data-production-brief]');
    var keys = ['name','email','phone','company','subject','budget','timeframe','specific_location','message'];
    if (brief && brief.open) keys.push('production_usage','production_support','production_delivery','production_reference');
    var rows = keys.map(function (key) {
      // Snapshot the original message before the gateway's localized brief labels
      // are added to it. Structured brief fields are displayed separately once.
      var control = form.querySelector('[name="' + key + '"]');
      var label = form.querySelector('label[for="' + key + '"]');
      var value = control ? String(control.value || '').trim() : '';
      return value && label ? [label.textContent.replace(/\s*\*\s*$/, '').trim(), value] : null;
    }).filter(Boolean);
    var copy = contactReceiptCopy[normalizeUiLanguage(payload.language)] || contactReceiptCopy.en;
    if (payload.privacyAcknowledged) rows.push([copy.privacy, copy.yes]);
    return { rows: rows, copy: copy };
  }

  function renderContactReceipt(form, snapshot, submissionId) {
    var box = form.querySelector('[data-contact-receipt]');
    var fields = box && box.querySelector('[data-contact-receipt-rows]');
    if (!fields || !snapshot) return;
    fields.replaceChildren();
    var rows = (submissionId ? [[snapshot.copy.id, String(submissionId)]] : []).concat(snapshot.rows);
    rows.forEach(function (row) {
      var label = document.createElement('dt');
      var value = document.createElement('dd');
      label.textContent = row[0];
      value.textContent = row[1];
      value.style.whiteSpace = 'pre-wrap';
      value.style.overflowWrap = 'anywhere';
      value.style.marginInlineStart = '0';
      fields.append(label, value);
    });
    box.hidden = false;
  }

  function clearContactReceipt(form) {
    var box = form.querySelector('[data-contact-receipt]');
    if (!box) return;
    box.hidden = true;
    var fields = box.querySelector('[data-contact-receipt-rows]');
    if (fields) fields.replaceChildren();
  }

  function updateProjectSummary(form) {
    var box = form.querySelector('[data-project-summary]');
    if (!box) return;
    var lang = normalizeUiLanguage(form.getAttribute('data-lang') || document.documentElement.lang || 'en');
    var labels = {
      en: {service:'Service', location:'Location', date:'Preferred date', photographers:'Photographer(s)', retouch:'Retouched images', budget:'Budget', amcham:'AmCham member', yes:'Yes — Professional Network Benefit applies', no:'No / not specified'},
      hu: {service:'Szolgáltatás', location:'Helyszín', date:'Időpontpreferencia', photographers:'Fotósok száma', retouch:'Retusált képek', budget:'Költségkeret', amcham:'AmCham-tagság', yes:'Igen — szakmai hálózati kedvezmény figyelembe véve', no:'Nem / nincs megadva'},
      de: {service:'Leistung', location:'Ort', date:'Wunschtermin', photographers:'Fotograf:innen', retouch:'Retuschierte Bilder', budget:'Budgetrahmen', amcham:'AmCham-Mitgliedschaft', yes:'Ja — Netzwerkvorteil berücksichtigt', no:'Nein / nicht angegeben'}
    };
    var l = labels[lang] || labels.en;
    var service = categoryLabel(readRadio(form, 'category') || 'individual', lang);
    var serviceEstimate=window.BANHALMI_QUOTE&&window.BANHALMI_QUOTE.calculate?window.BANHALMI_QUOTE.calculate(form):null;
    if(serviceEstimate&&serviceEstimate.serviceLabel) service=serviceEstimate.serviceLabel;
    var locationType = selectedOptionText(form, 'location');
    var exactLocation = readField(form, 'specific_location');
    var location = exactLocation ? [locationType, exactLocation].filter(Boolean).join(' — ') : (locationType || '—');
    var date = [1,2,3].map(function(i){ var d=readField(form,'preferred_date_'+i), t=selectedOptionText(form,'preferred_daypart_'+i); return d?{date:d,label:d+' ('+(t||'')+')'}:null; }).filter(Boolean).sort(function(a,b){return a.date.localeCompare(b.date);}).map(function(x){return x.label;}).join(', ') || (form.querySelector('[name="date_coordination_requested"]:checked') ? (lang==='hu'?'Egyeztetést kérek':lang==='de'?'Terminabstimmung':'Please coordinate') : '—');
    var est = window.BANHALMI_QUOTE && window.BANHALMI_QUOTE.calculate ? window.BANHALMI_QUOTE.calculate(form) : null;
    var photographers = est ? String(est.photographerCount || 1) : '1';
    var retouchesPerPerson = readField(form, 'retouched_images') || '—';
    var summaryCategory=readRadio(form,'category');
    var retouches = est && summaryCategory==='group' ? (retouchesPerPerson + (lang==='hu'?' kép / fő, összesen ':lang==='de'?' Bilder / Person, insgesamt ':' images / person, total ') + est.retouchedImagesTotal) : (summaryCategory==='event'&&retouchesPerPerson!=='—'?(retouchesPerPerson+(lang==='hu'?' becsült átadott kép':lang==='de'?' voraussichtlich gelieferte Bilder':' estimated delivered images')):retouchesPerPerson);
    if(est && est.instantRetouchHours){retouches += (lang==='hu'?' · azonnali retus: ':lang==='de'?' · Sofortretusche: ':' · immediate retouch: ')+est.instantRetouchHours+(lang==='hu'?' megkezdett óra':lang==='de'?' angefangene Stunde(n)':' started hour(s)');}
    var budget = readField(form, 'budget') || '—';
    var amcham = form.querySelector('[name="amcham_member"]:checked')? l.yes: l.no;
    function set(sel, text) { var el = box.querySelector(sel); if (el) el.textContent = text; }
    set('[data-summary-service]', l.service + ': ' + service);
    set('[data-summary-location]', l.location + ': ' + location);
    set('[data-summary-date]', l.date + ': ' + date);
    set('[data-summary-photographers]', l.photographers + ': ' + photographers);
    set('[data-summary-retouch]', l.retouch + ': ' + retouches);
    set('[data-summary-budget]', l.budget + ': ' + budget);
    set('[data-summary-amcham]', l.amcham + ': ' + amcham);
    var copy = form.querySelector('[data-amcham-copy]');
    if (copy) { copy.hidden =!form.querySelector('[name="amcham_member"]:checked'); }
  }
  document.querySelectorAll('[data-amcham-toggle]').forEach(function(input){
    var form = input.closest('form');
    input.addEventListener('change', function(){ if(form) updateProjectSummary(form); });
  });
  document.querySelectorAll('[data-smart-quote]').forEach(function(form){
    form.addEventListener('input', function(){ updateProjectSummary(form); });
    form.addEventListener('change', function(){ updateProjectSummary(form); });
    updateProjectSummary(form);
  });

  document.querySelectorAll("[data-contact-form]").forEach(function (form) {
    // The monthly workbook owns its payload, validation and receipt handler.
    if (form.hasAttribute("data-monthly-plan")) return;
    var submissionPending = false;
    var fieldsCopy = { en:'Please check the required fields before sending.', de:'Bitte prüfen Sie die Pflichtfelder vor dem Senden.', hu:'Kérjük, küldés előtt ellenőrizze a kötelező mezőket.' };
    function formLanguage() {
      var lang = (form.getAttribute('data-lang') || document.documentElement.lang || 'en').toLowerCase();
      return lang.indexOf('hu') === 0 ? 'hu' : lang.indexOf('de') === 0 ? 'de' : 'en';
    }
    function showValidationNote(detail) {
      var note = form.querySelector('[data-form-note]');
      if (!note) return;
      note.hidden = false;
      note.dataset.state = 'invalid';
      note.textContent = typeof detail === 'string' && detail ? detail : fieldsCopy[formLanguage()];
    }
    if (form.hasAttribute('data-contact-required-feedback')) {
      var pendingInvalidField = null;
      form.addEventListener('invalid', function (event) {
        var field = event.target;
        for (var disclosure = field.parentElement; disclosure && disclosure !== form; disclosure = disclosure.parentElement) {
          if (disclosure.tagName === 'DETAILS') disclosure.open = true;
        }
        field.setAttribute('aria-invalid', 'true');
        if (pendingInvalidField) return;
        pendingInvalidField = field;
        showValidationNote();
        window.requestAnimationFrame(function () {
          var firstInvalid = pendingInvalidField;
          pendingInvalidField = null;
          if (!firstInvalid || firstInvalid.validity.valid) return;
          firstInvalid.focus({preventScroll:true});
          firstInvalid.scrollIntoView({behavior:prefersReducedMotion() ? 'auto' : 'smooth',block:'center'});
        });
      }, true);
      function clearCorrectedField(event) {
        var field = event.target;
        if (!field.validity || !field.validity.valid || !field.hasAttribute('aria-invalid')) return;
        field.removeAttribute('aria-invalid');
        if (form.querySelector('[aria-invalid="true"]')) return;
        var note = form.querySelector('[data-form-note][data-state="invalid"]');
        if (note) { note.hidden = true; note.removeAttribute('data-state'); }
      }
      form.addEventListener('input', clearCorrectedField);
      form.addEventListener('change', clearCorrectedField);
    } else {
      form.addEventListener('invalid', showValidationNote, true);
    }
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (submissionPending) return;
      var quoteEngine = window.BANHALMI_QUOTE;
      var isQuote = form.getAttribute('data-form-kind') === 'quote' || (form.elements.form_type && form.elements.form_type.value === 'quote');
      if (isQuote && quoteEngine && typeof quoteEngine.isPricingReady === 'function' && !quoteEngine.isPricingReady()) { var pricingNote=form.querySelector('[data-pricing-status]'); if(pricingNote){pricingNote.hidden=false;pricingNote.scrollIntoView({behavior:'smooth',block:'center'});} return; }
      var useQuoteValidation = isQuote && quoteEngine && typeof quoteEngine.validate === 'function';
      // The quote engine applies native constraints to active fields and knows which
      // optional panels are hidden. A second whole-form native check disagrees.
      if (useQuoteValidation) {
        if (!quoteEngine.validate(form, true)) {
          showValidationNote(typeof quoteEngine.validationFeedback === 'function' ? quoteEngine.validationFeedback(form) : '');
          return;
        }
      } else if (!form.checkValidity()) { form.reportValidity(); return; }
      if (form.elements.website && form.elements.website.value) { form.elements.website.value = ""; } /* clear accidental autofill instead of silently dropping the submission; the backend honeypot still catches direct bot POSTs */
      var payload = isQuote? buildQuotePayload(form): buildGenericPayload(form);
      var contactSnapshot = !isQuote && payload.formType === 'contact' && form.querySelector('[data-contact-receipt]')
        ? captureContactReceipt(form, payload) : null;
      if (contactSnapshot) clearContactReceipt(form);
      // Preserve exactly what the visitor saw when sending; edits while a
      // request is in flight must not change the later receipt.
      var quoteSnapshot = isQuote && quoteEngine && quoteEngine.quoteSelection ?
        quoteEngine.quoteSelection(form, quoteEngine.calculate(form)) : null;
      var estimateNote = quoteSnapshot && form.querySelector('[data-quote-before-send-note]');
      var estimateCopy = estimateNote ? estimateNote.textContent.trim() : '';
      var receiptAmount = quoteSnapshot && (estimateCopy && quoteSnapshot.amountPlain || quoteSnapshot.amount);
      var quoteReceipt = quoteSnapshot ? ' ' + quoteSnapshot.description + '. ' + receiptAmount + '. ' + estimateCopy : '';
      // Snapshot the selected service before the async delivery; do not expose
      // the submitted customer payload to the analytics hook.
      var trackedCategoryCode = isQuote ? readRadio(form, 'category') : '';
      payload.pageUrl = window.location.href;
      payload.submittedAt = new Date().toISOString();
      var config = window.BANHALMI_CONFIG || {};
      var endpoint = config.formEndpoint || (isQuote? config.quoteEndpoint: config.contactEndpoint) || window.BANHALMI_FORM_ENDPOINT || "";
      var note = form.querySelector("[data-form-note]");
      var submit = form.querySelector('[type="submit"]');
      var submitLabel = submit ? submit.textContent : '';
      function setSubmitBusy(isBusy, sending) {
        if (!submit) return;
        var key = formLanguage();
        var busyCopy = sending
          ? { en:'Sending…', de:'Wird gesendet…', hu:'Küldés folyamatban…' }
          : { en:'Checking…', de:'Wird geprüft…', hu:'Ellenőrzés folyamatban…' };
        submit.disabled = !!isBusy;
        if (isBusy) { submit.setAttribute('aria-busy', 'true'); submit.textContent = busyCopy[key] || busyCopy.en; }
        else { submit.removeAttribute('aria-busy'); submit.textContent = submitLabel; }
      }
      function message(type) {
        var lang = form.getAttribute('data-lang') || document.documentElement.lang || 'en';
        var successCopy = isQuote ? {
          en:'Thank you. Your quote request has been sent.',
          de:'Vielen Dank. Ihre Anfrage wurde gesendet.',
          hu:'Köszönöm. Az ajánlatkérés elküldésre került.'
        } : {
          en:'Thank you. Your message has been sent.',
          de:'Vielen Dank. Ihre Nachricht wurde gesendet.',
          hu:'Köszönöm. Az üzenet elküldésre került.'
        };
        var successUnverifiedCopy = isQuote ? {
          en:'Thank you. Your quote request has been sent. Please check your confirmation email; if it does not arrive, write directly to the contact address.',
          de:'Vielen Dank. Ihre Anfrage wurde gesendet. Bitte prüfen Sie die Bestätigungs-E-Mail; falls sie nicht ankommt, schreiben Sie bitte direkt an die Kontaktadresse.',
          hu:'Köszönöm. Az ajánlatkérés elküldésre került. Kérem, ellenőrizze a visszaigazoló e-mailt; ha nem érkezik meg, írjon közvetlenül a kapcsolati címre.'
        } : {
          en:'Thank you. Your message has been sent. Please check your confirmation email; if it does not arrive, write directly to the contact address.',
          de:'Vielen Dank. Ihre Nachricht wurde gesendet. Bitte prüfen Sie die Bestätigungs-E-Mail; falls sie nicht ankommt, schreiben Sie bitte direkt an die Kontaktadresse.',
          hu:'Köszönöm. Az üzenet elküldésre került. Kérem, ellenőrizze a visszaigazoló e-mailt; ha nem érkezik meg, írjon közvetlenül a kapcsolati címre.'
        };
        var copy = {
          success: successCopy,
          successUnverified: successUnverifiedCopy,
          quoteCopySent: {
            en:'We received your quote request and sent the email copy you requested.',
            de:'Ihre Angebotsanfrage ist eingegangen. Wir haben Ihnen die gewünschte Kopie per E-Mail gesendet.',
            hu:'Megkaptuk az ajánlatkérését, és elküldtük a kért e-mailes másolatot.'
          },
          quoteCopyNotRequested: {
            en:'We received your quote request. As requested, we did not send an email copy.',
            de:'Ihre Angebotsanfrage ist eingegangen. Wie gewünscht haben wir keine Kopie per E-Mail gesendet.',
            hu:'Megkaptuk az ajánlatkérését. A választásának megfelelően nem küldtünk e-mailes másolatot.'
          },
          quoteCopyUnconfirmed: {
            en:'We received your quote request but could not confirm the requested email copy. There is no need to send it again.',
            de:'Ihre Angebotsanfrage ist eingegangen, aber der Versand der gewünschten E-Mail-Kopie konnte nicht bestätigt werden. Bitte senden Sie die Anfrage nicht erneut.',
            hu:'Megkaptuk az ajánlatkérését, de a kért e-mailes másolat küldését nem tudtuk megerősíteni. Nem kell újra elküldenie.'
          },
          quoteAdminAccepted: {
            en:'We received your quote request. There is no need to send it again.',
            de:'Ihre Angebotsanfrage ist eingegangen. Bitte senden Sie sie nicht erneut.',
            hu:'Megkaptuk az ajánlatkérését. Nem kell újra elküldenie.'
          },
          error: {
            en:'We could not confirm delivery. Your details are still here. Please check your email before sending again, or contact us directly.',
            de:'Der Versand konnte nicht bestätigt werden. Ihre Eingaben sind noch da. Prüfen Sie bitte Ihr E-Mail-Postfach, bevor Sie erneut senden, oder kontaktieren Sie uns direkt.',
            hu:'Nem tudtuk igazolni a kézbesítést. A beírt adatok megmaradtak. Újabb beküldés előtt nézze meg a postafiókját, vagy írjon nekünk közvetlenül.'
          }
        };
        var key = lang.indexOf('hu') === 0? 'hu': lang.indexOf('de') === 0? 'de': 'en';
        return (copy[type] && copy[type][key]) || copy[type].en;
      }
      function openMailFallback() {
        // Explicit visitor action only; do not put submitted data in a mailto URL.
        var link = document.createElement('a');
        link.href = 'mailto:hello@norbertbanhalmi.com';
        link.textContent = { en:'Email BANHALMI', de:'E-Mail an BANHALMI', hu:'E-mail a BANHALMI-nak' }[formLanguage()];
        return link;
      }
      function showNote(text, isError, state) {
        setSubmitBusy(false);
        if (note) {
          note.hidden = false;
          note.textContent = text || message('success');
          if (isError) note.append(' ', openMailFallback());
          note.dataset.state = state || (isError ? 'error' : 'success');
          note.style.color = isError? '#8a2f18': 'var(--gold-deep)';
          note.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
        }
      }
      function submitVerified(turnstileResponse) {
        setSubmitBusy(true, true);
        if (note) {
          note.dataset.state = 'sending';
          note.textContent = { en:'Sending your request…', de:'Ihre Anfrage wird gesendet…', hu:'Az üzenet küldése folyamatban van…' }[formLanguage()];
        }
        return fetch(endpoint, {
          method: "POST",
          body: JSON.stringify(Object.assign({}, payload, { 'cf-turnstile-response': turnstileResponse })),
          headers: { "Content-Type": "text/plain;charset=utf-8", "Accept": "application/json,text/plain,*/*" },
          mode: "cors",
          credentials: "omit",
          keepalive: true
        }).then(function(response){
          if (!response) throw new Error('No response from form endpoint');
          return response.text().then(function(text){
            var data = {};
            try { data = text ? JSON.parse(text) : {}; } catch (e) { data = { raw:text }; }
            if (!response.ok || (data && data.ok === false)) {
              var err = new Error((data && data.error) || ('Form endpoint returned HTTP ' + response.status));
              err.status = response.status; err.payload = data; throw err;
            }
            if (isQuote && (!data || data.ok !== true || data.adminEmailSent !== true || data.unverified === true)) {
              throw new Error('Quote team delivery not verified');
            }
            return data;
          });
        });
      }
      function quoteDeliveryMessage(data) {
        if (payload.sendCopy === true) {
          // The old gateway may not return a copy status. Its real Boolean
          // send result is enough, unless a newer response contradicts it.
          var sent = data.customerEmailSent === true &&
            (data.customerCopyStatus === undefined || data.customerCopyStatus === 'sent');
          return sent ? 'quoteCopySent' : 'quoteCopyUnconfirmed';
        }
        // Never announce a copy as sent on the opt-out path; an unknown or
        // contradictory copy result does not undo verified team acceptance.
        var declined = data.customerCopyStatus === 'not_requested' && data.customerEmailSent === false;
        return declined ? 'quoteCopyNotRequested' : 'quoteAdminAccepted';
      }
      // Emit a non-identifying GA4 lead event only for a verified completed quote.
      // Do not send names, contact fields, enquiry text, submission IDs or amounts.
      function trackVerifiedQuoteLead() {
        if (!isQuote) return;
        var analytics = window.BANHALMI_ANALYTICS;
        if (!analytics || typeof analytics.hasConsent !== 'function' || !analytics.hasConsent()) return;
        if (typeof window.gtag !== 'function') return;
        var lang = form.getAttribute('data-lang') || document.documentElement.lang || 'en';
        var locale = lang.indexOf('hu') === 0 ? 'hu' : lang.indexOf('de') === 0 ? 'de' : 'en';
        // Only allowlisted internal category codes enter analytics, never form text,
        // contact details, amounts, the submitted URL or the delivery response.
        var serviceByCategory = {
          individual: 'portrait',
          group: 'portrait',
          brand: 'brand',
          event: 'event',
          art: 'artists'
        };
        var service = Object.prototype.hasOwnProperty.call(serviceByCategory, trackedCategoryCode)
          ? serviceByCategory[trackedCategoryCode] : 'unspecified';
        try {
          window.gtag('event', 'generate_lead', {
            lead_type: 'quote_request',
            form_language: locale,
            event_category: 'quote_request',
            event_label: locale + '_' + service
          });
        } catch (error) {}
      }
      // Record consented contact enquiries only after the gateway confirms
      // delivery to the team. Do not send the enquiry, source URL or any PII.
      function trackVerifiedContactLead(data) {
        if (isQuote || !data || data.ok !== true || data.adminEmailSent !== true || data.unverified === true) return;
        var analytics = window.BANHALMI_ANALYTICS;
        if (!analytics || typeof analytics.hasConsent !== 'function' || !analytics.hasConsent()) return;
        if (typeof window.gtag !== 'function') return;
        var lang = form.getAttribute('data-lang') || document.documentElement.lang || 'en';
        var locale = lang.indexOf('hu') === 0 ? 'hu' : lang.indexOf('de') === 0 ? 'de' : 'en';
        try {
          window.gtag('event', 'generate_lead', {
            lead_type: 'contact_enquiry',
            form_language: locale,
            event_category: 'contact_enquiry',
            event_label: locale + '_contact'
          });
        } catch (error) {}
      }
      var verification = window.BANHALMI_FORM_VERIFICATION;
      if (endpoint && window.fetch && verification) {
        submissionPending = true;
        setSubmitBusy(true);
        if (note) {
          note.hidden = false;
          note.dataset.state = 'verifying';
          note.textContent = verification.message(form, false);
        }
        verification.token(form, endpoint).catch(function () {
          var error = new Error('Verification not completed');
          error.isVerification = true;
          throw error;
        }).then(submitVerified).then(function(data){
          // A contact HTTP 200 alone is not proof that the team received the enquiry.
          // Do not show success, reset fields or count a lead for unverified delivery.
          if (!isQuote && (!data || data.ok !== true || data.adminEmailSent !== true || data.unverified === true)) {
            showNote(message('error'), true);
            return;
          }
          if (contactSnapshot) {
            renderContactReceipt(form, contactSnapshot, data.submissionId);
            showNote(data.customerEmailSent === true ? contactSnapshot.copy.sent : contactSnapshot.copy.noEmail, false);
          } else if (isQuote) {
            var delivery = quoteDeliveryMessage(data);
            showNote(message(delivery) + quoteReceipt + (data.submissionId ? ' ID: ' + data.submissionId : ''), false,
              delivery === 'quoteCopyUnconfirmed' ? 'partial' : 'success');
            // The team's confirmed acceptance closes this submission even
            // when a requested copy failed. Reset clears the old session
            // draft and rotates the key instead of allowing a resend.
            form.dataset.deliveryVerified = 'true';
          } else {
            showNote(message(data && data.unverified? 'successUnverified': 'success') + (data && data.unverified ? '' : quoteReceipt) + (data && data.submissionId? ' ID: ' + data.submissionId: ''), false);
          }
          if (isQuote) {
            if (delivery === 'quoteCopySent' || delivery === 'quoteCopyNotRequested') trackVerifiedQuoteLead();
          } else trackVerifiedContactLead(data);
          form.reset();
          if (isQuote && window.BANHALMI_QUOTE && typeof window.BANHALMI_QUOTE.paint === 'function') { window.BANHALMI_QUOTE.paint(form); updateProjectSummary(form); }
        }).catch(function(error){
          var text = String(error && error.message || '');
          var code = error && error.payload && error.payload.code || '';
          if ((error && error.isVerification) || /^turnstile_(required|failed|unavailable)$/.test(code)) {
            showNote(verification.message(form, true), true);
          } else if (/configuration|WORKER_SHARED_SECRET|gateway/i.test(text)) {
            var lang = form.getAttribute('data-lang') || document.documentElement.lang || 'en';
            var key = lang.indexOf('hu') === 0? 'hu': lang.indexOf('de') === 0? 'de': 'en';
            var configCopy = {
              en:'The form service is not fully configured yet. Please send the request by email; the website administrator has been notified.',
              hu:'Az űrlapszolgáltatás beállítása még nem teljes. Kérem, küldje el a megkeresést e-mailben; a weboldal kezelője értesítést kapott.',
              de:'Der Formulardienst ist noch nicht vollständig konfiguriert. Bitte senden Sie die Anfrage per E-Mail; die Websiteverwaltung wurde informiert.'
            };
            showNote(configCopy[key] || configCopy.en, true);
          } else if (verification.isRateLimited && verification.isRateLimited(error && error.status, error && error.payload)) {
            showNote(verification.rateLimitMessage(form), true, 'rate-limited');
          } else { showNote(message('error'), true); }
        }).finally(function(){
          submissionPending = false;
          setSubmitBusy(false);
        });
      } else {
        showNote(message('error'), true);
      }
    });
  });

  // ---------- Portfolio gallery: lazy-load, filter, lightbox ----------
  var grid = document.querySelector("[data-gallery]");
  if (grid) {
    // Lazy-load images via data-src
    var imgs = grid.querySelectorAll("img[data-src]");
    function load(img) {
      if (img.dataset.avif && document.createElement('canvas').toDataURL('image/avif').indexOf('data:image/avif') === 0) {
        img.src = img.dataset.avif;
      } else {
        if (img.dataset.srcset) img.srcset = img.dataset.srcset;
        img.src = img.dataset.src;
      }
      img.addEventListener("load", function () { img.classList.add("loaded"); });
      img.removeAttribute("data-src");
    }
    if ("IntersectionObserver" in window) {
      var lio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { load(e.target); lio.unobserve(e.target); } });
      }, { rootMargin: "300px 0px" });
      imgs.forEach(function (im) { lio.observe(im); });
    } else {
      imgs.forEach(load);
    }

    // Category filter
    var filters = document.querySelectorAll("[data-filter]");
    var sections = document.querySelectorAll("[data-cat-section]");
    filters.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cat = btn.getAttribute("data-filter");
        filters.forEach(function (b) { b.setAttribute("aria-pressed", b === btn); });
        sections.forEach(function (s) {
          var show = (cat === "all" || s.getAttribute("data-cat-section") === cat);
          s.classList.toggle("pf-hidden",!show);
        });
      });
    });

    // Lightbox
    var lb = document.querySelector("[data-lightbox]");
    if (lb) {
      var lbImg = lb.querySelector("img");
      var lbCap = lb.querySelector(".lb-cap");
      var items = [];
      var current = 0;
      function refreshItems() {
        items = Array.prototype.slice.call(grid.querySelectorAll(".pf-item:not(.pf-hidden) [data-large]"));
      }
      function show(i) {
        refreshItems();
        if (!items.length) return;
        current = (i + items.length) % items.length;
        var el = items[current];
        lbImg.src = el.getAttribute("data-large");
        lbCap.textContent = el.getAttribute("data-cap") || "";
        lb.classList.add("open");
        document.body.style.overflow = "hidden";
      }
      function close() { lb.classList.remove("open"); document.body.style.overflow = ""; lbImg.src = ""; }
      grid.addEventListener("click", function (ev) {
        var t = ev.target.closest("[data-large]");
        if (!t) return;
        refreshItems();
        show(items.indexOf(t));
      });
      lb.querySelector(".lb-next").addEventListener("click", function () { show(current + 1); });
      lb.querySelector(".lb-prev").addEventListener("click", function () { show(current - 1); });
      lb.querySelector(".lb-close").addEventListener("click", close);
      lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
      document.addEventListener("keydown", function (e) {
        if (!lb.classList.contains("open")) return;
        if (e.key === "Escape") close();
        else if (e.key === "ArrowRight") show(current + 1);
        else if (e.key === "ArrowLeft") show(current - 1);
      });
    }
  }

  // Editorial entrance: animate only the block that enters the viewport.
  // Never pre-hide its text, move children independently, or put focusable UI
  // inside a moving form, hero or overlay. No scroll listener is needed.
  (function () {
    if (!window.matchMedia || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches ||
        !("IntersectionObserver" in window)) return;
    var skip = ".hero, .hero-copy-only, .hero-visual-only, nav, form, details, [data-smart-quote], [data-no-motion], [role=dialog], .universal-lightbox";
    var nodes = Array.from(document.querySelectorAll(
      "main .section-head, main .prose, main .cards, main .archive-cards, main .vipach-relationship .structural-prose, footer.site-footer .footer-brand-col"
    )).filter(function (element) {
      return !element.closest(skip) &&
        !element.parentElement.closest(".section-head, .prose, .cards, .archive-cards");
    });
    if (!nodes.length) return;
    var measured = new WeakSet();
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        // Use the observer's layout snapshot, not a synchronous layout read
        // during startup. The first fold stays still and always visible.
        if (!measured.has(entry.target)) {
          measured.add(entry.target);
          if (entry.boundingClientRect.top <= window.innerHeight) {
            observer.unobserve(entry.target);
            return;
          }
        }
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        if (!entry.target.matches(":focus-within")) entry.target.classList.add("editorial-entered");
      });
    }, { threshold: 0, rootMargin: "0px 0px -24px 0px" });
    var cursor = 0;
    function observeBatch() {
      var end = Math.min(cursor + 12, nodes.length);
      while (cursor < end) observer.observe(nodes[cursor++]);
      if (cursor < nodes.length) window.requestAnimationFrame(observeBatch);
    }
    window.requestAnimationFrame(observeBatch);
  })();

  // Hero remains static by design: no scroll-linked layout reads or parallax writes.

  // Service lower galleries — progressive reveal for performance without removing SEO-visible HTML when JavaScript is disabled.
  document.querySelectorAll('.service-lower-gallery-grid').forEach(function(grid){
    var items = Array.prototype.slice.call(grid.querySelectorAll('.service-lower-gallery-item'));
    if (items.length <= 18 || grid.dataset.galleryEnhanced === 'true') return;
    grid.dataset.galleryEnhanced = 'true';
    grid.classList.add('is-gallery-collapsed');
    var lang = (document.documentElement.lang || 'en').toLowerCase();
    var isHu = lang.indexOf('hu') === 0;
    var isDe = lang.indexOf('de') === 0;
    var openText = isHu ? 'További képek' : isDe ? 'Weitere Bilder' : 'More images';
    var closeText = isHu ? 'Kevesebb kép' : isDe ? 'Weniger Bilder' : 'Fewer images';
    var wrap = document.createElement('div');
    wrap.className = 'service-gallery-toggle';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-ghost';
    btn.setAttribute('aria-expanded','false');
    btn.textContent = openText;
    btn.addEventListener('click', function(){
      var collapsed = grid.classList.toggle('is-gallery-collapsed');
      btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      btn.textContent = collapsed ? openText : closeText;
      if (collapsed) grid.scrollIntoView({behavior:'smooth', block:'start'});
    });
    wrap.appendChild(btn);
    grid.insertAdjacentElement('afterend', wrap);
  });

})();

/* BANHALMI universal gallery lightbox with 18+ self-declaration gate — 2026-07-08. */
(function(){
  var galleries = Array.prototype.slice.call(document.querySelectorAll('[data-universal-gallery]'));
  var lb = document.querySelector('[data-universal-lightbox]');
  if(!galleries.length || !lb) return;
  var items=[]; var current=0; var pendingIndex=null; var lastTrigger=null; var activeGallery=null;
  var img=lb.querySelector('img'); var cap=lb.querySelector('figcaption'); var linkBox=lb.querySelector('.universal-lightbox-links'); if(!linkBox){linkBox=document.createElement('div');linkBox.className='universal-lightbox-links';cap.insertAdjacentElement('afterend',linkBox);}
  var lang=(document.documentElement.lang||'en').toLowerCase();
  var copy=lang.indexOf('hu')===0 ? {
    title:'Felnőtteknek szóló művészi tartalom',
    body:'A kiválasztott kép intim vagy művészi testtanulmányt tartalmaz. A megnyitással megerősíti, hogy betöltötte a 18. életévét.',
    accept:'Elmúltam 18 éves — megnyitás', decline:'Még nem / bezárás'
  } : lang.indexOf('de')===0 ? {
    title:'Künstlerischer Inhalt für Erwachsene',
    body:'Das ausgewählte Bild enthält eine intime oder künstlerische Körperstudie. Mit dem Öffnen bestätigen Sie, dass Sie mindestens 18 Jahre alt sind.',
    accept:'Ich bin 18 oder älter — öffnen', decline:'Noch nicht / schließen'
  } : {
    title:'Adult artistic content',
    body:'The selected image contains an intimate or artistic body study. By opening it, you confirm that you are 18 years of age or older.',
    accept:'I am 18 or older — open', decline:'Not yet / close'
  };
  var ageVerified=false;
  try{ageVerified=sessionStorage.getItem('banhalmi_age_18_verified')==='yes';}catch(e){}
  // Only explicitly scoped galleries keep their own sequence; existing galleries retain their shared behavior.
  function collect(){items=[];(activeGallery?[activeGallery]:galleries).forEach(function(g){items=items.concat(Array.prototype.slice.call(g.querySelectorAll('[data-lightbox-src]')));});}
  function isRestricted(el){return !!el && el.getAttribute('data-age-restricted')==='true';}
  function buildAgeDialog(){
    var d=document.createElement('div'); d.className='age-verification-dialog'; d.setAttribute('role','dialog'); d.setAttribute('aria-modal','true'); d.setAttribute('aria-hidden','true'); d.setAttribute('aria-labelledby','age-verification-title');
    d.innerHTML='<div class="age-verification-panel"><div class="age-verification-kicker" aria-hidden="true">18+</div><h2 id="age-verification-title"></h2><p></p><div class="age-verification-actions"><button type="button" class="btn btn-primary" data-age-accept></button><button type="button" class="btn btn-ghost" data-age-decline></button></div></div>';
    d.querySelector('h2').textContent=copy.title; d.querySelector('p').textContent=copy.body; d.querySelector('[data-age-accept]').textContent=copy.accept; d.querySelector('[data-age-decline]').textContent=copy.decline;
    d.querySelector('[data-age-accept]').addEventListener('click',function(){ageVerified=true;try{sessionStorage.setItem('banhalmi_age_18_verified','yes');}catch(e){}closeAgeDialog(false);var idx=pendingIndex;pendingIndex=null;if(idx!==null)openAt(idx);});
    d.querySelector('[data-age-decline]').addEventListener('click',function(){pendingIndex=null;closeAgeDialog(true);});
    d.addEventListener('click',function(e){if(e.target===d){pendingIndex=null;closeAgeDialog(true);}});
    document.body.appendChild(d); return d;
  }
  var ageDialog=null;
  function ensureAgeDialog(){
    if(!ageDialog){ageDialog=buildAgeDialog();ageDialog.inert=true;}
    return ageDialog;
  }
  function showAgeDialog(index,trigger){pendingIndex=index;lastTrigger=trigger||null;var dialog=ensureAgeDialog();dialog.inert=false;dialog.classList.add('open');dialog.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';dialog.querySelector('[data-age-accept]').focus();}
  function closeAgeDialog(restore){if(!ageDialog)return;ageDialog.classList.remove('open');ageDialog.setAttribute('aria-hidden','true');ageDialog.inert=true;document.body.style.overflow='';if(restore&&lastTrigger)lastTrigger.focus();}
  function requestOpen(index,trigger){collect();if(!items.length)return;index=(index+items.length)%items.length;if(isRestricted(items[index])&&!ageVerified){showAgeDialog(index,trigger||items[index]);return;}openAt(index);}
  function openAt(index){collect();if(!items.length)return;lb.inert=false;current=(index+items.length)%items.length;var el=items[current];img.src=el.getAttribute('data-lightbox-src');img.alt=el.getAttribute('data-lightbox-cap')||'';cap.textContent=el.getAttribute('data-lightbox-cap')||'';linkBox.innerHTML='';for(var n=1;n<=12;n++){var href=el.getAttribute('data-lightbox-link-'+n);var label=el.getAttribute('data-lightbox-link-'+n+'-label');if(href&&label){var a=document.createElement('a');a.href=href;if(/^https?:\/\//i.test(href)){a.target='_blank';a.rel='noopener noreferrer';}a.textContent=label+' ↗';linkBox.appendChild(a);}}linkBox.hidden=!linkBox.children.length;lb.classList.add('open');lb.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';lb.querySelector('.universal-lightbox-close').focus();}
  function close(){lb.classList.remove('open');lb.setAttribute('aria-hidden','true');lb.inert=true;document.body.style.overflow='';img.src='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';img.alt='';if(lastTrigger){lastTrigger.setAttribute('aria-expanded','false');lastTrigger.focus();}}
  galleries.forEach(function(g){g.addEventListener('click',function(e){var b=e.target.closest('[data-lightbox-src]');if(!b)return;activeGallery=g.hasAttribute('data-universal-gallery-scope')?g:null;collect();lastTrigger=b;requestOpen(items.indexOf(b),b);});});
  lb.querySelector('.universal-lightbox-close').addEventListener('click',close);
  lb.querySelector('.universal-lightbox-next').addEventListener('click',function(){requestOpen(current+1);});
  lb.querySelector('.universal-lightbox-prev').addEventListener('click',function(){requestOpen(current-1);});
  lb.addEventListener('click',function(e){if(e.target===lb)close();});
  document.addEventListener('keydown',function(e){
    if(ageDialog&&ageDialog.classList.contains('open')){if(e.key==='Escape'){pendingIndex=null;closeAgeDialog(true);}return;}
    if(!lb.classList.contains('open'))return;
    if(e.key==='Escape')close(); if(e.key==='ArrowRight')requestOpen(current+1); if(e.key==='ArrowLeft')requestOpen(current-1);
  });
})();


/* Privacy-enhanced YouTube poster activation */
(() => {
  const activate = (poster) => {
    if (!poster || poster.dataset.youtubeLoaded === 'true') return;
    const id = poster.dataset.youtubeId;
    if (!id) return;
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
    iframe.title = poster.dataset.youtubeTitle || 'YouTube video';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    poster.dataset.youtubeLoaded = 'true';
    poster.replaceChildren(iframe);
  };
  document.addEventListener('click', (event) => {
    const button = event.target.closest('.youtube-poster-button');
    if (button) activate(button.closest('.youtube-poster'));
  });
})();


/* BANHALMI accessible information modal for quote options — 2026-07-16. */
(function(){
  'use strict';
  var buttons=Array.prototype.slice.call(document.querySelectorAll('.info-tip[data-tooltip]'));
  if(!buttons.length)return;
  var language=(document.documentElement.lang||'en').toLowerCase();
  var labels=language.indexOf('hu')===0?{title:'Információ',close:'Bezárás'}:language.indexOf('de')===0?{title:'Information',close:'Schließen'}:{title:'Information',close:'Close'};
  var modal=document.createElement('div');
  modal.className='info-modal';
  modal.hidden=true;
  modal.setAttribute('role','dialog');
  modal.setAttribute('aria-modal','true');
  modal.setAttribute('aria-labelledby','quote-info-modal-title');
  modal.innerHTML='<div class="info-modal-panel" role="document"><div class="info-modal-header"><span class="info-modal-symbol" aria-hidden="true">i</span><h2 id="quote-info-modal-title"></h2><button class="info-modal-close" type="button" aria-label=""></button></div><div class="info-modal-content" data-info-modal-content></div></div>';
  var titleNode=modal.querySelector('h2');
  titleNode.textContent=labels.title;
  var closeButton=modal.querySelector('.info-modal-close');
  closeButton.textContent='×';
  closeButton.setAttribute('aria-label',labels.close);
  document.body.appendChild(modal);
  var content=modal.querySelector('[data-info-modal-content]');
  var lastTrigger=null;
  function open(trigger){
    var text=(trigger.getAttribute('data-tooltip')||trigger.getAttribute('aria-label')||'').trim();
    if(!text)return;
    if(lastTrigger&&lastTrigger!==trigger)lastTrigger.setAttribute('aria-expanded','false');
    lastTrigger=trigger;
    trigger.setAttribute('aria-expanded','true');
    var label=trigger.closest('label');
    if(label){var strong=label.querySelector('strong');var labelClone=(strong||label).cloneNode(true);labelClone.querySelectorAll('.info-tip,[data-tooltip]').forEach(function(node){node.remove();});var optionTitle=(labelClone.textContent||'').replace(/\s+/g,' ').trim();titleNode.textContent=optionTitle||labels.title;}else{titleNode.textContent=labels.title;}
    content.textContent=text;
    modal.hidden=false;
    requestAnimationFrame(function(){modal.classList.add('is-open');});
    document.body.classList.add('info-modal-open');
    closeButton.focus();
  }
  function close(){
    modal.classList.remove('is-open');
    document.body.classList.remove('info-modal-open');
    if(lastTrigger)lastTrigger.setAttribute('aria-expanded','false');
    window.setTimeout(function(){
      modal.hidden=true;
      content.textContent='';
      titleNode.textContent=labels.title;
      if(lastTrigger)lastTrigger.focus();
    },180);
  }
  document.addEventListener('click',function(event){
    var trigger=event.target.closest('.info-tip[data-tooltip]');
    if(trigger){
      event.preventDefault();
      event.stopPropagation();
      open(trigger);
      return;
    }
    if(event.target===modal)close();
  });
  closeButton.addEventListener('click',close);
  document.addEventListener('keydown',function(event){
    if(modal.hidden)return;
    if(event.key==='Escape'){event.preventDefault();close();}
    if(event.key==='Tab'){
      event.preventDefault();
      closeButton.focus();
    }
  });
  buttons.forEach(function(button){
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-expanded','false');
  });
})();

/* Homepage hero is a static image; no pointer-activated video. */

/* BANHALMI-CONTACT-DOCK-V1:START */
(function () {
  "use strict";
  var root = document.documentElement;
  var lang = String(root.lang || "en").toLowerCase();
  var locale = lang.indexOf("hu") === 0 ? "hu" : (lang.indexOf("de") === 0 ? "de" : "en");
  var quotePath = locale === "hu" ? "/hu/ajanlatkeres/" : (locale === "de" ? "/de-at/anfrage/" : "/requestaquote/");
  var contactFormHref = {en:"/contact/#contact-form",hu:"/hu/kapcsolat/#kapcsolatfelveteli-urlap",de:"/de-at/kontakt/#kontaktformular"}[locale];
  var bookingHref = "https://meet.bookipi.com/zk5ly35r";
  var newsHref = "https://www.linkedin.com/company/banhalmi";
  var copy = {
    en: {
      contact:"Contact", close:"Close contact panel", email:"Email", whatsapp:"WhatsApp", revealEmail:"Show email", revealPhone:"Show phone number", openWhatsApp:"Open WhatsApp",
      phone:"Call", studios:"Studios", budapest:"Budapest studio", vienna:"Vienna studio", directions:"Directions",
      booking:"Online consultation", bookingHint:"Book an appointment", quote:"Request a quote", quoteHint:"Indicative estimate",
      moreContact:"Contact form", formHint:"Send us a message", news:"News",
      wa:"Hello Norbert, I am contacting you from the BANHALMI website regarding a photography project."
    },
    de: {
      contact:"Kontakt", close:"Kontaktfenster schließen", email:"E-Mail", whatsapp:"WhatsApp", revealEmail:"E-Mail anzeigen", revealPhone:"Telefonnummer anzeigen", openWhatsApp:"WhatsApp öffnen",
      phone:"Anrufen", studios:"Studios", budapest:"Studio Budapest", vienna:"Studio Wien", directions:"Route",
      booking:"Online-Gespräch", bookingHint:"Termin buchen", quote:"Angebot anfragen", quoteHint:"Unverbindliche Kalkulation",
      moreContact:"Kontaktformular", formHint:"Nachricht senden", news:"Aktuelles",
      wa:"Hallo Norbert, ich kontaktiere Sie über die BANHALMI Website wegen eines Fotoprojekts."
    },
    hu: {
      contact:"Kapcsolat", close:"Kapcsolati panel bezárása", email:"E-mail", whatsapp:"WhatsApp", revealEmail:"E-mail megjelenítése", revealPhone:"Telefonszám megjelenítése", openWhatsApp:"WhatsApp megnyitása",
      phone:"Hívás", studios:"Stúdiók", budapest:"Budapesti stúdió", vienna:"Bécsi stúdió", directions:"Útvonal",
      booking:"Online egyeztetés", bookingHint:"Időpontfoglalás", quote:"Árajánlat kérése", quoteHint:"Tájékoztató kalkuláció",
      moreContact:"Kapcsolatfelvételi űrlap", formHint:"Küldjön üzenetet", news:"Hírek",
      wa:"Kedves Norbert, a BANHALMI weboldalról keresem egy fotózással kapcsolatban."
    }
  }[locale];
  var viennaPhoneHref = locale === "hu" ? "+4367761655592" : "+4367764733262";
  var viennaPhoneDisplay = locale === "hu" ? "+43 677 616 55592" : "+43 677 647 332 62";
  var whatsappHref = "+4367761655592";
  var whatsappUrl = "https://wa.me/" + whatsappHref.slice(1) + "?text=" + encodeURIComponent(copy.wa);
  // One source for the Contact submenu and the corner panel, including pages
  // where the panel itself is suppressed (contact forms and sticky quotes).
  window.BANHALMI_CONTACT_ACTIONS = Object.freeze([
    Object.freeze([bookingHref,copy.booking,copy.bookingHint,"booking"]),
    Object.freeze([contactFormHref,copy.moreContact,copy.formHint,"form"]),
    Object.freeze([whatsappUrl,copy.whatsapp,copy.openWhatsApp,"whatsapp"]),
    Object.freeze(["tel:"+viennaPhoneHref,copy.phone,viennaPhoneDisplay,"phone"])
  ]);
  document.dispatchEvent(new Event("banhalmi-contact-actions-ready"));

  if (!document.querySelector("main") || document.querySelector(".banhalmi-contact-dock, #contact-phone")) return;
  /* Quote pages already own a sticky bottom summary in the same corner.
     Mounting Contact there covers price and VAT — skip the dock entirely. */
  if (document.querySelector("form[data-smart-quote], [data-quote-summary]")) return;

  var wrap = document.createElement("div");
  wrap.className = "banhalmi-contact-dock";
  wrap.innerHTML =
    '<div class="banhalmi-contact-panel" id="banhalmi-contact-panel" hidden role="dialog" aria-modal="false" aria-labelledby="banhalmi-contact-title">'+
      '<div class="banhalmi-contact-head"><strong id="banhalmi-contact-title">'+copy.contact+'</strong><button class="banhalmi-contact-close" type="button" aria-label="'+copy.close+'">×</button></div>'+
      '<div class="banhalmi-contact-primary">'+
        '<a class="banhalmi-contact-action" data-contact-role="booking" href="'+bookingHref+'" target="_blank" rel="noopener noreferrer"><strong>'+copy.booking+'</strong><span>'+copy.bookingHint+'</span></a>'+
        '<a class="banhalmi-contact-action" data-contact-role="quote" href="'+quotePath+'"><strong>'+copy.quote+'</strong><span>'+copy.quoteHint+'</span></a>'+
        '<a class="banhalmi-contact-action" data-contact-role="news" href="'+newsHref+'" target="_blank" rel="external noopener noreferrer"><strong>'+copy.news+'</strong><span>LinkedIn</span></a>'+
      '</div>'+
      '<div class="banhalmi-contact-sep"></div>'+
      '<div class="banhalmi-contact-secondary banhalmi-contact-list">'+
        '<a class="banhalmi-contact-action" data-contact-role="whatsapp" href="'+whatsappUrl+'" target="_blank" rel="noopener noreferrer"><strong>'+copy.whatsapp+'</strong><span>'+copy.openWhatsApp+'</span></a>'+
        '<button class="banhalmi-contact-action banhalmi-contact-reveal" type="button" data-contact-kind="email"><strong>'+copy.email+'</strong><span>'+copy.revealEmail+'</span></button>'+
        '<button class="banhalmi-contact-action banhalmi-contact-reveal" type="button" data-contact-kind="phone"><strong>'+copy.phone+'</strong><span>'+copy.revealPhone+'</span></button>'+
      '</div>'+
      '<div class="banhalmi-contact-sep banhalmi-contact-studios"></div><p class="banhalmi-contact-label banhalmi-contact-studios">'+copy.studios+'</p>'+
      '<div class="banhalmi-contact-list banhalmi-contact-studios">'+
        '<a class="banhalmi-contact-studio" href="https://maps.app.goo.gl/QsMeDA8Bgq5yKxAo8" target="_blank" rel="noopener noreferrer"><strong>'+copy.vienna+'</strong><span>Schwedenplatz 2 · 1010 Wien</span></a>'+
        '<a class="banhalmi-contact-studio" href="https://maps.app.goo.gl/nEvcjbCA1wmgQtXJA" target="_blank" rel="noopener noreferrer"><strong>'+copy.budapest+'</strong><span>Lágymányosi u. 15 · 1111 Budapest</span></a>'+
      '</div>'+
      '<p class="banhalmi-contact-fallback"><a href="'+contactFormHref+'">'+copy.moreContact+'</a></p>'+
    '</div>'+
    '<button class="banhalmi-contact-trigger" type="button" aria-expanded="false" aria-controls="banhalmi-contact-panel">'+copy.contact+'</button>';

  var panel = wrap.querySelector(".banhalmi-contact-panel");
  var trigger = wrap.querySelector(".banhalmi-contact-trigger");
  var close = wrap.querySelector(".banhalmi-contact-close");
  function revealDirectContact(button) {
    var kind = button.getAttribute("data-contact-kind");
    var value = kind === "email" ? ["hello","norbertbanhalmi.com"].join("@") : viennaPhoneDisplay;
    var href = kind === "email" ? "mailto:" + value : "tel:" + viennaPhoneHref;
    var link = document.createElement("a");
    link.className = "banhalmi-contact-action";
    link.href = href;
    link.innerHTML = button.innerHTML;
    link.querySelector("span").textContent = value;
    button.replaceWith(link);
    link.focus({preventScroll:true});
  }
  wrap.querySelectorAll(".banhalmi-contact-reveal").forEach(function (button) {
    button.addEventListener("click", function (event) {
      event.stopPropagation();
      revealDirectContact(button);
    });
  });
  function syncCompact() {
    if (panel.hidden) return;
    panel.classList.remove("is-compact");
    var overflows = panel.scrollHeight > Math.floor(window.innerHeight * 0.92)
      || panel.getBoundingClientRect().top < 8;
    if (overflows) panel.classList.add("is-compact");
  }
  function setOpen(open) {
    panel.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
    if (open) {
      syncCompact();
      close.focus({preventScroll:true});
    } else {
      panel.classList.remove("is-compact");
    }
  }
  trigger.addEventListener("click", function(){ setOpen(panel.hidden); });
  close.addEventListener("click", function(){ setOpen(false); trigger.focus({preventScroll:true}); });
  document.addEventListener("keydown", function(e){ if(e.key==="Escape" && !panel.hidden){setOpen(false);trigger.focus({preventScroll:true});} });
  document.addEventListener("click", function(e){ if(!panel.hidden && !wrap.contains(e.target)) setOpen(false); });
  window.addEventListener("resize", function(){ if(!panel.hidden) syncCompact(); }, {passive:true});

  var cookieBar = document.querySelector(".cookie");
  var dockOccluded = false;
  var collisionFrame = 0;
  var dockTargets = [
    ".universal-lightbox.open",
    ".universal-lightbox-close",
    ".universal-lightbox-prev",
    ".universal-lightbox-next",
    ".age-verification-dialog.open",
    ".info-modal.is-open",
    "[data-quote-summary]",
    ".quote-summary-card",
    "main a.btn",
    "main a.button",
    "main .cta-row a",
    "main .hero-cta a"
  ].join(",");
  function overlayOpen() {
    if (root.classList.contains("nav-open")) return true;
    if (document.body.classList.contains("info-modal-open")) return true;
    if (cookieBar && cookieBar.classList.contains("show")) return true;
    if (document.querySelector(".universal-lightbox.open, .age-verification-dialog.open, .info-modal.is-open")) return true;
    return false;
  }
  function rectsOverlap(a, b, pad) {
    return a.right > b.left - pad && a.left < b.right + pad &&
      a.bottom > b.top - pad && a.top < b.bottom + pad;
  }
  function syncDockVisibility() {
    var hidden = dockOccluded || overlayOpen();
    wrap.style.visibility = hidden ? "hidden" : "";
    wrap.style.pointerEvents = hidden ? "none" : "";
    if (hidden && !panel.hidden) setOpen(false);
  }
  function syncDockCollisions() {
    collisionFrame = 0;
    // The overlay already owns this corner. The existing observers rescan
    // the dock and neighboring actions as soon as the overlay closes.
    if (overlayOpen()) {
      syncDockVisibility();
      return;
    }
    if (!panel.hidden) {
      dockOccluded = false;
      syncDockVisibility();
      return;
    }
    var blocked = false;
    var dockRect = trigger.getBoundingClientRect();
    if (dockRect.width > 0 && dockRect.height > 0) {
      var targets = document.querySelectorAll(dockTargets);
      for (var i = 0; i < targets.length; i++) {
        var el = targets[i];
        var style = getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) continue;
        var rect = el.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) continue;
        if (rectsOverlap(dockRect, rect, 4)) {
          blocked = true;
          break;
        }
      }
    }
    if (dockOccluded !== blocked) {
      dockOccluded = blocked;
      syncDockVisibility();
    } else {
      syncDockVisibility();
    }
  }
  function scheduleDockCollisions() {
    if (!collisionFrame) collisionFrame = requestAnimationFrame(syncDockCollisions);
  }
  if (cookieBar) {
    new MutationObserver(scheduleDockCollisions).observe(cookieBar, {
      attributes: true,
      attributeFilter: ["class"]
    });
  }
  new MutationObserver(scheduleDockCollisions).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"]
  });
  new MutationObserver(scheduleDockCollisions).observe(document.body, {
    attributes: true,
    attributeFilter: ["class"],
    childList: true,
    subtree: true
  });
  window.addEventListener("scroll", scheduleDockCollisions, {passive:true});
  window.addEventListener("resize", scheduleDockCollisions, {passive:true});
  window.addEventListener("orientationchange", scheduleDockCollisions, {passive:true});
  document.addEventListener("click", scheduleDockCollisions, {passive:true});
  document.body.appendChild(wrap);
  scheduleDockCollisions();
})();
 /* BANHALMI-CONTACT-DOCK-V1:END */



/* BANHALMI-EXTERNAL-LINK-ARROW-V2-20261016
   Only off-site HTTP(S) text links receive a decorative SVG arrow. In-site
   language routes, anchors, actions and image links stay clean; screen
   readers retain the unmodified human-readable label. */
(function(){
  "use strict";
  var svgNS="http://www.w3.org/2000/svg";
  function canonicalHost(host){
    return String(host||"").toLowerCase().replace(/^www\./,"");
  }
  function external(a){
    var raw=a.getAttribute("href");
    if(!raw) return false;
    try{
      var url=new URL(raw,document.baseURI);
      return (url.protocol==="https:"||url.protocol==="http:")
        && canonicalHost(url.hostname)!==canonicalHost(window.location.hostname)
        && canonicalHost(url.hostname)!=="banhalmiphotography.com";
    }catch(error){return false;}
  }
  function actionOrMedia(a){
    if(a.matches('.brand,.footer-wko-profile,.btn,.btn-primary,.btn-secondary,.btn-ghost,.nav-cta,[role="button"],.banhalmi-contact-studio')) return true;
    if(a.matches('.banhalmi-contact-action')){
      // Booking and News open external pages; WhatsApp and other dock actions stay arrow-free.
      return !['booking','news'].includes(a.getAttribute('data-contact-role'));
    }
    return !!a.querySelector("img,picture,svg:not(.banhalmi-link-arrow),video");
  }
  function decorative(a){
    return a.querySelector(".banhalmi-link-arrow");
  }
  function arrowHost(a){
    // Flex-column cards (.archive-card, .partner-card) own .more / .partner-name
    // as the trailing label. Appending the arrow as a sibling of that label turns
    // it into its own flex row; keep it inside the label host instead.
    return a.querySelector(":scope > .more, :scope > .partner-name") || a;
  }
  function lastTextNode(root){
    var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    var node,last=null;
    while((node=walker.nextNode())){
      if(node.parentElement?.closest(".banhalmi-link-arrow")) continue;
      if(node.nodeValue&&node.nodeValue.trim())last=node;
    }
    return last;
  }
  function removeLiteralArrow(a,isExternalText){
    var last=lastTextNode(a);
    if(!last) return;
    // Existing internal chevrons retain their legacy cleanup; a plain right
    // arrow can be meaningful internally, so replace it only on external text.
    var trailing=isExternalText?/\s*[\u2197\u203A\u2192]\s*$/:/\s*[\u2197\u203A]\s*$/;
    last.nodeValue=last.nodeValue.replace(trailing,"");
  }
  function glueArrow(host,arrow){
    var last=lastTextNode(host);
    if(last){
      last.nodeValue=last.nodeValue.replace(/\s+$/,"")+"\u00A0";
      if(last.parentNode===host) host.appendChild(arrow);
      else last.parentNode.insertBefore(arrow,last.nextSibling);
      return;
    }
    host.appendChild(arrow);
  }
  function normalize(a){
    var qualifies=external(a)&&!actionOrMedia(a);
    var marker=decorative(a);
    if(!qualifies){
      if(marker)marker.remove();
      a.removeAttribute("data-banhalmi-link-arrow");
      removeLiteralArrow(a);
      return;
    }
    var label=(a.textContent||"").replace(/\u2197/g,"").trim();
    if(!label){
      if(marker)marker.remove();
      a.removeAttribute("data-banhalmi-link-arrow");
      return;
    }
    if(marker){
      marker.setAttribute("aria-hidden","true");
      a.setAttribute("data-banhalmi-link-arrow","");
      return;
    }
    removeLiteralArrow(a,true);
    var arrow=document.createElementNS(svgNS,"svg");
    arrow.setAttribute("class","banhalmi-link-arrow");
    arrow.setAttribute("aria-hidden","true");
    arrow.setAttribute("focusable","false");
    arrow.setAttribute("viewBox","0 0 16 16");
    arrow.setAttribute("fill","none");
    var path=document.createElementNS(svgNS,"path");
    path.setAttribute("d","M3 13 13 3M5.5 3H13v7.5");
    path.setAttribute("stroke","currentColor");
    path.setAttribute("stroke-width","1.6");
    path.setAttribute("stroke-linecap","round");
    path.setAttribute("stroke-linejoin","round");
    arrow.appendChild(path);
    glueArrow(arrowHost(a),arrow);
    a.setAttribute("data-banhalmi-link-arrow","");
  }
  function decorate(root){
    if(!root||root.nodeType!==1&&root.nodeType!==9)return;
    if(root.matches&&root.matches("a"))normalize(root);
    root.querySelectorAll("a").forEach(normalize);
  }
  decorate(document);
  new MutationObserver(function(records){
    records.forEach(function(record){
      if(record.type==="attributes"&&record.target.matches("a"))normalize(record.target);
      record.addedNodes.forEach(function(node){if(node.nodeType===1)decorate(node);});
    });
  }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["href"]});
})();

/* Enhance only the painted decorative layer. Native view timelines do all
 * scrolling work; unsupported or reduced-motion browsers keep the CSS art. */
(function setupEditorialInkMotion(){
  // The calculator uses its own CSS-driven ink, not the generic SVG layer.
  if(document.querySelector('.quote-hero[data-bn-hero-edition]') &&
     document.querySelector('#quote-calculator form[data-smart-quote]'))return;
  if(!window.CSS||!CSS.supports('animation-timeline','view()')||
     !CSS.supports('view-timeline-name','--bn-ink-view')||!window.matchMedia)return;
  var motion=window.matchMedia('screen and (prefers-reduced-motion: no-preference)');
  var forced=window.matchMedia('(forced-colors: active)');
  var mounted=[];
  var targets='main, main section, main .archive-card, main .trust-card, main .quote-price-card, main .fp-choice, main .cards > .card, main .plan-paths > div, main .ro-card.ro-notes, main .contact-urgent-block, .site-footer';
  function backgroundLayers(value){
    var result=[],depth=0,start=0;
    for(var i=0;i<value.length;i++){
      var ch=value[i];
      if(ch==='(')depth++;
      if(ch===')')depth--;
      if(ch===','&&!depth){result.push(value.slice(start,i).trim());start=i+1;}
    }
    result.push(value.slice(start).trim());
    return result;
  }
  function isDecorative(layer){
    var match=/^url\(["']?([^"')]+)["']?\)$/.exec(layer);
    if(!match)return false;
    var url=new URL(match[1],location.href);
    return url.origin===location.origin&&url.pathname.indexOf('/assets/img/brand/diagonal/')===0;
  }
  function description(host){
    if(host.style.getPropertyPriority('background-image'))return;
    var style=getComputedStyle(host);
    var service=host.matches('.hero[data-service-first-fold][data-bn-hero-edition], main:has(> [data-service-first-fold]) section[data-surface="dark"]:not(.service-decision__body > section)');
    if(service){
      var before=getComputedStyle(host,'::before');
      if(!isDecorative(before.backgroundImage))return;
      return {host:host,image:before.backgroundImage,base:null,staticHost:style.position==='static'};
    }
    var layers=backgroundLayers(style.backgroundImage);
    var chosen=layers.map(isDecorative);
    if(!chosen.some(Boolean))return;
    var sizes=style.backgroundSize.split(',').map(function(size){return size.trim();});
    var actual=sizes.filter(function(size,i){return chosen[i];});
    var rail=actual.length&&actual.every(function(size){return size===actual[0]&&/^\d+(?:\.\d+)?px 100%$/.test(size);});
    return {host:host,image:layers.map(function(layer,i){return chosen[i]?layer:'none';}).join(', '),
      base:layers.map(function(layer,i){return chosen[i]?'none':layer;}).join(', '),staticHost:style.position==='static',
      rail:rail?(parseFloat(actual[0])===8?'card':'page'):null};
  }
  function update(){
    if(!motion.matches||forced.matches){
      mounted.forEach(function(row){
        row.clip.remove();row.host.removeAttribute('data-bn-diagonal-motion');
        row.host.classList.remove('bn-diagonal-motion-positioned');
        row.host.style.backgroundImage=row.previous;
      });
      mounted=[];
      return;
    }
    if(mounted.length)return;
    Array.from(document.querySelectorAll(targets)).map(description).filter(Boolean).forEach(function(row){
      var host=row.host, clip=document.createElement('span'), ink=document.createElement('span');
      clip.className='bn-diagonal-motion-clip';
      clip.setAttribute('aria-hidden','true');
      if(row.rail)clip.setAttribute('data-bn-ink-rail',row.rail);
      ink.className='bn-diagonal-motion-ink';
      ink.style.backgroundImage=row.image;
      clip.appendChild(ink);
      var previous=host.style.backgroundImage;
      if(row.staticHost)host.classList.add('bn-diagonal-motion-positioned');
      host.setAttribute('data-bn-diagonal-motion',row.base===null?'service':'image');
      if(row.base!==null)host.style.backgroundImage=row.base;
      host.insertBefore(clip,host.children[1]||null);
      mounted.push({host:host,clip:clip,previous:previous});
    });
  }
  if(motion.addEventListener){
    motion.addEventListener('change',update);
    forced.addEventListener('change',update);
  }
  if(motion.matches&&!forced.matches)requestAnimationFrame(update);
})();
