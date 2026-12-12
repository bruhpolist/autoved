# AutoVed Production Security Audit

Date: 2026-10-09

## Scope

Reviewed launch readiness for public APIs, lead delivery, market valuation, market ingestion, dependencies, environment variables, dev-only routes, browser E2E coverage, SEO baseline and production runtime behavior.

## Implemented hardening

- Public JSON APIs now enforce streamed request body limits, not only `content-length`.
- `/api/leads` and `/api/leads/import` have per-process rate limiting; local E2E bypass is allowed only when `E2E_LEAD_DELIVERY=success` and `NODE_ENV !== "production"`.
- `/api/leads` supports optional `Idempotency-Key` replay protection for successful submissions and rejects key reuse with different payloads.
- Telegram delivery now has a bounded timeout and returns explicit failure codes instead of fake success.
- Production ignores and logs forbidden E2E lead-delivery bypass attempts.
- `/api/market/valuation` has rate limiting, streamed body limits and safe failure responses.
- `/api/market/observations` uses bearer token comparison via constant-time hashed comparison, rate limiting and streamed body limits.
- Market ingestion rejects oversized batches with `MAX_MARKET_IMPORT_LISTINGS`.
- PostgreSQL market repository now uses bounded connection, idle, statement and query timeouts.
- Next security headers are configured: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`.
- Playwright artifacts are ignored by git and ESLint.
- Next 16 image API was normalized for key LCP images using `loading="eager"` and `fetchPriority="high"`.
- SEO baseline added via `metadataBase`, OpenGraph/Twitter metadata, `robots.txt` and `sitemap.xml`.

## Dependency audit

- `npm audit --omit=dev --json`: 0 vulnerabilities.
- `npm audit --json`: 5 high vulnerabilities remain in dev-only lint tooling:
  - `eslint-config-next`
  - `@next/eslint-plugin-next`
  - `fast-glob`
  - `micromatch`
  - `braces`
- npm's available fix is a semver-major/downgrade path to `eslint-config-next@14.2.35`, which is not compatible with the current Next 16 setup and was not applied.

## Runtime checks

Production server was built and started locally with `next start` on port `3100`.

- `/dev/market` returned `404`.
- `/api/dev/market` returned `404`.
- `/robots.txt` returned `200`.
- `/sitemap.xml` returned `200`.

## Residual risks

- Rate limiting is in-memory per process. It is useful for basic abuse reduction, but a multi-instance Railway deployment should use Redis or another shared limiter before public scale.
- `TRUST_PROXY_HEADERS=true` must only be enabled behind a trusted proxy such as Railway. Without it, rate limiting intentionally does not trust spoofable `x-forwarded-for`.
- Telegram is the current production lead sink. If Telegram is down or misconfigured, the API returns explicit failure; no durable lead queue exists yet.
- Full market storage still depends on `DATABASE_URL` and the migration being applied before launch.
- Live provider behavior is bounded by configuration, but real marketplace quality should continue to be monitored with existing Kufar diagnostics.
- Playwright's dev server still emits non-fatal Next LCP warnings for remote Unsplash vehicle images even after eager/fetch-priority normalization. The warnings do not fail lint, build or E2E, but should be rechecked if replacing demo Unsplash media with production CDN images.

## Verification commands

```bash
npm install --package-lock-only --ignore-scripts
npm audit --omit=dev --json
npm audit --json
npm test
npm run lint
npm run build
npm run test:e2e
npm run market:kufar:smoke
PORT=3100 npm start
```
