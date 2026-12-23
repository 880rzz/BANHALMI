# BANHALMI-C unified design system

This is the single UI/UX and typography authority for the Professional site.
It is intentionally small: a visitor should understand the offer, evidence and
next action without learning the interface.

## Decision path

Every public page follows this order when its content requires it:

1. **Position** — one clear H1 and one sentence explaining the outcome.
2. **Proof** — selected work, institutional evidence or a concise process.
3. **Fit** — who the service is for and what is included.
4. **Action** — one primary CTA, with a secondary text link only when it removes uncertainty.
5. **Trust** — privacy, image rights and legal disclosures close to the relevant action.

Do not add a block merely to fill space. Pricing is a decision aid, not a catalogue:
show the starting signal where it helps orientation, then offer the optional detailed
calculator or enquiry route.

## Block rules

| Block | Required behaviour |
| --- | --- |
| Header | One brand start axis, one primary navigation, one primary CTA, language switch as utility. No competing boxed links. |
| Hero | One H1, maximum two short supporting sentences, one primary action. H1 remains readable at 4K and does not become a paragraph. |
| Section | Full-width surface only when it communicates a change of context; content sits in `.wrap`. |
| Card | A card represents one real decision unit. Use equal visual height on desktop grids; use natural height on mobile. |
| Process | Three steps maximum in the first decision layer. Each step has a number, verb-led heading and one explanation. |
| Gallery | Image first, concise context second. Never let placeholder copy become the dominant element. |
| FAQ / disclosure | Native `details/summary`; gold plus/minus marker, same start axis and at least 44px touch height. |
| Form | Ask for the minimum viable enquiry first. Optional project details stay collapsed. |
| CTA band | One sentence and one primary action. No parallel sales pitch. |
| Footer | Compact primary grid, legal/footer row, ecosystem row. Semantic fields may wrap; atomic identifiers may not. |

## Approved Photography palette (2026-12-23)

- Deep petrol `#1F433F` replaces the former navy surface family; secondary petrol `#2F5853`, darkest hero seam `#183935`, and display accent `#1A3D39`.
- Gold `#B79C44` and dark gold `#8A681F`, white `#FFFFFF`, soft grey and graphite remain unchanged. Preserve gold/ivory text contrast on dark surfaces, and dark text on light surfaces.
- Abstract arcs and half circles remain quiet, with motifs fading to transparency. Preserve existing layout, spacing, original photographs, video, word wrapping and interactive dimensions.
- The legacy CSS token name `--navy` is retained solely for component compatibility; it resolves to petrol. This palette applies only to BANHALMI Photography, not BANHALMI ART or the editorial Blog.

## Tokens and responsive rules

- Spacing uses `8 / 12 / 16 / 24 / 40 / 64 / 96px`; exceptions require a reason in the component.
- Body text is 17px with 1.55 line-height; long prose stays within 60–62ch.
- Content headings and editorial lead/pull quotes use the 17px body scale, a 700 weight and a fine gold line at the inline start. Keep semantic heading levels; size is not hierarchy. Forms, navigation, buttons and numeric prices keep their own control scales.
- At the event hero, place the image above the actions on mobile and align it to the title row on desktop. Keep the action group within its column with wrapping and clear separation from the image.
- Interactive controls are at least 44px high on touch widths.
- Content gutters are 28px desktop and 20px mobile.
- Structured grids may widen on large screens; prose does not. No page may overflow horizontally.
- Breakpoints are semantic: 560px (single-column form/lists), 720px (cards/process), 820px (split content), 1040px (navigation), 1180px (desktop homepage composition).

## Content and trust guardrails

The three language versions preserve the same decision path and evidence. SEO, GEO,
Schema, LLM, E-E-A-T, GDPR, AI Trust and GSC routes are machine-readable contracts;
visual simplification must not remove or duplicate them. Professional and ART intent
remain separate.


## Homepage services CTA (2026-10-24)

The four service cards are the only service decisions on the homepage.
Below them sits one shared quote CTA — never a fifth category and never a
detached portrait-price row:

- EN: Build your quote → `/requestaquote/`
- HU: Árajánlat összeállítása → `/hu/ajanlatkeres/`
- DE: Angebot zusammenstellen → `/de-at/anfrage/`

CV / LinkedIn / personal portrait pricing remains on the Portrait page
(`#portrait-options`). Artistic nude and private personal photography belong
to BANHALMI ART (Ébredés / private photography).
