import { useState } from "react";
import {
  HiOutlineCheckBadge,
  HiOutlineArrowUturnLeft,
  HiOutlineEnvelope,
  HiOutlineDocumentArrowDown,
  HiOutlineCalendarDays,
  HiOutlineHashtag,
  HiOutlineUser,
  HiOutlineCreditCard,
  HiOutlineBuildingLibrary,
  HiOutlineTag,
  HiOutlineChatBubbleBottomCenterText,
  HiOutlineCheck,
  HiOutlineXMark,
} from "react-icons/hi2";
import { listPayments, verifyPayment, requestRefund } from "../../api";
import { approveRefund, declineRefund, logPaymentDocument } from "../../api/payments-extra";
import { useApi, useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { formatFullDate } from "../../lib/dates";
import { formatMoney } from "../../lib/format";
import { PAYMENT_METHOD } from "../../lib/status";
import { Drawer, StatusChip, Button, Field, inputClass, ErrorNote, Skeleton, useToast } from "../ui";
import { Amount, RefButton } from "./shared";
import { KIND, STREAM, openInvoice } from "./utils";

function Row({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <Icon aria-hidden className="mt-0.5 shrink-0 text-lg text-muted" />
      <span className="w-32 shrink-0 text-sm text-muted">{label}</span>
      <span className="min-w-0 flex-1 break-words text-sm text-ink">{children}</span>
    </div>
  );
}

/**
 * Payment detail drawer. `paymentId` selects the payment (null closes);
 * `onOpenBooking(ref)` opens the booking drawer for RL- references.
 */
export default function PaymentDrawer({ paymentId, reference, onClose, onOpenBooking }) {
  // Load every payment on the same reference so related lines and refund limits are exact.
  const { data, loading, error } = useApi(() => (reference ? listPayments({ q: reference }) : Promise.resolve([])), [reference]);
  const related = (data ?? []).filter((x) => x.reference === reference);
  const p = related.find((x) => x.id === paymentId);
  const [panel, setPanel] = useState(null); // refund | decline

  const close = () => {
    setPanel(null);
    onClose();
  };

  return (
    <Drawer open={Boolean(paymentId)} onClose={close} title={paymentId ? `Payment ${paymentId}` : ""} width="w-[480px]" footer={p && <Actions p={p} related={related} panel={panel} setPanel={setPanel} />}>
      {loading && !p && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-28" />
          <Skeleton className="h-40" />
        </div>
      )}
      <ErrorNote error={error} />
      {!loading && !p && !error && paymentId && <p className="text-sm text-muted">This payment could not be found.</p>}
      {p && <Details p={p} related={related} onOpenBooking={onOpenBooking} />}
    </Drawer>
  );
}

