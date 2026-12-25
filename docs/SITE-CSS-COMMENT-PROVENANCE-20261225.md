# CSS comment provenance

Source: merged main ed788252da033f56bf0e0650ea1eff99dc688481, assets/css/site.css.

The canonical stylesheet retains contract and license markers in place. The original comments below are retained for developer context, but docs are excluded from the public Pages tar. All CSS declaration and selector bytes are retained; only trailing line-edge whitespace left by removed comments is cleaned. The browser CSSOM is verified unchanged.

### Source line 4

```css
/* snow white */
```

### Source line 5

```css
/* soft white band */
```

### Source line 6

```css
/* approved deep petrol; legacy variable name retained for compatible components */
```

### Source line 8

```css
/* WCAG AA on #fff and #f5f5f7; reserved for sparse display emphasis */
```

### Source line 10

```css
/* graphite editorial body text */
```

### Source line 11

```css
/* secondary text */
```

### Source line 12

```css
/* hairline */
```

### Source line 14

```css
/* WCAG AA text gold on white */
```

### Source line 55

```css
/* apple.com body tracking */
```

### Source line 68

```css
/* Typography audit fix — paragraphs/headings rendered directly inside <section>,
   outside .wrap, lost the page's horizontal rhythm (full-bleed, misaligned). */
```

### Source line 118

```css
/* apple pill */
```

### Source line 462

```css
/* WCAG AA text gold on white */
```

### Source line 1714

```css
/* ==========================================================================
   JONY IVE / APPLE-INSPIRED DESIGN AUDIT — 2026-07-08
   A quieter, more disciplined typographic scale, optical spacing, responsive
   hierarchy and performance-conscious rendering. Uses the platform system font;
   no Apple font files are embedded or distributed.
   ========================================================================== */
```

### Source line 1967

```css
/* Rendering and interaction performance. */
```

### Source line 2297

```css
/* Final quote actions: send request and download PDF side by side */
```

### Source line 2587

```css
/* Film placeholders are rendered locally. The player loads only after activation. */
```

### Source line 2760

```css
/* Keep the internal lettering and outlines of multi-tone archive marks legible. */
```

### Source line 2764

```css
/* Two opaque archival source assets need a white-mark alpha projection; the
   actual source artwork stays unchanged. */
```

### Source line 2924

```css
/* Short pages must end on the footer, not expose the white document canvas. */
```

### Source line 2927

```css
/* Final visual contract shared conceptually with BANHALMI ART: one spacing
   scale, deterministic image treatment, restrained panels and stable gallery
   gutters. */
```

### Source line 2946

```css
/* Footer viewport contract. */
```

### Source line 3073

```css
/* STAGE68-EDITORIAL-MICROCOPY:START
   Keep supporting information attached to the action it qualifies. The small
   type is intentionally quiet, but remains above the 14 px reading floor. */
```

### Source line 3505

```css
/* Give both pairs of stacked sections the same second-row rail when
   there is room. At short heights keep each column independent so the
   tallest section never makes the opposite side unnecessarily taller. */
```

### Source line 3557

```css
/* Pricing/package vocabulary authority. The site now presents the quote builder
   consistently as a pricing-and-packages destination in HU / EN / DE. */
```

### Source line 3567

```css
/* Footer gradient authority retained; menu geometry is owned only by the canonical mega-menu block above. */
```

### Source line 3579

```css
/* The LCP hero must never wait for the deferred IntersectionObserver reveal.
   Its image is already preloaded/high-priority; painting it immediately removes
   the JS dependency from above-the-fold visual completeness. */
```

### Source line 3600

```css
/* Stage 14 — accessibility and usability hardening */
```

### Source line 3600

```css
/* Interactive targets must remain usable at every viewport. Lighthouse also evaluates desktop/coarse-emulation combinations,so the footer and language targets cannot be limited to the mobile media query. */
```

### Source line 3600

```css
/* Footer small text previously used #6E7689 on #202530 (about 3.37:1). Keep the same cool-grey hierarchy while clearing WCAG AA for normal text. */
```

### Source line 3600

