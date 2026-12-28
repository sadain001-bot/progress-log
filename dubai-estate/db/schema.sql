-- =====================================================================
-- Dubai Real Estate Intelligence Platform — PostgreSQL 15+ / PostGIS 3
-- Production schema. Mirrors src/lib/types.ts.
-- Every business record carries provenance: data_source_id, verification,
-- is_demo and updated_at, so the UI can label verified / indicative /
-- estimated / demo / unavailable data.
-- =====================================================================
BEGIN;

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;   -- fuzzy search / autocomplete
CREATE EXTENSION IF NOT EXISTS citext;    -- case-insensitive emails

-- ---------- Enumerations ----------
CREATE TYPE verification_level AS ENUM ('verified','indicative','estimated','demo','unavailable');
CREATE TYPE transaction_type   AS ENUM ('sale','rent');
CREATE TYPE property_type      AS ENUM ('apartment','villa','townhouse','penthouse','commercial','studio');
CREATE TYPE completion_status  AS ENUM ('ready','off-plan');
CREATE TYPE furnishing_type    AS ENUM ('furnished','unfurnished','semi-furnished');
CREATE TYPE listing_status     AS ENUM ('draft','pending','published','archived','rejected');
CREATE TYPE building_type      AS ENUM ('residential-tower','mid-rise','villa-cluster','townhouse-cluster','mixed-use','commercial-tower');
CREATE TYPE project_status     AS ENUM ('launched','under-construction','completed','master-community');
CREATE TYPE enquiry_type       AS ENUM ('enquiry','viewing','callback');
CREATE TYPE enquiry_status     AS ENUM ('new','contacted','closed');
CREATE TYPE submission_status  AS ENUM ('pending','approved','rejected');
CREATE TYPE market_basis       AS ENUM ('asking','transaction');   -- never blended
CREATE TYPE market_scope       AS ENUM ('city','community','building');

-- ---------- Reference: data sources ----------
CREATE TABLE data_sources (
  id            text PRIMARY KEY,
  name          text NOT NULL,
  kind          text NOT NULL CHECK (kind IN ('official','licensed','platform','open-data','demo')),
  description   text,
  url           text,
  licence       text NOT NULL,
  status        text NOT NULL CHECK (status IN ('active','integration-ready','requires-agreement','demo')),
  last_updated  timestamptz
);

-- ---------- Identity & access ----------
CREATE TABLE roles (
  id          text PRIMARY KEY,               -- super_admin, admin, property_manager, agent, content_manager, user
  label       text NOT NULL,
  permissions text[] NOT NULL DEFAULT '{}'
);

CREATE TABLE agencies (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL,
  orn        text NOT NULL UNIQUE,            -- RERA Office Registration Number
  licence_expiry date,
  is_demo    boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE agents (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id   uuid NOT NULL REFERENCES agencies(id) ON DELETE RESTRICT,
  name        text NOT NULL,
  phone       text NOT NULL CHECK (phone ~ '^\+?[0-9 ]{7,20}$'),
  whatsapp    text,
  email       citext NOT NULL,
  brn         text NOT NULL UNIQUE,           -- RERA Broker Registration Number
  brn_expiry  date,
  languages   text[] NOT NULL DEFAULT '{}',
  active      boolean NOT NULL DEFAULT true,
  is_demo     boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),   -- = auth.users.id when using Supabase Auth
  name          text NOT NULL,
  email         citext NOT NULL UNIQUE,
  password_hash text,                                         -- NULL when an external IdP (Supabase Auth) is used
  role_id       text NOT NULL DEFAULT 'user' REFERENCES roles(id),
  agent_id      uuid REFERENCES agents(id) ON DELETE SET NULL,
  active        boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz,
  CONSTRAINT agent_role_requires_agent CHECK (role_id <> 'agent' OR agent_id IS NOT NULL)
);

-- ---------- Geography ----------
CREATE TABLE areas (                          -- top-level grouping (e.g. "Mohammed Bin Rashid City")
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug      text NOT NULL UNIQUE,
  name      text NOT NULL,
  boundary  geometry(MultiPolygon, 4326)
);

