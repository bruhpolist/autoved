# AutoVed Production Launch Checklist

## Required Environment

- `NEXT_PUBLIC_SITE_URL` set to the canonical production origin.
- `TRUST_PROXY_HEADERS=true` only behind Railway or another trusted proxy.
- `TELEGRAM_BOT_TOKEN` set server-side.
- `TELEGRAM_CHAT_ID` set server-side.
- `TELEGRAM_REQUEST_TIMEOUT_MS=15000` or another bounded value.
- `DATABASE_URL` set server-side for durable market observations.
- `MARKET_INGESTION_TOKEN` set to a long random secret.
- `MARKET_INGESTION_ENDPOINT` points to the production `/api/market/observations`.
- `E2E_LEAD_DELIVERY` is empty in production.
- No secrets use `NEXT_PUBLIC_` except `NEXT_PUBLIC_SITE_URL`.

## Before Deploy

- Run `npm ci`.
- Run `npm audit --omit=dev --json` and confirm 0 production vulnerabilities.
- Run `npm test`.
- Run `npm run lint`.
- Run `npm run build`.
- Run `npm run test:e2e`.
- Run `npm run market:kufar:smoke` when network access to the provider is available.
- Apply market DB migrations with `npm run market:migrate`.
- Confirm Railway variables are configured in the service, not committed to git.

## After Deploy

- Confirm `/robots.txt` returns 200.
- Confirm `/sitemap.xml` returns 200.
- Confirm `/dev/market` returns 404.
- Confirm `/api/dev/market` returns 404.
- Submit a real lead and verify Telegram receives it.
- Test Telegram disabled/misconfigured behavior in staging only; production must fail explicitly, not fake success.
- Dry-run market ingestion with a valid bearer token before real ingestion.
- Check `/api/market/health` after ingestion and confirm storage is available and observations exist.

## Operational Notes

- Public rate limits are currently per-process. Add shared rate limiting before scaling beyond one instance.
- Lead delivery has no durable queue yet; Telegram outages require manual retry/contact.
- Full `npm audit` still reports dev-only Next ESLint transitive issues; do not downgrade Next 16 lint tooling to Next 14 solely to satisfy that audit.
- Playwright may log non-fatal Next LCP warnings for demo Unsplash images. Recheck image loading once production CDN/media replaces the demo data.
- Keep Playwright reports out of source control; they are ignored by `.gitignore` and ESLint.
