# AutoVed E2E Audit

Phase 8.1 adds deterministic browser coverage for the current customer-facing product and the internal market diagnostics routes.

## Route map audited

- `/` - homepage, primary navigation, mobile menu.
- `/cars` - inventory listing, filters, compare entry points.
- `/cars/[id]` - vehicle decision page with gallery, facts and lead CTA.
- `/import` - import budget planner and lead conversion.
- `/select` - personalized selection wizard, recommendations and lead conversion.
- `/sell` - structured seller flow, mocked market valuation and lead conversion.
- `/compare` - direct scenario comparison and compare lead conversion.
- `/dev/market` - development diagnostics for market observations.
- `/dev/offers` - development diagnostics for offer readiness and offer engine.
- API routes: `/api/leads`, `/api/market/valuation`, `/api/dev/market`, `/api/dev/offers`.

## Findings and fixes

| Severity | Area | Finding | Resolution |
| --- | --- | --- | --- |
| P1 | `/sell` market valuation | Market API failures were swallowed and the UI returned to idle with no customer-facing explanation. | Added a calm fallback state: the customer can still submit the request and the specialist will check the market manually. |
| P2 | Header mobile menu | Mobile menu did not expose expanded state and could not be closed with Escape. | Added `aria-expanded`, `aria-controls`, and Escape close handling. |
| P2 | Lead modal feedback | Lead submission success/error states were visually clear but not announced as live status/alert states. | Added `role="status"` for success and `role="alert"` for submission errors. |
| P2 | Test isolation | Lead submission required Telegram env in browser tests. | Added non-production `E2E_LEAD_DELIVERY=success` path so tests exercise the real lead API validation without external delivery. |

## Implemented E2E coverage

The Playwright suite lives in `tests/e2e`.

- `customer-journeys.spec.ts`
  - Homepage navigation and mobile menu Escape behavior.
  - Vehicle detail lead modal submission.
  - Import calculator lead submission.
  - Personalized selection wizard through recommendations and lead submission.
  - Comparison page direct lead flow.
  - Sell-car flow with mocked available market valuation.
  - Sell-car flow with mocked market API failure and fallback state.

- `responsive-routes.spec.ts`
  - Route smoke coverage for all audited routes.
  - Horizontal overflow guard at configured Playwright viewport projects.
  - Browser console/page-error capture for unexpected runtime failures.

## Browser projects

`playwright.config.ts` defines these deterministic viewport projects:

- `chromium-small-mobile`: 320x700.
- `chromium-mobile`: 375x812.
- `chromium-tablet`: 768x1024.
- `chromium-desktop`: 1440x900.

The E2E web server runs `npm run dev -- -p 3100` with:

- `E2E_LEAD_DELIVERY=success`.
- `MARKET_KUFAR_ENABLED=false`.
- Telegram env vars empty.

## External dependency policy

- Kufar/live market calls are not used in browser tests.
- `/api/market/valuation` is mocked in sell-flow tests.
- `/api/leads` is not mocked for normal success tests; it runs server-side validation and returns a deterministic local success in non-production only.
- Telegram delivery is not called in E2E.

## Known limits

- The suite verifies the present product behavior and does not validate live Kufar data quality.
- Dev routes are smoke-tested in the development server. Phase 8.2 also verified production runtime behavior after `next build`/`next start`: `/dev/market` and `/api/dev/market` returned 404.
- Local E2E lead success bypass is rate-limit-exempt only outside production; production still rejects E2E bypass and requires real Telegram configuration.
- Playwright browser installation depends on the local machine being able to download the Chromium bundle.

## Latest Phase 8.2 Run

- `npm run test:e2e`: 64 passed across desktop, tablet, mobile and small-mobile Chromium projects.
- Route overflow smoke coverage remained green after production hardening.
- Customer lead flows remained green after server-side body limits, idempotency and rate limiting.
- Dev-server logs still include non-fatal Next LCP warnings for demo Unsplash vehicle images. The suite passes; revisit after production media replacement.

## Commands

```bash
npm test
npm run lint
npm run build
npm run test:e2e
```

For interactive debugging:

```bash
npm run test:e2e:headed
npm run test:e2e:ui
```
