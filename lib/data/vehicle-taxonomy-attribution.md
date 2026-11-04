# Vehicle Taxonomy Data

AutoVed uses a local normalized snapshot generated from the
`gor3a/vehicle-makes-models` project:

https://github.com/gor3a/vehicle-makes-models

The source data is licensed under the Open Database License 1.0
(`ODbL-1.0`) according to the repository `LICENSE-DATA` file. The upstream
project attributes autoevolution.com as the source of the underlying
make/model/generation/engine data.

## Local Adaptation

The generator in `scripts/update-vehicle-taxonomy.mjs` reads the upstream
tier-3 JSON dataset:

`make -> model -> generation -> engine`

It writes:

- `lib/data/vehicle-taxonomy.json` — small make/model index and counts;
- `public/vehicle-taxonomy/<make>.json` — make-specific chunks with models,
  generations, and engine variants.

This keeps the initial application bundle from including the full engine
database. The import form loads a make-specific local JSON chunk only after a
make is selected.

## Normalization

AutoVed domain types are provider-agnostic. React components consume
`VehicleMake`, `VehicleModel`, `VehicleGeneration`, and
`VehicleEngineVariant`, not raw third-party JSON.

Exact duplicate engine variants within the same generation are removed using
the normalized tuple:

`label | fuelType | cylinders | displacementCc | powerHp | torqueNm | transmission | drivetrain`

No aggressive merging is performed because similarly named engines may be
genuinely different variants.

## Update Process

To refresh the local snapshot:

```bash
node scripts/update-vehicle-taxonomy.mjs
```

For an already downloaded upstream file:

```bash
node scripts/update-vehicle-taxonomy.mjs --input=/path/to/all.json --license-input=/path/to/LICENSE-DATA
```

The generated taxonomy is used for customer input convenience only. Vehicle
facts are not customs proof and must be verified against documents for the
concrete vehicle before purchase.
