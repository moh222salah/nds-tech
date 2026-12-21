# Decisions

NDS Tech Egypt and Saudi · NDS Digital · repository `nds-tech`

This file records every decision taken while building this project, so no decision has to be remembered or re-argued. A pending decision never stops work: the default is recorded here, the work continues, and the owner changes any entry with one word.

Status vocabulary: **VERIFIED**, **IMPLEMENTED**, **BLOCKED**, **NOT STARTED**.

## Standing decisions (every NDS repository)

| ID | Decision | Source |
| --- | --- | --- |
| D-001 | Status vocabulary for every item in this portfolio is one of VERIFIED, IMPLEMENTED, BLOCKED, NOT STARTED. Nothing is called finished without evidence. | Protocol 01.12, 02 |
| D-002 | Delivery means full code on GitHub plus a Proof Pack. A deployment or a live link is extra, never the completion criterion. | Protocol 01.1 |
| D-003 | One project is worked at a time in the fixed order 01 to 12. Inside a single project, lanes may run in parallel as long as each lane owns separate files. | Protocol 01.2, 03 |
| D-004 | No dates and no durations appear in any screen, README or roadmap. Projects advance by phases and gates only. | Protocol 01.3 |
| D-005 | Zero invention: no numbers, founding years, addresses, coordinates, certifications, client opinions, sizes or accreditations without a source. Anything unsourced is recorded in CONTENT_NEEDS.md and reported to the owner. | Protocol 01.4 |
| D-006 | Nothing simulated is shown as real. Any demo or synthetic data is labelled DEMO in the interface itself. | Protocol 01.5 |
| D-007 | Secrets live only in the owner's vault. No token or password in chat, README, code, seed or CI log. A seed never touches an existing account. Any exposed secret is reported to the owner immediately with a rotation request. | Protocol 01.6 |
| D-008 | Competitor sites are studied, never copied. No headline, copy block or layout is reused from a reference site. | Protocol 01.7 |
| D-009 | Git: commits are authored as the owner (see R-003), Conventional Commits, a branch per lane, a pull request per merge, no force push, and no lane edits a file owned by another lane. | Protocol 01.8 |
| D-010 | Deployment is gated. Automatic git deployments are disabled on every Vercel project of this account. Deploy only when a gate closes, at most 3 deployments per project unless the owner says otherwise, and verify locally with a build and screenshots first. | Protocol 01.9 |
| D-011 | A pending decision does not stop work. Take the best default, record it here, continue, and report it. The owner changes any entry with one word. | Protocol 01.11 |
| D-012 | Architecture reference is Laravel 13 with Next.js and PostgreSQL. One suitable stack per project, and no dead stack left in the repository: use it, delete it, or document it as an alternative. | Protocol 05 |
| D-013 | Repository shape follows nds-tech: apps/, docs/, infra/, ops/, CI in .github/workflows with lint, typecheck, tests, build and Playwright E2E, plus Dockerfile, docker-compose and .env.example. | Protocol 05 |
| D-014 | The GitHub About field holds the deploy link only: no description, no topics. | Owner instruction recorded for this portfolio |
| D-015 | The README carries an honest Works / Not built table and claims nothing that the repository does not contain. | Protocol 05, 02 |
| D-016 | Performance budget is measured on a production build under throttled CPU and network: LCP below 2.5s, CLS below 0.1, INP below 200ms, initial JavaScript below 200KB gzip excluding the lazy 3D bundle. Only measured numbers are quoted. | Protocol 04d |
| D-017 | Visual QA: screenshots of every page at 360, 390, 768 and 1440 taken from the real build, eight criteria scored 0 to 5, minimum 4 per criterion and 4.4 average, otherwise the gate is reworked. | Protocol 04f |
| D-018 | Arabic typography is first class, not a translation: line height at least 1.55 for body text and 1.35 for large headings, logical CSS properties (inline-start/end), RTL-mirrored icons, tested with long Arabic strings and Arabic-Indic numerals. | Protocol 04c |
| D-019 | Generated imagery is marked illustrative and is never presented as a real product, person or project. | Protocol 04e |
| D-020 | Banned in every build: empty grey image boxes, lorem ipsum, invented testimonials or statistics, template-looking layout, Arabic line collisions, tap targets under 44px, horizontal scroll at 390, console errors, and buttons or links that do nothing. | Protocol 04g |

## Decisions for this repository

| ID | Decision | Source |
| --- | --- | --- |
| R-001 | This repository is the canonical source for project 07-08, NDS Tech Egypt and Saudi (ERP platform for the Egypt and Saudi markets, Egypt and Saudi Arabia market). | Protocol 06 row 07-08 |
| R-002 | Signature experience to be built and confirmed at gate G1: An interactive ERP module map, and a visible ZATCA invoice path (UBL and QR TLV). | Protocol 04a, 06 |
| R-003 | Commit identity is the owner's GitHub identity: name `𝕄𝕆ℍ𝔸𝕄𝔼𝔻 𝕊𝔸𝕃𝔸ℍ`, email `49716416+moh222salah@users.noreply.github.com`. Existing history is not rewritten. | Protocol 01.8, verified on this repository's commits |
| R-004 | `DECISIONS.md`, `CONTENT_NEEDS.md` and `ASSETS.md` live at the repository root. Discovery material stays in `docs/`. | Protocol 11.1 |
| R-005 | Mandatory end-to-end journey for acceptance: Demo request, to CRM, to content management. | Protocol 06 row 07-08 |
| R-006 | Honesty barrier for this project: No claim of official ZATCA accreditation, and the two markets are fully separated. | Protocol 06 row 07-08 |
| R-010 | Projects 07 and 08 are delivered in this single existing nds-tech repository, per the default note in the protocol table. Two empty scaffold repositories, nds-tech-eg and nds-tech-sa, also exist on the account; they are not the delivery target unless the owner says otherwise. | Protocol 06 note, owner decision pending |
| R-011 | The ZATCA invoice path is demonstrated as a technical implementation. It is not described as certified or accredited by ZATCA without the authority's documentation. | Protocol 06 row 07-08 |
| R-012 | Egypt and Saudi market content, pricing, tax rules and data stay separated; one market's data is never shown in the other's context. | Protocol 06 row 07-08 |

