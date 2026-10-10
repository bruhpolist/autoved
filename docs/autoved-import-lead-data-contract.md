# AutoVed Import Lead Data Contract

This document defines the customer-visible data that must survive the `/import` flow from form state to lead delivery.

## Known Vehicle Scenario

When the customer selects `Знаю модель`, the lead snapshot must preserve the exact visible vehicle configuration at the moment the CTA is clicked.

Required mapping:

| UI field | Snapshot path | Notes |
| --- | --- | --- |
| Calculation mode | `snapshot.mode` | `totalBudget` or `vehiclePrice`. |
| Source market | `snapshot.sourceMarket` | `any` means the market is not selected yet. |
| Make | `snapshot.vehicle.make` | Customer-facing make name, not only taxonomy id. |
| Model | `snapshot.vehicle.model` | Customer-facing model name. |
| Year | `snapshot.vehicle.year` | Concrete year selected in the form. |
| Generation | `snapshot.vehicle.generation` | Present only when selected/resolved. |
| Engine type | `snapshot.vehicle.engineType` | One of `any`, `gasoline`, `diesel`, `hybrid`, `electric`. |
| Engine volume | `snapshot.vehicle.engineVolumeLiters` and `snapshot.vehicle.engineCapacityCc` | Manual liters are converted to cc for calculations and lead delivery. |
| Drivetrain preference | `snapshot.vehicle.drivetrainPreference` | `any` means "без предпочтений" and must not be dropped. |
| Mechanical drivetrain | `snapshot.vehicle.drivetrain` | Present only when a concrete drivetrain is selected. |
| Known vehicle price | `snapshot.money.vehiclePriceUsd` | Used only in `vehiclePrice` mode. |
| Comment | `snapshot.comment` and lead `comment` | Must be escaped by Telegram formatting. |

## Discovery Scenario

When the customer selects `Помогите выбрать`, known-model fields must not leak into the lead. Discovery preferences live under `snapshot.discovery`.

The same engine and drivetrain semantics apply:

- `engineType` is the customer preference.
- `engineVolumeLiters` is the customer-entered volume.
- `engineCapacityCc` is the normalized calculation value.
- `drivetrainPreference: "any"` means "без предпочтений".
- `drivetrain` is only a concrete technical drivetrain.

## Pipeline Rule

The source of truth for lead creation is `ActiveImportScenario.leadConfiguration`, produced by `deriveActiveImportScenario`.

Do not reconstruct lead-only fields from `input.vehiclePreference` alone. The calculation input may intentionally omit customer preferences, for example `drivetrainPreference: "any"` is excluded from calculation as a mechanical drivetrain but must remain visible in the lead.

## Delivery Surfaces

The fields above must be preserved through:

1. Client form state in `app/import/page.tsx`.
2. Domain scenario derivation in `lib/domain/calculators/import-scenario.ts`.
3. Snapshot creation in `lib/domain/calculators/import-lead.ts`.
4. Lead modal summary in `lib/domain/leads/summary.ts`.
5. Server validation in `lib/server/leads/validation.ts`.
6. Telegram formatting in `lib/server/leads/formatters/telegram.ts`.

## Regression Coverage

Unit coverage:

- `import lead snapshot preserves reported BMW X5 hybrid manual configuration end to end`
- `import lead snapshot reflects latest visible manual configuration after changes`

E2E coverage:

- `import lead preserves known model manual configuration in submitted payload`
- `import lead submits latest visible manual configuration after edits`

These tests assert the submitted `/api/leads` payload, not only the visible modal text.
