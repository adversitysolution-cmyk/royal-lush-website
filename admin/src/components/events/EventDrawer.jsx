import { useState } from "react";
import { Link } from "react-router-dom";
import {
  HiChevronRight,
  HiOutlineBanknotes,
  HiOutlineBuildingOffice2,
  HiOutlineCalendarDays,
  HiOutlineCheckCircle,
  HiOutlineClock,
  HiOutlineDocumentText,
  HiOutlineEnvelope,
  HiOutlineExclamationTriangle,
  HiOutlineGift,
  HiOutlineHomeModern,
  HiOutlineMapPin,
  HiOutlinePencilSquare,
  HiOutlinePhone,
  HiOutlineSparkles,
  HiOutlineUser,
  HiOutlineUserGroup,
  HiOutlineXCircle,
  HiCheck,
} from "react-icons/hi2";
import { getToday, recordPayment, saveEvent, searchAvailability, VENUES, EVENT_PACKAGES } from "../../api";
import { eventPrice, findVenueClash, getEvent, rescheduleEvent, setEventStatus } from "../../api/pool-events-extra";
import { useApi, useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { addDays, formatFullDate, formatRange } from "../../lib/dates";
import { cx, formatMoney, plural } from "../../lib/format";
import { PAYMENT_METHOD } from "../../lib/status";
import { Button, Drawer, ErrorNote, Field, Select, Skeleton, StatusChip, Tabs, inputClass, useToast } from "../ui";

function Row({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon aria-hidden className="mt-0.5 shrink-0 text-lg text-muted" />
      <span className="w-32 shrink-0 text-sm text-muted">{label}</span>
      <span className="min-w-0 flex-1 text-sm text-ink">{children}</span>
    </div>
  );
}

const dateLabel = (e) => (e.startDate === e.endDate ? formatFullDate(e.startDate) : `${formatRange(e.startDate, e.endDate)} ${e.endDate.slice(0, 4)} · ${plural(e.days, "day")}`);

/** Event detail drawer (mockup 5, right panel). */
export default function EventDrawer({ id, events, conflicts, onClose }) {
  const [tab, setTab] = useState("overview");
  const close = () => {
    setTab("overview");
    onClose();
  };
  return (
    <Drawer open={Boolean(id)} onClose={close} title={id ? `Event ${id}` : ""} image="/wedding.jpg" width="w-[520px]">
      {id && <Body key={id} id={id} events={events} conflicts={conflicts} tab={tab} setTab={setTab} />}
    </Drawer>
  );
}

function Body({ id, events, conflicts, tab, setTab }) {
  const { data: e, loading, error } = useApi(() => getEvent(id), [id]);
  const [panel, setPanel] = useState(null); // edit | pay | quote | resolve | cancel
  if (loading && !e) return <Skeleton className="h-64" />;
  if (error) return <ErrorNote error={error} />;
  if (!e) return null;
  const mine = conflicts.filter((c) => c.a === id || c.b === id);
  const toggle = (p) => setPanel(panel === p ? null : p);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <StatusChip kind="event" status={e.status} />
        <span className="text-xs text-muted">{e.id}</span>
      </div>
      <h2 className="mt-2 text-[28px] leading-tight text-forest-900">{e.title}</h2>
      <p className="mt-1 flex items-center gap-2 text-sm text-muted">
        <HiOutlineCalendarDays aria-hidden /> {dateLabel(e)}
      </p>

      {mine.map((c, i) => (
        <ConflictBanner key={i} c={c} e={e} events={events} open={panel === `resolve-${i}`} onToggle={() => toggle(`resolve-${i}`)} />
      ))}

      <Actions e={e} panel={panel} toggle={toggle} setPanel={setPanel} />
      {panel === "edit" && <EditPanel e={e} close={() => setPanel(null)} />}
      {panel === "pay" && <PayPanel e={e} close={() => setPanel(null)} />}
      {panel === "quote" && <QuotePanel e={e} close={() => setPanel(null)} />}

      <Tabs
        className="mt-5"
        label="Event sections"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "overview", label: "Overview" },
          { value: "rooms", label: "Rooms", count: e.roomsBlocked || null },
          { value: "resources", label: "Resources" },
          { value: "notes", label: "Notes", count: e.notes.length || null },
          { value: "activity", label: "Activity" },
        ]}
      />
      <div className="mt-3">
        {tab === "overview" && <Overview e={e} setTab={setTab} openPay={() => setPanel("pay")} />}
        {tab === "rooms" && <RoomsTab e={e} />}
        {tab === "resources" && <ResourcesTab e={e} />}
        {tab === "notes" && <NotesTab e={e} />}
        {tab === "activity" && <ActivityTab e={e} />}
      </div>
    </div>
  );
}