```css
/* The LCP hero must never wait for the deferred IntersectionObserver reveal. Its image is already preloaded/high-priority;painting it immediately removes the JS dependency from above-the-fold visual completeness. */
```

### Source line 3600

```css
/* Skip layout/paint work for genuinely below-fold sections until they approach the viewport while reserving stable intrinsic space for scrolling/anchors. */
```

### Source line 3600

```css
/* Avoid layout animations in the mobile navigation;transform/opacity remain available elsewhere. */
```

### Source line 3600

```css
/* Text use of the brand gold must meet AA on the light navigation surface. */
```

### Source line 3600

```css
/* Mobile/touch visitors get the optimized still hero only. The video remains lazy for desktop hover,but cannot be painted or activated on touch devices,so its data-src sources are never promoted to network requests on mobile. */
```

### Source line 3654

```css
/* Final visual authority: Apple-like optical rhythm, explicit alignment semantics,
   WCAG-safe contrast, and one predictable desktop/tablet/mobile geometry. */
```

### Source line 3914

```css
/* The partner sections and their link rows share the card grid’s start edge. */
```

### Source line 4100

```css
/* CLS-ROOT-CAUSE-CLOSURE-20260920
   Cookie consent must not animate the fixed contact affordance during first paint.
   The previous bottom offset moved a visible WhatsApp control and produced a
   Lighthouse CLS=1 on portrait desktop. Keep it hidden at its base position
   until consent UI state is settled; reveal it only after the banner closes. */
```

### Source line 4116

```css
/* SERVICE-PRICING-CONTRACT-20261016: one editorial disclosure immediately below each service hero.
   Use the page's existing .wrap geometry; do not create a competing content gutter. */
```

### Source line 4195

```css
/* UNIFIED-GALLERY-GEOMETRY-V48-20261003
   Canonical mixed-aspect gallery authority: exact 20px visual spacing in both
   axes. Desktop uses three masonry columns so a tall image cannot create false
   vertical whitespace below shorter neighbours. */
```

### Source line 4262

```css
/* HOMEPAGE-HERO-V23-20260917
   The portrait and its motion layer form one uninterrupted, full-width hero.
   The signature remains readable on the photograph in the brand gold. */
```

### Source line 4320

```css
/* HOMEPAGE-HERO-SEAM-V25-20260917
   The visual begins directly under the header at every viewport. The still is
   the LCP fallback only; once motion is actually playing it cannot show
   through at the bottom of the video. */
```

### Source line 4562

```css
/* ROOT-HERO-PANEL-EQUALIZATION-20260920
   V28 is the final owner of the desktop homepage hero height, so both grid
   panels must consume that same value after V28 has resolved its breakpoint. */
```

### Source line 4591

```css
/* Canonicalized from former standalone menu authority. */
```

### Source line 4593

```css
/* Canonicalized from former standalone typography authority. */
```

### Source line 4676

```css
/* INTERACTIVE-SUMMARY-TARGET-CLOSURE-20260919
   The browser accessibility audit measures every visible summary, including the
   responsive navigation submenu. Keep all interactive summaries at the same
   touch-target floor so a hidden/expanded state cannot regress the gate. */
```

### Source line 4689

```css
/* ROOT-CAUSE-VISUAL-CONTRACT-CLOSURE-20260920
   The approved visual contract measures top-level colored hero panels as viewport
   surfaces. Keep the split hero media column narrow while extending only its
   background surface to the viewport edge; restore the minimum vertical rhythm
   of colored gallery sections at tablet/desktop widths. */
```

### Source line 4724

```css
/* Match the design authority: the desktop hero media is 15% shorter than
   the unchanged copy panel, while the copy remains the grid row anchor. */
```

### Source line 4862

```css
/* Root-cause authority: homepage desktop hero is stacked, not split.
   The former pixel-gate correction reintroduced the two-column grid and
   overrode the approved full-width structure. Keep media full-width, place
   copy below it, and keep the rest of the homepage in normal document flow. */
```

### Source line 4992

```css
/* MOBILE-ROOT-CAUSE-CLOSURE-20260921 / HOMEPAGE-RIGHT-PORTRAIT-20261224
   Original signature photograph, right-focused crop on narrow displays.
   Desktop keeps the complete original composition and 15% height contract. */
```