CREATE TABLE communities (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  area_id               uuid REFERENCES areas(id) ON DELETE SET NULL,
  slug                  text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  name                  text NOT NULL,
  tagline               text,
  description           text,
  center                geometry(Point, 4326) NOT NULL,
  boundary              geometry(MultiPolygon, 4326),
  boundary_verification verification_level NOT NULL DEFAULT 'estimated',
  lifestyle             text,
  characteristics       text[] NOT NULL DEFAULT '{}',
  major_roads           text[] NOT NULL DEFAULT '{}',
  connectivity          text[] NOT NULL DEFAULT '{}',
  transport             text[] NOT NULL DEFAULT '{}',
  rental_demand         text CHECK (rental_demand IN ('high','moderate','emerging')),
  investment_highlights text[] NOT NULL DEFAULT '{}',
  investment_risks      text[] NOT NULL DEFAULT '{}',
  featured              boolean NOT NULL DEFAULT false,
  image_url             text,
  data_source_id        text NOT NULL REFERENCES data_sources(id),
  verification          verification_level NOT NULL DEFAULT 'indicative',
  is_demo               boolean NOT NULL DEFAULT false,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT center_in_dubai CHECK (ST_X(center) BETWEEN 54.8 AND 55.7 AND ST_Y(center) BETWEEN 24.6 AND 25.45)
);
CREATE INDEX communities_boundary_gix ON communities USING gist (boundary);
CREATE INDEX communities_name_trgm   ON communities USING gin (name gin_trgm_ops);

