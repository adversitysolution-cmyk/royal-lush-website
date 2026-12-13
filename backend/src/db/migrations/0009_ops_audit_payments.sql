BEGIN;

-- Offline payments (cash, UPI, bank transfer) recorded by staff. Online payments arrive with Razorpay later.
CREATE TABLE ops_payments (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    domain text NOT NULL CHECK (domain IN ('pool', 'event')),
    reference text NOT NULL CHECK (length(reference) BETWEEN 8 AND 12),
    amount_paise integer NOT NULL CHECK (amount_paise > 0),
    method text NOT NULL CHECK (method IN ('upi', 'card', 'netbanking', 'cash', 'bank_transfer')),
    status text NOT NULL DEFAULT 'pending_verification' CHECK (status IN ('pending_verification', 'verified')),
    recorded_by uuid NOT NULL REFERENCES staff_users (id),
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Who changed what in the operations screens. Append-only for the runtime role.
CREATE TABLE staff_audit_log (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor_id uuid REFERENCES staff_users (id),
    action text NOT NULL CHECK (length(action) BETWEEN 3 AND 80),
    entity text NOT NULL CHECK (length(entity) BETWEEN 3 AND 40),
    detail jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX staff_audit_log_created_idx ON staff_audit_log (created_at DESC);

COMMIT;
