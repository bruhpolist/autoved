# Market Observations

AutoVed market valuation is an asking-price estimate based on normalized market observations. It is not a transaction price and not an AutoVed buyout offer.

## Flow

External authorized data source -> provider adapter -> normalized `MarketObservation` -> `MarketObservationRepository` -> valuation service -> `/api/market/valuation` -> `/sell`.

The browser never calls marketplaces directly. The public valuation API accepts one structured `VehicleMarketQuery`; it is not a generic search proxy.

## Ingestion

Authorized JSON imports use:

```bash
MARKET_INGESTION_TOKEN=... npm run market:import -- ./observations.json
MARKET_INGESTION_TOKEN=... npm run market:import -- ./observations.json --dry-run
```

Expected JSON shape:

```json
{
  "providerId": "partner-feed",
  "importedAt": "2026-10-01T00:00:00.000Z",
  "listings": [
    {
      "externalId": "abc-123",
      "make": "BMW",
      "model": "X3",
      "generation": "G01",
      "year": 2021,
      "price": 26000,
      "currency": "USD",
      "mileageKm": 84000,
      "fuelType": "diesel",
      "engineCapacityCc": 1995,
      "powerHp": 190,
      "drivetrain": "all",
      "transmission": "automatic",
      "observedAt": "2026-10-01T00:00:00.000Z"
    }
  ]
}
```

The endpoint is authenticated by `MARKET_INGESTION_TOKEN`. Do not put this token in browser code.

Dry-run mode parses, validates, normalizes prices, and calculates identities, but does not persist observations or ingestion batches.

Partial imports are allowed: valid records are stored and invalid records are reported with safe record-level diagnostics. A fully invalid batch is rejected.

## Durable Store

Production market observations are stored in PostgreSQL through `PostgresMarketObservationRepository`. Domain valuation code depends only on `MarketObservationRepository`; SQL remains in the server repository implementation.

Run the repeatable migration with:

```bash
DATABASE_URL=... npm run market:migrate
```

Tables:

- `market_observations`: normalized comparable observation fields used by valuation.
- `market_price_observations`: lightweight price history. A new point is recorded when the observed price changes; unchanged re-imports do not create duplicate price points.
- `market_ingestion_batches`: internal batch metadata for accepted/rejected/upserted counts.

Indexes:

- `provider_id + external_id` unique where `external_id` exists.
- `provider_id + fingerprint` unique where `external_id` is absent.
- `lower(make), lower(model), year` for valuation lookup.
- `last_observed_at` for freshness and health.
- `generation` and `fuel_type` for future narrower comparable filtering.

Production must not silently use in-memory persistence. If `DATABASE_URL` is missing in production, ingestion returns storage unavailable and valuation returns safe insufficient data.

## Identity And Lifecycle

Observations deduplicate by `providerId + externalId` when available. Without `externalId`, AutoVed builds a deterministic fingerprint from stable normalized fields. The fingerprint does not depend on fetch time, array order, or `observedAt`.

Repeated observations preserve `firstObservedAt` and update `lastObservedAt` plus mutable listing fields such as price and mileage.

AutoVed does not aggressively deduplicate across providers yet. The same physical vehicle may appear in two authorized sources, and both observations are preserved until reliable cross-provider identity is introduced.

## Currency

Market statistics use normalized USD only. USD prices need no FX. EUR/BYN prices require an explicit exchange-rate snapshot. If FX is unavailable, the listing is stored but cannot contribute to USD valuation.

## Freshness

Default freshness:

- `fresh`: observed within 24 hours;
- `aging`: observed within 7 days;
- `stale`: older than 7 days.

Stale-only data does not produce a current market estimate.

Storage retention and valuation freshness are separate. Stale observations remain stored for future history/liquidity work but cannot masquerade as fresh valuation input.

## Provider Boundary

Authorized provider integrations live under `lib/server/market/providers/*`.

There are two server-only provider shapes:

- `MarketFeedProvider`: push/import source, such as an authorized partner JSON export.
- `MarketSearchProvider`: live read-only search provider queried with `VehicleMarketQuery`.

Feed contract:

```ts
interface MarketFeedProvider {
  id: string
  fetchObservations(context): Promise<Record<string, unknown>[]>
}
```

Live search contract:

```ts
interface MarketSearchProvider {
  id: string
  search(query: VehicleMarketQuery): Promise<{
    observations: MarketObservation[]
    diagnostics: MarketProviderDiagnostics
  }>
}
```

Provider-specific DTOs stay inside adapters. Only normalized import payloads or normalized `MarketObservation` cross into the shared pipeline and repository.

`JsonMarketFeedAdapter` supports an authorized partner JSON/export file configured server-side. There is no arbitrary URL import endpoint and no marketplace scraper.

Callable feed sync boundary:

```ts
syncMarketFeedProvider(providerId)
```

It fetches the registered authorized feed, normalizes through ingestion, persists valid observations, records the batch, and reports failures without deleting existing observations. `syncMarketProvider` remains as a compatibility alias.

Live valuation boundary:

```ts
evaluateVehicleMarketForRequest(query)
```

It reads stored observations, optionally searches enabled live providers, deduplicates stored/live observations by existing observation identity, attempts to persist live observations, then runs the unchanged valuation logic. If live search succeeds but persistence fails, the current valuation may still use the freshly fetched normalized observations; the persistence failure is kept as internal diagnostics and is not exposed to customers.

Enabled live providers are selected server-side through `getEnabledMarketSearchProviders()`. Build and runtime work with zero live providers. Future provider flags such as `MARKET_KUFAR_ENABLED=true` must remain server-only and must not use `NEXT_PUBLIC_*`.

## Health

`GET /api/market/health` returns only non-sensitive operational state:

```json
{
  "storage": "available",
  "observationsAvailable": true
}
```

It does not expose listings, provider URLs, credentials, source URLs, or raw database information.

## Railway Setup

1. Provision PostgreSQL in Railway.
2. Expose `DATABASE_URL` to the AutoVed service.
3. Run `DATABASE_URL=... npm run market:migrate`.
4. Configure `MARKET_INGESTION_TOKEN`.
5. Deploy the app.
6. Verify `/api/market/health`.
7. Dry-run the first authorized dataset.
8. Import the authorized dataset with `npm run market:import`.

Required server-only environment:

```bash
DATABASE_URL=...
MARKET_INGESTION_TOKEN=...
MARKET_INGESTION_ENDPOINT=https://your-autoved-service/api/market/observations
```

Future provider credentials must also stay server-only and must not use `NEXT_PUBLIC_*`.

## Future Providers

A future authorized provider should normalize its response into `MarketObservation` or `MarketListing` through an adapter. Do not expose provider raw structures outside the adapter. Do not hardwire undocumented marketplace endpoints into React or domain code.

Intended real-world feed workflow:

AUTHORIZED SOURCE -> provider/export/API/feed -> server provider adapter -> normalized observation import -> durable repository -> valuation service -> `/sell`.

Intended live search workflow:

AUTHORIZED SOURCE -> server live-search adapter -> normalized observations -> durable repository upsert -> stored/live dedupe -> valuation service -> `/sell`.

Live provider failures do not invalidate stored observations, other providers, or the seller lead flow.

## Kufar Live Provider

Kufar is implemented only as a concrete `MarketSearchProvider` under `lib/server/market/providers/kufar/*`. It enters the existing flow through `evaluateVehicleMarketForRequest`; there is no Kufar-specific repository, valuation engine, database table, or customer-facing API.

Enable it explicitly:

```bash
MARKET_KUFAR_ENABLED=true
```

Safe optional limits:

```bash
KUFAR_REQUEST_TIMEOUT_MS=4500
KUFAR_MAX_PAGES=2
KUFAR_PAGE_SIZE=30
KUFAR_MAX_OBSERVATIONS=80
KUFAR_CACHE_TTL_MS=60000
```

