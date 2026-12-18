# BANHALMI Atelier design system

Atelier translates the language of a photograph into the language of the site: the navy studio opening, a numbered contact sheet for decisions, and off-white paper for reading. Its purpose is to make the next step obvious without making the website look like a dashboard. A design detail earns its place only if it helps a person read, choose, or look at the work.

## Composition

1. **Enter.** Keep the opening photograph, existing signature and existing primary action. Navy introduces the page; the page title and a plain description say what the reader will find.
2. **Choose.** Use the numbered contact sheet only for a clear, stable group of options. Numbers are decorative, not a workflow or ranking. A choice has an outcome, a short explanation, and one destination. Each homepage also has a quieter conversation path for people who do not yet know the category.
3. **See.** In editorial blocks, give the photograph room and use a thin registration line to separate context from work. Never overlay the grid, a color filter, or a new treatment on an existing photograph.
4. **Decide.** Repeat the same visual grammar at the existing next-step routes: the existing primary action stays primary, while the other routes sit on paper. Keep legal text, plain form fields, and evidence readable. The site should say where a service leads, not imply that visiting a screen books an appointment.

## Token roles

| Role | Token / rule |
| --- | --- |
| Identity / main actions | Existing navy families, native buttons, readable white text |
| Reading surface | Paper #f7f6f3 or sheet #fcfbf8, with neutral ink #162740 |
| Body / supporting copy | Clear sentence-length blocks; muted ink #45526a only on light paper |
| Registration detail | Warm line #a38950 on paper, #e3c991 on navy; never the only emphasis |
| Touch & focus | Minimum 44px for action targets; visible 2px focus ring with offset |
| Rhythm | 12–22px between options, 16–28px inside; no forced card height |
| Performance | The existing site.css and CSS geometry, no additional script, font or image request |

## Responsive matrix

| Width | Homepage contact sheet | Reading and actions |
| --- | --- | --- |
| 320–649px, phone | One vertical list; number rail beside the text; every card fits its copy | Retain page gutters; no chopped words or hidden descriptions |
| 650–1079px, tablet | Two equal columns; final card spans the row | Controls wrap before they crowd; photography keeps existing geometry |
| 1080px+, desktop and 4K | Three choices on the first row, two wider choices on the second | Existing bounded content rail, natural heights, no 4K line stretching |

Use established routes, translated outcome copy, the same source/tab order in EN/HU/DE, and native links. Avoid backdrop filters, floating animation and duplicate navigation. Visual decoration is screen-only; print and forced-colors keep content and link affordances. Reduced motion must not be required to read or use anything.

## Ownership and release

- Source of truth: the Atelier chapter of assets/css/site.css and the three homepage decision sheets. Do not copy its decisions into a second stylesheet or inline style.
- Photographs, brand marks, typography limits, working forms, pricing data, consent, schema, and legal copy remain with their current owners. The shared visual language does not replace calculator controls or change how work is billed or booked.
- Check every rendered route for horizontal containment. In all three languages inspect heading/copy/link parity, whole card keyboard operation, contact form reachability without submitting, and photo bounds. Compare to the current exact deployment before considering release. A local candidate is not a live site.

### 45° chapter breaks

The divider is a full-width structural seam in its own empty row. Use it at the decision sheet, before selected work, and before the contact form (one per page). Do not apply it to individual cards, text, controls, or photos. Navy and paper reverse their visual direction at a new chapter. The horizontal displacement is exactly the same CSS variable as the band's height, so every diagonal remains 45° at each viewport. Forced colors reduce it to a separator line and print omits it.
