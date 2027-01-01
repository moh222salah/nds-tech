# Security policy

## Reporting a vulnerability

Do not open a public issue for a security problem. Report it privately to the
owner of this repository, or through the contact form on
https://nds-technology.com, with the affected URL or file, the steps to
reproduce it and the impact you expect.

The owner will confirm receipt and agree a fix window with you before any
detail is published.

## Scope

In scope: the public site, the administration dashboard, the API, and the
deployment configuration in this repository.

Out of scope: findings that require a compromised device or mailbox, automated
scanner output without a reproducible path, and reports against third-party
services we do not operate.

## How this application handles security

- Passwords are hashed with bcrypt; login returns one generic error for both an
  unknown address and a wrong password, so accounts cannot be enumerated.
- The browser never holds an API token: the Next.js server keeps it in an
  HttpOnly, SameSite=Lax cookie and forwards requests server-side.
- Authorisation is enforced on the server for every admin route through roles,
  permissions and per-user overrides; the dashboard also hides what a role
  cannot use, but hiding is never the control.
- Login, contact and trial endpoints are rate limited; contact intake also
  validates consent and drops bot submissions.
- Administrative mutations are written to an audit log with actor, action,
  resource, response status and timestamp.
- Security headers (HSTS, frame-ancestors, X-Frame-Options, nosniff, referrer
  and permissions policies) are set in `apps/web/next.config.ts`.
- No secret lives in this repository. Secrets belong to the hosting
  environment or the owner's vault.

## Known limits

- The free-trial flow depends on an external provisioning service; it is not
  configured in production.
- Transactional email is not configured in production, so lead notifications
  and trial verification mail are not sent.
