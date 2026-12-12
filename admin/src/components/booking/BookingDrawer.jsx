import { useState } from "react";
import { Link } from "react-router-dom";
import {
  HiOutlinePhone,
  HiOutlineEnvelope,
  HiOutlineCalendarDays,
  HiOutlineMoon,
  HiOutlineUserGroup,
  HiOutlineTag,
  HiOutlineBanknotes,
  HiOutlineHomeModern,
  HiOutlineArrowsRightLeft,
  HiOutlineChatBubbleLeftEllipsis,
  HiOutlineNoSymbol,
  HiOutlineArrowRightOnRectangle,
  HiOutlineArrowTopRightOnSquare,
} from "react-icons/hi2";
import { getBooking, updateBooking, recordPayment, listRooms } from "../../api";
import { useApi, useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { formatFullDate } from "../../lib/dates";
import { formatMoney, plural, cx } from "../../lib/format";
import { PAYMENT_METHOD, SOURCE } from "../../lib/status";
import { Drawer, StatusChip, Button, Field, Select, inputClass, ErrorNote, Skeleton, useToast, Tabs } from "../ui";

function Row({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon aria-hidden className="mt-0.5 shrink-0 text-lg text-muted" />
      <span className="w-28 shrink-0 text-sm text-muted">{label}</span>
      <span className="min-w-0 flex-1 text-sm text-ink">{children}</span>
    </div>
  );
}

/** Booking detail drawer (plan screen 11). Pass `reference`; null closes it. */
export default function BookingDrawer({ reference, onClose }) {
  const { role } = useRole();
  const limited = role === "accounts"; // Accounts has limited guest access (no contact details)
  const { data: b, loading, error } = useApi(() => (reference ? getBooking(reference) : Promise.resolve(null)), [reference]);
  const [tab, setTab] = useState("overview");
  const [panel, setPanel] = useState(null); // move | pay | note | cancel
  return (
    <Drawer
      open={Boolean(reference)}
      onClose={() => {
        setPanel(null);
        setTab("overview");
        onClose();
      }}
      title={reference ? `Booking ${reference}` : ""}
      image={b?.roomType?.image}
      footer={b && <Actions b={b} panel={panel} setPanel={setPanel} />}
    >
      {loading && !b && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-24" />
          <Skeleton className="h-40" />
        </div>
      )}
      <ErrorNote error={error} />
      {b && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[28px] leading-tight text-forest-900">{b.reference}</h2>
            <StatusChip status={b.status} />
          </div>
          <p className="mt-1 text-sm text-muted">
            {b.roomType.name}
            {b.unit ? ` · Room ${b.unit.code}` : " · Room not assigned yet"} · {SOURCE[b.source]}
          </p>

          <Tabs
            className="mt-4"
            label="Booking sections"
            value={tab}
            onChange={setTab}
            tabs={[
              { value: "overview", label: "Overview" },
              { value: "payments", label: "Payments", count: b.payments.length || null },
              { value: "history", label: "History" },
            ]}
          />

          {tab === "overview" && (
            <div className="mt-3">
              <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
                <p className="font-heading text-xl text-forest-900">{b.guest.name}</p>
                {limited ? (
                  <p className="mt-2 text-sm text-muted">Contact details are restricted for the Accounts role.</p>
                ) : (
                  <>
                <a href={`tel:${b.guest.phone.replace(/\s/g, "")}`} className="mt-2 flex items-center gap-2 text-sm text-ink hover:underline">
                  <HiOutlinePhone aria-hidden className="text-muted" /> {b.guest.phone}
                </a>
                <a href={`mailto:${b.guest.email}`} className="mt-1 flex items-center gap-2 text-sm text-ink hover:underline">
                  <HiOutlineEnvelope aria-hidden className="text-muted" /> {b.guest.email}
                </a>
                  </>
                )}
              </div>
              <div className="mt-3 divide-y divide-line rounded-2xl bg-white px-4 ring-1 ring-line">
                <Row icon={HiOutlineCalendarDays} label="Check-in">{formatFullDate(b.checkIn)} · from 12:00 PM</Row>
                <Row icon={HiOutlineCalendarDays} label="Check-out">{formatFullDate(b.checkOut)} · by 11:00 AM</Row>
                <Row icon={HiOutlineHomeModern} label="Room">{b.unit ? `${b.roomType.name} ${b.unit.code} · Floor ${b.unit.floor}` : <span className="text-st-hold">Unassigned — {b.roomType.name}</span>}</Row>
                <Row icon={HiOutlineMoon} label="Nights">{plural(b.nights, "night")}</Row>
                <Row icon={HiOutlineUserGroup} label="Guests">{plural(b.adults, "adult")} · {plural(b.children, "child", "children")}</Row>
                <Row icon={HiOutlineTag} label="Rate plan">{b.ratePlan}</Row>
                <Row icon={HiOutlineBanknotes} label="Total">{formatMoney(b.total)}</Row>
                <Row icon={HiOutlineBanknotes} label="Paid">
                  {formatMoney(b.amountPaid)} <span className="text-muted">({Math.round((b.amountPaid / b.total) * 100)}%)</span>
                  {b.balance > 0 && <span className="ml-2 rounded-full bg-st-hold-bg px-2 py-0.5 text-xs font-medium text-st-hold">{formatMoney(b.balance)} due</span>}
                </Row>
              </div>
              {b.holdExpiresAt && (
                <p className="mt-3 rounded-xl bg-st-hold-bg px-3 py-2 text-sm text-st-hold">Hold — room released automatically if unpaid by {new Date(b.holdExpiresAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}.</p>
              )}
              {b.notes.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-lg text-forest-900">Notes</h3>
                  <ul className="mt-2 flex flex-col gap-2">
                    {b.notes.map((n, i) => (
                      <li key={i} className="rounded-xl bg-white p-3 text-sm ring-1 ring-line">
                        {n.text}
                        <span className="mt-1 block text-xs text-muted">{n.by}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <Link to={`/bookings/${b.reference}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-forest-700 hover:underline">
                Open full booking page <HiOutlineArrowTopRightOnSquare aria-hidden />
              </Link>
            </div>
          )}

          {tab === "payments" && (
            <ul className="mt-3 flex flex-col gap-2">
              {b.payments.length === 0 && <li className="text-sm text-muted">No payments yet.</li>}
              {b.payments.map((p) => (
                <li key={p.id} className="flex items-center justify-between rounded-xl bg-white p-3 ring-1 ring-line">
                  <span className="text-sm">
                    <span className="font-medium">{formatMoney(p.amount)}</span> · {PAYMENT_METHOD[p.method]}
                    <span className="block text-xs text-muted">
                      {p.id} · {formatFullDate(p.date)}
                    </span>
                  </span>
                  <StatusChip kind="payment" status={p.status} />
                </li>
              ))}
            </ul>
          )}

          {tab === "history" && (
            <ol className="mt-3 border-l-2 border-line pl-4">
              {b.history.map((h, i) => (
                <li key={i} className="relative pb-4">
                  <span className="absolute -left-[23px] top-1 h-3 w-3 rounded-full border-2 border-white bg-forest-600" aria-hidden />
                  <p className="text-sm text-ink">
                    <StatusChip status={h.status} /> <span className="ml-1 text-muted">by {h.by}</span>
                  </p>
                  {h.reason && <p className="text-sm text-muted">{h.reason}</p>}
                  <p className="text-xs text-muted">{h.at.length > 10 ? new Date(h.at).toLocaleString("en-IN") : formatFullDate(h.at)}</p>
                </li>
              ))}
            </ol>
          )}

          {panel && <ActionPanel b={b} panel={panel} close={() => setPanel(null)} />}
        </>
      )}
    </Drawer>
  );
}

function Actions({ b, panel, setPanel }) {
  const { can } = useRole();
  const toast = useToast();
  const status = useMutation(updateBooking);
  const manage = can("bookings.manage");
  const setStatus = async (s, msg) => {
    try {
      await status.run(b.reference, { status: s });
      toast(msg);
    } catch (e) {
      toast(e.detail || e.message, "error");
    }
  };
  const active = ["hold", "pending_approval", "confirmed", "checked_in"].includes(b.status);
  const ready = b.unit && !b.unit.maintenance && ["clean", "inspected"].includes(b.unit.housekeeping);
  const notReadyReason = b.unit?.maintenance ? `Room ${b.unit.code} is under maintenance` : `Room ${b.unit?.code} isn't cleaned yet`;
  return (
    <div className="flex flex-col gap-2">
      {manage && b.status === "confirmed" && b.unit && !ready && <p className="text-xs text-st-hold">{notReadyReason} — check-in opens once housekeeping marks it ready.</p>}
    <div className="flex flex-wrap gap-2">
      {manage && b.status === "confirmed" && b.unit && (
        <Button
          variant="primary"
          icon={HiOutlineArrowRightOnRectangle}
          disabled={status.pending || !ready}
          title={!ready ? notReadyReason : undefined}
          onClick={() => setStatus("checked_in", `${b.guest.name} checked in`)}
        >
          Check in
        </Button>
      )}
      {manage && b.status === "checked_in" && (
        <Button variant="primary" icon={HiOutlineArrowRightOnRectangle} disabled={status.pending || b.balance > 0} title={b.balance > 0 ? "Settle the balance first" : undefined} onClick={() => setStatus("checked_out", `${b.guest.name} checked out — room sent to housekeeping`)}>
          Check out
        </Button>
      )}
      {manage && active && (
        <Button icon={HiOutlineArrowsRightLeft} aria-pressed={panel === "move"} onClick={() => setPanel(panel === "move" ? null : "move")}>
          {b.unit ? "Move / Reassign" : "Assign room"}
        </Button>
      )}
      {can("payments.collect") && b.balance > 0 && b.status !== "cancelled" && (
        <Button icon={HiOutlineBanknotes} aria-pressed={panel === "pay"} onClick={() => setPanel(panel === "pay" ? null : "pay")}>
          Record payment
        </Button>
      )}
      {manage && (
        <Button icon={HiOutlineChatBubbleLeftEllipsis} aria-pressed={panel === "note"} onClick={() => setPanel(panel === "note" ? null : "note")}>
          Add note
        </Button>
      )}
      {manage && ["hold", "pending_approval", "confirmed"].includes(b.status) && (
        <Button variant="danger" icon={HiOutlineNoSymbol} aria-pressed={panel === "cancel"} onClick={() => setPanel(panel === "cancel" ? null : "cancel")}>
          Cancel
        </Button>
      )}
    </div>
    </div>
  );
}

function ActionPanel({ b, panel, close }) {
  const toast = useToast();
  const upd = useMutation(updateBooking);
  const pay = useMutation(recordPayment);
  const { data: rooms } = useApi(() => (panel === "move" ? listRooms() : Promise.resolve([])), [panel]);
  const [unitId, setUnitId] = useState("");
  const [text, setText] = useState("");
  const [amount, setAmount] = useState(Math.round(b.balance / 100));
  const [method, setMethod] = useState("upi");
  const same = (rooms ?? []).filter((r) => r.typeId === b.typeId && r.id !== b.unitId && !r.maintenance);

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (panel === "move") {
        await upd.run(b.reference, { unitId });
        toast(`Moved to room ${same.find((r) => r.id === unitId)?.code}`);
      } else if (panel === "note") {
        await upd.run(b.reference, { note: text });
        toast("Note added");
      } else if (panel === "cancel") {
        await upd.run(b.reference, { status: "cancelled", reason: text || "Cancelled by staff" });
        toast(`${b.reference} cancelled`);
      } else if (panel === "pay") {
        await pay.run(b.reference, { amount: Math.round(Number(amount) * 100), method });
        toast(`${formatMoney(Math.round(Number(amount) * 100))} recorded — Accounts will verify it`);
      }
      close();
    } catch {
      /* error shown below */
    }
  };

  return (
    <form onSubmit={submit} className="mt-5 rounded-2xl bg-white p-4 ring-1 ring-forest-700/30">
      {panel === "move" && (
        <Field label={`Move to another ${b.roomType.name}`} hint="Only rooms of the same type are listed; the system checks they're free for these dates.">
          {(p) => (
            <Select {...p} required value={unitId} onChange={(e) => setUnitId(e.target.value)} options={[{ value: "", label: "Choose a room…" }, ...same.map((r) => ({ value: r.id, label: `Room ${r.code} · Floor ${r.floor}` }))]} />
          )}
        </Field>
      )}
      {(panel === "note" || panel === "cancel") && (
        <Field label={panel === "note" ? "Note" : "Reason for cancelling"} hint={panel === "cancel" ? "Refunds follow the cancellation policy and are handled by Accounts." : undefined}>
          {(p) => <textarea {...p} required={panel === "note"} value={text} onChange={(e) => setText(e.target.value)} rows={3} className={cx(inputClass, "h-auto py-2")} />}
        </Field>
      )}
      {panel === "pay" && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Amount (₹)">{(p) => <input {...p} type="number" min="1" max={Math.round(b.balance / 100)} required value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />}</Field>
          <Field label="Method">{(p) => <Select {...p} value={method} onChange={(e) => setMethod(e.target.value)} options={Object.entries(PAYMENT_METHOD).map(([value, label]) => ({ value, label }))} />}</Field>
        </div>
      )}
      <ErrorNote error={upd.error || pay.error} />
      <div className="mt-3 flex gap-2">
        <Button type="submit" variant={panel === "cancel" ? "danger" : "primary"} disabled={upd.pending || pay.pending}>
          {panel === "move" ? "Move booking" : panel === "note" ? "Save note" : panel === "cancel" ? "Cancel booking" : "Record payment"}
        </Button>
        <Button onClick={close}>Back</Button>
      </div>
    </form>
  );
}
