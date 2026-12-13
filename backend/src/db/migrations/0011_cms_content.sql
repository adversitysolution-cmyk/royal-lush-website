BEGIN;

-- Content the owner edits in the admin portal for pool products, banquet venues and packages.
ALTER TABLE pool_products
  ADD COLUMN description text NOT NULL DEFAULT '',
  ADD COLUMN highlights text[] NOT NULL DEFAULT '{}',
  ADD COLUMN image_url text CHECK (image_url IS NULL OR image_url ~ '^https://'),
  ADD COLUMN image_alt text NOT NULL DEFAULT '',
  ADD COLUMN sort_order integer NOT NULL DEFAULT 0;

ALTER TABLE event_venues
  ADD COLUMN description text NOT NULL DEFAULT '',
  ADD COLUMN image_url text CHECK (image_url IS NULL OR image_url ~ '^https://'),
  ADD COLUMN image_alt text NOT NULL DEFAULT '';

ALTER TABLE event_packages
  ADD COLUMN description text NOT NULL DEFAULT '',
  ADD COLUMN image_url text CHECK (image_url IS NULL OR image_url ~ '^https://'),
  ADD COLUMN image_alt text NOT NULL DEFAULT '',
  ADD COLUMN sort_order integer NOT NULL DEFAULT 0;

-- Website photo gallery, grouped by the section of the site that shows it.
CREATE TABLE gallery_images (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    section text NOT NULL CHECK (section IN ('home', 'rooms', 'pool', 'banquet', 'about')),
    url text NOT NULL CHECK (url ~ '^https://'),
    alt text NOT NULL DEFAULT '',
    sort_order integer NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true
);
CREATE INDEX gallery_images_section_idx ON gallery_images (section, sort_order) WHERE is_active;

COMMIT;
