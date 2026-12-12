import { rupees } from "../../lib/format";

export const RATE_PLANS = [
  { value: "Standard", label: "Standard" },
  { value: "Breakfast included", label: "Breakfast included" },
];

/** Breakfast add-on per room per night. The sample API doesn't price rate plans, so this is display-only. */
export const BREAKFAST_PER_NIGHT = rupees(500);

export const DEPOSIT_SHARES = [
  { value: 0.25, label: "25% deposit" },
  { value: 0.5, label: "50% deposit" },
  { value: 1, label: "Full amount" },
];

export const WIZARD_METHODS = [
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "cash", label: "Cash" },
  { value: "bank_transfer", label: "Bank transfer" },
];

/** Amount (paise) to take now, rounded to whole rupees. */
export function payNowAmount(total, pay) {
  if (!total || pay.mode !== "now") return 0;
  if (pay.share >= 1) return total;
  return Math.round((total * pay.share) / 100) * 100;
}
