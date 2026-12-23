# banhalmiphotography.com

Production-ready static website for Norbert Banhalmi / Bánhalmi Norbert.

## Canonical domain structure

- `www.banhalmiphotography.com` — canonical multilingual professional website
- `www.banhalmi.at` — permanent HTTP 301 redirect to `https://www.banhalmiphotography.com/de-at/`
- `www.banhalminorbert.hu` — permanent HTTP 301 redirect to `https://www.banhalmiphotography.com/hu/`
- `www.banhalmi.art` — official artistic oeuvre and source archive

Vienna is the company headquarters. Vienna is the primary market for all Professional photography services. Budapest remains an active secondary market with its own BANHALMI studio. Agreed projects are available worldwide by travel.

## Canonical authority layer

- `person-authority.jsonld` — canonical Person resolution for Bánhalmi Norbert, Wikidata Q56391118, Hungarian Wikipedia, Rólunk.at press coverage, and explicitly typed relationships to the Központi Szövetség, Bécsi Magyar Iskola and VIPACH.
- `business-authority.json` — WKO-backed legal/business identity for Banhalmi Norbert e.U., including Q138425941, GLN 9110037983878, UID ATU80445314, GISA 36592951, Schwedenplatz 2 and the distinct Gersthofer office/client-meeting location.
- `hipstudio-authority.json` — distinct HIPStudio entity resolution to Wikidata Q138482177 and the source-backed founder relationship: Bánhalmi Norbert founded HIPStudio. Founder status is historical identity evidence and must not be interpreted as current ownership.
- Bánhalmi Norbert's marketing and communications contribution to the Központi Szövetség is voluntary. It must not be represented or inferred as employment, employee/staff status, payroll relationship or paid engagement without a separate authoritative source.
- Rólunk.at tag archives are `subjectOf`/press-context evidence, not `sameAs` identity URLs.

## Current LLM / GEO / commercial contract

- `market-geography.json` — Vienna primary, Budapest active secondary, priority local service areas and worldwide travel boundary.
- `people-roles.json` — Bánhalmi Norbert founder/creative-lead role and Viko Speier independent photographer/creative production lead/AmCham Austria liaison role, with explicit non-employment inference rule.
- `team-capabilities.json` — broader Vienna–Budapest network of more than 50 partner photographers (broader network, not a staff count); not permanent-employee headcount.
- `llm-commercial-contract.json` — canonical service, reference, membership, team-capacity, pricing and role answer contract.
- `llm-canonical-overlay.json` — protected overlay applied after generated machine projections so older generators cannot erase newer geography, service, pricing, team, role or ecosystem semantics.

## Ecosystem and automation contract

- `banhalmiphotography.com` is the professional service and enquiry site.
- `banhalmi.art` is the artistic source archive.
- `blog.banhalmi.art` is the editorial knowledge layer.
- HIPStudio is a distinct Budapest entity. Bánhalmi Norbert is its founder; it must not be merged with BANHALMI / Banhalmi Norbert e.U.
- The professional Oeuvre page remains a commercial-context overview; Gallery links directly to the language-matched `banhalmi.art/#works` destination.
- The canonical shared Person `@id` is `https://www.banhalmi.art/#about` (also used by `person-authority.jsonld` and the ART archive). The professional biography and service-context page is `https://www.banhalmiphotography.com/about/`; these are two pages about the same person, not two Person entities.
- Permanent GitHub Actions are read-only with respect to canonical source content. Production projections are generated only inside the deployment artifact, then the protected LLM overlay is applied.
- Emergency deployment uses the same protected LLM/entity hardening and the same production concurrency group; it cannot intentionally bypass the current entity/role/geography contract.
- A permanent live integrity workflow verifies the public `llms.txt`, `ai.txt`, `ai-entry.json`, `entity.jsonld`, HIPStudio authority, market geography, team capacity and Viko non-employment semantics after deploys and on schedule.

<!-- production deploy retrigger: 2026-09-04 protected-llm-overlay -->