### Source line 5205

```css
/* DESKTOP-FOOTER-POLISH-V44-20260925
   Desktop keeps the compact editorial geometry while footer disclosures remain
   native, default-closed and user-owned. Keep the legal/trust/cookie controls
   on one stable row without allowing route content to widen the document. */
```

### Source line 5217

```css
/* Disclosure interaction and visibility are governed by the canonical
     user-owned [open] / :not([open]) contract below. */
```

### Source line 5871

```css
/* FOOTER-SAFARI-CLOSURE-V46-20260927
   Desktop second-row groups share one physical top edge and heading box.
   This is intentionally global: homepage, Portrait, Brand, Event and every
   EN/HU/DE route use the same footer geometry. */
```

### Source line 5947

```css
/* WEBKIT-SR-ONLY-FLOW-CLOSURE-V46-20260927
   Safari must not use multicolumn static positions of visually-hidden captions
   to extend document scroll height beyond the footer. */
```

### Source line 5965

```css
/* BANHALMI gallery rhythm contract — 2026-10-01
   One visual rule for gallery gutters across EN/HU/DE and all responsive widths. */
```

### Source line 6017

```css
/* Service pages end after the pricing disclosure; the footer must follow the
   content instead of stretching the main element to fill the viewport. */
```

### Source line 6031

```css
/* The gallery heading and source line start on the service reading rail.
   The photographic grid and its action retain their existing wide shell. */
```

### Source line 6041

```css
/* Tablet disclosure and price layout: one shared 900–1100px authority. */
```

### Source line 6163

```css
/* Clear quote entry: the four starting routes are visible before the optional calculator. */
```

### Source line 6243

```css
/* Text stays on the prose rail; the paired service and archive rows use the same wide field. */
```

### Source line 6272

```css
/* Accessible source-contract phrases remain available without adding another visual block. */
```

### Source line 6332

```css
/* One home-service rail: single mobile, two tablet, three wide desktop. */
```

### Source line 6362

```css
/* The three equal desktop cards share title, description, photo, and price rows,
   including when longer localized prices wrap. The mobile flex layout stays intact. */
```

### Source line 6597

```css
/* Slightly tighter crop, right edge anchored; remove the left shoulder sliver. */
```

### Source line 6609

```css
/* DESKTOP_SIGNATURE_RIGHT_PORTRAIT_20261224: same authentic source as mobile.
   The original photograph has a uniform #e8e8e8 center; crop out the left
   portrait at the genuine neutral source edge, keep the right photograph
   and visually center the mark/motto on the left. The source and mobile
   artwork, height, gold sweep and handoff remain unchanged. */
```

### Source line 6631

```css
/* Feather only the genuine neutral source edge, preventing a one-pixel seam. */
```

### Source line 6644

```css
/* CONTENT_EDGE_INSET_20261101:START
   Left-aligned copy shares one mobile inset. Earlier breakpoints had shrunk
   .wrap padding to 19–22px and apple-gutter to 20px, so text sat against the
   phone edge. A later html body main :is(.wrap,.customer-intent-faq > .container) {padding-left/right:20px} rule at
   max-width:720px also pinned main copy to 20px — override that with the
   canonical --content-gutter-mobile floor and restore list start padding. */
```

### Source line 6753

```css
/* Editorial body scale: meaning comes from weight and a rule, not display-size text.
   One end-of-sheet policy covers every existing page family and locale. */
```

### Source line 6947

```css
/* Always identify the verification step before submission; load the provider on a valid send only. */
```

### Source line 7202

```css
/* The first layer controls the lower fade; the second is a low contrast
     45-degree tonal fold. Background only: no foreground layer or request. */
```

### Source line 7208

```css
/* Compact quote closing actions need AA even at the brightest individual stop. */
```

### Source line 7210

```css
/* The luminous right edge of the approved demo is intentionally kept in
     spacious chapters. On compact copy surfaces a continuous petrol reading
     veil retains the palette and prevents gold/white text dimming below AA. */
```

### Source line 7216

```css
/* Two off-axis lenses for cool paper and silver, with no ornament at
     the lower seam. Detune the folds rather than repeating a stripe. */
```