Selected endpoint:

```txt
https://api.kufar.by/search-api/v2/search/rendered-paginated
```

Verified request parameters used in production:

| AutoVed field | Kufar parameter | Value format | Status |
| --- | --- | --- | --- |
| passenger car category | `cat` | `2010` | verified |
| make | `cbnd2` | hierarchical make id, e.g. `category_2010.mark_bmw` | verified |
| model | `cmdl2` | hierarchical model id, e.g. `category_2010.mark_bmw.model_x5` | verified |
| year | `rgd` | exact year, e.g. `2020` | verified |
| fuel | `cre` | provider fuel id | verified |
| capacity | `crca` | provider capacity id | verified |
| transmission | `crg` | provider gearbox id | verified |
| drivetrain | `crd` | provider drivetrain id | verified |
| generation | `cgen2` | hierarchical generation id | not used; live verification was not reliable enough |
| mileage | - | - | not used server-side; handled by AutoVed comparable logic |
| power | - | - | not used server-side; normalized only if present |

Year ranges are implemented as bounded exact-year requests because live range encodings were not verified. Generation filtering is intentionally omitted until a reliable taxonomy source and query behavior are verified; AutoVed's existing comparable selection remains responsible for final generation compatibility.

Make and model IDs come from Kufar's public catalog, whose URLs are declared in the listing page's filter schema:

```txt
https://api.kufar.by/catalog/v1/nodes?tag=category_2010&view=taxonomy&with-content=true
https://api.kufar.by/catalog/v1/nodes?tag=<make.value>&view=taxonomy&with-content=true
```

The source-captured snapshot (2026-11-10) includes 157 makes and 278 models for BMW, Toyota, Volkswagen, Skoda, Audi, Nissan and Honda. Models outside that snapshot are resolved from the selected make's current catalog; new makes trigger a refresh of the root catalog. Successful catalog responses are cached for one hour (maximum 100 entries); simultaneous identical requests share one fetch. Catalog calls count toward the provider request budget. IDs retain the provider's original spelling, including mixed case (e.g. Hyundai Grand Santa Fe).

Matching uses exact normalized names and explicit aliases such as VW/Volkswagen, RAV4/RAV 4, BMW 3 Series/3 Серии and Mercedes E-Class/E-Класс. X3, X3 M and iX3 remain separate models. IDs are never constructed from input or guessed with fuzzy matching. Unknown or ambiguous names yield `mapping_unavailable`, with a specific CRM message instead of a generic source failure.

Live verification on 2026-11-10 succeeded for BMW X3 2021, Honda CR-V 2021 and Hyundai Tucson 2021, including full normalization and valuation through an in-memory repository. The exact-year BMW X3 API response contained 24 ads; the provider's widened selection also includes nearby years. Sanitized catalog and BMW X3 response fixtures live in `tests/fixtures/kufar/`; account, contact and image fields are omitted.

Kufar provider behavior:

- server-only requests;
- bounded timeout/retries;
- `Retry-After` handling for 429;
- transient 5xx retry;
- cursor pagination via `cursor=<token>`;
- maximum pages and observations;
- deduplication across pages and search passes by listing id;
- short-lived in-memory cache for equivalent provider requests;
- best-effort persistence through `market_observations`;
- price history through existing `market_price_observations`.

The provider stores public listing URL as internal provenance. It does not collect seller phone numbers, private profile data, cookies, account credentials, CAPTCHA data, or individual listing HTML.

Developer smoke:

```bash
npm run market:kufar:smoke
```

The smoke command runs bounded real searches for BMW X5 2020 and Toyota RAV4 2020, then uses the same valuation path as `/sell`. It prints engineering diagnostics and sanitized vehicle facts only; it does not dump raw response bodies or seller PII.

## Not Implemented Yet

- production marketplace scraper;
- provider credentials;
- price history UI;
- AutoVed buyout price calculation.
