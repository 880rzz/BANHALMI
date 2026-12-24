import fs from 'node:fs';

const failures=[];
const boot=fs.readFileSync('assets/js/fluid-rhythm-boot.js','utf8');
const mainRuntime=fs.readFileSync('assets/js/main.js','utf8');
const fluid=fs.readFileSync('assets/css/site.css','utf8').split('/* BANHALMI-CANONICAL-FLUID-COMPONENTS-20261016 */')[1]||'';
const site=fs.readFileSync('assets/css/site.css','utf8').split('/* BANHALMI-CANONICAL-FLUID-COMPONENTS-20261016 */')[0];
const newNavCSS=fs.readFileSync('assets/css/site.css','utf8');
const menuHarmony=newNavCSS.split('/* NAVIGATION-RESPONSIVE-V34: the one responsive overlay authority. */')[1]?.split('/* NAVIGATION-RESPONSIVE-V34:END */')[0]||'';
const optimizer=fs.readFileSync('tools/optimize-production-artifact.mjs','utf8');
const hardener=fs.readFileSync('tools/harden-production-artifact.mjs','utf8');
const authority=JSON.parse(fs.readFileSync('data/design-authority.json','utf8'));
const must=(ok,msg)=>{if(!ok)failures.push(msg)};

must(!boot.includes('/assets/css/fluid-4k-rhythm.css')&&!boot.includes('data-fluid-4k-rhythm'),'retired runtime CSS loader must not return');
must(optimizer.includes('singleCanonicalStylesheet')&&!optimizer.includes('fluidRhythmStyle'),'production optimizer must enforce one parser-discovered site.css without secondary injection');
must(optimizer.includes('singleCanonicalStylesheet'),'production artifact must guard canonical CSS in head');
must(!mainRuntime.includes('footerDesktopQuery'),'desktop footer disclosure must not be viewport-owned');
must(mainRuntime.includes('addEventListener("toggle"')&&!mainRuntime.includes('list.style.removeProperty("display")'),'footer disclosure must remain native/user-owned and CSS-controlled at all widths');
must(!boot.includes('style.textContent'),'runtime must not inject layout CSS');
must(!boot.includes('--desktop-hero-min'),'runtime must not own hero geometry');
must(!boot.includes('object-position:center 30%'),'runtime must not own image crop geometry');
must(authority.visualGeometry?.runtimeGeometryOverridesAllowed===false,'canonical authority must prohibit runtime geometry overrides');
must(fluid.includes('LIVE-PIXEL-GEOMETRY-V22'),'canonical live-pixel stylesheet marker missing');
must(fluid.includes('RESPONSIVE-VISUAL-SYSTEM-V26'),'responsive visual system marker missing');
must(fluid.includes('--bn-content-max:var(--apple-page-max)'),'editorial hero must use the same page-width authority as pricing and footer');
must(fluid.includes('--desktop-hero-min:clamp(740px,42vw,880px)'),'canonical homepage hero base geometry missing');
must(fluid.includes('--desktop-copy:clamp(560px,38vw,680px)'),'canonical homepage copy-panel geometry missing');
must(fluid.includes('HOMEPAGE-HERO-HEIGHT-V28-20260917'),'homepage 15% media-height contract marker missing');
const heroV28=fluid.split('HOMEPAGE-HERO-HEIGHT-V28-20260917')[1]||'';
must(heroV28.includes('--homepage-hero-media-height:39.5604vw'),'tablet homepage hero must be exactly 15% shorter than the 2400x1117 source ratio');
must(heroV28.includes('--homepage-hero-media-height:clamp(629px,35.7vw,748px)'),'desktop homepage hero must be exactly 15% shorter than the established 740/42vw/880 geometry');
must(heroV28.includes('--homepage-hero-media-height:561px'),'short-height desktop homepage hero must be exactly 15% shorter than 660px');
must(heroV28.includes('>.hero-copy-only'),'homepage hero copy panel contract missing');
const heroAuthority=authority.visualGeometry?.homepageHeroMedia||{};
must(heroAuthority.reductionFraction===0.15,'design authority must record the 15% homepage hero media reduction');
must(heroAuthority.tabletMinPx===769&&heroAuthority.tabletMaxPx===1179,'design authority tablet hero range mismatch');
must(heroAuthority.desktopMinPx===1180,'design authority desktop hero breakpoint mismatch');
must(heroAuthority.tabletHeightVw===39.5604,'design authority tablet hero height mismatch');
must(heroAuthority.mobileRightFocalMaxPx===768 && heroAuthority.mobileRightFocalHeight==='clamp(260px,82vw,620px)' && heroAuthority.mobileRightFocalObjectPosition==='right center' && heroAuthority.mobileRightFocalScale===1.075 && fluid.includes('transform:scale(1.075);transform-origin:right center;') && fluid.includes('HOMEPAGE-RIGHT-PORTRAIT-20261224') && fluid.includes('--bn-mobile-signature-height:clamp(260px,82vw,620px)') && fluid.includes('object-position:right center'),'approved mobile right-focal signature portrait contract missing');
must(heroAuthority.desktopHeight==='clamp(600px,42.8vw,720px)','design authority desktop hero height mismatch');
must(fluid.includes('FINAL-LAYOUT-RUNTIME-CLOSURE-20260921'),'final hero/footer runtime closure marker missing');
must(fluid.includes('HOMEPAGE-MOBILE-HERO-EDGE-V43-20260925'),'mobile curved homepage hero edge contract missing');
must(fluid.includes('height:clamp(600px,42.8vw,720px)'),'final desktop hero crop geometry missing');
must(heroAuthority.shortDesktopHeightPx===561,'design authority short-height desktop hero mismatch');
must(heroAuthority.desktopLayout==='stacked'&&heroAuthority.copyPanelMatchesMediaHeight===false,'design authority must keep the desktop homepage hero stacked with independent copy height');
for(const rel of ['index.html','hu/index.html','de-at/index.html']){
  const html=fs.readFileSync(rel,'utf8');
  must(html.includes('data-homepage-redesign="stage76"'),`${rel}: homepage geometry scope missing`);
  must(!html.includes('class="hero-video"'),`${rel}: retired homepage hero video reintroduced`);
  must(html.includes('hero-signature-2400.avif'),`${rel}: shared homepage hero still missing`);
}
must(!hardener.includes('--homepage-hero-media-height'),'production hardener must not overwrite canonical homepage media geometry');
must(hardener.includes("let canonicalCss = fs.readFileSync(siteCssPath, 'utf8')"),'production hardener must preserve the committed canonical stylesheet before scoped hardening');
const headingRule=fluid.split("/* A short overline belongs to the heading's own content rail.")[1]?.split('/* Unwrapped project panels')[0]||'';
must(fluid.includes('--bn-editorial-heading-size:1rem')&&headingRule.includes('display:block;')&&
     headingRule.includes('position:static;')&&headingRule.includes('inset:auto;')&&headingRule.includes('block-size:1px;')&&
     headingRule.includes('background-color:var(--bn-editorial-rule);')&&!headingRule.includes('inset-inline-start:'),
     'editorial headings must use the shared heading scale and content-edge overline');
