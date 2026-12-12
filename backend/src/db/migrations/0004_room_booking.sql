BEGIN;

CREATE TABLE room_checkout_rules (
    room_type_id bigint PRIMARY KEY REFERENCES room_types (id),
    max_guests integer NOT NULL CHECK (max_guests >= 1),
    min_nights integer NOT NULL CHECK (min_nights BETWEEN 1 AND 31),
    max_nights integer NOT NULL CHECK (max_nights BETWEEN min_nights AND 31),
    is_open boolean NOT NULL DEFAULT false
);

CREATE TABLE room_nightly_rates (
    room_type_id bigint NOT NULL REFERENCES room_checkout_rules (room_type_id),
    stay_date date NOT NULL,
    price_paise integer NOT NULL CHECK (price_paise >= 0),
    PRIMARY KEY (room_type_id, stay_date)
);

CREATE TABLE room_quotes (
    id uuid PRIMARY KEY,
    room_type_id bigint NOT NULL REFERENCES room_checkout_rules (room_type_id),
    check_in date NOT NULL,
    check_out date NOT NULL CHECK (check_out > check_in),
    adults integer NOT NULL CHECK (adults > 0),
    children integer NOT NULL CHECK (children >= 0),
    nightly_prices integer[] NOT NULL,
    expires_at timestamptz NOT NULL
);

CREATE TABLE room_holds (
    reference text PRIMARY KEY,
    quote_id uuid NOT NULL UNIQUE REFERENCES room_quotes (id),
    idempotency_hash text NOT NULL UNIQUE,
    request_hash text NOT NULL,
    special_requests text,
    response jsonb NOT NULL,
    expires_at timestamptz NOT NULL
);

CREATE TABLE room_stay_nights (
    room_unit_id bigint NOT NULL REFERENCES room_units (id),
    stay_date date NOT NULL,
    hold_reference text REFERENCES room_holds (reference),
    expires_at timestamptz,
    PRIMARY KEY (room_unit_id, stay_date),
    CHECK ((hold_reference IS NULL) = (expires_at IS NULL))
);

CREATE INDEX room_quotes_expiry_idx ON room_quotes (expires_at);
CREATE INDEX room_holds_expiry_idx ON room_holds (expires_at);
CREATE INDEX room_stay_nights_expiry_idx ON room_stay_nights (expires_at);

COMMIT;