-- ---------- Developers / projects / buildings ----------
CREATE TABLE developers (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug           text NOT NULL UNIQUE,
  name           text NOT NULL,
  short_name     text,
  description    text,
  founded        text,
  headquarters   text,
  website        text,
  logo_url       text,
  partnership    text NOT NULL DEFAULT 'none' CHECK (partnership IN ('none','official')),  -- never imply a partnership
  is_fictional   boolean NOT NULL DEFAULT false,
  data_source_id text NOT NULL REFERENCES data_sources(id),
  verification   verification_level NOT NULL DEFAULT 'indicative',
  is_demo        boolean NOT NULL DEFAULT false,
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX developers_name_trgm ON developers USING gin (name gin_trgm_ops);

CREATE TABLE developer_communities (          -- areas of operation (M:N)
  developer_id uuid NOT NULL REFERENCES developers(id) ON DELETE CASCADE,
  community_id uuid NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  PRIMARY KEY (developer_id, community_id)
);

CREATE TABLE projects (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                text NOT NULL UNIQUE,
  name                text NOT NULL,
  developer_id        uuid NOT NULL REFERENCES developers(id) ON DELETE RESTRICT,   -- 1 developer : N projects
  community_id        uuid NOT NULL REFERENCES communities(id) ON DELETE RESTRICT,
  description         text,
  status              project_status NOT NULL,
  status_verification verification_level NOT NULL DEFAULT 'indicative',
  handover_year       smallint CHECK (handover_year BETWEEN 1970 AND 2050),
  location            geometry(Point, 4326),
  property_types      property_type[] NOT NULL DEFAULT '{}',
  is_real_reference   boolean NOT NULL DEFAULT false,
  rera_project_no     text,
  image_url           text,
  data_source_id      text NOT NULL REFERENCES data_sources(id),
  verification        verification_level NOT NULL DEFAULT 'indicative',
  is_demo             boolean NOT NULL DEFAULT false,
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (developer_id, name)
);
CREATE INDEX projects_location_gix ON projects USING gist (location);

CREATE TABLE buildings (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                        text NOT NULL UNIQUE,
  name                        text NOT NULL,
  community_id                uuid NOT NULL REFERENCES communities(id) ON DELETE RESTRICT,  -- 1 community : N buildings
  project_id                  uuid REFERENCES projects(id) ON DELETE SET NULL,              -- 1 project : N buildings
  developer_id                uuid REFERENCES developers(id) ON DELETE SET NULL,
  location                    geometry(Point, 4326) NOT NULL,
  footprint                   geometry(Polygon, 4326),
  location_verification       verification_level NOT NULL DEFAULT 'indicative',
  building_type               building_type NOT NULL,
  completion_status           completion_status NOT NULL,
  completion_year             smallint CHECK (completion_year BETWEEN 1960 AND 2050),
  floors                      smallint CHECK (floors BETWEEN 1 AND 250),
  units_total                 integer CHECK (units_total > 0),
  description                 text,
  amenities                   text[] NOT NULL DEFAULT '{}',
  parking                     text,
  service_charge_psf          numeric(8,2) CHECK (service_charge_psf >= 0),
  service_charge_verification verification_level NOT NULL DEFAULT 'unavailable',
  transport                   text[] NOT NULL DEFAULT '{}',
  landmarks                   text[] NOT NULL DEFAULT '{}',
  data_source_id              text NOT NULL REFERENCES data_sources(id),
  verification                verification_level NOT NULL DEFAULT 'indicative',
  is_demo                     boolean NOT NULL DEFAULT false,
  created_at                  timestamptz NOT NULL DEFAULT now(),
  updated_at                  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (community_id, name)                -- duplicate-building guard
);
CREATE INDEX buildings_location_gix ON buildings USING gist (location);
CREATE INDEX buildings_community_idx ON buildings (community_id);
CREATE INDEX buildings_name_trgm ON buildings USING gin (name gin_trgm_ops);

CREATE TABLE building_images (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id uuid NOT NULL REFERENCES buildings(id) ON DELETE CASCADE,
  url         text NOT NULL,
  is_illustrative boolean NOT NULL DEFAULT true,
  sort_order  smallint NOT NULL DEFAULT 0
);

-- Duplicate-building guard: no two buildings of the same type within 15 m of each other
CREATE OR REPLACE FUNCTION prevent_near_duplicate_building() RETURNS trigger AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM buildings b WHERE b.id <> NEW.id AND b.building_type = NEW.building_type
             AND ST_DWithin(b.location::geography, NEW.location::geography, 15)) THEN
    RAISE EXCEPTION 'Possible duplicate building within 15 m of %', NEW.name USING ERRCODE = 'unique_violation';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
CREATE TRIGGER buildings_near_duplicate BEFORE INSERT OR UPDATE OF location ON buildings
  FOR EACH ROW EXECUTE FUNCTION prevent_near_duplicate_building();

-- ---------- Amenities ----------
CREATE TABLE amenities (
  id       smallserial PRIMARY KEY,
  code     text NOT NULL UNIQUE,
  label    text NOT NULL,
  category text
);

