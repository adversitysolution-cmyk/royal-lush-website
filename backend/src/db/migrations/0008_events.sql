BEGIN;

CREATE TABLE event_venues (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 80),
    name text NOT NULL CHECK (length(btrim(name)) > 0),
    capacity integer NOT NULL CHECK (capacity > 0),
    sort_order integer NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT false
);

CREATE TABLE event_packages (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 80),
    name text NOT NULL CHECK (length(btrim(name)) > 0),
    price_per_day_paise integer NOT NULL CHECK (price_per_day_paise >= 0),
    multi_day_price_per_day_paise integer CHECK (multi_day_price_per_day_paise IS NULL OR multi_day_price_per_day_paise >= 0),
    min_days integer NOT NULL CHECK (min_days >= 1),
    max_days integer NOT NULL CHECK (max_days >= min_days AND max_days <= 14),
    deposit_percent integer NOT NULL CHECK (deposit_percent BETWEEN 0 AND 100),
    inclusions text[] NOT NULL DEFAULT '{}',
    is_active boolean NOT NULL DEFAULT false
);

-- One row per venue per calendar day. Writers lock these rows before saving an active event.
CREATE TABLE event_venue_days (
    venue_id bigint NOT NULL REFERENCES event_venues (id),
    day date NOT NULL,
    PRIMARY KEY (venue_id, day)
);

CREATE TABLE events (
    id uuid PRIMARY KEY,
    reference text NOT NULL UNIQUE CHECK (reference ~ '^EV-[0-9A-HJ-NP-Z]{6}$'),
    title text NOT NULL CHECK (length(btrim(title)) > 0 AND length(title) <= 160),
    event_type text NOT NULL CHECK (event_type IN ('wedding', 'reception', 'sangeet', 'corporate', 'birthday', 'other')),
    package_id bigint NOT NULL REFERENCES event_packages (id),
    venue_id bigint NOT NULL REFERENCES event_venues (id),
    start_date date NOT NULL,
    end_date date NOT NULL,
    days integer NOT NULL CHECK (days >= 1 AND days = end_date - start_date + 1),
    guest_count integer NOT NULL CHECK (guest_count > 0),
    status text NOT NULL CHECK (status IN ('enquiry', 'tentative', 'confirmed', 'completed', 'cancelled')),
    client_name text NOT NULL CHECK (length(btrim(client_name)) > 0),
    client_email text NOT NULL CHECK (client_email = lower(btrim(client_email))),
    client_phone text NOT NULL,
    rooms_blocked integer NOT NULL DEFAULT 0 CHECK (rooms_blocked >= 0),
    timeline jsonb NOT NULL DEFAULT '{}'::jsonb,
    resources text[] NOT NULL DEFAULT '{}',
    total_paise integer NOT NULL CHECK (total_paise >= 0),
    paid_paise integer NOT NULL DEFAULT 0 CHECK (paid_paise >= 0 AND paid_paise <= total_paise),
    notes text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX events_dates_idx ON events (venue_id, start_date, end_date) WHERE status IN ('tentative', 'confirmed');

COMMIT;
