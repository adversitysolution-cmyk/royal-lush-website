import { confirmationMessage, type ConfirmationEmail, type SendOutcome } from "./roomConfirmation.ts";

type Settings = { apiKey: string; from: string; replyTo?: string };

export function createResendDelivery(settings: Settings, request: typeof fetch = fetch) {
  return async (email: ConfirmationEmail): Promise<SendOutcome> => {
    const message = confirmationMessage(email);
    let response: Response;
    try {
      response = await request("https://api.resend.com/emails", {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(15_000),
        headers: {
          Authorization: `Bearer ${settings.apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `room-confirmation-v1/${email.reference}`,
        },
        body: JSON.stringify({
          from: settings.from,
          to: [email.recipient],
          reply_to: settings.replyTo,
          ...message,
        }),
      });
    } catch {
      return { accepted: false, retryable: true, code: "provider_unreachable" };
    }
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      return {
        accepted: false,
        retryable: response.status === 409 || response.status === 429 || response.status >= 500,
        code: `provider_http_${response.status}`,
      };
    }

    const result = await response.json().catch(() => null);
    if (typeof result?.id !== "string" || !/^[0-9a-f-]{36}$/i.test(result.id)) {
      return { accepted: false, retryable: true, code: "provider_receipt_missing" };
    }
    return { accepted: true, providerId: result.id };
  };
}
