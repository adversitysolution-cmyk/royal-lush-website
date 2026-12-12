import { HiOutlineBanknotes, HiOutlineBuildingStorefront, HiOutlineEnvelope, HiOutlineInformationCircle } from "react-icons/hi2";
import { cx, formatMoney } from "../../lib/format";
import { ErrorNote, Segmented } from "../ui";
import { DEPOSIT_SHARES, WIZARD_METHODS, payNowAmount } from "./pricing";

function ModeCard({ value, current, onChange, icon: Icon, title, children, disabled }) {
  const on = current === value;
  return (
    <label
      className={cx(
        "flex gap-3 rounded-2xl border bg-white p-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest-600",
        on ? "border-forest-700 ring-2 ring-forest-700/25" : "border-line",
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-forest-50/50"
      )}
    >
      <input type="radio" name="payMode" value={value} checked={on} disabled={disabled} onChange={() => onChange(value)} className="mt-1 h-4 w-4 accent-forest-700" />
      <span className="min-w-0">
        <span className="flex items-center gap-2 font-medium text-ink">
          <Icon aria-hidden className="text-lg text-forest-700" /> {title}
        </span>
        <span className="mt-1 block text-sm text-muted">{children}</span>
      </span>
    </label>
  );
}

export default function StepPayment({ pay, setPay, total, email, canCollect, error }) {
  const now = payNowAmount(total, pay);
  return (
    <div className="flex flex-col gap-5">
      <fieldset className="grid gap-3 md:grid-cols-2">
        <legend className="mb-2 text-sm font-medium text-ink">When does the guest pay?</legend>
        <ModeCard value="now" current={pay.mode} onChange={(m) => setPay((p) => ({ ...p, mode: m }))} icon={HiOutlineBanknotes} title="Take payment now" disabled={!canCollect}>
          {canCollect ? "Record a deposit or the full amount received at the desk or over the phone." : "Your role can't record payments — Reception or Accounts collects it."}
        </ModeCard>
        <ModeCard value="desk" current={pay.mode} onChange={(m) => setPay((p) => ({ ...p, mode: m }))} icon={HiOutlineBuildingStorefront} title="Pay at check-in">
          Booking is confirmed now; the full {formatMoney(total)} is collected on arrival.
        </ModeCard>
      </fieldset>

      {pay.mode === "now" && canCollect && (
        <div className="flex flex-col gap-4 rounded-2xl bg-page p-4">
          <div>
            <p className="mb-2 text-sm font-medium text-ink">Amount</p>
            <Segmented
              label="Amount to collect"
              value={pay.share}
              onChange={(v) => setPay((p) => ({ ...p, share: v }))}
              options={DEPOSIT_SHARES.map((d) => ({ value: d.value, label: `${d.label} · ${formatMoney(payNowAmount(total, { mode: "now", share: d.value }))}` }))}
            />
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-ink">Method</p>
            <Segmented label="Payment method" value={pay.method} onChange={(v) => setPay((p) => ({ ...p, method: v }))} options={WIZARD_METHODS} />
          </div>
          <p className="flex items-start gap-2 text-sm text-muted">
            <HiOutlineInformationCircle aria-hidden className="mt-0.5 shrink-0 text-forest-700" />
            {pay.method === "cash" || pay.method === "bank_transfer"
              ? `Record ${formatMoney(now)} only once the cash is in hand or the transfer shows in the bank. Accounts verifies it before it counts as received.`
              : `Take ${formatMoney(now)} on the card terminal / UPI QR first, then confirm here. The receipt goes into the booking's payment history.`}
          </p>
        </div>
      )}

      <p className="flex items-start gap-2 rounded-2xl border border-line bg-white p-4 text-sm text-ink">
        <HiOutlineEnvelope aria-hidden className="mt-0.5 shrink-0 text-lg text-forest-700" />
        <span>
          On confirming, a booking confirmation with the reference, stay details and amount due is emailed to <strong className="[overflow-wrap:anywhere] font-medium">{email}</strong>. Email is our only guest channel — no SMS or WhatsApp.
        </span>
      </p>
      <ErrorNote error={error} />
    </div>
  );
}
