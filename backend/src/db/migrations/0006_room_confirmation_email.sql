BEGIN;

CREATE TABLE room_confirmation_emails (
    reference text PRIMARY KEY REFERENCES room_holds (reference),
    status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sending', 'sent', 'failed')),
    next_attempt_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    first_attempt_at timestamptz,
    lease_token uuid,
    lease_until timestamptz,
    sent_at timestamptz,
    provider_id text,
    failure_code text,
    CHECK (
        (status = 'sending' AND lease_token IS NOT NULL AND lease_until IS NOT NULL)
        OR (status <> 'sending' AND lease_token IS NULL AND lease_until IS NULL)
    ),
    CHECK (
        (status = 'sent' AND sent_at IS NOT NULL AND provider_id IS NOT NULL)
        OR (status <> 'sent' AND sent_at IS NULL AND provider_id IS NULL)
    )
);

CREATE INDEX room_confirmation_emails_ready_idx ON room_confirmation_emails (next_attempt_at)
    WHERE status IN ('queued', 'sending');

CREATE VIEW room_confirmation_email_payloads AS
SELECT e.reference,
    h.response #>> '{guest,email}' AS recipient,
    h.response #>> '{guest,name}' AS guest_name,
    h.response #>> '{items,0,label}' AS room_name,
    q.check_in::text AS check_in, q.check_out::text AS check_out
FROM room_confirmation_emails e
JOIN room_holds h ON h.reference = e.reference
JOIN room_quotes q ON q.id = h.quote_id
WHERE e.status = 'sending' AND h.confirmed_at IS NOT NULL;

COMMIT;
