BEGIN;

ALTER TABLE staff_users
  ADD COLUMN mfa_seed text,
  ADD COLUMN mfa_version integer NOT NULL DEFAULT 0 CHECK (mfa_version >= 0),
  ADD COLUMN mfa_last_step bigint CHECK (mfa_last_step >= 0);

-- Sessions issued before this migration did not verify a second factor.
DELETE FROM staff_sessions;
ALTER TABLE staff_sessions ADD COLUMN mfa_version integer NOT NULL CHECK (mfa_version >= 0);

COMMIT;
