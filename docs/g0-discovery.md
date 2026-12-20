# G0 — Discovery: NDS Tech, Egypt & Saudi

Gate G0 · repository `nds-tech` · branch `main` at `b0a0092` · prepared 2026-12-20.

Sources used: this repository, the live site `nds-technology.com` (WordPress on Hostinger), the deployed build `nds-tech.vercel.app`, and protocol row 07–08. Every claim below is one of those three; nothing is estimated.

Status of this gate: **VERIFIED** for the audit sections (1–7), **VERIFIED** for the five competitor benchmarks (8), **BLOCKED** on the owner for the ten questions in (10). None of them stops G1 (protocol 01.11).

---

## 1. What the product is

NDS Technology is an ERP implementation and digital-solutions company working in Egypt and Saudi Arabia. The website is a lead engine, not a brochure: it has to produce qualified demo and proposal requests per market, and hand them to a pipeline the company owns.

- What it sells: ERPNext implementation (the live site also names "ERP Circle"), e-invoicing compliance — ZATCA in Saudi Arabia, ETA / Fatoora in Egypt — plus web and mobile development.
- Two markets, four public surfaces: `/sa/ar`, `/sa/en`, `/eg/ar`, `/eg/en`.

## 2. Who it is for

- Mid-market and larger companies in both markets (the live site says "للشركات المتوسطة والكبرى").
- The buyer is a finance, operations or IT lead, and the trigger is usually compliance (ZATCA phase-2 waves in Saudi Arabia, ETA e-invoicing in Egypt) or disconnected systems.
- Two readers per market: an Arabic-first decision maker, and English-reading group or finance stakeholders.
- Not stated anywhere, and needed: whether the site sells implementation services, an ERPNext subscription, or both.

## 3. What exists today — three surfaces

| Surface | What it is | What it does | What it does not do |
| --- | --- | --- | --- |
| `nds-technology.com` | WordPress on Hostinger, Arabic only | One long page: hero, two counters (+10 years, +50 clients), "ZATCA phase 2" badge, six ERP modules, sectors, FAQ, both offices, contact block | No English, no per-market separation (both offices on one page), no pipeline the company owns, no pricing, no case studies, no demo or trial path |
| `nds-tech.vercel.app` | This repository's build: Next.js + Laravel 13 API + PostgreSQL | All four market/locale routes; ERP showcase with five screen recordings; market-specific contact, phone, address and compliance authority; request-proposal; 10-day free trial with Frappe provisioning and Stripe checkout; admin for pages, content, media, leads, users/roles, SEO, settings, trials | Nothing writable works in production (see below); no production database, scheduler, mail provider or Frappe host |
| `nds-technology.com` → this build | Not switched | — | The real domain still serves WordPress |

**Broken in production, verified 2026-12-20.** The deployment has no reachable Laravel API:

| Check | Result |
| --- | --- |
| `GET /api/health` | 200 `{"status":"ok"}` (the Next.js app, not the API) |
| `POST /api/auth/login` | 502, "تعذر الاتصال بخدمة تسجيل الدخول" |
| `POST /api/contact` | 502, "Contact service could not be reached." |
| `POST /api/trial` | 502, "Trial service could not be reached." |

So on the live build: admin login, contact capture, proposal requests and trial registration all fail. The public pages render from the app's fallback content, not from the CMS. The site cannot capture a single lead today.

**CI status.** `docs/implementation-status.md` records 62 API tests (224 assertions) and 23/23 Playwright checks for commit `cb8ee92` on 2026-11-25. Green CI at the current head `b0a0092` is not verified in this gate.

## 4. Honesty gaps found (protocol 01.4)

| # | Gap | Evidence |
| --- | --- | --- |
| H-1 | Two different unbacked counters. WordPress says "+10 years / +50 clients"; the build says "15+ years / 27+ clients" (`home-content.ts`). Neither has a source. | Both surfaces |
| H-2 | "ZATCA phase 2 compliant" is stated on the live site. Protocol 06 forbids claiming official ZATCA accreditation without documents. | Live site |
| H-3 | "ERP Circle" is named on the live site and nowhere in this repository, with no explanation of what it is. | Live site, repo |
| H-4 | `ASSETS.md` records no cleared asset, yet the repository ships five MP4 demo videos and four images (hero-sa, hero-eg, hero-bg, logo). Source and rights are unrecorded. | Repo |
| H-5 | Five demo videos present a system as NDS's own product. Who recorded them, and of what, is not recorded. | Repo |

## 5. How the two markets are separated — as built, and where it stops

The model is sound and already implemented: market (`sa` / `eg`) is a first-class dimension, locale (`ar` / `en`) is separate, routes are `/{market}/{locale}`, content resolves per market and locale with no silent fallback, and each market has its own hero appearance, contacts and brand settings.

| Separated today | Not separated yet |
| --- | --- |
| Address and phone numbers | Pricing and currency |
| Compliance authority: ZATCA (SA) vs ETA (EG) | Case studies and proof |
| Keywords and hero image | Legal entity, CR and VAT details |
| Brand and appearance settings | Trial domain, payment gateway (Stripe only; no Paymob, Moyasar or Tap) |