function Actions({ e, panel, toggle, setPanel }) {
  const { can, user } = useRole();
  const toast = useToast();
  const status = useMutation(setEventStatus);
  const manage = can("events.manage");
  const go = async (s, msg) => {
    try {
      await status.run(e.id, s, user.name);
      toast(msg);
      setPanel(null);
    } catch (err) {
      toast(err.detail || err.message, "error");
    }
  };
  const live = !["completed", "cancelled"].includes(e.status);
  if (!live && !(can("payments.collect") && e.balance > 0)) return null;
  return (
    <div className="mt-4 flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {manage && e.status === "enquiry" && (
          <Button variant="primary" size="sm" icon={HiOutlineClock} disabled={status.pending} onClick={() => go("tentative", `Dates held for ${e.title}`)}>
            Hold dates
          </Button>
        )}
        {manage && e.status === "tentative" && (
          <Button variant="primary" size="sm" icon={HiOutlineCheckCircle} disabled={status.pending} onClick={() => go("confirmed", `${e.title} confirmed`)}>
            Confirm booking
          </Button>
        )}
        {can("events.enquiries") && ["enquiry", "tentative"].includes(e.status) && (
          <Button size="sm" icon={HiOutlineDocumentText} aria-expanded={panel === "quote"} onClick={() => toggle("quote")}>
            Quotation
          </Button>
        )}
        {manage && live && (
          <Button size="sm" icon={HiOutlinePencilSquare} aria-expanded={panel === "edit"} onClick={() => toggle("edit")}>
            Edit dates / venue
          </Button>
        )}
        {can("payments.collect") && e.balance > 0 && e.status !== "cancelled" && e.status !== "enquiry" && (
          <Button size="sm" icon={HiOutlineBanknotes} aria-expanded={panel === "pay"} onClick={() => toggle("pay")}>
            Record payment
          </Button>
        )}
        {manage && live && (
          <Button size="sm" variant="danger" icon={HiOutlineXCircle} aria-expanded={panel === "cancel"} onClick={() => toggle("cancel")}>
            {e.status === "tentative" ? "Release hold" : e.status === "enquiry" ? "Decline" : "Cancel event"}
          </Button>
        )}
      </div>
      {panel === "cancel" && (
        <div className="rounded-2xl bg-st-cancelled-bg p-4 text-sm text-st-cancelled">
          <p>
            {e.status === "confirmed" ? `Cancel ${e.title}? The venue and ${e.roomsBlocked} blocked rooms are released.` : `Mark ${e.title} as cancelled and free the dates?`}
            {e.amountPaid > 0 && " Refunds are handled in Payments & Accounts."}
          </p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="danger" disabled={status.pending} onClick={() => go("cancelled", `${e.title} cancelled`)}>
              Yes, cancel
            </Button>
            <Button size="sm" onClick={() => setPanel(null)}>
              Keep it
            </Button>
          </div>
        </div>
      )}
      {!manage && can("events.enquiries") && e.status === "enquiry" && <p className="text-xs text-muted">A manager holds or confirms the dates.</p>}
    </div>
  );
}