### Source line 7296

```css
/* Keep the pricing route on its exact previously audited light paint. */
```

### Source line 7311

```css
/* Quotes keep their original first-view hero, paint and field surfaces.
   Only the below-fold price chapter gets a single small native accent. */
```

### Source line 7325

```css
/* Applies only to unassigned reading chapters, never photo/video players,
   form panels, input controls, or structural wrappers. */
```

### Source line 7388

```css
/* Logo-only partner cards use the approved petrol field; text-heavy evidence
   cards retain the light reading surface and their own petrol logo inset. */
```

### Source line 7527

```css
/* Home continuity is a distinct, readable petrol chapter. Existing canonical
   dark-band paint supplies the gradient; preserve the paragraph geometry. */
```

### Source line 7575

```css
/* Hero artwork mapping: one local static SVG per rendered route.
   The editorial hero contract below owns its placement and visible surface. */
```

### Source line 7714

```css
/* Navy content surfaces replace the light blue card washes. The canvas and
   form-field surfaces stay white/neutral, with independent focus and errors. */
```

### Source line 7786

```css
/* Keep the copy rail intact; spend the extra space between blocks and actions. */
```

### Source line 8026

```css
/* Editorial hero contract: the same dark copy surface introduces every
   content route; the local artwork is a background, not a foreground layer. */
```

### Source line 8147

```css
/* The quote's closing action is independent of the hero art and photo. */
```

### Source line 8511

```css
/* Contact dock: use separate surfaces for starting a conversation, direct
   contact and studio locations. Keep the existing controls and destinations. */
```

### Source line 8684

```css
/* The photo's curved green handoff and every pixel across the next
     section's upper edge share the same color. Only the lower field blends. */
```

### Source line 8766

```css
/* The bevel belongs only to the three homepage service cards. */
```

### Source line 8867

```css
/* The Event showreel takes the old hero media slot with a local preview.
   The click-to-load player and explicit link stay independent. */
```

### Source line 9655

```css
/* Shared reference content rhythm. A divider is rendered only with a real source region. */
```

### Source line 9738

```css
/* Filtered year groups keep the parity rhythm: unhidden siblings only. */
```

### Source line 10128

```css
/* Extend the service panels' fine diagonal ink across the full width, with
   a separate vertical alpha mask. The lower edge remains solid navy, not
   the colour of the following section. No decorative layer covers controls. */
```

### Source line 10164

```css
/* Author-facing copy shares the accordion's start edge. A legacy CTA band
   flattened by a decision is the decision's paper, not a second navy card. */
```

### Source line 10356

```css
/* SERVICE-HERO-TEXT-NAV: three quiet, accessible paths immediately after
   the service introduction. No button surface, frame or detached footer row. */
```

### Source line 10444

```css
/* APPROVED ARC SURFACES 20261224: varied large hairline arcs, stable per chapter;
   contrast, structure, photo rights and form controls remain unchanged. */
```

### Source line 10452

```css
/* ARTISTIC SURFACE RHYTHM: actual geometric relief above quiet tonal bases.
   Alternate existing motifs on selected reading surfaces, not nested controls.
   The vector fades within its own short field; the panel itself keeps the
   original full-height gradient and contrast. */
```

### Source line 10541

```css
/* PROFILE-PORTRAIT-RAIL-20261223: circular presenter portraits, original assets,
   one social link and visible contact labels; commissioned/work photos unaffected. */
```

### Source line 10561

```css
/* OCCASIONAL-ESTIMATE-PAINT-20261224: match the monthly running-total
   surface, without changing calculation, position or form control colors. */
```

### Source line 10577

```css
/* Editorial heading paint. Surface tokens follow the actual nearest painted
   container, including reference-row parity and light cards in dark chapters.
   Controls, prose, geometry, decorative rules and links retain their own styles. */
```

### Source line 10608

```css
/* Span/strong accents keep their semantic weighting, but use the same
       paint. Links and required markers retain existing discernible ink. */
```

### Source line 10620

```css
/* A title which is itself a painted chapter has separate text and box
       layers. The original art/gradient, radius and padding remain intact. */
```