Build rule that already holds and must keep holding: one market's data never appears in the other's context.

## 6. Pages and flows the site needs

Public, per market × locale: home, ERP modules (the signature surface), e-invoicing path, services, industries, about, insights, contact, request proposal, free trial + status, legal (privacy, terms).

Admin: pages, content collections, media library, leads inbox, trials, users and roles, SEO and redirects, market settings, audit log.

Mandatory journey from the protocol — demo request → CRM → content management — exists as parts (request-proposal and trial → leads inbox → CMS), but the chain is dead in production today because the API is unreachable.

## 7. What is measurable, and how

| Measure | Method |
| --- | --- |
| Leads captured per market per week | `leads` rows grouped by market and source (contact / proposal / trial) |
| Proposal requests | `leads` with source `proposal` |
| Trial funnel: registered → verified → provisioned → active → converted | `trials.status`, already modelled |
| First-response time on a lead | Lead status/assignment timestamps (needs adding) |
| Public performance | Measured on the production build: LCP < 2.5s, CLS < 0.1, INP < 200ms, first-load JS < 200KB gz. Not measured yet |
| Test truth | CI run counts, quoted only from a green run at the reported commit |
| SEO coverage | Indexed pages per market/locale, hreflang set, sitemap entries (the public sitemap endpoint exists) |

## 8. Competitor benchmarks — five, with links

Studied, not copied (protocol 01.7). Two global, two Gulf, one Egyptian.

| # | Competitor | Market | What they do | What to take |
| --- | --- | --- | --- | --- |
| 1 | [Odoo](https://www.odoo.com/) | Global | "All your business on one platform"; the app grid *is* the module map; one visible price, US$24.90/month for all apps | Put the product itself, and one number, on the first screen |
| 2 | [ERPNext / Frappe](https://frappe.io/erpnext) | Global | Open-source ERP, no licence fees, module list and screenshot wall | NDS resells this — the site must show what NDS adds, not re-sell ERPNext |
| 3 | [Wafeq](https://www.wafeq.com/en-sa) | Gulf (SA) | ZATCA phase-2 accounting: Fatoora integration, XML and PDF/A-3, clearance status per invoice, servers in Saudi Arabia, Arabic and English, 14-day trial, 18,000+ companies | Compliance shown as a live invoice state, not a badge |
| 4 | [Qoyod](https://www.qoyod.com/en) | Gulf (SA) | ZATCA-certified accounting: Fatoora connection panel, pre-send checks, a list of invoices with clearance status, 4.8 rating | The invoice's journey — signed, stamped, cleared — is the strongest proof pattern in this market |
| 5 | [Operion](https://operionss.com/) | Egypt + Saudi | ERPNext official partner, Arabic-first, "one system runs your whole company", a day-in-the-life narrative (08:00 brief, 09:00 apps screen) | Closest competitor. The hourly narrative and the partner claim are the bar |

## 9. Gap between the protocol's signature and what is built

- The protocol's signature is an interactive ERP module map plus a visible ZATCA invoice path (UBL and QR TLV). What is built is a tabbed player of five recordings. A video cannot be explored and proves nothing about UBL or TLV. G1 has to decide: a real interactive path (a server-generated invoice sample, UBL 2.1 XML, and a base64 TLV QR rendered in the browser) or keep the video.
- Modules exist only inside the home page; there are no module-level pages per market.
- No pricing or plan surface (blocked on C-04).
- No case studies (blocked on the owner, the same blocker as project 06).

## 10. Open questions for the owner

Each has the default we proceed on, so none of them holds work (protocol 01.11).

| # | Question | Default we proceed on |
| --- | --- | --- |
| Q1 | Which counters are true: +10 years / +50 clients, or 15+ / 27+? | Remove both counters until evidenced |
| Q2 | What may the site say about ZATCA — "built to phase-2 requirements" or "certified"? | "Built to ZATCA phase-2 requirements", never a certification word |
| Q3 | What is "ERP Circle"? | Not named anywhere until explained |
| Q4 | Do the five demo videos show a real NDS system, and do we own them? | Keep them, labelled as recordings of a demo system |
| Q5 | Does `nds-technology.com` switch to this build, or does the build run on a subdomain first? | Subdomain first; WordPress untouched until he says switch |
| Q6 | Is the 10-day free trial real (Frappe host + payment gateway) or marketing? | Keep the page, but promise no activation until a provisioner exists |
| Q7 | Which payment gateway per market — Stripe, Paymob, Moyasar, Tap? | Stripe in test mode; no live payments |
| Q8 | Pricing tiers per market? | No price on the site; "request a quote" |
| Q9 | Legal entity details per market (CR, VAT number, registered address) | Publish only what the live site already publishes |
| Q10 | Module list per market, and which modules NDS actually implements | Use the six modules already on the live site |

## 11. G0 exit

- Done: repository audit, three-surface state, market model, page and flow inventory, measurable list, five competitor benchmarks with links, honesty gaps, ten open questions with defaults.
- Blocked on the owner: Q1–Q10.
- Next gate: **G1 — Creative Direction**: one-sentence signature experience, design tokens, sitemap, per market.
