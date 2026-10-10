# AutoVed Offer Engine V1

Phase 8.0 adds a deterministic preliminary buyout simulation engine. It is an engineering tool for scenario testing, not an approved AutoVed commercial policy.

## Concepts

- `MarketValuation`: evidence-based asking-price context from comparable listings.
- `ExpectedResaleProceeds`: an explicit assumption about what AutoVed might realize after resale.
- `PreliminaryBuyoutSimulation`: internal arithmetic under a selected experimental policy and explicit inputs.
- `AutoVedOffer`: a future approved commercial proposal. Phase 8.0 does not create this.

`marketMedian` is not treated as a buyout offer, and `PreliminaryBuyoutSimulation` is not an approved offer.

## Formula

For each explicit scenario:

```text
maximumAcquisitionBudget =
  expectedResaleProceeds
  - totalVerifiedCosts
  - riskReserve
  - targetContribution
```

Negative or zero acquisition budgets are returned as non-viable states. They are not clamped to zero and are not presented as offers.

## Money

The engine uses integer minor units: USD cents.

Rounding:

- input parsing accepts whole dollars or two decimals;
- invalid, non-finite, negative, or very large values are rejected;
- scenario acquisition budgets are rounded down to the policy increment;
- currencies are checked before arithmetic;
- USD is the only enabled currency for Phase 8.0 simulations.

## Cost Categories

Supported categories include:

- vehicle preparation;
- repairs;
- inspection;
- transport;
- administrative;
- holding;
- risk reserve;
- target contribution;
- other verified cost.

Unknown is different from verified zero. Required unknown inputs block or invalidate the scenario instead of silently becoming zero.

## Risk Treatment

Risk is explicit. The engine does not convert seller condition labels into automatic monetary deductions.

Examples:

- serious accident history creates specialist verification requirements;
- document uncertainty blocks simulation use until reviewed;
- low market confidence creates warnings;
- any monetary reserve must come from a policy or developer input.

## Policy Versioning

Phase 8.0 defines experimental policies only:

- `autoved-experimental-direct-buyout-v1`;
- `autoved-experimental-trade-in-v1`.

They are labelled as synthetic examples and set `approvedForAutomaticCalculation: false`. They are allowed for simulation but not for approved offer creation.

## Simulation Eligibility

The engine returns clear states:

- `calculable`;
- `calculable_with_warnings`;
- `manual_resale_required`;
- `blocked_specialist_verification`;
- `non_viable`;
- `invalid`.

Market confidence, freshness, query specificity, seller condition, document status, cost completeness, and currency safety all affect the state.

## Scenarios

Each run supports:

- conservative;
- base;
- optimistic.

Each scenario has explicit resale proceeds. Market valuation bounds are not treated as guaranteed resale outcomes. A policy or developer input must define the resale assumption.

## Development Workspace

`/dev/offers` is available only outside production. It lets developers:

- choose a market calibration vehicle;
- load live market valuation;
- select a synthetic scenario preset;
- run the simulation explicitly with `Рассчитать сценарий`;
- compare the two most recent simulation runs;
- inspect assumptions, costs, risk reserve, target contribution, warnings, missing inputs, and approval boundaries.

`/api/dev/offers` follows the same production guard as `/api/dev/market`.

## Approval Boundary

To convert a simulation into an approved customer offer, AutoVed still needs:

- approved business policy;
- verified vehicle identity and condition;
- required cost estimates;
- authorized approver;
- explicit approval action;
- validity period and customer-facing conditions.

No Phase 8.0 code performs that conversion.

## Trade-In

Trade-in is represented as a separate acquisition path and policy boundary. It does not reuse direct-buyout economics as a customer offer and does not calculate the difference to a replacement vehicle.

## Known Limitations

- No customer-facing monetary offer.
- No approval workflow.
- No staff CRM.
- No simulation persistence.
- No new marketplace provider.
- Synthetic presets are for development testing only.

## Testing

Use:

```text
npm test
npm run lint
npm run build
MARKET_KUFAR_ENABLED=true npm run market:kufar:smoke
```

For manual checks, open `/dev/offers`, run multiple presets, and verify `/sell` still does not show simulation amounts.
