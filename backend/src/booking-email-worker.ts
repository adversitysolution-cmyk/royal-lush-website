import pg from "pg";
import { createConfirmationOutbox } from "./modules/notifications/outbox.ts";
import { createResendDelivery } from "./modules/notifications/resend.ts";
import { deliverPendingConfirmations } from "./modules/notifications/roomConfirmation.ts";

const connectionString = process.env.BOOKING_EMAIL_DATABASE_URL;
const apiKey = process.env.RESEND_API_KEY;
const from = process.env.EMAIL_FROM;
if (!connectionString || !apiKey || !from) {
  throw new Error("BOOKING_EMAIL_DATABASE_URL, RESEND_API_KEY and EMAIL_FROM are required for the email worker");
}

const pool = new pg.Pool({
  connectionString, max: 1, connectionTimeoutMillis: 5_000, statement_timeout: 5_000,
});
pool.on("error", () => console.error("An idle confirmation email database connection failed"));

let stopping = false;
const stop = () => { stopping = true; };
process.once("SIGINT", stop);
process.once("SIGTERM", stop);

try {
  await deliverPendingConfirmations(
    createConfirmationOutbox(pool),
    createResendDelivery({ apiKey, from, replyTo: process.env.EMAIL_REPLY_TO || undefined }),
    10,
    () => stopping,
  );
} catch {
  console.error("Confirmation email worker could not finish this batch.");
  process.exitCode = 1;
} finally {
  await pool.end();
}