-- ---------- Listings ----------
CREATE TABLE properties (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference         text NOT NULL UNIQUE CHECK (reference ~ '^DXB-[SR]-[0-9]+$'),   -- public ID used in URLs
  title             text NOT NULL,
  description       text NOT NULL,
  transaction       transaction_type NOT NULL,
  property_type     property_type NOT NULL,
  completion        completion_status NOT NULL,
  status            listing_status NOT NULL DEFAULT 'pending',
  price_aed         numeric(14,2) NOT NULL CHECK (price_aed > 0),        -- rent = annual
  bedrooms          smallint NOT NULL CHECK (bedrooms BETWEEN 0 AND 10),
  bathrooms         smallint NOT NULL CHECK (bathrooms BETWEEN 1 AND 12),
  size_sqft         numeric(10,2) NOT NULL CHECK (size_sqft BETWEEN 100 AND 200000),
  price_per_sqft    numeric(12,2) GENERATED ALWAYS AS (price_aed / size_sqft) STORED,
  furnishing        furnishing_type NOT NULL DEFAULT 'unfurnished',
  floor             smallint,
  view              text,
  parking_spaces    smallint NOT NULL DEFAULT 0,
  condition         text,
  available_from    date,
  handover_date     text,
  cheques_accepted  smallint,
  community_id      uuid NOT NULL REFERENCES communities(id) ON DELETE RESTRICT,
  building_id       uuid REFERENCES buildings(id) ON DELETE RESTRICT,                   -- 1 building : N listings
  developer_id      uuid REFERENCES developers(id) ON DELETE SET NULL,
  agent_id          uuid NOT NULL REFERENCES agents(id) ON DELETE RESTRICT,
  location          geometry(Point, 4326) NOT NULL,
  floor_plan_url    text,
  video_url         text,
  permit_number     text,                                                 -- DLD Trakheesi advertising permit
  permit_verified   boolean NOT NULL DEFAULT false,
  permit_expiry     date,
  listed_at         timestamptz NOT NULL DEFAULT now(),
  views             integer NOT NULL DEFAULT 0,
  data_source_id    text NOT NULL REFERENCES data_sources(id),
  verification      verification_level NOT NULL DEFAULT 'indicative',
  is_demo           boolean NOT NULL DEFAULT false,
  created_by        uuid REFERENCES users(id),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  -- Regulatory control: a real listing cannot be published without a permit
  CONSTRAINT publish_requires_permit CHECK (status <> 'published' OR is_demo OR permit_number IS NOT NULL),
  -- Unverified listings can never be labelled verified
  CONSTRAINT verified_requires_permit CHECK (verification <> 'verified' OR permit_verified),
  CONSTRAINT no_offplan_rent CHECK (NOT (transaction = 'rent' AND completion = 'off-plan'))
);
CREATE INDEX properties_search_idx    ON properties (status, transaction, community_id, property_type, bedrooms, price_aed);
CREATE INDEX properties_building_idx  ON properties (building_id) WHERE status = 'published';
CREATE INDEX properties_location_gix  ON properties USING gist (location);
CREATE INDEX properties_listed_idx    ON properties (listed_at DESC);
CREATE INDEX properties_title_trgm    ON properties USING gin (title gin_trgm_ops);
-- Duplicate-listing guard: one live listing per permit
CREATE UNIQUE INDEX properties_permit_live_uq ON properties (permit_number) WHERE status IN ('pending','published') AND permit_number IS NOT NULL;

