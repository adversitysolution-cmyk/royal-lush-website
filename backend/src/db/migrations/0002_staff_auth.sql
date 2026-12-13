BEGIN;

CREATE TABLE staff_users (
    id uuid PRIMARY KEY,
    email text NOT NULL UNIQUE CHECK (email = lower(btrim(email)) AND length(email) <= 254),
    name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
    role text NOT NULL CHECK (role IN ('owner', 'manager', 'reception', 'accounts', 'content_editor')),
    password_hash text NOT NULL,
    is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE staff_sessions (
    token_hash bytea PRIMARY KEY CHECK (octet_length(token_hash) = 32),
    staff_id uuid NOT NULL REFERENCES staff_users (id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL
);

CREATE INDEX staff_sessions_staff_idx ON staff_sessions (staff_id);
CREATE INDEX staff_sessions_expires_idx ON staff_sessions (expires_at);

COMMIT;
