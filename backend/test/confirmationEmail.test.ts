import assert from "node:assert/strict";
import test from "node:test";
import { createResendDelivery } from "../src/modules/notifications/resend.ts";
import { deliverPendingConfirmations, type ConfirmationJob, type ConfirmationOutbox } from "../src/modules/notifications/roomConfirmation.ts";

const job: ConfirmationJob = {
  reference: "RL-TEST",
  recipient: "guest@example.test",
  guest_name: "Test Guest",
  room_name: "Test Suite",
  check_in: "2027-01-02",
  check_out: "2027-01-04",
  attempts: 1,
  lease_token: "fixture-lease",
};

test("confirmation retries use one stable provider key and disclose only stay details", async () => {
  const calls: Array<{ url: string; options?: RequestInit }> = [];
  const send = createResendDelivery(
    { apiKey: "fixture-key", from: "bookings@example.test", replyTo: "support@example.test" },
    async (url, options) => {
      calls.push({ url: String(url), options });
      return calls.length === 1
        ? new Response("fixture-provider-error", { status: 503 })
        : Response.json({ id: "7a42a408-0b57-4feb-9b14-afb4a009b206" });
    },
  );
  assert.deepEqual(await send(job), { accepted: false, retryable: true, code: "provider_http_503" });
  assert.deepEqual(await send(job), { accepted: true, providerId: "7a42a408-0b57-4feb-9b14-afb4a009b206" });
  assert.equal(calls[0].url, "https://api.resend.com/emails");
  assert.equal(calls[0].options?.redirect, "error");
  assert.equal(new Headers(calls[0].options?.headers).get("Idempotency-Key"), "room-confirmation-v1/RL-TEST");
  assert.equal(calls[0].options?.body, calls[1].options?.body);
  const body = JSON.parse(String(calls[0].options?.body));
  assert.deepEqual(body.to, ["guest@example.test"]);
  assert.match(body.text, /Test Suite/);
  assert.doesNotMatch(body.text, /payment|paid|fixture-key/);
});

test("the worker records acceptance separately from a retryable failure", async () => {
  const jobs = [job, { ...job, reference: "RL-SECOND" }];
  const outcomes: string[] = [];
  const outbox: ConfirmationOutbox = {
    async claim() { return jobs.shift() ?? null; },
    async markSent(item) { outcomes.push(`sent ${item.reference}`); },
    async markFailed(item, result) { outcomes.push(`${result.code} ${item.reference}`); },
  };
  await deliverPendingConfirmations(outbox, async ({ reference }) => reference === job.reference
    ? { accepted: false, retryable: true, code: "provider_unreachable" }
    : { accepted: true, providerId: "fixture-receipt" });
  assert.deepEqual(outcomes, ["provider_unreachable RL-TEST", "sent RL-SECOND"]);
});