CREATE TABLE property_images (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES properties(id) ON DELETE CASCADE,   -- 1 property : N images
  url         text NOT NULL,
  storage_key text,
  width       integer,
  height      integer,
  sort_order  smallint NOT NULL DEFAULT 0,
  is_illustrative boolean NOT NULL DEFAULT false,
  uploaded_by uuid REFERENCES users(id),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX property_images_property_idx ON property_images (property_id, sort_order);

CREATE TABLE property_features (
  property_id uuid NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  feature     text NOT NULL,
  PRIMARY KEY (property_id, feature)
);

CREATE TABLE building_amenities (
  building_id uuid NOT NULL REFERENCES buildings(id) ON DELETE CASCADE,
  amenity_id  smallint NOT NULL REFERENCES amenities(id),
  PRIMARY KEY (building_id, amenity_id)
);

CREATE TABLE price_history (
  id          bigserial PRIMARY KEY,
  property_id uuid NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  price_aed   numeric(14,2) NOT NULL CHECK (price_aed > 0),
  changed_at  timestamptz NOT NULL DEFAULT now(),
  changed_by  uuid REFERENCES users(id)
);
CREATE INDEX price_history_property_idx ON price_history (property_id, changed_at);

-- Every price change is captured automatically
CREATE OR REPLACE FUNCTION log_price_change() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.price_aed IS DISTINCT FROM OLD.price_aed THEN
    INSERT INTO price_history (property_id, price_aed) VALUES (NEW.id, NEW.price_aed);
  END IF;
  RETURN NULL;
END $$ LANGUAGE plpgsql;
CREATE TRIGGER properties_price_history AFTER INSERT OR UPDATE OF price_aed ON properties
  FOR EACH ROW EXECUTE FUNCTION log_price_change();

-- ---------- Official / market data (kept separate from asking data) ----------
CREATE TABLE property_transactions (            -- DLD registered sales — only from authorised feeds
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dld_transaction_no text UNIQUE,
  transaction_date   date NOT NULL,
  procedure          text,                         -- e.g. Sale, Mortgage, Gift
  community_id       uuid REFERENCES communities(id),
  building_id        uuid REFERENCES buildings(id),
  project_id         uuid REFERENCES projects(id),
  property_type      property_type,
  bedrooms           smallint,
  size_sqft          numeric(10,2),
  amount_aed         numeric(16,2) NOT NULL CHECK (amount_aed > 0),
  is_offplan         boolean,
  data_source_id     text NOT NULL REFERENCES data_sources(id),
  verification       verification_level NOT NULL DEFAULT 'verified',
  imported_at        timestamptz NOT NULL DEFAULT now(),
  import_log_id      uuid
);
CREATE INDEX property_transactions_scope_idx ON property_transactions (community_id, building_id, transaction_date);

CREATE TABLE rental_records (                   -- Ejari registered contracts — authorised feeds only
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ejari_no        text UNIQUE,
  contract_start  date NOT NULL,
  contract_end    date,
  community_id    uuid REFERENCES communities(id),
  building_id     uuid REFERENCES buildings(id),
  property_type   property_type,
  bedrooms        smallint,
  size_sqft       numeric(10,2),
  annual_rent_aed numeric(14,2) NOT NULL CHECK (annual_rent_aed > 0),
  data_source_id  text NOT NULL REFERENCES data_sources(id),
  verification    verification_level NOT NULL DEFAULT 'verified',
  imported_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE market_statistics (
  id               bigserial PRIMARY KEY,
  scope            market_scope NOT NULL,
  scope_id         uuid,                          -- NULL for city
  basis            market_basis NOT NULL,         -- asking vs transaction never mixed
  period           text NOT NULL CHECK (period ~ '^[0-9]{4}-(Q[1-4]|[0-1][0-9])$'),
  avg_sale_psf     numeric(10,2),
  avg_sale_price   numeric(14,2),
  avg_annual_rent  numeric(14,2),
  gross_yield_pct  numeric(5,2),
  sample_size      integer,
  data_source_id   text NOT NULL REFERENCES data_sources(id),
  verification     verification_level NOT NULL,
  is_demo          boolean NOT NULL DEFAULT false,
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (scope, scope_id, basis, period),
  CONSTRAINT verified_needs_transaction_basis CHECK (verification <> 'verified' OR basis = 'transaction')
);

-- ---------- Engagement ----------
CREATE TABLE property_enquiries (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id    uuid REFERENCES properties(id) ON DELETE SET NULL,      -- 1 property : N enquiries
  building_id    uuid REFERENCES buildings(id) ON DELETE SET NULL,
  user_id        uuid REFERENCES users(id) ON DELETE SET NULL,
  name           text NOT NULL,
  email          citext NOT NULL,
  phone          text,
  message        text NOT NULL CHECK (length(message) <= 2000),
  type           enquiry_type NOT NULL DEFAULT 'enquiry',
  preferred_date date,
  status         enquiry_status NOT NULL DEFAULT 'new',
  consent_at     timestamptz NOT NULL,             -- PDPL consent evidence
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX enquiries_status_idx ON property_enquiries (status, created_at DESC);

CREATE TABLE favourites (                         -- saved properties & buildings
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       text NOT NULL CHECK (kind IN ('property','building')),
  ref_id     uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, kind, ref_id)
);
CREATE VIEW saved_properties AS SELECT user_id, ref_id AS property_id, created_at FROM favourites WHERE kind = 'property';

CREATE TABLE saved_searches (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name            text NOT NULL,
  query           jsonb NOT NULL,
  alert_email     boolean NOT NULL DEFAULT true,
  last_checked_at timestamptz NOT NULL DEFAULT now(),
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE property_submissions (               -- Sell form → approval queue
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status                submission_status NOT NULL DEFAULT 'pending',
  owner_name            text NOT NULL,
  owner_email           citext NOT NULL,
  owner_phone           text NOT NULL,
  transaction           transaction_type NOT NULL,
  property_type         property_type NOT NULL,
  community_id          uuid NOT NULL REFERENCES communities(id),
  building_name         text,
  price_aed             numeric(14,2) NOT NULL CHECK (price_aed > 0),
  bedrooms              smallint NOT NULL,
  bathrooms             smallint NOT NULL,
  size_sqft             numeric(10,2) NOT NULL,
  description           text NOT NULL,
  permit_number         text,
  title_deed_ref        text,
  image_urls            text[] NOT NULL DEFAULT '{}',
  review_note           text,
  reviewed_by           uuid REFERENCES users(id),
  reviewed_at           timestamptz,
  published_property_id uuid REFERENCES properties(id),
  consent_at            timestamptz NOT NULL,
  created_at            timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT rejection_needs_note CHECK (status <> 'rejected' OR review_note IS NOT NULL)
);

-- ---------- Governance ----------
CREATE TABLE data_import_logs (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity          text NOT NULL,
  file_name       text NOT NULL,
  file_sha256     text,
  data_source_id  text NOT NULL REFERENCES data_sources(id),
  rows_total      integer NOT NULL,
  rows_imported   integer NOT NULL,
  rows_rejected   integer NOT NULL,
  errors          jsonb NOT NULL DEFAULT '[]',
  actor_id        uuid REFERENCES users(id),
  created_at      timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE property_transactions ADD CONSTRAINT property_transactions_import_fk FOREIGN KEY (import_log_id) REFERENCES data_import_logs(id);

CREATE TABLE audit_logs (
  id          bigserial PRIMARY KEY,
  at          timestamptz NOT NULL DEFAULT now(),
  actor_id    uuid REFERENCES users(id),
  actor_email citext,
  action      text NOT NULL,
  entity      text NOT NULL,
  entity_id   text NOT NULL,
  detail      text,
  before      jsonb,
  after       jsonb,
  ip          inet
);
CREATE INDEX audit_logs_at_idx ON audit_logs (at DESC);
CREATE INDEX audit_logs_entity_idx ON audit_logs (entity, entity_id);
-- Append-only: block UPDATE / DELETE on the audit trail
CREATE OR REPLACE FUNCTION audit_logs_immutable() RETURNS trigger AS $$
BEGIN RAISE EXCEPTION 'audit_logs is append-only'; END $$ LANGUAGE plpgsql;
CREATE TRIGGER audit_logs_no_update BEFORE UPDATE OR DELETE ON audit_logs FOR EACH ROW EXECUTE FUNCTION audit_logs_immutable();

-- ---------- Analytics views ----------
CREATE VIEW v_community_asking_stats AS
SELECT c.id AS community_id, c.slug,
       count(p.id) FILTER (WHERE p.transaction = 'sale') AS sale_count,
       count(p.id) FILTER (WHERE p.transaction = 'rent') AS rent_count,
       avg(p.price_aed)      FILTER (WHERE p.transaction = 'sale' AND p.property_type <> 'commercial') AS avg_sale_price,
       avg(p.price_per_sqft) FILTER (WHERE p.transaction = 'sale' AND p.property_type <> 'commercial') AS avg_sale_psf,
       avg(p.price_aed)      FILTER (WHERE p.transaction = 'rent' AND p.property_type <> 'commercial') AS avg_annual_rent,
       100 * avg(p.price_per_sqft) FILTER (WHERE p.transaction = 'rent' AND p.property_type <> 'commercial')
           / NULLIF(avg(p.price_per_sqft) FILTER (WHERE p.transaction = 'sale' AND p.property_type <> 'commercial'), 0) AS est_gross_yield_pct
FROM communities c
LEFT JOIN properties p ON p.community_id = c.id AND p.status = 'published'
GROUP BY c.id, c.slug;

COMMIT;
