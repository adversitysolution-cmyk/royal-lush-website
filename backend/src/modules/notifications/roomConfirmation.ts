export type ConfirmationEmail = {
  reference: string;
  recipient: string;
  guest_name: string;
  room_name: string;
  check_in: string;
  check_out: string;
};

export type ConfirmationJob = ConfirmationEmail & {
  attempts: number;
  lease_token: string;
};

export type SendOutcome =
  | { accepted: true; providerId: string }
  | { accepted: false; retryable: boolean; code: string };

export type ConfirmationOutbox = {
  claim(): Promise<ConfirmationJob | null>;
  markSent(job: ConfirmationJob, providerId: string): Promise<void>;
  markFailed(job: ConfirmationJob, outcome: Extract<SendOutcome, { accepted: false }>): Promise<void>;
};

const dateFormat = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", dateStyle: "long" });

function dateLabel(date: string) {
  return dateFormat.format(new Date(`${date}T00:00:00Z`));
}

export function confirmationMessage(email: ConfirmationEmail) {
  return {
    subject: `Your Royal Lush stay is confirmed · ${email.reference}`,
    text: [
      `Hello ${email.guest_name},`,
      "",
      "Your room reservation at The Royal Lush is confirmed.",
      "",
      `Booking reference: ${email.reference}`,
      `Room type: ${email.room_name}`,
      `Check-in: ${dateLabel(email.check_in)}`,
      `Check-out: ${dateLabel(email.check_out)}`,
      "",
      "Please keep your booking reference handy. For questions about your stay, reply to this email.",
      "",
      "The Royal Lush team",
    ].join("\n"),
  };
}

export async function deliverPendingConfirmations(
  outbox: ConfirmationOutbox,
  send: (job: ConfirmationJob) => Promise<SendOutcome>,
  limit = 10,
  stopping = () => false,
) {
  for (let processed = 0; processed < limit && !stopping(); processed++) {
    const job = await outbox.claim();
    if (!job) break;

    const outcome = await send(job);
    if (outcome.accepted) await outbox.markSent(job, outcome.providerId);
    else await outbox.markFailed(job, outcome);
  }
}
