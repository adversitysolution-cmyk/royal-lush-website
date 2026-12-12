BEGIN;

ALTER TABLE room_holds
  ADD COLUMN confirmed_at timestamptz,
  ADD COLUMN confirmed_by uuid REFERENCES staff_users (id),
  ADD CONSTRAINT room_hold_confirmation CHECK (
    (confirmed_at IS NULL AND confirmed_by IS NULL)
    OR (confirmed_at IS NOT NULL AND confirmed_by IS NOT NULL AND confirmed_at < expires_at)
  );

ALTER TABLE room_stay_nights
  DROP CONSTRAINT room_stay_nights_check,
  ADD CONSTRAINT room_stay_nights_expiry_requires_reference
    CHECK (expires_at IS NULL OR hold_reference IS NOT NULL);

CREATE INDEX room_stay_nights_hold_idx ON room_stay_nights (hold_reference) WHERE hold_reference IS NOT NULL;

COMMIT;
