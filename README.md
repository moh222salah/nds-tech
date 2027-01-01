# NDS Technology

Corporate website and content-management platform for **NDS Technology**: one codebase serving Saudi Arabia and Egypt in Arabic and English, with a bilingual administration dashboard behind it.

- Live site: https://nds-tech.vercel.app
- Public API: https://nds-tech-api.vercel.app/api/v1/health
- This repository is the delivery target for projects 07-08 of the NDS portfolio (see `DECISIONS.md`, R-001).

## Stack

| Layer | Choice |
| --- | --- |
| Web | Next.js App Router, React, TypeScript, CSS Modules |
| API | Laravel REST API (PHP 8.3) |
| Database | PostgreSQL (SQLite in tests) |
| Auth | Laravel Sanctum tokens behind a server-side BFF; the token never reaches browser storage |
| Local stack | Docker Compose (`infra/`) with web, API, PostgreSQL and a scheduler |
| CI | GitHub Actions: API tests, web typecheck/build/browser tests, Docker builds, stack smoke, backup restore drill |

## Repository layout

```
apps/web      Next.js site (public routes + admin dashboard + BFF route handlers)
apps/api      Laravel API (public content, contact, trials, auth, admin CRUD)
apps/api/apps/api   deployment entrypoint for the container host (Dockerfile.vercel, start-vercel.sh)
infra         docker-compose, Caddy template
ops           backup, restore, stack-smoke scripts
docs          architecture, api-contract, data-model, free-trial, g0-discovery, implementation-status
```

## Run it locally

```bash
cp .env.example .env          # fill APP_KEY and POSTGRES_PASSWORD
docker compose --env-file .env -f infra/docker-compose.yml up -d --build
```

Then run migrations and the role/permission seed inside the API container:

```bash
docker compose -f infra/docker-compose.yml exec api php artisan migrate --force
docker compose -f infra/docker-compose.yml exec api php artisan db:seed --force
docker compose -f infra/docker-compose.yml exec api php artisan db:seed --class=HomePageSeeder --force
```

The first administrator is created from a trusted terminal only: `php artisan nds:create-super-admin <email>`. The seeder never creates a login and no password is stored in this repository.

## Works / Not built

Honest state of this repository. "Works" means it runs in the repository or in CI and is covered by a check; it does not mean every gate of the delivery protocol is closed.

| Area | State | Evidence |
| --- | --- | --- |
| Public site in 4 market/locale combinations (sa/eg × ar/en) | Works | Routes render, `public-routes` browser checks |
| Server-rendered content by exact market and language, no silent fallback | Works | `getPublicSite`, fallback is explicit and logged |
| CMS: pages and content with draft, review, approve, publish, schedule, revisions | Works | Admin API routes, `AdminPageApiTest`, `ScheduledPublishingTest` |
| Media library with upload checks, checksums, localized alt text | Works | `AdminMediaApiTest` |
| Contact intake with consent, rate limiting, honeypot, leads inbox | Works | `PublicContactApiTest` |
| Roles, permissions, per-user overrides, MFA, session revocation, audit log | Works | `AuthApiTest`, `MfaApiTest`, `AdminUserApiTest` |
| Security headers, robots policy, BFF with HttpOnly session cookie | Works | `next.config.ts`, `robots.txt` |
| Docker images, Compose stack, backup and restore drill | Works | `docker-ci`, `stack-smoke-ci`, `backup-restore-ci` |
| Browser end-to-end suite | In progress | Runs against a mock API; being moved to the real stack |
| Free-trial provisioning and online payment | Blocked | Needs a Frappe provisioner endpoint, a mail provider and payment credentials |
| Production content in the CMS | Blocked | The deployment database has roles and permissions but no home page; the public site serves built-in content |
| Production administrator account | Blocked | Provisioning waits on the database owner's decision |
| Custom domain, transactional email | Not built | Owner decision and provider credentials |

## Documentation

- `docs/architecture.md`, `docs/api-contract.md`, `docs/data-model.md`
- `DECISIONS.md` — every decision taken, with its source
- `CONTENT_NEEDS.md` — content that must come from the owner before it can ship
- `ASSETS.md` — image and media register
- `SECURITY.md`, `CHANGELOG.md`

## License

Proprietary. Copyright (c) 2026 NDS Technology. All rights reserved. See `LICENSE`.