function Details({ p, related, onOpenBooking }) {
  const { role } = useRole();
  const isRefund = p.amount < 0;
  const others = related.filter((x) => x.id !== p.id);
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">{isRefund ? "Refund" : "Payment"} · {STREAM[p.domain]}</p>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 pr-12">
        <h2 className="text-[32px] leading-tight text-forest-900">
          <Amount value={p.amount} className="font-heading font-normal" />
        </h2>
        <StatusChip kind="payment" status={p.status} />
      </div>
      <p className="mt-1 text-sm text-muted">
        {KIND[p.kind]} · {PAYMENT_METHOD[p.method]} · {formatFullDate(p.date)}
      </p>

      {p.status === "pending_verification" && (
        <p className="mt-4 rounded-xl bg-st-hold-bg px-3 py-2 text-sm text-st-hold">
          Recorded offline at the desk. Check the cash drawer or bank statement, then verify so it counts as collected.
        </p>
      )}
      {p.status === "refund_pending" && (
        <p className="mt-4 rounded-xl bg-st-enquiry-bg px-3 py-2 text-sm text-st-enquiry">Refund requested — waiting for approval by Owner or Accounts.</p>
      )}

      <div className="mt-4 divide-y divide-line rounded-2xl bg-white px-4 ring-1 ring-line">
        <Row icon={HiOutlineHashtag} label="Payment ID">
          <span className="font-mono text-[13px]">{p.id}</span>
        </Row>
        <Row icon={HiOutlineTag} label="Booking / ref.">
          <RefButton reference={p.reference} onOpen={onOpenBooking} />
          {p.reference.startsWith("RL-") && <span className="block text-xs text-muted">Opens the booking drawer</span>}
        </Row>
        <Row icon={HiOutlineUser} label="Guest">
          {p.guest?.name ?? "—"}
          {p.guest && role !== "accounts" && <span className="block text-xs text-muted">{p.guest.email}</span>}
        </Row>
        <Row icon={HiOutlineCalendarDays} label="Date">{formatFullDate(p.date)}</Row>
        <Row icon={HiOutlineCreditCard} label="Method">{PAYMENT_METHOD[p.method]}</Row>
        <Row icon={HiOutlineBuildingLibrary} label="Provider">
          {p.provider ? (
            <>
              <span className="capitalize">{p.provider}</span>
              {p.providerRef ? <span className="block font-mono text-[13px]">{p.providerRef}</span> : <span className="block text-xs text-muted">Provider reference assigned on settlement</span>}
            </>
          ) : (
            <span className="text-muted">Offline — no gateway reference</span>
          )}
        </Row>
        {p.note && (
          <Row icon={HiOutlineChatBubbleBottomCenterText} label={isRefund ? "Reason" : "Note"}>
            {p.note}
          </Row>
        )}
        {p.approvedBy && <Row icon={HiOutlineCheckBadge} label="Approved by">{p.approvedBy}</Row>}
      </div>

      {others.length > 0 && (
        <div className="mt-5">
          <h3 className="text-lg text-forest-900">Other lines on {p.reference}</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {others.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-3 rounded-xl bg-white p-3 ring-1 ring-line">
                <span className="text-sm">
                  <Amount value={x.amount} /> · {KIND[x.kind]} · {PAYMENT_METHOD[x.method]}
                  <span className="block text-xs text-muted">
                    {x.id} · {formatFullDate(x.date)}
                  </span>
                </span>
                <StatusChip kind="payment" status={x.status} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

function Actions({ p, related, panel, setPanel }) {
  const { can, role, user } = useRole();
  const toast = useToast();
  const actor = `${user.name} (${user.label})`;
  const verify = useMutation(verifyPayment);
  const doc = useMutation(logPaymentDocument);
  const approve = useMutation(approveRefund);

  const canDocs = can("payments.collect") || can("payments.verify");
  const isRefund = p.amount < 0;

  if (panel === "refund") return <RefundForm p={p} related={related} actor={actor} onDone={() => setPanel(null)} />;
  if (panel === "decline") return <DeclineForm p={p} role={role} actor={actor} onDone={() => setPanel(null)} />;

  const onVerify = async () => {
    try {
      await verify.run(p.id, actor);
      toast(`${p.id} verified — counted as collected`);
    } catch {
      /* shown below */
    }
  };
  const onEmail = async () => {
    try {
      await doc.run(p.id, "receipt_email", { actor });
      toast(`Receipt for ${p.reference} emailed to ${p.guest?.name ?? "the guest"}`);
    } catch (e) {
      toast(e.detail || "Couldn't send the receipt", "error");
    }
  };
  const onInvoice = async () => {
    const how = openInvoice(p);
    try {
      await doc.run(p.id, "invoice_issue", { actor });
    } catch {
      /* the document still opened */
    }
    toast(how === "window" ? "Invoice opened in a new window — use Print to save as PDF" : "Invoice downloaded");
  };
  const onApprove = async () => {
    try {
      await approve.run(p.id, { role, actor });
      toast(`Refund of ${formatMoney(-p.amount)} approved`);
    } catch {
      /* shown below */
    }
  };

  const refundable = !isRefund && p.status === "captured" && can("payments.refund");
  const err = verify.error || approve.error;

  return (
    <div className="flex flex-col gap-3">
      <ErrorNote error={err} />
      <div className="flex flex-wrap gap-2">
        {p.status === "pending_verification" && can("payments.verify") && (
          <Button variant="primary" icon={HiOutlineCheckBadge} onClick={onVerify} disabled={verify.pending}>
            {verify.pending ? "Verifying…" : "Verify payment"}
          </Button>
        )}
        {p.status === "refund_pending" && can("payments.refund") && (
          <>
            <Button variant="primary" icon={HiOutlineCheck} onClick={onApprove} disabled={approve.pending}>
              {approve.pending ? "Approving…" : `Approve ${formatMoney(-p.amount)}`}
            </Button>
            <Button variant="danger" icon={HiOutlineXMark} onClick={() => setPanel("decline")}>
              Decline
            </Button>
          </>
        )}
        {refundable && (
          <Button icon={HiOutlineArrowUturnLeft} onClick={() => setPanel("refund")}>
            Request refund
          </Button>
        )}
        {canDocs && !isRefund && p.status !== "failed" && (
          <Button icon={HiOutlineEnvelope} onClick={onEmail} disabled={doc.pending}>
            Email receipt
          </Button>
        )}
        {canDocs && p.status !== "failed" && (
          <Button icon={HiOutlineDocumentArrowDown} onClick={onInvoice}>
            {isRefund ? "Refund note" : "Download invoice"}
          </Button>
        )}
      </div>
      {!canDocs && <p className="text-xs text-muted">Your role can view payments. Receipts, verification and refunds are handled by Accounts.</p>}
    </div>
  );
}

function RefundForm({ p, related, actor, onDone }) {
  const toast = useToast();
  const refund = useMutation(requestRefund);
  // The refund endpoint checks against the first payment on the reference, and
  // we never refund more than is still held for the reference.
  const first = related.find((x) => x.amount > 0);
  const net = related.filter((x) => x.status !== "failed").reduce((s, x) => s + x.amount, 0);
  const max = Math.max(0, Math.min(p.amount, first?.amount ?? p.amount, net));
  const [amount, setAmount] = useState(String(Math.round(max / 100)));
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);

  const paise = Math.round(Number(amount) * 100);
  const amountErr = !amount || !Number.isFinite(paise) || paise <= 0 ? "Enter an amount greater than zero." : paise > max ? `No more than ${formatMoney(max)} can be refunded.` : null;
  const reasonErr = reason.trim().length < 5 ? "Give a short reason (at least 5 characters)." : null;

  const submit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (amountErr || reasonErr) return;
    try {
      await refund.run({ reference: p.reference, paymentId: p.id, amount: paise, reason: reason.trim() }, actor);
      toast(`Refund of ${formatMoney(paise)} requested for ${p.reference} — awaiting approval`);
      onDone();
    } catch {
      /* shown below */
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <p className="font-heading text-lg text-forest-900">Request refund</p>
      {max <= 0 ? (
        <p className="text-sm text-muted">Nothing left to refund on {p.reference}.</p>
      ) : (
        <>
          <Field label="Amount (₹)" hint={`Up to ${formatMoney(max)}. Refunds are audited and need approval.`} error={touched ? amountErr : null}>
            {(a) => <input {...a} autoFocus type="number" inputMode="numeric" min="1" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />}
          </Field>
          <Field label="Reason" error={touched ? reasonErr : null}>
            {(a) => <textarea {...a} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className={`${inputClass} h-auto py-2`} placeholder="e.g. Cancelled within free-cancellation window" />}
          </Field>
        </>
      )}
      <ErrorNote error={refund.error} />
      <div className="flex gap-2">
        {max > 0 && (
          <Button type="submit" variant="primary" disabled={refund.pending}>
            {refund.pending ? "Requesting…" : "Request refund"}
          </Button>
        )}
        <Button onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}

function DeclineForm({ p, role, actor, onDone }) {
  const toast = useToast();
  const decline = useMutation(declineRefund);
  const [reason, setReason] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    try {
      await decline.run(p.id, { role, actor, reason });
      toast("Refund declined");
      onDone();
    } catch {
      /* shown below */
    }
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <p className="font-heading text-lg text-forest-900">Decline refund of {formatMoney(-p.amount)}</p>
      <Field label="Reason">
        {(a) => <textarea {...a} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className={`${inputClass} h-auto py-2`} autoFocus placeholder="e.g. Outside the cancellation policy" />}
      </Field>
      <ErrorNote error={decline.error} />
      <div className="flex gap-2">
        <Button type="submit" variant="danger" disabled={decline.pending}>
          {decline.pending ? "Declining…" : "Decline refund"}
        </Button>
        <Button onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}
