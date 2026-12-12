import { useState } from "react";
import { recordPayment } from "../../api";
import { useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { formatFullDate } from "../../lib/dates";
import { formatMoney } from "../../lib/format";
import { Drawer, Button, Field, Select, inputClass, ErrorNote, useToast } from "../ui";
import { STREAM } from "./utils";

const METHODS = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI (scanned at desk)" },
  { value: "card", label: "Card (POS terminal)" },
  { value: "bank_transfer", label: "Bank transfer / NEFT" },
];

/** Record a verified offline payment against an outstanding balance. `item` from listOutstanding(). */
export default function RecordPaymentDrawer({ item, onClose }) {
  return (
    <Drawer open={Boolean(item)} onClose={onClose} title={item ? `Record payment for ${item.reference}` : ""} width="w-[440px]">
      {item && <Form key={item.reference} item={item} onClose={onClose} />}
    </Drawer>
  );
}

function Form({ item, onClose }) {
  const { user, can } = useRole();
  const toast = useToast();
  const save = useMutation(recordPayment);
  const [amount, setAmount] = useState(String(Math.round(item.balance / 100)));
  const [method, setMethod] = useState("cash");
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);

  const paise = Math.round(Number(amount) * 100);
  const amountErr = !amount || !Number.isFinite(paise) || paise <= 0 ? "Enter an amount greater than zero." : paise > item.balance ? `The balance is ${formatMoney(item.balance)} — record no more than that.` : null;
  const noteErr = method !== "cash" && note.trim().length < 4 ? "Add the UPI / POS / bank reference so Accounts can match it." : null;

  const submit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (amountErr || noteErr) return;
    try {
      await save.run(item.reference, { amount: paise, method, note: note.trim() || undefined }, `${user.name} (${user.label})`);
      toast(`${formatMoney(paise)} recorded on ${item.reference}${can("payments.verify") ? "" : " — Accounts will verify it"}`);
      onClose();
    } catch {
      /* shown below */
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="pr-12">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">{STREAM[item.domain]} · {item.reference}</p>
        <h2 className="mt-1 text-[26px] leading-tight text-forest-900">Record payment</h2>
        <p className="mt-1 text-sm text-muted">
          {item.guest?.name} · {item.title} · {formatFullDate(item.start)}
        </p>
      </div>
      <dl className="grid grid-cols-3 gap-2 rounded-2xl bg-white p-4 text-sm ring-1 ring-line">
        <div>
          <dt className="text-muted">Total</dt>
          <dd className="font-medium text-ink">{formatMoney(item.total)}</dd>
        </div>
        <div>
          <dt className="text-muted">Paid</dt>
          <dd className="font-medium text-ink">{formatMoney(item.paid)}</dd>
        </div>
        <div>
          <dt className="text-muted">Balance</dt>
          <dd className="font-medium text-st-hold">{formatMoney(item.balance)}</dd>
        </div>
      </dl>
      <Field label="Amount received (₹)" error={touched ? amountErr : null}>
        {(a) => <input {...a} type="number" inputMode="numeric" min="1" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />}
      </Field>
      <Field label="Method">{(a) => <Select {...a} value={method} onChange={(e) => setMethod(e.target.value)} options={METHODS} />}</Field>
      <Field label={method === "cash" ? "Note (optional)" : "Transaction reference"} hint="Online payments through Razorpay are recorded automatically — use this only for money received at the desk or by bank transfer." error={touched ? noteErr : null}>
        {(a) => <input {...a} value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} placeholder={method === "cash" ? "e.g. Cash received at check-in" : "e.g. UTR 4021 7781 2290"} />}
      </Field>
      <p className="rounded-xl bg-st-hold-bg px-3 py-2 text-sm text-st-hold">Offline payments start as “To verify” and count as collected once Accounts verifies them.</p>
      <ErrorNote error={save.error} />
      <div className="flex gap-2">
        <Button type="submit" variant="primary" disabled={save.pending}>
          {save.pending ? "Saving…" : "Record payment"}
        </Button>
        <Button onClick={onClose}>Cancel</Button>
      </div>
    </form>
  );
}
