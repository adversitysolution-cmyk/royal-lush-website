import { useState } from "react";
import {
  HiOutlineArrowsRightLeft,
  HiOutlineBanknotes,
  HiOutlineCalendarDays,
  HiOutlineCheckCircle,
  HiOutlineClock,
  HiOutlineEnvelope,
  HiOutlineHashtag,
  HiOutlinePencilSquare,
  HiOutlinePhone,
  HiOutlinePlus,
  HiOutlineSparkles,
  HiOutlineTicket,
  HiOutlineTrash,
  HiOutlineUserGroup,
  HiChevronLeft,
} from "react-icons/hi2";
import { getPool, getToday, recordPayment, updatePoolReservation, POOL_SLOTS } from "../../api";
import { getPoolReservation, updatePoolGuests } from "../../api/pool-events-extra";
import { useApi, useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { formatFullDate } from "../../lib/dates";
import { formatMoney, plural } from "../../lib/format";
import { PAYMENT_METHOD } from "../../lib/status";
import { Button, Drawer, ErrorNote, Field, Select, Skeleton, StatusChip, inputClass, useToast } from "../ui";
import { CapacityBar, DetailRow, PoolStatusChip } from "./poolUi";
import { KIND_LABEL, fillTone } from "./poolStyles";
import { useSlotAvailability } from "./useSlotAvailability";

/**
 * Pool reservation drawer. `target` is { id } for one reservation or
 * { date, slotId } for a whole slot (lists its reservations, then drills in).
 */
export default function ReservationDrawer({ target, onClose, onSell }) {
  const [picked, setPicked] = useState(null);
  const id = picked ?? target?.id ?? null;
  const close = () => {
    setPicked(null);
    onClose();
  };
  return (
    <Drawer open={Boolean(target)} onClose={close} title={id ? `Pool reservation ${id}` : "Pool slot"} image="/pool.jpg" width="w-[480px]">
      {target && !id && <SlotView date={target.date} slotId={target.slotId} onPick={setPicked} onSell={onSell} />}
      {id && (
        <>
          {picked && !target?.id && (
            <button type="button" onClick={() => setPicked(null)} className="mb-3 inline-flex items-center gap-1 rounded-lg text-sm font-medium text-forest-700 hover:underline">
              <HiChevronLeft aria-hidden /> All reservations in this slot
            </button>
          )}
          <Detail key={id} id={id} onClosed={close} />
        </>
      )}
    </Drawer>
  );
}

function SlotView({ date, slotId, onPick, onSell }) {
  const { can } = useRole();
  const { data, loading, error } = useApi(() => getPool(date, 1), [date]);
  const slot = POOL_SLOTS.find((s) => s.id === slotId);
  const cell = data?.grid[0].slots.find((s) => s.slotId === slotId);
  const list = data?.reservations.filter((r) => r.slotId === slotId) ?? [];
  const tone = cell ? fillTone(cell.booked, cell.capacity, cell.party) : "ok";
  return (
    <div>
      <h2 className="text-[28px] leading-tight text-forest-900">{slot.label}</h2>
      <p className="mt-1 flex items-center gap-2 text-sm text-muted">
        <HiOutlineCalendarDays aria-hidden /> {formatFullDate(date)}
      </p>
      {loading && !data && <Skeleton className="mt-4 h-32" />}
      <ErrorNote error={error} />
      {cell && (
        <>
          <div className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-line">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-muted">Booked</span>
              <span className="font-heading text-2xl text-ink">
                {cell.party ? "Pool party" : `${cell.booked} / ${cell.capacity}`}
              </span>
            </div>
            <CapacityBar className="mt-2" value={cell.booked / cell.capacity} tone={tone} />
            <p className="mt-2 text-sm text-muted">{cell.party ? "Whole slot reserved privately." : cell.booked >= cell.capacity ? "Full" : `${cell.capacity - cell.booked} places left`}</p>
          </div>
          <h3 className="mt-5 text-lg text-forest-900">Reservations ({list.length})</h3>
          {list.length === 0 && <p className="mt-2 text-sm text-muted">No reservations in this slot yet.</p>}
          <ul className="mt-2 flex flex-col gap-2">
            {list.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => onPick(r.id)} className="flex w-full items-center justify-between gap-3 rounded-xl bg-white p-3 text-left ring-1 ring-line hover:ring-forest-600/40">
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-ink">{r.guest.name}</span>
                    <span className="block text-xs text-muted">
                      {r.id} · {KIND_LABEL[r.kind]} · {plural(r.adults + r.children, "guest")}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <PoolStatusChip status={r.status} />
                    {r.total > r.amountPaid && <span className="text-xs font-medium text-st-hold">{formatMoney(r.total - r.amountPaid)} due</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {can("pool.manage") && !cell.party && cell.booked < cell.capacity && (
            <Button className="mt-4 w-full" variant="primary" icon={HiOutlinePlus} onClick={() => onSell({ date, slotId, kind: "day_pass" })}>
              Sell passes in this slot
            </Button>
          )}
          {can("pool.manage") && list.length === 0 && (
            <Button className="mt-2 w-full" icon={HiOutlineSparkles} onClick={() => onSell({ date, slotId, kind: "party" })}>
              Reserve for a pool party
            </Button>
          )}
        </>
      )}
    </div>
  );
}

function Detail({ id, onClosed }) {
  const { can, user } = useRole();
  const toast = useToast();
  const { data: r, loading, error } = useApi(() => getPoolReservation(id), [id]);
  const [panel, setPanel] = useState(null); // edit | move | pay | cancel
  const status = useMutation(updatePoolReservation);
  const today = getToday();

  if (loading && !r) return <Skeleton className="h-48" />;
  if (error) return <ErrorNote error={error} />;
  if (!r) return null;

  const active = r.status === "confirmed" || r.status === "checked_in";
  const manage = can("pool.manage");
  const setStatus = async (s, msg) => {
    try {
      await status.run(r.id, { status: s }, user.name);
      toast(msg);
      if (s === "cancelled") onClosed();
    } catch (e) {
      toast(e.detail || e.message, "error");
    }
  };

  return (
    <div>
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-st-enquiry-bg text-xl text-st-enquiry" aria-hidden>
          {r.kind === "party" ? <HiOutlineSparkles /> : <HiOutlineTicket />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[26px] leading-tight text-forest-900">{r.kind === "party" ? "Pool party reservation" : "Day pass reservation"}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <PoolStatusChip status={r.status} />
            {r.balance > 0 && r.status !== "cancelled" && <span className="rounded-full bg-st-hold-bg px-2 py-0.5 text-xs font-medium text-st-hold">{formatMoney(r.balance)} due</span>}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink">
        <span className="flex items-center gap-1.5">
          <HiOutlineCalendarDays aria-hidden className="text-muted" /> {formatFullDate(r.date)}
        </span>
        <span className="flex items-center gap-1.5">
          <HiOutlineClock aria-hidden className="text-muted" /> {r.slot.label}
        </span>
      </div>

      <div className="mt-4 divide-y divide-line rounded-2xl bg-white px-4 ring-1 ring-line">
        <DetailRow icon={HiOutlineHashtag} label="Booking ID">{r.id}</DetailRow>
        <DetailRow icon={r.kind === "party" ? HiOutlineSparkles : HiOutlineTicket} label="Type">{KIND_LABEL[r.kind]}</DetailRow>
        <DetailRow icon={HiOutlineUserGroup} label="Guests">
          {r.kind === "party" ? `${r.adults} guests (whole slot)` : `${plural(r.adults, "adult")} · ${plural(r.children, "child", "children")}`}
        </DetailRow>
        <DetailRow icon={HiOutlineBanknotes} label="Amount">
          {formatMoney(r.total)} <span className="text-muted">· paid {formatMoney(r.amountPaid)}</span>
        </DetailRow>
      </div>

      <div className="mt-3 rounded-2xl bg-white p-4 ring-1 ring-line">
        <p className="font-heading text-xl text-forest-900">{r.guest.name}</p>
        <a href={`tel:${r.guest.phone.replace(/\s/g, "")}`} className="mt-2 flex items-center gap-2 text-sm text-ink hover:underline">
          <HiOutlinePhone aria-hidden className="text-muted" /> {r.guest.phone}
        </a>
        <a href={`mailto:${r.guest.email}`} className="mt-1 flex items-center gap-2 text-sm text-ink hover:underline">
          <HiOutlineEnvelope aria-hidden className="text-muted" /> {r.guest.email}
        </a>
      </div>

      {r.payments.length > 0 && (
        <div className="mt-3">
          <h3 className="text-lg text-forest-900">Payments</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {r.payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between rounded-xl bg-white p-3 text-sm ring-1 ring-line">
                <span>
                  <span className="font-medium">{formatMoney(p.amount)}</span> · {PAYMENT_METHOD[p.method]}
                  <span className="block text-xs text-muted">{formatFullDate(p.date)}</span>
                </span>
                <StatusChip kind="payment" status={p.status} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Actions */}
      <div className="mt-5 flex flex-col gap-2">
        {manage && r.status === "confirmed" && r.date === today && (
          <Button variant="primary" icon={HiOutlineCheckCircle} disabled={status.pending} onClick={() => setStatus("checked_in", `${r.guest.name} checked in at the pool`)}>
            Check in guests
          </Button>
        )}
        {manage && active && r.kind === "day_pass" && (
          <Button variant={r.date === today && r.status === "confirmed" ? "secondary" : "primary"} icon={HiOutlinePencilSquare} aria-expanded={panel === "edit"} onClick={() => setPanel(panel === "edit" ? null : "edit")}>
            Edit reservation
          </Button>
        )}
        {panel === "edit" && <EditPanel r={r} close={() => setPanel(null)} />}
        {manage && r.status === "confirmed" && (
          <Button icon={HiOutlineArrowsRightLeft} aria-expanded={panel === "move"} onClick={() => setPanel(panel === "move" ? null : "move")}>
            Move / Reschedule
          </Button>
        )}
        {panel === "move" && <MovePanel r={r} close={() => setPanel(null)} />}
        {can("payments.collect") && r.balance > 0 && r.status !== "cancelled" && (
          <Button icon={HiOutlineBanknotes} aria-expanded={panel === "pay"} onClick={() => setPanel(panel === "pay" ? null : "pay")}>
            Collect payment
          </Button>
        )}
        {panel === "pay" && <PayPanel r={r} close={() => setPanel(null)} />}
        {manage && r.status === "confirmed" && (
          <Button variant="danger" icon={HiOutlineTrash} aria-expanded={panel === "cancel"} onClick={() => setPanel(panel === "cancel" ? null : "cancel")}>
            Cancel booking
          </Button>
        )}
        {panel === "cancel" && (
          <div className="rounded-2xl bg-st-cancelled-bg p-4 text-sm text-st-cancelled">
            <p>
              Cancel {r.id} for {r.guest.name}? The {r.kind === "party" ? "slot" : `${r.adults + r.children} places`} will be released.
              {r.amountPaid > 0 && " Any refund is handled in Payments & Accounts."}
            </p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="danger" disabled={status.pending} onClick={() => setStatus("cancelled", `${r.id} cancelled`)}>
                Yes, cancel booking
              </Button>
              <Button size="sm" onClick={() => setPanel(null)}>
                Keep it
              </Button>
            </div>
          </div>
        )}
        {!manage && !can("payments.collect") && <p className="text-sm text-muted">View only for your role.</p>}
      </div>
    </div>
  );
}

function EditPanel({ r, close }) {
  const { user } = useRole();
  const toast = useToast();
  const [adults, setAdults] = useState(String(r.adults));
  const [children, setChildren] = useState(String(r.children));
  const save = useMutation(updatePoolGuests);
  const submit = async (e) => {
    e.preventDefault();
    try {
      await save.run(r.id, { adults: Number(adults) || 0, children: Number(children) || 0 }, user.name);
      toast(`${r.id} updated`);
      close();
    } catch {
      /* shown */
    }
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-line">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Adults">{(p) => <input {...p} inputMode="numeric" value={adults} onChange={(e) => setAdults(e.target.value.replace(/\D/g, ""))} className={inputClass} />}</Field>
        <Field label="Children (below 10)">{(p) => <input {...p} inputMode="numeric" value={children} onChange={(e) => setChildren(e.target.value.replace(/\D/g, ""))} className={inputClass} />}</Field>
      </div>
      <ErrorNote error={save.error} />
      <div className="flex gap-2">
        <Button size="sm" type="submit" variant="primary" disabled={save.pending}>
          Save changes
        </Button>
        <Button size="sm" onClick={close}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function MovePanel({ r, close }) {
  const { user } = useRole();
  const toast = useToast();
  const [date, setDate] = useState(r.date);
  const [slotId, setSlotId] = useState("");
  const { slots, loading } = useSlotAvailability(date, r.id);
  const save = useMutation(updatePoolReservation);
  const size = r.adults + r.children;
  const fits = (s) => !s.party && (r.kind === "party" ? s.reservations === 0 : s.left >= size);
  const submit = async (e) => {
    e.preventDefault();
    if (!slotId) return;
    try {
      await save.run(r.id, { date, slotId }, user.name);
      toast(`${r.id} moved to ${formatFullDate(date)}, ${POOL_SLOTS.find((s) => s.id === slotId).label}`);
      close();
    } catch {
      /* shown */
    }
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-line">
      <Field label="New date">{(p) => <input {...p} type="date" value={date} min={getToday()} onChange={(e) => (setDate(e.target.value), setSlotId(""))} className={inputClass} />}</Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-ink">Slot with room for {r.kind === "party" ? "a private party" : plural(size, "guest")}</legend>
        {loading && <Skeleton className="h-24" />}
        <div className="flex flex-col gap-1.5">
          {slots.map((s) => {
            const ok = fits(s) && !(date === r.date && s.id === r.slotId);
            return (
              <label key={s.id} className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm ${slotId === s.id ? "border-forest-600 bg-forest-50" : "border-line"} ${ok ? "" : "opacity-60"}`}>
                <span className="flex items-center gap-2">
                  <input type="radio" name="move-slot" aria-label={s.label} value={s.id} checked={slotId === s.id} disabled={!ok} onChange={() => setSlotId(s.id)} className="accent-forest-700" />
                  {s.label}
                </span>
                <span className="text-xs text-muted">{date === r.date && s.id === r.slotId ? "Current slot" : s.party ? "Pool party" : r.kind === "party" && s.reservations ? `${s.reservations} bookings` : s.left === 0 ? "Full" : `${s.left} left`}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <ErrorNote error={save.error} />
      <div className="flex gap-2">
        <Button size="sm" type="submit" variant="primary" disabled={!slotId || save.pending}>
          Move reservation
        </Button>
        <Button size="sm" onClick={close}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function PayPanel({ r, close }) {
  const { user } = useRole();
  const toast = useToast();
  const [amount, setAmount] = useState(String(Math.round(r.balance / 100)));
  const [method, setMethod] = useState("upi");
  const save = useMutation(recordPayment);
  const submit = async (e) => {
    e.preventDefault();
    try {
      await save.run(r.id, { amount: (Number(amount) || 0) * 100, method }, user.name);
      toast(`Payment of ₹${Number(amount).toLocaleString("en-IN")} recorded for ${r.id}`);
      close();
    } catch {
      /* shown */
    }
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-line">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount (₹)" hint={`Balance ${formatMoney(r.balance)}`}>
          {(p) => <input {...p} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} className={inputClass} />}
        </Field>
        <Field label="Method">{(p) => <Select {...p} value={method} onChange={(e) => setMethod(e.target.value)} options={Object.entries(PAYMENT_METHOD).map(([value, label]) => ({ value, label }))} />}</Field>
      </div>
      <ErrorNote error={save.error} />
      <div className="flex gap-2">
        <Button size="sm" type="submit" variant="primary" disabled={save.pending || !(Number(amount) > 0) || Number(amount) * 100 > r.balance}>
          Record payment
        </Button>
        <Button size="sm" onClick={close}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