function ConflictBanner({ c, e, events, open, onToggle }) {
  const { can, user } = useRole();
  const toast = useToast();
  const otherId = c.a === e.id ? c.b : c.a;
  const other = events.find((x) => x.id === otherId);
  const venueName = VENUES.find((v) => v.id === c.venueId)?.name;
  const move = useMutation(rescheduleEvent);
  const clear = useMutation(saveEvent);
  const free = VENUES.filter((v) => v.id !== e.venueId && !findVenueClash(events, { venueId: v.id, startDate: e.startDate, endDate: e.endDate, ignoreId: e.id }));
  const [venueId, setVenueId] = useState(free[0]?.id ?? "");
  const changeVenue = async () => {
    try {
      await move.run(e.id, { venueId }, user.name);
      toast(`${e.title} moved to ${VENUES.find((v) => v.id === venueId).name}`);
    } catch {
      /* shown */
    }
  };
  const markChecked = async () => {
    try {
      await clear.run({ id: c.a, conflictWith: null }, user.name);
      toast("Timing checked — conflict cleared");
    } catch {
      /* shown */
    }
  };
  return (
    <div className="mt-4 rounded-2xl border border-st-occupied/25 bg-st-occupied-bg p-4 text-sm text-st-occupied">
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-start gap-2">
          <HiOutlineExclamationTriangle aria-hidden className="mt-0.5 shrink-0 text-lg" />
          <span>
            <strong className="block font-heading text-base font-normal">Scheduling conflict</strong>
            {c.note
              ? `${other?.title ?? "Another event"} (${other?.venue.name}) is on the same day. ${c.note}`
              : `${venueName} is also booked for ${other?.title ?? "another event"} on overlapping dates.`}
          </span>
        </p>
        {can("events.manage") && (
          <Button size="sm" className="shrink-0 border-st-occupied/30 text-st-occupied" aria-expanded={open} onClick={onToggle}>
            Resolve
          </Button>
        )}
      </div>
      {open && (
        <div className="mt-3 flex flex-col gap-2 rounded-xl bg-white p-3 text-ink">
          {free.length ? (
            <div className="flex flex-wrap items-end gap-2">
              <Field label={`Move ${e.title} to`} className="min-w-[200px] flex-1">
                {(p) => <Select {...p} value={venueId} onChange={(ev) => setVenueId(ev.target.value)} options={free.map((v) => ({ value: v.id, label: `${v.name} (free · up to ${v.capacity})` }))} />}
              </Field>
              <Button variant="primary" disabled={move.pending} onClick={changeVenue}>
                Change venue
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted">No other venue is free on these dates — change the dates instead.</p>
          )}
          {c.note && (
            <Button size="sm" variant="ghost" disabled={clear.pending} onClick={markChecked} className="self-start">
              Timing and shared spaces checked — clear the warning
            </Button>
          )}
          <ErrorNote error={move.error || clear.error} />
        </div>
      )}
    </div>
  );
}

