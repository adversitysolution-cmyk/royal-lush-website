import { useState } from "react";
import { HiOutlineSparkles, HiOutlineTicket } from "react-icons/hi2";
import { createPoolReservation, recordPayment, POOL_PRODUCTS } from "../../api";
import { dayPassPrice } from "../../api/pool-events-extra";
import { useMutation } from "../../api/useApi";
import { useSlotAvailability } from "./useSlotAvailability";
import { useRole } from "../../auth/roles";
import { formatFullDate } from "../../lib/dates";
import { cx, formatMoney } from "../../lib/format";
import { PAYMENT_METHOD } from "../../lib/status";
import { Button, Drawer, ErrorNote, Field, Segmented, Select, inputClass, useToast } from "../ui";
import { CapacityHint } from "./poolUi";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * "New reservation" drawer: sell day passes (adults/children, live price) or
 * reserve a whole slot for a pool party.
 */
export default function NewReservation({ open, onClose, initial, onCreated }) {
  return (
    <Drawer open={open} onClose={onClose} title="New pool reservation" image="/pool.jpg" width="w-[500px]">
      {open && <Form key={JSON.stringify(initial)} initial={initial} onClose={onClose} onCreated={onCreated} />}
    </Drawer>
  );
}

function Form({ initial, onClose, onCreated }) {
  const { can, user } = useRole();
  const toast = useToast();
  const [kind, setKind] = useState(initial?.kind ?? "day_pass");
  const [date, setDate] = useState(initial?.date ?? "");
  const [slotId, setSlotId] = useState(initial?.slotId ?? "");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [partyGuests, setPartyGuests] = useState(40);
  const [guest, setGuest] = useState({ name: "", email: "", phone: "" });
  const [pay, setPay] = useState(can("payments.collect") ? "now" : "later");
  const [method, setMethod] = useState("upi");
  const [touched, setTouched] = useState(false);
  const save = useMutation(createPoolReservation);
  const { slots, loading } = useSlotAvailability(date);

  const slot = slots.find((s) => s.id === slotId);
  const total = kind === "party" ? POOL_PRODUCTS[1].flatPrice : dayPassPrice(Number(adults) || 0, Number(children) || 0);
  const size = kind === "party" ? Number(partyGuests) || 0 : (Number(adults) || 0) + (Number(children) || 0);

  let capacityError = null;
  if (slot) {
    if (slot.party) capacityError = "A pool party has this slot reserved.";
    else if (kind === "party" && slot.reservations > 0) capacityError = `This slot already has ${slot.reservations} reservation${slot.reservations === 1 ? "" : "s"}. Pool parties need an empty slot — pick another or move the passes first.`;
    else if (kind === "day_pass" && size > slot.left) capacityError = slot.left === 0 ? "This slot is full." : `Only ${slot.left} place${slot.left === 1 ? "" : "s"} left in this slot.`;
  }
  const errors = {
    date: !date ? "Choose a date." : null,
    slotId: !slotId ? "Choose a time slot." : capacityError,
    adults: kind === "day_pass" && (Number(adults) || 0) < 1 ? "At least one adult." : null,
    partyGuests: kind === "party" && size < 1 ? "Enter the expected guests." : null,
    name: guest.name.trim().length < 2 ? "Enter the guest's name." : null,
    email: !EMAIL.test(guest.email.trim()) ? "Enter a valid email — confirmations go by email." : null,
    phone: guest.phone.replace(/\D/g, "").length < 10 ? "Enter a 10-digit phone number." : null,
  };
  const show = (k) => (touched ? errors[k] : k === "slotId" ? capacityError : null);
  const valid = Object.values(errors).every((x) => !x);

  const submit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (!valid) return;
    try {
      const r = await save.run(
        { date, slotId, kind, adults: kind === "party" ? size : Number(adults), children: kind === "party" ? 0 : Number(children), guest: { name: guest.name.trim(), email: guest.email.trim(), phone: guest.phone.trim() } },
        user.name
      );
      if (pay === "now") await recordPayment(r.id, { amount: total, method }, user.name);
      toast(`${r.id} booked — ${guest.name.trim()}, ${formatFullDate(date)}`);
      onCreated?.(r);
      onClose();
    } catch {
      /* shown below */
    }
  };

  const num = (v, set) => ({ value: v, onChange: (e) => set(e.target.value.replace(/\D/g, "").slice(0, 3)), inputMode: "numeric", className: inputClass });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div>
        <h2 className="text-[28px] leading-tight text-forest-900">New reservation</h2>
        <p className="mt-1 text-sm text-muted">Sell day passes or reserve a private slot for a pool party.</p>
      </div>
      <Segmented
        label="Reservation type"
        value={kind}
        onChange={setKind}
        options={[
          { value: "day_pass", label: "Day passes" },
          { value: "party", label: "Pool party (whole slot)" },
        ]}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date" error={show("date")}>
          {(p) => <input type="date" {...p} value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />}
        </Field>
        <Field label="Time slot" error={show("slotId")}>
          {(p) => (
            <Select
              {...p}
              value={slotId}
              onChange={(e) => setSlotId(e.target.value)}
              disabled={!date || loading}
              options={[
                { value: "", label: !date ? "Pick a date first" : loading ? "Loading…" : "Choose a slot" },
                ...slots.map((s) => ({ value: s.id, label: `${s.label} — ${s.party ? "pool party" : s.left === 0 ? "full" : kind === "party" && s.reservations ? `${s.reservations} bookings` : `${s.left} left`}` })),
              ]}
            />
          )}
        </Field>
      </div>

      {kind === "day_pass" ? (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Adults" hint={`${formatMoney(POOL_PRODUCTS[0].adultPrice)} each`} error={show("adults")}>
            {(p) => <input {...p} {...num(adults, setAdults)} />}
          </Field>
          <Field label="Children (below 10)" hint={`${formatMoney(POOL_PRODUCTS[0].childPrice)} each`}>
            {(p) => <input {...p} {...num(children, setChildren)} />}
          </Field>
        </div>
      ) : (
        <Field label="Expected guests" hint="The whole slot is reserved for the party." error={show("partyGuests")}>
          {(p) => <input {...p} {...num(partyGuests, setPartyGuests)} />}
        </Field>
      )}

      <fieldset className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-line">
        <legend className="px-1 text-sm font-medium text-ink">Guest</legend>
        <Field label="Full name" error={show("name")}>
          {(p) => <input {...p} autoComplete="off" value={guest.name} onChange={(e) => setGuest({ ...guest, name: e.target.value })} className={inputClass} />}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Email" error={show("email")}>
            {(p) => <input {...p} type="email" autoComplete="off" value={guest.email} onChange={(e) => setGuest({ ...guest, email: e.target.value })} className={inputClass} />}
          </Field>
          <Field label="Phone" error={show("phone")}>
            {(p) => <input {...p} type="tel" autoComplete="off" value={guest.phone} onChange={(e) => setGuest({ ...guest, phone: e.target.value })} className={inputClass} />}
          </Field>
        </div>
      </fieldset>

      <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm text-muted">
            {kind === "party" ? <HiOutlineSparkles aria-hidden /> : <HiOutlineTicket aria-hidden />}
            {kind === "party" ? "Pool Party — flat price" : `Daily Swimming · ${Number(adults) || 0} adult${Number(adults) === 1 ? "" : "s"}, ${Number(children) || 0} child${Number(children) === 1 ? "" : "ren"}`}
          </span>
          <span className="font-heading text-2xl text-forest-900" aria-live="polite">
            {formatMoney(total)}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {can("payments.collect") ? (
            <Segmented
              label="Payment"
              value={pay}
              onChange={setPay}
              options={[
                { value: "now", label: "Collect now" },
                { value: "later", label: "Pay at the pool" },
              ]}
            />
          ) : (
            <p className="text-sm text-muted">Payment is collected at the pool desk.</p>
          )}
          {pay === "now" && (
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted">Method</span>
              <Select value={method} onChange={(e) => setMethod(e.target.value)} className="h-9! w-40!" options={Object.entries(PAYMENT_METHOD).map(([value, label]) => ({ value, label }))} />
            </label>
          )}
        </div>
      </div>

      <ErrorNote error={save.error} />
      <CapacityHint />
      <div className={cx("flex justify-end gap-2")}>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={save.pending}>
          {save.pending ? "Saving…" : kind === "party" ? "Reserve slot" : `Sell ${size || ""} pass${size === 1 ? "" : "es"}`}
        </Button>
      </div>
    </form>
  );
}
