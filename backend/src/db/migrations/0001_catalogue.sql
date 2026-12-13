BEGIN;

CREATE TABLE room_types (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 80),
    name text NOT NULL CHECK (length(btrim(name)) > 0),
    tagline text,
    description text NOT NULL DEFAULT '',
    bed_type text,
    max_adults integer NOT NULL CHECK (max_adults > 0),
    max_children integer NOT NULL CHECK (max_children >= 0),
    from_price_paise integer NOT NULL CHECK (from_price_paise >= 0),
    cover_image_url text NOT NULL CHECK (cover_image_url ~ '^https://'),
    cover_image_alt text NOT NULL DEFAULT '',
    amenities text[] NOT NULL DEFAULT '{}',
    included text[] NOT NULL DEFAULT '{}',
    sort_order integer NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT false
);

CREATE TABLE room_type_images (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    room_type_id bigint NOT NULL REFERENCES room_types (id) ON DELETE CASCADE,
    url text NOT NULL CHECK (url ~ '^https://'),
    alt text NOT NULL DEFAULT '',
    sort_order integer NOT NULL DEFAULT 0,
    UNIQUE (room_type_id, url)
);

CREATE TABLE room_units (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    room_type_id bigint NOT NULL REFERENCES room_types (id),
    code text NOT NULL UNIQUE CHECK (length(btrim(code)) > 0),
    floor text,
    status text NOT NULL CHECK (status IN ('active', 'maintenance', 'retired'))
);

CREATE INDEX room_units_type_idx ON room_units (room_type_id);

COMMIT;