function Overview({ e, setTab, openPay }) {
  const { can } = useRole();
  const depositDue = Math.round((e.total * (e.package?.depositPercent ?? 25)) / 100);
  const pct = e.total ? Math.round((e.amountPaid / e.total) * 100) : 0;
  return (
    <div className="flex flex-col gap-3">
      <div className="divide-y divide-line rounded-2xl bg-white px-4 ring-1 ring-line">
        <Row icon={HiOutlineSparkles} label="Event type">{e.type}</Row>
        <Row icon={HiOutlineUser} label="Client / host">
          <span className="block font-medium">{e.client.name}</span>
          <a href={`mailto:${e.client.email}`} className="mt-0.5 flex items-center gap-1.5 hover:underline">
            <HiOutlineEnvelope aria-hidden className="text-muted" /> {e.client.email}
          </a>
          <a href={`tel:${e.client.phone.replace(/\s/g, "")}`} className="mt-0.5 flex items-center gap-1.5 hover:underline">
            <HiOutlinePhone aria-hidden className="text-muted" /> {e.client.phone}
          </a>
        </Row>
        <Row icon={HiOutlineUserGroup} label="Expected guests">
          {e.guests} guests
          {e.guests > e.venue.capacity && <span className="ml-2 rounded-full bg-st-hold-bg px-2 py-0.5 text-xs font-medium text-st-hold">Over venue capacity ({e.venue.capacity})</span>}
        </Row>
        <Row icon={HiOutlineMapPin} label="Venue">{e.venue.name}</Row>
        <Row icon={HiOutlineGift} label="Package">{e.package?.name}</Row>
        <Row icon={HiOutlineClock} label="Event timeline">
          <span className="grid grid-cols-[76px_1fr] gap-y-0.5">
            <span className="text-muted">Setup</span> <span>{e.timeline?.setup || "—"}</span>
            <span className="text-muted">Event</span> <span>{e.timeline?.event || "—"}</span>
            <span className="text-muted">Teardown</span> <span>{e.timeline?.teardown || "—"}</span>
          </span>
        </Row>
      </div>

      <h3 className="mt-2 flex items-center justify-between text-lg text-forest-900">
        Linked room allocation
        <button type="button" onClick={() => setTab("rooms")} className="rounded text-sm font-medium text-forest-700 hover:underline">
          Manage
        </button>
      </h3>
      <button type="button" onClick={() => setTab("rooms")} className="flex items-center gap-3 rounded-2xl bg-forest-50 p-3.5 text-left ring-1 ring-line hover:ring-forest-600/40">
        <HiOutlineHomeModern aria-hidden className="text-2xl text-forest-700" />
        <span className="flex-1 text-sm">
          <span className="block font-medium text-ink">{e.roomsBlocked ? `${plural(e.roomsBlocked, "room")} blocked` : "No rooms blocked"}</span>
          <span className="block text-muted">
            {e.roomsBlocked ? "Wedding party & family stay" : "Allocate rooms for the party"} · {formatRange(e.startDate, addDays(e.endDate, 1))}
          </span>
        </span>
        <HiChevronRight aria-hidden className="text-muted" />
      </button>

      <h3 className="mt-2 text-lg text-forest-900">Resources & services</h3>
      <ul className="flex flex-col gap-1.5 text-sm">
        {e.resources.map((r) => {
          const done = (e.resourcesDone ?? e.resources).includes(r);
          return (
            <li key={r} className="flex items-center gap-2">
              {done ? <HiCheck aria-label="Arranged" className="text-st-checkedin" /> : <span className="h-3.5 w-3.5 rounded-full border border-muted" aria-label="To arrange" />}
              {r}
            </li>
          );
        })}
      </ul>

      <h3 className="mt-2 text-lg text-forest-900">Payments</h3>
      <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
        <dl className="grid grid-cols-2 gap-y-1.5 text-sm">
          <dt className="text-muted">Total</dt>
          <dd className="text-right font-medium">{formatMoney(e.total)}</dd>
          <dt className="text-muted">Paid</dt>
          <dd className="text-right">
            {formatMoney(e.amountPaid)} <span className="text-muted">({pct}%)</span>
          </dd>
          <dt className="text-muted">Advance ({e.package?.depositPercent ?? 25}%)</dt>
          <dd className={cx("text-right", e.amountPaid >= depositDue ? "text-st-available" : "text-st-hold")}>
            {formatMoney(depositDue)} {e.amountPaid >= depositDue ? "· received" : "· due"}
          </dd>
          <dt className="border-t border-line pt-2 text-muted">Balance</dt>
          <dd className="border-t border-line pt-2 text-right font-heading text-xl text-forest-900">{formatMoney(e.balance)}</dd>
        </dl>
        <div className="mt-2 h-2 rounded-full bg-forest-50" aria-hidden>
          <div className="h-full rounded-full bg-forest-600" style={{ width: `${pct}%` }} />
        </div>
        {can("payments.collect") && e.balance > 0 && !["cancelled", "enquiry"].includes(e.status) && (
          <Button size="sm" className="mt-3" icon={HiOutlineBanknotes} onClick={openPay}>
            Record payment
          </Button>
        )}
      </div>
    </div>
  );
}

