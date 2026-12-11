# AutoVed Buyout Business Rules

## Confirmed Existing Product Behavior

- `/sell` collects vehicle identity, mileage, owner-reported condition, documents status, and seller intent.
- Seller intent currently distinguishes direct sale and trade-in interest.
- Market valuation is an asking-price market orientation based on comparable listings when enough evidence exists.
- A market valuation is not an AutoVed purchase offer.
- Leads are submitted through the unified lead pipeline and can include market context when available.
- If market evidence is insufficient, the lead can still be submitted for specialist review.
- Automatic AutoVed monetary offer calculation is disabled until business policy is approved.

## Business Decisions Still Required

### Acquisition models

Decision needed: Does AutoVed buy vehicles directly, sell on commission, support trade-in, or use several models?

Why it matters: Each model has different economics, risk, customer copy, and specialist workflow.

Status: unconfirmed.

Affected areas: offer domain, `/sell` copy, lead routing, future staff workflow.

Safe current behavior: Treat sell and trade-in as request intents and route both to specialist review.

### Capital and payment timing

Decision needed: Does AutoVed use its own capital, and is payment immediate, after inspection, or after resale?

Why it matters: Payment timing affects offer validity, risk, and customer promise.

Status: unconfirmed.

Affected areas: offer policy, customer copy, future offer states.

Safe current behavior: Do not promise immediate buyout or payment terms.

### Resale price basis

Decision needed: How is expected resale price determined?

Why it matters: Asking-price market estimates may differ from achievable resale proceeds.

Status: unconfirmed.

Affected areas: economics model, market valuation interpretation, specialist review.

Safe current behavior: Show market orientation only; do not convert median to buyout amount.

### Expense categories

Decision needed: Which expenses are normally incurred before resale?

Why it matters: Repairs, preparation, diagnostics, logistics, administrative costs, holding costs, and risk reserves must not be double counted.

Status: unconfirmed.

Affected areas: offer economics policy and future calculation.

Safe current behavior: Keep all commercial cost categories unavailable unless explicitly supplied.

### Inspection and diagnostics

Decision needed: Who pays for diagnostics and inspection?

Why it matters: It affects offer amount, customer expectations, and lead copy.

Status: unconfirmed.

Affected areas: offer requirements, customer communication.

Safe current behavior: Specialist verification required; no automatic fee assumptions.

### Repair estimates

Decision needed: How are repair expenses estimated and approved?

Why it matters: Owner-reported condition is not enough for monetary deductions.

Status: unconfirmed.

Affected areas: offer readiness, economics, future inspection workflow.

Safe current behavior: Condition issues create specialist review requirements only.

### Acceptance limits

Decision needed: Are vehicles with serious accident history accepted?

Why it matters: Some vehicles may require rejection, commission sale, or special pricing.

Status: unconfirmed.

Affected areas: offer policy, lead triage.

Safe current behavior: Do not block lead submission; flag for specialist verification.

### Document/legal blockers

Decision needed: Which document or legal issues block a transaction?

Why it matters: Legal blockers may prevent buyout or trade-in.

Status: unconfirmed.

Affected areas: offer readiness, future approval workflow.

Safe current behavior: Document nuances require specialist review.

### Profit and margin

Decision needed: What target profit is expected for local buyout, and is there a minimum absolute profit?

Why it matters: This is the core buyout economics rule.

Status: unconfirmed.

Affected areas: offer policy, economics calculation, future approval.

Safe current behavior: Automatic offer calculation disabled. No placeholder such as `$1,500`.

### Price bands and liquidity

Decision needed: Are there different policies for inexpensive and expensive cars, and how are slow-moving vehicles treated?

Why it matters: Risk and holding cost may vary by price segment and liquidity.

Status: unconfirmed.

Affected areas: offer policy, future scoring.

Safe current behavior: No liquidity discount or risk reserve is applied automatically.

### Approval and validity

Decision needed: Who approves a final offer, and how long is it valid?

Why it matters: A presented offer needs authority, timestamp, and expiration policy.

Status: unconfirmed.

Affected areas: offer state machine, future staff UI, customer communication.

Safe current behavior: Do not mark offers approved or presented automatically.

### Trade-in economics

Decision needed: Does trade-in use different economics from direct buyout?

Why it matters: Trade-in may include a broader vehicle purchase transaction and cannot reuse direct buyout assumptions.

Status: unconfirmed.

Affected areas: offer policy, lead routing, customer copy.

Safe current behavior: Preserve trade-in intent but do not calculate trade-in credit.

### Commission/consignment

Decision needed: Are there situations where AutoVed offers commission sale instead of buyout?

Why it matters: Commission sale has different ownership, payment, and customer expectations.

Status: unconfirmed.

Affected areas: acquisition path model, future customer options.

Safe current behavior: Keep commission/consignment as a domain-supported future path, not a public promise.

### Remote preliminary price

Decision needed: Can a preliminary price be provided remotely before inspection?

Why it matters: This determines whether an automated or semi-automated monetary offer can ever be shown.

Status: unconfirmed.

Affected areas: `/sell` result, offer API, lead copy.

Safe current behavior: Say that AutoVed will prepare an individual proposal after review.

### Customer-facing wording

Decision needed: What wording is acceptable for customer-facing offers?

Why it matters: Copy must avoid guarantees and unsupported commercial promises.

Status: unconfirmed.

Affected areas: `/sell`, lead modal, future offer presentation.

Safe current behavior: Use restrained language: market orientation plus individual proposal after checking condition and documents.

## Future Implementation Options

- Add an approved server-side `OfferPolicy` only after business owner confirmation.
- Add specialist-facing workflow states without exposing internal economics to customers.
- Add a monetary offer calculation only for fully supplied, verified inputs.
- Add offer validity and approval metadata once approval authority and validity period are confirmed.
- Keep direct buyout, trade-in, and commission sale as separate acquisition paths.

## Phase 8.0 Experimental Implementation

Phase 8.0 adds an engineering simulation engine, not an approved business policy.

Implemented engineering model:

- deterministic internal formula: expected resale proceeds minus verified costs, risk reserve, and target contribution;
- integer USD cents for calculation;
- explicit conservative/base/optimistic scenarios;
- explicit states for calculable, warning, missing-input, specialist-blocked, invalid, and non-viable scenarios;
- developer-only `/dev/offers` workspace and `/api/dev/offers` endpoint;
- synthetic policies and presets clearly labelled as not approved.

Experimental assumptions:

- resale proceeds may be based on synthetic market realization factors or manual developer input;
- preparation, inspection, administrative, holding, repair, risk, and contribution amounts are developer-entered scenario inputs;
- risk reserve is explicit and never inferred from condition labels.

Confirmed business rules unchanged:

- `/sell` does not show a buyout price;
- market valuation is not a buyout offer;
- sell leads do not create `AutoVedOffer`;
- Telegram notifications do not present experimental amounts as approved offers;
- direct buyout and trade-in remain separate acquisition paths.

Unconfirmed commercial decisions remain unresolved:

- target margin/profit;
- accepted risk levels;
- repair estimation rules;
- inspection/payment timing;
- trade-in economics;
- approver authority;
- offer validity period;
- customer-facing offer wording.
