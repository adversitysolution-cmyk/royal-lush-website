import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  HiArrowLeft,
  HiOutlineArrowRightOnRectangle,
  HiOutlineArrowsRightLeft,
  HiOutlineBanknotes,
  HiOutlineChatBubbleLeftEllipsis,
  HiOutlineEnvelope,
  HiOutlineNoSymbol,
  HiOutlinePhone,
  HiOutlineMapPin,
  HiOutlineCalendarDays,
  HiOutlineMoon,
  HiOutlineUserGroup,
  HiOutlineTag,
  HiOutlineHomeModern,
  HiOutlineGlobeAlt,
  HiOutlineDocumentMagnifyingGlass,
  HiOutlineClock,
} from "react-icons/hi2";
import { getBooking, updateBooking, recordPayment, rateFor, getToday, listRoomTypes } from "../api";
import { bookingAudit } from "../api/bookings-extra";
import { useApi, useMutation } from "../api/useApi";
import { useRole } from "../auth/roles";
import { dateRange, formatDayMonth, formatFullDate, formatWeekday } from "../lib/dates";
import { cx, formatMoney, plural } from "../lib/format";
import { BOOKING_STATUS, PAYMENT_METHOD, SOURCE } from "../lib/status";
import { Card, StatusChip, Button, Field, Select, inputClass, ErrorNote, Skeleton, EmptyState, Avatar, useToast } from "../components/ui";
import MoveStayDrawer from "../components/bookings/MoveStayDrawer";
import { linkButtonSecondary } from "../components/bookings/shared";

const when = (at) => (at.length > 10 ? new Date(at).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : formatFullDate(at));

export default function BookingDetailPage() {
  const { reference } = useParams();
  const { data: b, loading, error } = useApi(() => getBooking(reference), [reference]);
  const { data: audit } = useApi(() => bookingAudit(reference), [reference]);

  return (
    <div>
      <Link to="/bookings" className="mb-4 inline-flex items-center gap-1.5 rounded text-sm font-medium text-forest-700 hover:underline">
        <HiArrowLeft aria-hidden /> Reservations
      </Link>
      {error?.status === 404 ? (
        <div className="card">
          <EmptyState icon={HiOutlineDocumentMagnifyingGlass} title="Booking not found" action={<Link to="/bookings" className={linkButtonSecondary}>Back to reservations</Link>}>
            There is no booking with reference “{reference}”. Check the reference or search for the guest instead.
          </EmptyState>
        </div>
      ) : error ? (
        <ErrorNote error={error} />
      ) : !b ? (
        <Loading />
      ) : (
        <Detail b={b} audit={audit ?? []} refreshing={loading} />
      )}
    </div>
  );
}

function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading booking">
      <Skeleton className="h-10 w-72" />
      <Skeleton className="mt-2 h-5 w-96" />
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Skeleton className="h-56" />
          <Skeleton className="h-72" />
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-48" />
          <Skeleton className="h-72" />
        </div>
      </div>
    </div>
  );
}

function Fact({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-page/60 px-3.5 py-3">
      <Icon aria-hidden className="mt-0.5 shrink-0 text-lg text-muted" />
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className="text-[15px] text-ink">{children}</p>
      </div>
    </div>
  );
}

