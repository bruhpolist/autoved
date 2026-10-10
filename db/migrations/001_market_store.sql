CREATE TABLE IF NOT EXISTS market_observations (
  id text PRIMARY KEY,
  provider_id text NOT NULL,
  external_id text,
  fingerprint text NOT NULL,
  make text NOT NULL,
  model text NOT NULL,
  generation text,
  year integer NOT NULL,
  fuel_type text,
  engine_capacity_cc integer,
  power_hp integer,
  drivetrain text,
  transmission text,
  original_price_amount numeric NOT NULL,
  original_price_currency text NOT NULL,
  normalized_usd numeric,
  fx_snapshot_date timestamptz,
  mileage_km integer,
  seller_type text,
  location text,
  source_url text,
  published_at timestamptz,
  first_observed_at timestamptz NOT NULL,
  last_observed_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS market_observations_provider_external_uidx
  ON market_observations (provider_id, external_id)
  WHERE external_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS market_observations_provider_fingerprint_uidx
  ON market_observations (provider_id, fingerprint)
  WHERE external_id IS NULL;

CREATE INDEX IF NOT EXISTS market_observations_lookup_idx
  ON market_observations (lower(make), lower(model), year);

CREATE INDEX IF NOT EXISTS market_observations_last_observed_idx
  ON market_observations (last_observed_at);

CREATE INDEX IF NOT EXISTS market_observations_generation_idx
  ON market_observations (generation);

CREATE INDEX IF NOT EXISTS market_observations_fuel_type_idx
  ON market_observations (fuel_type);

CREATE TABLE IF NOT EXISTS market_price_observations (
  id bigserial PRIMARY KEY,
  market_observation_id text NOT NULL REFERENCES market_observations (id) ON DELETE CASCADE,
  original_price_amount numeric NOT NULL,
  original_price_currency text NOT NULL,
  normalized_usd numeric,
  fx_snapshot_date timestamptz,
  observed_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS market_price_observations_value_uidx
  ON market_price_observations (
    market_observation_id,
    original_price_amount,
    original_price_currency,
    COALESCE(normalized_usd, -1),
    observed_at
  );

CREATE TABLE IF NOT EXISTS market_ingestion_batches (
  id text PRIMARY KEY,
  provider_id text,
  started_at timestamptz NOT NULL,
  completed_at timestamptz NOT NULL,
  received_count integer NOT NULL,
  accepted_count integer NOT NULL,
  rejected_count integer NOT NULL,
  inserted_count integer NOT NULL,
  updated_count integer NOT NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS market_ingestion_batches_provider_idx
  ON market_ingestion_batches (provider_id, completed_at);
