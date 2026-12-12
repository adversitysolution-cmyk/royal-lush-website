import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import type { ConfirmationEmail, ConfirmationOutbox } from "./roomConfirmation.ts";

const attemptsLimit = 6;

export function createConfirmationOutbox(db: Pool): ConfirmationOutbox {
  return {
    async claim() {
      await db.query(`
        UPDATE room_confirmation_emails
        SET status = 'failed', failure_code = 'retry_window_closed', lease_token = NULL, lease_until = NULL
        WHERE (status = 'queued' OR (status = 'sending' AND lease_until <= CURRENT_TIMESTAMP))
          AND (attempts >= $1 OR first_attempt_at <= CURRENT_TIMESTAMP - INTERVAL '12 hours')
      `, [attemptsLimit]);

      const lease = randomUUID();
      const { rows } = await db.query<{ reference: string; attempts: number }>(`
        WITH next_job AS (
          SELECT reference FROM room_confirmation_emails
          WHERE (status = 'queued' OR (status = 'sending' AND lease_until <= CURRENT_TIMESTAMP))
            AND next_attempt_at <= CURRENT_TIMESTAMP AND attempts < $1
            AND (first_attempt_at IS NULL OR first_attempt_at > CURRENT_TIMESTAMP - INTERVAL '12 hours')
          ORDER BY next_attempt_at, reference
          LIMIT 1
          FOR UPDATE SKIP LOCKED
        )
        UPDATE room_confirmation_emails e
        SET status = 'sending', attempts = e.attempts + 1,
          first_attempt_at = COALESCE(e.first_attempt_at, CURRENT_TIMESTAMP),
          lease_token = $2, lease_until = CURRENT_TIMESTAMP + INTERVAL '1 minute'
        FROM next_job
        WHERE e.reference = next_job.reference
        RETURNING e.reference, e.attempts
      `, [attemptsLimit, lease]);
      const job = rows[0];
      if (!job) return null;

      const { rows: payloads } = await db.query<ConfirmationEmail>(`
        SELECT reference, recipient, guest_name, room_name, check_in, check_out
        FROM room_confirmation_email_payloads
        WHERE reference = $1
      `, [job.reference]);
      if (!payloads[0]) throw new Error("Confirmation email has no booking payload");
      return { ...payloads[0], attempts: job.attempts, lease_token: lease };
    },
    async markSent(job, providerId) {
      await db.query(`
        UPDATE room_confirmation_emails
        SET status = 'sent', provider_id = $3, sent_at = CURRENT_TIMESTAMP, failure_code = NULL,
          lease_token = NULL, lease_until = NULL
        WHERE reference = $1 AND lease_token = $2 AND status = 'sending'
      `, [job.reference, job.lease_token, providerId]);
    },
    async markFailed(job, outcome) {
      const retry = outcome.retryable && job.attempts < attemptsLimit;
      const delay = 30 * (2 ** (job.attempts - 1));
      await db.query(`
        UPDATE room_confirmation_emails
        SET status = $3, next_attempt_at = CURRENT_TIMESTAMP + $4::integer * INTERVAL '1 second',
          failure_code = $5, lease_token = NULL, lease_until = NULL
        WHERE reference = $1 AND lease_token = $2 AND status = 'sending'
      `, [job.reference, job.lease_token, retry ? "queued" : "failed", delay, outcome.code]);
    },
  };
}
