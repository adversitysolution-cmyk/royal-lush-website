import { useState } from "react";
import {
  HiOutlinePhone,
  HiOutlineEnvelope,
  HiOutlineMapPin,
  HiOutlinePencilSquare,
  HiOutlineLockClosed,
  HiOutlineChevronRight,
} from "react-icons/hi2";
import { getGuest, getToday, POOL_SLOTS, VENUES } from "../../api";
import { updateGuestContact } from "../../api/payments-extra";
import { useApi, useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { formatDayMonth, formatFullDate, formatRange, formatMonthYear } from "../../lib/dates";
import { formatMoney, plural } from "../../lib/format";
import { PAYMENT_METHOD } from "../../lib/status";
import { Drawer, StatusChip, Button, Field, inputClass, ErrorNote, Skeleton, Tabs, Avatar, useToast } from "../ui";

/** Guest profile drawer. `guestId` null closes it; `onOpenBooking(ref)` opens a stay. */
export default function GuestDrawer({ guestId, onClose, onOpenBooking }) {
  const { role, can } = useRole();
  const limited = role === "accounts";
  const { data: g, loading, error } = useApi(() => (guestId ? getGuest(guestId) : Promise.resolve(null)), [guestId]);
  const [tab, setTab] = useState("bookings");
  const [editing, setEditing] = useState(false);

  const close = () => {
    setEditing(false);
    setTab("bookings");
    onClose();
  };

  const footer =
    g &&
    !editing &&
    (limited ? (
      <p className="flex items-center gap-2 text-sm text-muted">
        <HiOutlineLockClosed aria-hidden /> Contact details are hidden for the Accounts role.
      </p>
    ) : (
      <div className="flex flex-wrap gap-2">
        <a href={`mailto:${g.email}?subject=${encodeURIComponent("Your stay at The Royal Lush")}`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-forest-800 px-4 text-[15px] font-medium text-white hover:bg-forest-900">
          <HiOutlineEnvelope aria-hidden /> Email guest
        </a>
        {can("guests.manage") && (
          <Button icon={HiOutlinePencilSquare} onClick={() => setEditing(true)}>
            Edit contact
          </Button>
        )}
      </div>
    ));

  return (
    <Drawer open={Boolean(guestId)} onClose={close} title={g ? `Guest ${g.name}` : "Guest profile"} width="w-[520px]" footer={footer}>
      {loading && !g && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-12 w-60" />
          <Skeleton className="h-24" />
          <Skeleton className="h-48" />
        </div>
      )}
      <ErrorNote error={error} />
      {g && (editing ? <EditContact g={g} onDone={() => setEditing(false)} /> : <Profile g={g} limited={limited} tab={tab} setTab={setTab} onOpenBooking={onOpenBooking} />)}
    </Drawer>
  );
}

function Profile({ g, limited, tab, setTab, onOpenBooking }) {
  const stays = g.bookings.filter((b) => b.status !== "cancelled");
  const nights = stays.filter((b) => b.status !== "no_show").reduce((s, b) => s + b.nights, 0);
  const spend = g.payments.reduce((s, p) => s + p.amount, 0);
  const today = getToday();
  const lastStay = stays.filter((b) => b.checkIn <= today && b.status !== "no_show").map((b) => b.checkIn).sort().at(-1);
  const nextStay = stays.filter((b) => b.checkIn > today).map((b) => b.checkIn).sort()[0];
  const bookings = [...g.bookings].sort((a, b) => (a.checkIn < b.checkIn ? 1 : -1));
  const payments = [...g.payments].sort((a, b) => (a.date < b.date ? 1 : -1));
  const tabs = [
    { value: "bookings", label: "Stays", count: g.bookings.length || null },
    ...(limited
      ? []
      : [
          { value: "pool", label: "Pool", count: g.pool.length || null },
          { value: "events", label: "Events", count: g.events.length || null },
        ]),
    { value: "payments", label: "Payments", count: g.payments.length || null },
  ];

  return (
    <>
      <div className="flex items-center gap-4 pr-12">
        <span className="scale-125">
          <Avatar name={g.name} />
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-[28px] leading-tight text-forest-900">{g.name}</h2>
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <HiOutlineMapPin aria-hidden /> {g.city} · Guest since {formatMonthYear(g.createdAt)}
          </p>
        </div>
      </div>

      {!limited && (
        <div className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-line">
          <a href={`tel:${g.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 rounded text-sm text-ink hover:underline">
            <HiOutlinePhone aria-hidden className="text-muted" /> {g.phone}
          </a>
          <a href={`mailto:${g.email}`} className="mt-2 flex items-center gap-2 rounded text-sm text-ink hover:underline">
            <HiOutlineEnvelope aria-hidden className="text-muted" /> {g.email}
          </a>
        </div>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ["Stays", stays.length],
          ["Nights", nights],
          ["Total spend", formatMoney(spend)],
          ["Last stay", lastStay ? formatDayMonth(lastStay) : "—", nextStay && `Next: ${formatDayMonth(nextStay)}`],
        ].map(([k, v, hint]) => (
          <div key={k} className="rounded-xl bg-white px-3 py-2.5 ring-1 ring-line">
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="mt-0.5 font-heading text-lg text-ink">{v}</dd>
            {hint && <dd className="text-xs text-muted">{hint}</dd>}
          </div>
        ))}
      </dl>

      <Tabs className="mt-5" label="Guest history" value={tab} onChange={setTab} tabs={tabs} />

      {tab === "bookings" && (
        <ul className="mt-3 flex flex-col gap-2">
          {bookings.length === 0 && <li className="text-sm text-muted">No room stays yet.</li>}
          {bookings.map((b) => (
            <li key={b.reference}>
              <button type="button" onClick={() => onOpenBooking(b.reference)} className="flex w-full items-center justify-between gap-3 rounded-xl bg-white p-3 text-left ring-1 ring-line transition-colors hover:bg-forest-50">
                <span className="min-w-0 text-sm">
                  <span className="font-medium text-forest-800">{b.reference}</span> · {b.roomType.name}
                  {b.unit ? ` ${b.unit.code}` : ""}
                  <span className="block text-xs text-muted">
                    {formatRange(b.checkIn, b.checkOut)} · {plural(b.nights, "night")} · {formatMoney(b.total)}
                    {b.balance > 0 && b.status !== "cancelled" ? ` · ${formatMoney(b.balance)} due` : ""}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <StatusChip status={b.status} />
                  <HiOutlineChevronRight aria-hidden className="text-muted" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {tab === "pool" && (
        <ul className="mt-3 flex flex-col gap-2">
          {g.pool.length === 0 && <li className="text-sm text-muted">No pool visits yet.</li>}
          {[...g.pool]
            .sort((a, b) => (a.date < b.date ? 1 : -1))
            .map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl bg-white p-3 ring-1 ring-line">
                <span className="text-sm">
                  <span className="font-medium">{r.kind === "party" ? "Pool party" : "Day passes"}</span> · {r.id}
                  <span className="block text-xs text-muted">
                    {formatFullDate(r.date)} · {POOL_SLOTS.find((s) => s.id === r.slotId)?.label} · {plural(r.adults, "adult")}
                    {r.children ? `, ${plural(r.children, "child", "children")}` : ""}
                  </span>
                </span>
                <span className="text-right text-sm">
                  {formatMoney(r.total)}
                  <span className="block text-xs capitalize text-muted">{r.status}</span>
                </span>
              </li>
            ))}
        </ul>
      )}

      {tab === "events" && (
        <ul className="mt-3 flex flex-col gap-2">
          {g.events.length === 0 && <li className="text-sm text-muted">No events booked.</li>}
          {g.events.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 rounded-xl bg-white p-3 ring-1 ring-line">
              <span className="min-w-0 text-sm">
                <span className="font-medium">{e.title}</span>
                <span className="block text-xs text-muted">
                  {e.id} · {e.startDate === e.endDate ? formatFullDate(e.startDate) : formatRange(e.startDate, e.endDate)} · {VENUES.find((v) => v.id === e.venueId)?.name} · {formatMoney(e.total)}
                </span>
              </span>
              <StatusChip kind="event" status={e.status} />
            </li>
          ))}
        </ul>
      )}

      {tab === "payments" && (
        <ul className="mt-3 flex flex-col gap-2">
          {payments.length === 0 && <li className="text-sm text-muted">No payments yet.</li>}
          {payments.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl bg-white p-3 ring-1 ring-line">
              <span className="text-sm">
                <span className={p.amount < 0 ? "font-medium text-st-cancelled" : "font-medium"}>{p.amount < 0 ? `−${formatMoney(-p.amount)}` : formatMoney(p.amount)}</span> · {PAYMENT_METHOD[p.method]}
                <span className="block text-xs text-muted">
                  {p.id} · {p.reference} · {formatFullDate(p.date)}
                </span>
              </span>
              <StatusChip kind="payment" status={p.status} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function EditContact({ g, onDone }) {
  const { role, user } = useRole();
  const toast = useToast();
  const save = useMutation(updateGuestContact);
  const [form, setForm] = useState({ name: g.name, email: g.email, phone: g.phone, city: g.city });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const fields = save.error?.fields ?? {};

  const submit = async (e) => {
    e.preventDefault();
    try {
      await save.run(g.id, form, { role, actor: `${user.name} (${user.label})` });
      toast("Contact details saved");
      onDone();
    } catch {
      /* shown inline */
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="pr-12">
        <h2 className="text-[26px] leading-tight text-forest-900">Edit contact</h2>
        <p className="text-sm text-muted">Changes apply to future confirmations and receipts. Past emails are not resent.</p>
      </div>
      <Field label="Full name" error={fields.name}>
        {(a) => <input {...a} autoFocus value={form.name} onChange={set("name")} autoComplete="off" className={inputClass} />}
      </Field>
      <Field label="Email" error={fields.email}>
        {(a) => <input {...a} type="email" value={form.email} onChange={set("email")} autoComplete="off" className={inputClass} />}
      </Field>
      <Field label="Phone" hint="Include the country code, e.g. +91" error={fields.phone}>
        {(a) => <input {...a} type="tel" value={form.phone} onChange={set("phone")} autoComplete="off" className={inputClass} />}
      </Field>
      <Field label="City">{(a) => <input {...a} value={form.city} onChange={set("city")} autoComplete="off" className={inputClass} />}</Field>
      {save.error && !save.error.fields && <ErrorNote error={save.error} />}
      {save.error?.fields && <p role="alert" className="text-sm text-st-cancelled">{save.error.title}.</p>}
      <div className="flex gap-2">
        <Button type="submit" variant="primary" disabled={save.pending}>
          {save.pending ? "Saving…" : "Save changes"}
        </Button>
        <Button onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}
