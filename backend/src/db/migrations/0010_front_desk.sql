BEGIN;

-- Housekeeping state for each room: ready for a guest, needs cleaning, or being cleaned.
ALTER TABLE room_units
  ADD COLUMN housekeeping text NOT NULL DEFAULT 'clean'
    CHECK (housekeeping IN ('clean', 'dirty', 'cleaning'));

-- Check-in and check-out for a confirmed booking. Each event records who did it.
ALTER TABLE room_holds
  ADD COLUMN checked_in_at timestamptz,
  ADD COLUMN checked_in_by uuid REFERENCES staff_users (id),
  ADD COLUMN checked_out_at timestamptz,
  ADD COLUMN checked_out_by uuid REFERENCES staff_users (id),
  ADD CONSTRAINT room_hold_check_in_out CHECK (
    (checked_in_at IS NULL) = (checked_in_by IS NULL)
    AND (checked_out_at IS NULL) = (checked_out_by IS NULL)
    AND (checked_out_at IS NULL OR checked_in_at IS NOT NULL)
    AND (checked_in_at IS NULL OR checked_out_at IS NULL OR checked_in_at <= checked_out_at)
  );

COMMIT;
