BEGIN;

-- Enquiries from the website: contact form, pool enquiries and banquet enquiries.
-- Stored so no message is lost, and listed for the team to follow up.
CREATE TABLE enquiries (
    id uuid PRIMARY KEY,
    kind text NOT NULL CHECK (kind IN ('contact', 'pool', 'banquet')),
    name text NOT NULL CHECK (length(btrim(name)) > 0 AND length(name) <= 120),
    email text NOT NULL CHECK (length(email) <= 254 AND email = lower(btrim(email))),
    phone text CHECK (phone IS NULL OR length(phone) <= 20),
    subject text NOT NULL DEFAULT '' CHECK (length(subject) <= 200),
    message text NOT NULL DEFAULT '' CHECK (length(message) <= 2000),
    details jsonb NOT NULL DEFAULT '{}'::jsonb,
    handled boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX enquiries_created_idx ON enquiries (created_at DESC);

COMMIT;
