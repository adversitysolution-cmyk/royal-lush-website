import { useState } from "react";
import { HiOutlineExclamationTriangle } from "react-icons/hi2";
import { saveEvent, VENUES, EVENT_PACKAGES } from "../../api";
import { eventPrice, findVenueClash } from "../../api/pool-events-extra";
import { useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { formatFullDate } from "../../lib/dates";
import { formatMoney } from "../../lib/format";
import { Button, Drawer, ErrorNote, Field, Segmented, Select, inputClass, useToast } from "../ui";
import { EVENT_TYPES } from "./eventStyles";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_TIMELINE = { setup: "10:00 AM – 2:00 PM", event: "5:00 PM – 11:00 PM", teardown: "11:00 PM – 1:00 AM" };

/** "Create event" drawer with live price from the package rules. */
export default function EventForm({ open, onClose, initial, events, onCreated }) {
  return (
    <Drawer open={open} onClose={onClose} title="Create event" image="/wedding.jpg" width="w-[540px]">
      {open && <Form key={JSON.stringify(initial)} initial={initial} events={events} onClose={onClose} onCreated={onCreated} />}
    </Drawer>
  );
}

function Form({ initial, events, onClose, onCreated }) {
  const { can, user } = useRole();
  const toast = useToast();
  const manage = can("events.manage");
  const [v, setV] = useState({
    title: "",
    type: initial?.type ?? "Wedding",
    packageId: initial?.packageId ?? EVENT_PACKAGES[0].id,
    venueId: initial?.venueId ?? VENUES[1].id,
    startDate: initial?.startDate ?? "",
    endDate: initial?.endDate ?? "",
    guests: "150",
    roomsBlocked: "0",
    status: "enquiry",
    name: "",
    email: "",
    phone: "",
  });
  const [touched, setTouched] = useState(false);
  const save = useMutation(saveEvent);
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));

  const datesOk = v.startDate && v.endDate && v.endDate >= v.startDate;
  const price = datesOk ? eventPrice(v.packageId, v.startDate, v.endDate) : null;
  const venue = VENUES.find((x) => x.id === v.venueId);
  const clash = datesOk ? findVenueClash(events ?? [], { venueId: v.venueId, startDate: v.startDate, endDate: v.endDate }) : null;
  const guests = Number(v.guests) || 0;
  const errors = {
    title: v.title.trim().length < 3 ? "Give the event a name, e.g. “Sharma Wedding”." : null,
    startDate: !v.startDate ? "Choose a start date." : null,
    endDate: !v.endDate ? "Choose an end date." : v.endDate < v.startDate ? "End date can't be before the start date." : null,
    guests: guests < 1 ? "Enter the expected guests." : null,
    name: v.name.trim().length < 2 ? "Enter the client's name." : null,
    email: !EMAIL.test(v.email.trim()) ? "Enter a valid email — quotations go by email." : null,
    phone: v.phone.replace(/\D/g, "").length < 10 ? "Enter a 10-digit phone number." : null,
    venueId: clash && v.status !== "enquiry" ? `${venue.name} is held for “${clash.title}” on these dates. Choose another venue or save as an enquiry.` : null,
  };
  const valid = Object.values(errors).every((x) => !x);
  const show = (k) => (touched ? errors[k] : null);

  const submit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (!valid) return;
    try {
      const ev = await save.run(
        {
          title: v.title.trim(),
          type: v.type,
          status: v.status,
          venueId: v.venueId,
          packageId: v.packageId,
          startDate: v.startDate,
          endDate: v.endDate,
          guests,
          roomsBlocked: Number(v.roomsBlocked) || 0,
          timeline: DEFAULT_TIMELINE,
          resources: v.type === "Corporate" ? ["Catering", "Projector & sound", "Seating"] : ["Catering", "Decor & styling", "Sound & lighting"],
          client: { name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim() },
        },
        user.name
      );
      toast(`${ev.title} created as ${v.status === "tentative" ? "a tentative hold" : v.status}`);
      onCreated?.(ev);
      onClose();
    } catch {
      /* shown below */
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div>
        <h2 className="text-[28px] leading-tight text-forest-900">Create event</h2>
        <p className="mt-1 text-sm text-muted">Record an enquiry, hold dates, or confirm a booking.</p>
      </div>
      <Field label="Event title" error={show("title")}>
        {(p) => <input {...p} value={v.title} onChange={set("title")} placeholder="e.g. Sharma Wedding" className={inputClass} />}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Event type">{(p) => <Select {...p} value={v.type} onChange={set("type")} options={EVENT_TYPES.map((t) => ({ value: t, label: t }))} />}</Field>
        <Field label="Expected guests" error={show("guests")} hint={guests > venue.capacity ? undefined : `${venue.name} holds up to ${venue.capacity}`}>
          {(p) => <input {...p} inputMode="numeric" value={v.guests} onChange={(e) => setV((s) => ({ ...s, guests: e.target.value.replace(/\D/g, "").slice(0, 4) }))} className={inputClass} />}
        </Field>
      </div>
      {guests > venue.capacity && (
        <p className="flex items-center gap-2 rounded-xl bg-st-hold-bg px-3 py-2 text-sm text-st-hold">
          <HiOutlineExclamationTriangle aria-hidden /> {guests} guests is more than {venue.name}'s capacity of {venue.capacity}.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Package">{(p) => <Select {...p} value={v.packageId} onChange={set("packageId")} options={EVENT_PACKAGES.map((k) => ({ value: k.id, label: k.name }))} />}</Field>
        <Field label="Venue" error={errors.venueId}>
          {(p) => <Select {...p} value={v.venueId} onChange={set("venueId")} options={VENUES.map((x) => ({ value: x.id, label: `${x.name} (up to ${x.capacity})` }))} />}
        </Field>
      </div>
      {clash && v.status === "enquiry" && (
        <p className="rounded-xl bg-st-hold-bg px-3 py-2 text-sm text-st-hold">Heads-up: {venue.name} is held for “{clash.title}” on these dates. You can still log the enquiry.</p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Start date" error={show("startDate")}>
          {(p) => <input {...p} type="date" value={v.startDate} onChange={(e) => setV((s) => ({ ...s, startDate: e.target.value, endDate: s.endDate && s.endDate >= e.target.value ? s.endDate : e.target.value }))} className={inputClass} />}
        </Field>
        <Field label="End date" error={show("endDate")}>
          {(p) => <input {...p} type="date" min={v.startDate || undefined} value={v.endDate} onChange={set("endDate")} className={inputClass} />}
        </Field>
      </div>

      <fieldset className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-line">
        <legend className="px-1 text-sm font-medium text-ink">Client / host</legend>
        <Field label="Full name" error={show("name")}>
          {(p) => <input {...p} autoComplete="off" value={v.name} onChange={set("name")} className={inputClass} />}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Email" error={show("email")}>
            {(p) => <input {...p} type="email" autoComplete="off" value={v.email} onChange={set("email")} className={inputClass} />}
          </Field>
          <Field label="Phone" error={show("phone")}>
            {(p) => <input {...p} type="tel" autoComplete="off" value={v.phone} onChange={set("phone")} className={inputClass} />}
          </Field>
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Rooms to block" hint={v.packageId === "wedding-venue-package" ? "Package includes 15 rooms" : "Optional"}>
          {(p) => <input {...p} inputMode="numeric" value={v.roomsBlocked} onChange={(e) => setV((s) => ({ ...s, roomsBlocked: e.target.value.replace(/\D/g, "").slice(0, 2) }))} className={inputClass} />}
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-ink" id="ev-status-label">
            Status
          </span>
          {manage ? (
            <Segmented
              label="Status"
              value={v.status}
              onChange={(s) => setV((x) => ({ ...x, status: s }))}
              options={[
                { value: "enquiry", label: "Enquiry" },
                { value: "tentative", label: "Hold" },
                { value: "confirmed", label: "Confirmed" },
              ]}
            />
          ) : (
            <p className="text-sm text-muted">Saved as an enquiry — a manager holds or confirms dates.</p>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-white p-4 ring-1 ring-line" aria-live="polite">
        {price ? (
          <>
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-muted">
                {price.pkg.name} · {price.days} day{price.days === 1 ? "" : "s"} × {formatMoney(price.perDay)}
              </span>
              <span className="font-heading text-2xl text-forest-900">{formatMoney(price.total)}</span>
            </div>
            <p className="mt-1 text-sm text-muted">
              Advance {price.pkg.depositPercent}%: <span className="font-medium text-ink">{formatMoney(price.deposit)}</span> · {formatFullDate(v.startDate)}
              {price.days > 1 ? ` – ${formatFullDate(v.endDate)}` : ""}
            </p>
            {price.pkg.multiDayPricePerDay && price.days > 3 && (
              <p className="mt-2 text-sm text-st-hold">The wedding venue package covers 1–3 days; confirm pricing for longer events with the manager.</p>
            )}
          </>
        ) : (
          <p className="text-sm text-muted">Choose dates to see the price.</p>
        )}
      </div>

      <ErrorNote error={save.error} />
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={save.pending}>
          {save.pending ? "Saving…" : v.status === "enquiry" ? "Save enquiry" : v.status === "tentative" ? "Hold dates" : "Create event"}
        </Button>
      </div>
    </form>
  );
}