must(fluid.includes('display:block;')&&fluid.includes('columns:3;')&&fluid.includes('column-count:3;')&&fluid.includes('column-gap:20px;'),'desktop mixed-aspect gallery three-column masonry contract missing');
must(fluid.includes('margin:0 0 20px;')&&fluid.includes('break-inside:avoid;'),'gallery vertical 20px masonry rhythm contract missing');
must(fluid.includes('width:calc(100vw - (2 * clamp(24px,2.5vw,48px)));')&&fluid.includes('margin-left:calc(50% - 50vw + clamp(24px,2.5vw,48px));')&&fluid.includes('max-width:none;'),'desktop gallery near-full-width full-bleed contract missing');
must(authority.visualGeometry?.gallery?.desktopWidth==='near-full-viewport','gallery desktop width authority missing');
must(!/collage-gallery\s*\{[^}]*column-(?:count|gap)/s.test(site),'legacy collage gallery geometry remains in site.css');
must(!/jony-gallery-grid\s*\{[^}]*column-(?:count|gap)/s.test(site),'legacy Jony gallery geometry remains in site.css');
must(!/pf-grid\s*\{[^}]*columns?:|pf-grid\s*\{[^}]*column-gap/s.test(site),'legacy portfolio gallery geometry remains in site.css');
must(!/portrait-reference-gallery\s*\{[^}]*grid-template-columns/s.test(site),'legacy portrait reference geometry remains in site.css');
must(!/service-lower-gallery-grid\s*\{[^}]*grid-template-columns/s.test(site),'legacy service gallery geometry remains in site.css');
must(!/collage-gallery\{column-count:[456]/.test(fluid),'legacy 4/5/6-column gallery density override returned');

const menuAuthority=authority.navigation?.megaMenu||{};
must(menuAuthority.contractVersion==='v34','mega menu authority must be v34');
must(menuAuthority.desktopColumns===4&&menuAuthority.desktopDefaultState==='all-collapsed'&&menuAuthority.mobileColumns===1&&menuAuthority.mobileExclusiveExpandedGroups===true,'navigation must start with four collapsed wide columns and preserve one exclusive narrow column');
must(menuAuthority.collapsedDirectActions.length===0&&menuAuthority.contactGroupChildCount===4&&menuAuthority.pricingGroupChildCount===2,'Contact must show four appointments/form/WhatsApp/phone actions, Prices two sublinks');
must(menuAuthority.desktopOverlayBelowHeader===true&&menuAuthority.mobileStartsBelowHeader===true,'mega menu must begin below the real header at every viewport');
must(menuAuthority.duplicateBrandIntroHidden===true&&menuAuthority.duplicateTailHidden===true,'duplicated BANHALMI intro/tail must remain hidden');
must(menuAuthority.desktopDescriptionsHidden===false&&menuAuthority.mobileDescriptionsHidden===false,'desktop mega-menu descriptions must remain visible while mobile stays compact');
must(menuAuthority.visualTile===false&&menuAuthority.sloganTile===false,'mega menu must remain free of hero image and slogan tiles');
must(menuAuthority.decorativeSectionArrows===false,'non-functional section arrows must remain disabled');
must(menuAuthority.mobileTextOnly===true,'mobile mega menu must remain text-first');
must(!boot.includes('mega-menu-harmony-v31.css'),'separate menu harmony stylesheet loader returned');
must(menuHarmony.includes('grid-template-columns:minmax(0,1fr)') && /\.bn-mega-stack\s*\{\s*grid-template-columns:(?:repeat\(4,minmax\(0,1fr\)\)|minmax\(0,[\d.]+fr\)(?:\s+minmax\(0,[\d.]+fr\)){3})\s*;/.test(menuHarmony),'one narrow and four wide navigation columns must share the same stylesheet');
must(menuHarmony.includes('inset:var(--header-h,72px) 0 0 0'),'navigation must begin below the header on every viewport');
must(menuHarmony.includes('.bn-mega-group:not([open]) .bn-mega-submenu{display:none}') && menuHarmony.includes('overflow-y:auto'),'collapsed groups are hidden and expanded content remains scrollable');
must(menuAuthority.decorativeSealOnlyWhenCollapsed===true&&menuHarmony.includes(':has(.bn-mega-group[open]) .bn-mega-seal{display:none;}'),'decorative seal must leave space whenever a group opens');
must(!/hero-signature-|bn-mega-intro|bn-mega-tail|PHOTOGRAPHY FOR CLEAR COMMUNICATION/.test(menuHarmony),'navigation must not contain duplicate hero or branding');
must(!fs.existsSync('assets/css/layout-contract-v18.css'),'layout recovery must not introduce a third stylesheet authority');
must(!fs.existsSync('assets/js/layout-contract-v18.js'),'layout recovery must not introduce a second geometry runtime');

if(failures.length){
  console.error(`BANHALMI layout contract v22 failed (${failures.length}):`);
  failures.forEach(f=>console.error(`- ${f}`));
  process.exit(1);
}
console.log('BANHALMI layout contract v22 passed: text-first EN/HU/DE mega menu uses no hero/slogan tile or decorative arrows, remains below the real header on desktop/mobile, and preserves homepage/footer geometry authority.');