function RoomsTab({ e }) {
  const { can, user } = useRole();
  const toast = useToast();
  const checkOut = addDays(e.endDate, 1);
  const { data, loading } = useApi(() => searchAvailability({ checkIn: e.startDate, checkOut }), [e.startDate, checkOut]);
  const [n, setN] = useState(String(e.roomsBlocked));
  const save = useMutation(saveEvent);
  const free = data ? data.reduce((s, t) => s + t.units.length, 0) : null;
  const included = e.package?.inclusions.find((x) => /rooms/i.test(x));
  const submit = async (ev) => {
    ev.preventDefault();
    try {
      await save.run({ id: e.id, roomsBlocked: Number(n) || 0 }, user.name);
      toast(`Room block updated to ${Number(n) || 0}`);
    } catch {
      /* shown */
    }
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
        <p className="text-sm text-muted">
          Stay {formatRange(e.startDate, checkOut)} · {plural(e.days, "night")}
          {included ? ` · package includes ${included}` : ""}
        </p>
        <p className="mt-1 font-heading text-2xl text-forest-900">{e.roomsBlocked ? `${plural(e.roomsBlocked, "room")} blocked` : "No rooms blocked yet"}</p>
      </div>
      <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
        <h4 className="text-sm font-medium text-ink">Rooms free on those nights</h4>
        {loading && !data ? (
          <Skeleton className="mt-2 h-16" />
        ) : (
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {data?.map((t) => (
              <li key={t.roomType.id} className="flex justify-between">
                <span>{t.roomType.name}</span>
                <span className={cx("font-medium", t.units.length ? "text-ink" : "text-st-occupied")}>{t.units.length} free</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {can("events.manage") && !["completed", "cancelled"].includes(e.status) && (
        <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
          <Field label="Rooms to block" hint={free != null ? `${free} rooms currently free` : undefined} error={free != null && Number(n) > free + e.roomsBlocked ? "More rooms than are free on those nights." : undefined}>
            {(p) => <input {...p} inputMode="numeric" value={n} onChange={(ev) => setN(ev.target.value.replace(/\D/g, "").slice(0, 2))} className={cx(inputClass, "w-32")} />}
          </Field>
          <Button type="submit" variant="primary" disabled={save.pending}>
            Save allocation
          </Button>
        </form>
      )}
      <p className="text-xs text-muted">
        The block is recorded on the event. Assign the individual rooms from the{" "}
        <Link to="/bookings/calendar" className="font-medium text-forest-700 underline">
          Booking Calendar
        </Link>
        .
      </p>
      <ErrorNote error={save.error} />
    </div>
  );
}

function ResourcesTab({ e }) {
  const { can, user } = useRole();
  const toast = useToast();
  const save = useMutation(saveEvent);
  const [item, setItem] = useState("");
  const done = e.resourcesDone ?? e.resources;
  const edit = can("events.manage") && !["completed", "cancelled"].includes(e.status);
  const pool = e.venueId === "poolside" || e.package?.inclusions.some((x) => /pool/i.test(x));
  const toggle = async (r) => {
    const next = done.includes(r) ? done.filter((x) => x !== r) : [...done, r];
    try {
      await save.run({ id: e.id, resourcesDone: next }, user.name);
    } catch {
      /* shown */
    }
  };
  const add = async (ev) => {
    ev.preventDefault();
    const t = item.trim();
    if (!t) return;
    try {
      await save.run({ id: e.id, resources: [...e.resources, t], resourcesDone: done.filter((x) => x !== t) }, user.name);
      setItem("");
      toast(`${t} added`);
    } catch {
      /* shown */
    }
  };
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-1.5 rounded-2xl bg-white p-4 ring-1 ring-line">
        {e.resources.map((r) => (
          <li key={r}>
            <label className="flex items-center gap-2.5 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-forest-700" checked={done.includes(r)} disabled={!edit || save.pending} onChange={() => toggle(r)} />
              {r}
            </label>
          </li>
        ))}
      </ul>
      {edit && (
        <form onSubmit={add} className="flex gap-2">
          <label className="sr-only" htmlFor="add-resource">
            Add a resource or service
          </label>
          <input id="add-resource" value={item} onChange={(ev) => setItem(ev.target.value)} placeholder="Add a service, e.g. Photographer" className={inputClass} />
          <Button type="submit" disabled={!item.trim() || save.pending}>
            Add
          </Button>
        </form>
      )}
      {pool && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-st-enquiry-bg/60 p-4 text-sm">
          <span>
            <span className="block font-medium text-ink">Swimming pool</span>
            <span className="text-muted">Included for this event — reserve the slot so day passes aren't sold.</span>
          </span>
          <Link to={`/pool?new=party&date=${e.startDate}`} className="inline-flex h-9 items-center rounded-xl border border-line bg-white px-3 font-medium text-forest-800 hover:bg-forest-50">
            Reserve pool slot
          </Link>
        </div>
      )}
      <ErrorNote error={save.error} />
    </div>
  );
}

function NotesTab({ e }) {
  const { can, user } = useRole();
  const toast = useToast();
  const save = useMutation(saveEvent);
  const [text, setText] = useState("");
  const add = async (ev) => {
    ev.preventDefault();
    if (!text.trim()) return;
    try {
      await save.run({ id: e.id, notes: [{ at: new Date().toISOString(), by: user.name, text: text.trim() }, ...e.notes] }, user.name);
      setText("");
      toast("Note added");
    } catch {
      /* shown */
    }
  };
  return (
    <div className="flex flex-col gap-3">
      {can("events.enquiries") && (
        <form onSubmit={add} className="flex flex-col gap-2">
          <label htmlFor="event-note" className="text-sm font-medium text-ink">
            Add a note
          </label>
          <textarea id="event-note" rows={3} value={text} onChange={(ev) => setText(ev.target.value)} className={cx(inputClass, "h-auto py-2")} placeholder="Menu preferences, decor, timing…" />
          <Button type="submit" size="sm" className="self-start" disabled={!text.trim() || save.pending}>
            Save note
          </Button>
        </form>
      )}
      {e.notes.length === 0 && <p className="text-sm text-muted">No notes yet.</p>}
      <ul className="flex flex-col gap-2">
        {e.notes.map((n, i) => (
          <li key={i} className="rounded-xl bg-white p-3 text-sm ring-1 ring-line">
            {n.text}
            <span className="mt-1 block text-xs text-muted">
              {n.by} · {new Date(n.at).toLocaleString("en-IN")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ActivityTab({ e }) {
  const items = [
    ...e.activity.map((a) => ({ at: a.at, text: `${a.action.replace("event.", "").replace(/_/g, " ")}${a.detail?.to ? ` → ${a.detail.to}` : ""}`, by: a.actor })),
    ...e.payments.map((p) => ({ at: p.date, text: `Payment ${formatMoney(p.amount)} · ${PAYMENT_METHOD[p.method]}`, by: p.status === "captured" ? "Received" : "To verify" })),
  ].sort((a, b) => (a.at < b.at ? 1 : -1));
  if (!items.length) return <p className="text-sm text-muted">No activity recorded in this session yet.</p>;
  return (
    <ol className="border-l-2 border-line pl-4">
      {items.map((a, i) => (
        <li key={i} className="relative pb-4">
          <span className="absolute -left-[23px] top-1 h-3 w-3 rounded-full border-2 border-white bg-forest-600" aria-hidden />
          <p className="text-sm capitalize text-ink">{a.text}</p>
          <p className="text-xs text-muted">
            {a.by} · {a.at.length > 10 ? new Date(a.at).toLocaleString("en-IN") : formatFullDate(a.at)}
          </p>
        </li>
      ))}
    </ol>
  );
}

function EditPanel({ e, close }) {
  const { user } = useRole();
  const toast = useToast();
  const [v, setV] = useState({ startDate: e.startDate, endDate: e.endDate, venueId: e.venueId, packageId: e.packageId });
  const save = useMutation(rescheduleEvent);
  const price = v.endDate >= v.startDate ? eventPrice(v.packageId, v.startDate, v.endDate) : null;
  const submit = async (ev) => {
    ev.preventDefault();
    try {
      await save.run(e.id, v, user.name);
      toast(`${e.title} updated`);
      close();
    } catch {
      /* shown */
    }
  };
  return (
    <form onSubmit={submit} className="mt-3 flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-line">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Start date">{(p) => <input {...p} type="date" min={getToday()} value={v.startDate} onChange={(x) => setV({ ...v, startDate: x.target.value, endDate: v.endDate >= x.target.value ? v.endDate : x.target.value })} className={inputClass} />}</Field>
        <Field label="End date">{(p) => <input {...p} type="date" min={v.startDate} value={v.endDate} onChange={(x) => setV({ ...v, endDate: x.target.value })} className={inputClass} />}</Field>
        <Field label="Venue">{(p) => <Select {...p} value={v.venueId} onChange={(x) => setV({ ...v, venueId: x.target.value })} options={VENUES.map((x) => ({ value: x.id, label: x.name }))} />}</Field>
        <Field label="Package">{(p) => <Select {...p} value={v.packageId} onChange={(x) => setV({ ...v, packageId: x.target.value })} options={EVENT_PACKAGES.map((x) => ({ value: x.id, label: x.name }))} />}</Field>
      </div>
      {price && (
        <p className="text-sm text-muted">
          New price: <span className="font-medium text-ink">{formatMoney(price.total)}</span> ({price.days} × {formatMoney(price.perDay)})
          {price.total !== e.total && <span> · was {formatMoney(e.total)}</span>}
        </p>
      )}
      <ErrorNote error={save.error} />
      <div className="flex gap-2">
        <Button size="sm" type="submit" variant="primary" disabled={save.pending || !price}>
          Save changes
        </Button>
        <Button size="sm" onClick={close}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function PayPanel({ e, close }) {
  const { user } = useRole();
  const toast = useToast();
  const deposit = Math.max(0, Math.round((e.total * (e.package?.depositPercent ?? 25)) / 100) - e.amountPaid);
  const [amount, setAmount] = useState(String(Math.round((deposit || e.balance) / 100)));
  const [method, setMethod] = useState("bank_transfer");
  const save = useMutation(recordPayment);
  const rupees = Number(amount) || 0;
  const submit = async (ev) => {
    ev.preventDefault();
    try {
      await save.run(e.id, { amount: rupees * 100, method }, user.name);
      toast(`Payment of ₹${rupees.toLocaleString("en-IN")} recorded for ${e.title}`);
      close();
    } catch {
      /* shown */
    }
  };
  return (
    <form onSubmit={submit} className="mt-3 flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-line">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount (₹)" hint={deposit ? `Advance still due ${formatMoney(deposit)}` : `Balance ${formatMoney(e.balance)}`} error={rupees * 100 > e.balance ? "More than the balance." : undefined}>
          {(p) => <input {...p} inputMode="numeric" value={amount} onChange={(x) => setAmount(x.target.value.replace(/\D/g, ""))} className={inputClass} />}
        </Field>
        <Field label="Method">{(p) => <Select {...p} value={method} onChange={(x) => setMethod(x.target.value)} options={Object.entries(PAYMENT_METHOD).map(([value, label]) => ({ value, label }))} />}</Field>
      </div>
      <ErrorNote error={save.error} />
      <div className="flex gap-2">
        <Button size="sm" type="submit" variant="primary" disabled={save.pending || rupees <= 0 || rupees * 100 > e.balance}>
          Record payment
        </Button>
        <Button size="sm" onClick={close}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function QuotePanel({ e, close }) {
  const price = eventPrice(e.packageId, e.startDate, e.endDate);
  const lines = [
    `Dear ${e.client.name},`,
    "",
    `Thank you for your enquiry for ${e.title} at The Royal Lush.`,
    "",
    `Dates: ${dateLabel(e)}`,
    `Venue: ${e.venue.name}`,
    `Expected guests: ${e.guests}`,
    `Package: ${price.pkg.name}`,
    `Price: ${price.days} day(s) × ${formatMoney(price.perDay)} = ${formatMoney(price.total)}`,
    `Advance to hold the dates (${price.pkg.depositPercent}%): ${formatMoney(price.deposit)}`,
    `Includes: ${price.pkg.inclusions.join(", ")}`,
    "",
    "Warm regards,",
    "The Royal Lush Resort",
  ];
  const href = `mailto:${e.client.email}?subject=${encodeURIComponent(`Quotation — ${e.title}`)}&body=${encodeURIComponent(lines.join("\n"))}`;
  return (
    <div className="mt-3 rounded-2xl bg-white p-4 ring-1 ring-line">
      <h3 className="flex items-center gap-2 text-lg text-forest-900">
        <HiOutlineBuildingOffice2 aria-hidden /> Quotation
      </h3>
      <dl className="mt-2 grid grid-cols-2 gap-y-1 text-sm">
        <dt className="text-muted">Package</dt>
        <dd className="text-right">{price.pkg.name}</dd>
        <dt className="text-muted">Rate</dt>
        <dd className="text-right">
          {price.days} × {formatMoney(price.perDay)}
        </dd>
        <dt className="text-muted">Total</dt>
        <dd className="text-right font-medium">{formatMoney(price.total)}</dd>
        <dt className="text-muted">Advance ({price.pkg.depositPercent}%)</dt>
        <dd className="text-right">{formatMoney(price.deposit)}</dd>
      </dl>
      <p className="mt-2 text-xs text-muted">Includes {price.pkg.inclusions.join(", ")}.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={href} className="inline-flex h-9 items-center gap-2 rounded-xl bg-forest-800 px-3 text-sm font-medium text-white hover:bg-forest-900">
          <HiOutlineEnvelope aria-hidden /> Email quotation
        </a>
        <Button size="sm" onClick={close}>
          Close
        </Button>
      </div>
      <p className="mt-2 text-xs text-muted">Opens your email app with the quotation filled in — review before sending.</p>
    </div>
  );
}