## Open decisions awaiting the owner

| Topic | Default taken now |
| --- | --- |
| Deploy link for the GitHub About field | Set at the first gate that produces a live build; the field stays empty until then rather than holding a placeholder. |
| Custom domain | Every project currently runs on a vercel.app host. A custom domain is the owner's call. |
| Payment provider | Cash on delivery is the only payment path assumed. Any online payment needs the owner's decision and credentials. |
| Production email provider | Transactional email is not configured. Needed before any real customer message can be sent. |

## G0 outcomes (2026-12-20)

Full discovery is in `docs/g0-discovery.md`. The decisions taken at G0:

| ID | Decision | Source |
| --- | --- | --- |
| R-013 | Discovery is recorded once, in `docs/g0-discovery.md`, and is the input to G1. It is updated in place, never duplicated. | Protocol 11.1, R-004 |
| R-014 | The counters on both surfaces are unbacked and disagree (+10 years / +50 clients on the live WordPress site, 15+ / 27+ in this build). Neither ships until the owner evidences one set. | Protocol 01.4, C-09 |
| R-015 | The ZATCA statement is "built to ZATCA phase-2 requirements". No certification or accreditation word appears without the authority's documentation. | Protocol 06 row 07-08, R-011 |
| R-016 | The public build runs on a vercel.app host until the owner decides whether `nds-technology.com` switches to it. WordPress is untouched until then. | Protocol 01.11, owner decision pending |

## G1 outcomes (2026-12-21)

Creative direction is in `docs/g1-creative-direction.md`. The decisions taken at G1:

| ID | Decision | Source |
| --- | --- | --- |
| R-017 | The signature experience is the module map plus the invoice trail. The five recordings are demoted to a labelled secondary section and stop being the signature. R-002 is fulfilled. | Protocol 04a, R-002, G0 section 9 |
| R-018 | The trail is generated by this repository's own code for every request. No external service is called. Tenant data is DEMO and labelled. No submission to ZATCA, no clearance state, no certification wording. | Protocol 01.4, 01.5, R-011 |
| R-019 | The QR carries TLV tags 1 to 5 only. Tags 6 to 9 are out of scope until a real signing certificate and ZATCA onboarding exist, and the interface states what is missing. | R-011, C-02, ZATCA technical guidelines section 6 |
| R-020 | The brand palette is kept (navy `#0A2342`, blue `#164E8F`, gold `#D4AF37`, surface `#F5F7FA`). Semantic tokens are added on top. Gold is a seal accent only: never text on light (measured 1.96), never a large fill. | Protocol 04b, measured in G1 |
| R-021 | Type: Alexandria for Arabic, Manrope for Latin, IBM Plex Mono for code, IDs and figures. All three OFL, self-hosted, recorded in `ASSETS.md`. | Protocol 04c, D-018 |
| R-022 | Figures are Western digits with tabular alignment in both languages. Documents use ISO 8601. Arabic-Indic digits are not used in figures or documents. | D-018, Protocol 04c |
| R-023 | `/` is a two door market chooser with `x-default`, never a geo redirect. The language switch keeps the market and the page; the market switch keeps the language and the page. | Protocol 04c, D-020 |
| R-024 | No photography or video ships until C-10 records source and licence. The hero is typographic. The four existing images leave the build at G2. | Protocol 04e, G0 H-4, C-10 |
| R-025 | No WebGL in the signature. The hero globe is retired at G2 unless it measures under 60KB gzip and 100ms of LCP. | Protocol 04d, D-016 |
| R-026 | Motion budget: 80/160/240/400ms, two easings, no looping motion above the fold, no counting figures, the QR never animates, reduced motion honoured. | Protocol 04d, D-020 |
| R-027 | The six modules are the live site's six, one content record each, feeding the map, the module pages and the trail. `/modules/e-invoicing` redirects to `/e-invoicing`; one subject, one page. | G0 Q10, R-012 |
| R-028 | Arabic copy is Modern Standard with market vocabulary, ICU plurals, no concatenated number and noun, no uppercase and no letter spacing. | Protocol 04c |
| R-029 | The trial's length and terms are not shown until the owner confirms them (C-17). The route exists with an honest state. | Protocol 01.4, C-17 |
| R-030 | The G2 slice is `/sa/ar` home, `/sa/ar/e-invoicing`, and `/sa/ar/request-proposal` to the admin inbox on a real database, at 390 and 1440. | Protocol 03, R-005 |
| R-031 | `/insights` ships only when at least three real articles exist; until then it is absent from navigation, sitemap and hreflang. | Protocol 01.4, D-020 |

## How this file changes

Every decision taken during a gate is appended here in the same pull request that implements it. A decision the owner reverses is marked reversed with the replacement recorded next to it, never deleted.
