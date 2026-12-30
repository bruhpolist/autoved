CREATE TABLE crm_users (
  id uuid PRIMARY KEY, username text NOT NULL UNIQUE, password_hash text NOT NULL,
  active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE crm_sessions (
  token_hash text PRIMARY KEY, user_id uuid NOT NULL REFERENCES crm_users(id),
  expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON crm_sessions(expires_at);
CREATE TABLE crm_vehicles (
  id text PRIMARY KEY, slug text NOT NULL UNIQUE, draft jsonb NOT NULL,
  published jsonb, visible boolean NOT NULL DEFAULT false,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz, CHECK (NOT visible OR published IS NOT NULL)
);
CREATE TABLE crm_audit (
  id bigserial PRIMARY KEY, actor_id uuid REFERENCES crm_users(id),
  entity_type text NOT NULL, entity_id text NOT NULL, action text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON crm_audit(entity_type, entity_id, created_at DESC);
CREATE TABLE crm_media (
  id uuid PRIMARY KEY, owner_id uuid NOT NULL REFERENCES crm_users(id),
  mime text NOT NULL CHECK (mime IN ('image/jpeg','image/png','image/webp')),
  bytes bytea NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (octet_length(bytes) <= 8388608)
);
CREATE TABLE crm_clients (
  id uuid PRIMARY KEY, name text NOT NULL, phone text NOT NULL, telegram text,
  notes text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON crm_clients(phone);
CREATE TABLE crm_delivery_receipts (
  request_key text PRIMARY KEY, payload_hash text NOT NULL, lead jsonb NOT NULL,
  provider jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE crm_leads (
  id uuid PRIMARY KEY, request_key text NOT NULL UNIQUE, data jsonb NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','in_progress','waiting_client','processed')),
  assignee_id uuid REFERENCES crm_users(id), client_id uuid REFERENCES crm_clients(id),
  received_at timestamptz NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON crm_leads(received_at DESC);
CREATE TABLE crm_lead_comments (
  id bigserial PRIMARY KEY, lead_id uuid NOT NULL REFERENCES crm_leads(id),
  actor_id uuid NOT NULL REFERENCES crm_users(id), text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE crm_content (
  id text PRIMARY KEY, kind text NOT NULL CHECK(kind IN ('delivery','article')),
  draft jsonb NOT NULL, published jsonb, visible boolean NOT NULL DEFAULT false,
  version integer NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (NOT visible OR published IS NOT NULL)
);
CREATE TABLE crm_settings (
  id text PRIMARY KEY CHECK(id='site'), data jsonb NOT NULL,
  version integer NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now()
);
