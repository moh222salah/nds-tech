# Changelog

All notable changes to this repository. Format: Keep a Changelog.
Sections are repository milestones, not release commitments.

## Unreleased

### Added
- A designed 404 page and an application error boundary, both bilingual, in the
  site's own palette and typography.
- `README.md` with an honest Works / Not built table, `LICENSE`, `SECURITY.md`
  and this changelog.

### Fixed
- Canonical URLs and hreflang now name the market and the language of every
  page: `/sa/ar`, `/sa/en`, `/eg/ar`, `/eg/en` each declare themselves instead
  of all pointing at the site root.
- The sitemap keeps the market and language prefix for CMS entries, so those
  entries no longer point at paths that do not resolve.

## Home ERP section

### Changed
- The home ERP section shows an animated carousel of system screens in the
  site's language, replacing the video showcase on the home page.

## Discovery (G0)

### Added
- G0 discovery for NDS Tech Egypt and Saudi Arabia (`docs/g0-discovery.md`).

## Trials, brand assets and admin hardening

### Added
- Free-trial flow: registration, email confirmation, hosted payment page and
  the payment webhook.
- One-time brand logo upload with responsive sizes, favicons and social image.
- Featured media for content entries, market access overrides for users.

### Removed
- The free-trials screen was removed from the admin dashboard.

## First complete build

### Added
- Bilingual public routes for Saudi Arabia and Egypt, server-rendered by exact
  market and language.
- Laravel API with Sanctum, PostgreSQL, and a Next.js BFF holding the session.
- CMS pages and content collections with drafts, revisions, review, approval,
  publishing, scheduling and restoration.
- Media library, leads inbox, roles and permissions, redirects, market
  settings, SEO fields, activity log.
- Docker images, Compose stack, backup and restore scripts, CI workflows.
