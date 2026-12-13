BEGIN;

-- Sellable pool products: day passes (per person) and private pool parties (flat, whole slot).
CREATE TABLE pool_products (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 80),
    kind text NOT NULL CHECK (kind IN ('day_pass', 'party')),
    name text NOT NULL CHECK (length(btrim(name)) > 0),
    adult_price_paise integer CHECK (adult_price_paise >= 0),
    child_price_paise integer CHECK (child_price_paise >= 0),
    child_max_age integer CHECK (child_max_age IS NULL OR child_max_age BETWEEN 0 AND 17),
    flat_price_paise integer CHECK (flat_price_paise >= 0),
    is_active boolean NOT NULL DEFAULT false,
    CHECK (
        (kind = 'day_pass' AND adult_price_paise IS NOT NULL AND child_price_paise IS NOT NULL AND flat_price_paise IS NULL)
        OR (kind = 'party' AND flat_price_paise IS NOT NULL AND adult_price_paise IS NULL AND child_price_paise IS NULL)
    )
);

-- Time slots with the capacity that can be sold for each visit.
CREATE TABLE pool_slots (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 80),
    label text NOT NULL CHECK (length(btrim(label)) > 0),
    starts_at time NOT NULL,
    ends_at time NOT NULL CHECK (ends_at > starts_at),
    capacity integer NOT NULL CHECK (capacity > 0),
    sort_order integer NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT false
);

-- One row per slot per visit date. Writers lock this row (FOR UPDATE) before changing capacity,
-- so two staff members can never oversell the same slot.
CREATE TABLE pool_slot_days (
    slot_id bigint NOT NULL REFERENCES pool_slots (id),
    visit_date date NOT NULL,
    PRIMARY KEY (slot_id, visit_date)
);

CREATE TABLE pool_reservations (
    id uuid PRIMARY KEY,
    reference text NOT NULL UNIQUE CHECK (reference ~ '^PP-[0-9A-HJ-NP-Z]{6}$'),
    product_id bigint NOT NULL REFERENCES pool_products (id),
    kind text NOT NULL CHECK (kind IN ('day_pass', 'party')),
    slot_id bigint NOT NULL,
    visit_date date NOT NULL,
    adults integer NOT NULL DEFAULT 0 CHECK (adults >= 0),
    children integer NOT NULL DEFAULT 0 CHECK (children >= 0),
    party_guests integer CHECK (party_guests IS NULL OR party_guests > 0),
    guest_name text NOT NULL CHECK (length(btrim(guest_name)) > 0),
    guest_email text NOT NULL CHECK (guest_email = lower(btrim(guest_email))),
    guest_phone text NOT NULL,
    total_paise integer NOT NULL CHECK (total_paise >= 0),
    paid_paise integer NOT NULL DEFAULT 0 CHECK (paid_paise >= 0 AND paid_paise <= total_paise),
    status text NOT NULL CHECK (status IN ('confirmed', 'completed', 'cancelled', 'no_show')),
    notes text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (slot_id, visit_date) REFERENCES pool_slot_days (slot_id, visit_date),
    CHECK ((kind = 'party') = (party_guests IS NOT NULL)),
    CHECK (kind = 'party' OR (party_guests IS NULL AND adults + children > 0))
);

CREATE INDEX pool_reservations_day_idx ON pool_reservations (visit_date, slot_id) WHERE status IN ('confirmed', 'completed');

COMMIT;