function Detail({ b, audit, refreshing }) {
  const { can, user } = useRole();
  const toast = useToast();
  const today = getToday();
  const upd = useMutation(updateBooking);
  const [panel, setPanel] = useState(null); // pay | note | cancel
  const [moving, setMoving] = useState(false);
  const { data: roomTypes } = useApi(() => listRoomTypes(), []);
  const manage = can("bookings.manage");
  const active = ["hold", "pending_approval", "confirmed", "checked_in"].includes(b.status);
  const closed = ["cancelled", "no_show", "expired"].includes(b.status);

  const setStatus = async (status, msg) => {
    try {
      await upd.run(b.reference, { status }, user.name);
      toast(msg);
    } catch (e) {
      toast(e.detail || e.message, "error");
    }
  };

  const nights = dateRange(b.checkIn, b.nights).map((d) => ({ date: d, rate: rateFor(b.typeId, d) }));
  const nightsSum = nights.reduce((s, n) => s + n.rate, 0);
  const paidPct = b.total ? Math.round((b.amountPaid / b.total) * 100) : 0;

  return (
    <div className={cx(refreshing && "opacity-90")}>
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-muted">Booking</p>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[34px] leading-tight text-forest-900">{b.reference}</h1>
            <StatusChip status={b.status} className="text-sm" />
          </div>
          <p className="mt-1 text-[15px] text-muted">
            {b.guest.name} · {b.roomType.name}
            {b.unit ? ` · Room ${b.unit.code}` : " · Room not assigned"} · {formatDayMonth(b.checkIn)} – {formatFullDate(b.checkOut)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {manage && b.status === "confirmed" && b.unit && b.checkIn <= today && (
            <Button variant="primary" icon={HiOutlineArrowRightOnRectangle} disabled={upd.pending} onClick={() => setStatus("checked_in", `${b.guest.name} checked in`)}>
              Check in
            </Button>
          )}
          {manage && b.status === "checked_in" && (
            <Button variant="primary" icon={HiOutlineArrowRightOnRectangle} disabled={upd.pending || b.balance > 0} title={b.balance > 0 ? "Settle the balance first" : undefined} onClick={() => setStatus("checked_out", `${b.guest.name} checked out — room sent to housekeeping`)}>
              Check out
            </Button>
          )}
          {manage && active && (
            <Button icon={HiOutlineArrowsRightLeft} onClick={() => setMoving(true)}>
              {b.unit ? "Move / extend" : "Assign room"}
            </Button>
          )}
          {manage && !closed && (
            <Button icon={HiOutlineEnvelope} onClick={() => toast(`Confirmation email for ${b.reference} sent to ${b.guest.email}`)}>
              Resend confirmation
            </Button>
          )}
          {manage && ["hold", "pending_approval", "confirmed"].includes(b.status) && (
            <Button variant="danger" icon={HiOutlineNoSymbol} aria-expanded={panel === "cancel"} onClick={() => setPanel(panel === "cancel" ? null : "cancel")}>
              Cancel booking
            </Button>
          )}
        </div>
      </div>

      {b.holdExpiresAt && b.status === "hold" && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-st-hold-bg px-4 py-2.5 text-sm text-st-hold">
          <HiOutlineClock aria-hidden /> On hold — released automatically if unpaid by {new Date(b.holdExpiresAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}.
        </p>
      )}
      {panel === "cancel" && (
        <div className="mt-4">
          <ActionForm kind="cancel" b={b} close={() => setPanel(null)} />
        </div>
      )}

      <div className="mt-6 grid items-start gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Card title="Stay" icon={HiOutlineCalendarDays}>
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              <Fact icon={HiOutlineCalendarDays} label="Check-in">
                {formatFullDate(b.checkIn)} · 12:00 PM
              </Fact>
              <Fact icon={HiOutlineCalendarDays} label="Check-out">
                {formatFullDate(b.checkOut)} · 11:00 AM
              </Fact>
              <Fact icon={HiOutlineMoon} label="Nights">
                {plural(b.nights, "night")}
              </Fact>
              <Fact icon={HiOutlineHomeModern} label="Room">
                {b.unit ? (
                  `${b.roomType.name} ${b.unit.code} · Floor ${b.unit.floor}`
                ) : (
                  <span className="font-medium text-st-hold">Unassigned — {b.roomType.name}</span>
                )}
              </Fact>
              <Fact icon={HiOutlineUserGroup} label="Guests">
                {plural(b.adults, "adult")} · {plural(b.children, "child", "children")}
              </Fact>
              <Fact icon={HiOutlineTag} label="Rate plan">
                {b.ratePlan}
              </Fact>
              <Fact icon={HiOutlineGlobeAlt} label="Source">
                {SOURCE[b.source] ?? b.source}
              </Fact>
              <Fact icon={HiOutlineClock} label="Booked on">
                {formatFullDate(b.createdAt)}
              </Fact>
            </div>
          </Card>

          <Card
            title="Charges & payments"
            icon={HiOutlineBanknotes}
            actions={
              can("payments.collect") &&
              b.balance > 0 &&
              !closed && (
                <Button size="sm" variant={panel === "pay" ? "primary" : "secondary"} icon={HiOutlineBanknotes} aria-expanded={panel === "pay"} onClick={() => setPanel(panel === "pay" ? null : "pay")}>
                  Record payment
                </Button>
              )
            }
          >
            <table className="w-full text-sm">
              <caption className="sr-only">Nightly charges</caption>
              <thead className="text-left text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th scope="col" className="pb-2 font-semibold">
                    Night
                  </th>
                  <th scope="col" className="pb-2 font-semibold">
                    Description
                  </th>
                  <th scope="col" className="pb-2 text-right font-semibold">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {nights.map((n) => (
                  <tr key={n.date}>
                    <td className="py-2 text-ink">
                      {formatWeekday(n.date)}, {formatDayMonth(n.date)}
                    </td>
                    <td className="py-2 text-muted">
                      {b.roomType.name} · {b.ratePlan}
                    </td>
                    <td className="py-2 text-right tabular-nums text-ink">{formatMoney(n.rate)}</td>
                  </tr>
                ))}
                {nightsSum !== b.total && (
                  <tr>
                    <td className="py-2 text-ink">—</td>
                    <td className="py-2 text-muted">Adjustment (rate at time of booking)</td>
                    <td className="py-2 text-right tabular-nums text-ink">{formatMoney(b.total - nightsSum)}</td>
                  </tr>
                )}
              </tbody>
              <tfoot className="border-t-2 border-line">
                <tr>
                  <th scope="row" colSpan={2} className="pt-3 text-left font-medium text-ink">
                    Total
                  </th>
                  <td className="pt-3 text-right font-heading text-xl tabular-nums text-ink">{formatMoney(b.total)}</td>
                </tr>
                <tr>
                  <th scope="row" colSpan={2} className="pt-1 text-left font-normal text-muted">
                    Paid ({paidPct}%)
                  </th>
                  <td className="pt-1 text-right tabular-nums text-st-available">{formatMoney(b.amountPaid)}</td>
                </tr>
                <tr>
                  <th scope="row" colSpan={2} className="pt-1 text-left font-medium text-ink">
                    Balance
                  </th>
                  <td className="pt-1 text-right">
                    {b.balance > 0 && !closed ? <span className="rounded-full bg-st-hold-bg px-2.5 py-0.5 font-semibold tabular-nums text-st-hold">{formatMoney(b.balance)} due</span> : <span className="text-muted">{closed ? "—" : "Settled"}</span>}
                  </td>
                </tr>
              </tfoot>
            </table>

            {panel === "pay" && (
              <div className="mt-4">
                <ActionForm kind="pay" b={b} close={() => setPanel(null)} />
              </div>
            )}

            <h3 className="mt-6 text-lg text-forest-900">Payments</h3>
            {b.payments.length === 0 ? (
              <p className="mt-1 text-sm text-muted">No payments recorded yet.</p>
            ) : (
              <ul className="mt-2 divide-y divide-line rounded-xl ring-1 ring-line">
                {b.payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm">
                    <span>
                      <span className="font-medium tabular-nums text-ink">{formatMoney(p.amount)}</span>
                      <span className="text-muted">
                        {" "}
                        · {PAYMENT_METHOD[p.method] ?? p.method} · {p.kind}
                      </span>
                      <span className="block text-xs text-muted">
                        {p.id} · {formatFullDate(p.date)}
                        {p.note ? ` · ${p.note}` : ""}
                      </span>
                    </span>
                    <StatusChip kind="payment" status={p.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card
            title="Notes"
            icon={HiOutlineChatBubbleLeftEllipsis}
            actions={
              manage && (
                <Button size="sm" variant={panel === "note" ? "primary" : "secondary"} aria-expanded={panel === "note"} onClick={() => setPanel(panel === "note" ? null : "note")}>
                  Add note
                </Button>
              )
            }
          >
            {panel === "note" && (
              <div className="mb-4">
                <ActionForm kind="note" b={b} close={() => setPanel(null)} />
              </div>
            )}
            {b.notes.length === 0 ? (
              <p className="text-sm text-muted">No notes yet.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {b.notes.map((n, i) => (
                  <li key={i} className="rounded-xl bg-page/60 px-3.5 py-3 text-sm text-ink">
                    {n.text}
                    <span className="mt-1 block text-xs text-muted">
                      {n.by} · {when(n.at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card title="Guest">
            <div className="flex items-center gap-3">
              <Avatar name={b.guest.name} />
              <div className="min-w-0">
                <p className="font-heading text-xl text-forest-900">{b.guest.name}</p>
                {b.guest.city && (
                  <p className="flex items-center gap-1 text-sm text-muted">
                    <HiOutlineMapPin aria-hidden /> {b.guest.city}
                  </p>
                )}
              </div>
            </div>
            <a href={`tel:${b.guest.phone.replace(/\s/g, "")}`} className="mt-4 flex items-center gap-2 rounded text-sm text-ink hover:underline">
              <HiOutlinePhone aria-hidden className="text-muted" /> {b.guest.phone}
            </a>
            <a href={`mailto:${b.guest.email}`} className="mt-2 flex items-center gap-2 break-all rounded text-sm text-ink hover:underline">
              <HiOutlineEnvelope aria-hidden className="shrink-0 text-muted" /> {b.guest.email}
            </a>
            <Link to={`/bookings?q=${encodeURIComponent(b.guest.email)}`} className="mt-4 inline-block rounded text-sm font-medium text-forest-700 hover:underline">
              All bookings for this guest →
            </Link>
          </Card>

          <Card title="Timeline" subtitle="Status changes, payments, notes and room moves">
            <Timeline b={b} audit={audit} />
          </Card>
        </div>
      </div>

      {moving && <MoveStayDrawer booking={b} roomTypes={roomTypes ?? [b.roomType]} onClose={() => setMoving(false)} />}
    </div>
  );
}

function Timeline({ b, audit }) {
  const items = [
    { at: b.createdAt, title: "Booking created", by: SOURCE[b.source] ?? b.source, tone: "bg-forest-600" },
    ...b.history.slice(b.history[0]?.at === b.createdAt ? 1 : 0).map((h) => ({ at: h.at, title: `Status: ${BOOKING_STATUS[h.status]?.label ?? h.status}`, by: h.by, detail: h.reason, tone: h.status === "cancelled" ? "bg-st-cancelled" : "bg-st-confirmed" })),
    ...b.payments.map((p) => ({ at: p.date, title: `${p.amount < 0 ? "Refund" : "Payment"} ${formatMoney(Math.abs(p.amount))} · ${PAYMENT_METHOD[p.method] ?? p.method}`, by: p.status === "pending_verification" ? "Awaiting verification" : null, tone: "bg-st-available" })),
    ...b.notes.map((n) => ({ at: n.at, title: "Note added", by: n.by, detail: n.text, tone: "bg-gold" })),
    ...audit
      .filter((a) => a.action === "booking.update" && a.detail && ("unitId" in a.detail || a.detail.checkIn || a.detail.checkOut))
      .map((a) => ({
        at: a.at,
        title: a.detail.unitId ? "Room changed" : "Dates changed",
        by: a.actor,
        detail: [a.detail.checkIn && `check-in ${formatDayMonth(a.detail.checkIn)}`, a.detail.checkOut && `check-out ${formatDayMonth(a.detail.checkOut)}`].filter(Boolean).join(", ") || null,
        tone: "bg-st-enquiry",
      })),
  ].sort((x, y) => (x.at < y.at ? 1 : x.at > y.at ? -1 : 0));

  return (
    <ol className="relative ml-1.5 border-l-2 border-line pl-5">
      {items.map((it, i) => (
        <li key={i} className="relative pb-4 last:pb-0">
          <span className={cx("absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white", it.tone)} aria-hidden />
          <p className="text-sm font-medium text-ink">{it.title}</p>
          {it.detail && <p className="text-sm text-muted">{it.detail}</p>}
          <p className="text-xs text-muted">
            {when(it.at)}
            {it.by ? ` · ${it.by}` : ""}
          </p>
        </li>
      ))}
    </ol>
  );
}

function ActionForm({ kind, b, close }) {
  const { user } = useRole();
  const toast = useToast();
  const upd = useMutation(updateBooking);
  const pay = useMutation(recordPayment);
  const [text, setText] = useState("");
  const [amount, setAmount] = useState(Math.round(b.balance / 100));
  const [method, setMethod] = useState("upi");

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (kind === "note") {
        await upd.run(b.reference, { note: text.trim() }, user.name);
        toast("Note added");
      } else if (kind === "cancel") {
        await upd.run(b.reference, { status: "cancelled", reason: text.trim() || "Cancelled by staff" }, user.name);
        toast(`${b.reference} cancelled`);
      } else {
        const paise = Math.round(Number(amount) * 100);
        await pay.run(b.reference, { amount: paise, method }, user.name);
        toast(`${formatMoney(paise)} recorded — Accounts will verify it`);
      }
      close();
    } catch {
      /* ErrorNote */
    }
  };

  return (
    <form onSubmit={submit} className={cx("rounded-2xl p-4 ring-1", kind === "cancel" ? "bg-st-cancelled-bg/50 ring-st-cancelled/30" : "bg-forest-50/60 ring-forest-700/20")}>
      {kind === "pay" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Amount (₹)" hint={`Balance ${formatMoney(b.balance)}`}>
            {(p) => <input {...p} type="number" min="1" max={Math.round(b.balance / 100)} required value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />}
          </Field>
          <Field label="Method">{(p) => <Select {...p} value={method} onChange={(e) => setMethod(e.target.value)} options={Object.entries(PAYMENT_METHOD).map(([value, label]) => ({ value, label }))} />}</Field>
        </div>
      ) : (
        <Field label={kind === "note" ? "Note" : "Reason for cancelling"} hint={kind === "cancel" ? "Refunds follow the cancellation policy and are handled by Accounts. The guest is emailed." : "Visible to all staff on this booking."}>
          {(p) => <textarea {...p} autoFocus required={kind === "note"} value={text} onChange={(e) => setText(e.target.value)} rows={3} className={cx(inputClass, "h-auto py-2")} />}
        </Field>
      )}
      <div className="mt-3">
        <ErrorNote error={upd.error || pay.error} />
      </div>
      <div className="mt-3 flex gap-2">
        <Button type="submit" variant={kind === "cancel" ? "danger" : "primary"} disabled={upd.pending || pay.pending}>
          {kind === "note" ? "Save note" : kind === "cancel" ? "Confirm cancellation" : "Record payment"}
        </Button>
        <Button onClick={close}>{kind === "cancel" ? "Keep booking" : "Cancel"}</Button>
      </div>
    </form>
  );
}
