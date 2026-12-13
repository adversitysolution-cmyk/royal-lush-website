import { useCallback, useEffect, useState } from "react";
import { staffRequest } from "../api/staff";
import { METHODS, Field, Notice, Section, input, localToday, useAction } from "./OpsShared";

const MANAGER = (role) => role === "manager";
const ENQUIRE = (role) => role === "manager" || role === "reception";
const COLLECT = (role) => role === "owner" || role === "reception" || role === "accounts";
const EVENT_TYPES = ["wedding", "reception", "sangeet", "corporate", "birthday", "other"];
const STATUS_LABEL = { enquiry: "Enquiry", tentative: "Tentative hold", confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled" };
const NEXT = {
  enquiry: ["tentative", "cancelled"],
  tentative: ["confirmed", "enquiry", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [],
  cancelled: ["enquiry"],
};

const rupees = (money) => money?.formatted ?? "₹0";

function EventRow({ e, role, onChanged, onSessionExpired }) {
  const [paying, setPaying] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("bank_transfer");
  const { pending, notice, run } = useAction(onSessionExpired);

  const setStatus = (to) => run(
    () => staffRequest(`/admin/events/${e.reference}`, { method: "PATCH", body: { status: to } }),
    `${e.reference} is now ${STATUS_LABEL[to].toLowerCase()}.`,
  ).then((ok) => ok && onChanged());

  const pay = (event) => {
    event.preventDefault();
    run(
      () => staffRequest(`/admin/events/${e.reference}/payments`, { method: "POST", body: { amount: Math.round(Number(amount) * 100), method } }),
      "Payment recorded. Accounts will verify it.",
    ).then((ok) => {
      if (ok) {
        setPaying(false);
        setAmount("");
        onChanged();
      }
    });
  };

  const actions = MANAGER(role) ? NEXT[e.status] ?? [] : [];
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="text-sm">
          <p className="font-medium text-ink">{e.title} <span className="font-normal text-muted">· {e.reference}</span></p>
          <p className="text-muted">
            {e.eventType} · {e.startDate}{e.endDate !== e.startDate ? ` to ${e.endDate}` : ""} ({e.days} day{e.days === 1 ? "" : "s"}) · {e.venue.name} · {e.guestCount} guests
          </p>
          <p className="text-muted">{e.package.name} · {STATUS_LABEL[e.status]} · total {rupees(e.total)} · paid {rupees(e.paid)} · due {rupees(e.due)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {actions.map((to) => (
            <button key={to} type="button" disabled={pending} onClick={() => setStatus(to)}
              className="h-9 rounded-lg border border-line px-3 text-sm hover:bg-forest-50 disabled:opacity-50">
              {to === "tentative" && e.status === "enquiry" ? "Hold venue" : `Mark ${STATUS_LABEL[to].toLowerCase()}`}
            </button>
          ))}
          {COLLECT(role) && e.due.amount > 0 && e.status !== "cancelled" && (
            <button type="button" aria-expanded={paying} onClick={() => setPaying((v) => !v)}
              className="h-9 rounded-lg bg-forest-800 px-3 text-sm text-white hover:bg-forest-900">Record payment</button>
          )}
        </div>
      </div>
      {paying && (
        <form onSubmit={pay} className="mt-3 flex flex-wrap items-end gap-3 rounded-xl bg-forest-50 p-3">
          <Field label="Amount (₹)"><input className={input} type="number" min="1" required value={amount} onChange={(v) => setAmount(v.target.value)} /></Field>
          <Field label="Method">
            <select className={input} value={method} onChange={(v) => setMethod(v.target.value)}>
              {METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <button disabled={pending} className="h-10 rounded-lg bg-forest-800 px-4 text-sm text-white disabled:opacity-50">Save payment</button>
        </form>
      )}
      <Notice tone={notice.tone}>{notice.text}</Notice>
    </li>
  );
}

export default function EventsPanel({ role, onSessionExpired }) {
  const [from] = useState(localToday());
  const [to] = useState(localToday(60));
  const [events, setEvents] = useState(null);
  const [venues, setVenues] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    Promise.all([staffRequest("/admin/events/venues"), staffRequest("/admin/events/packages")])
      .then(([v, p]) => { setVenues(v.data); setPackages(p.data); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    staffRequest(`/admin/events?from=${from}&to=${to}`, { signal: controller.signal })
      .then(({ data }) => { setEvents(data); setLoadError(""); })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error.status === 401) onSessionExpired();
        else setLoadError(error.detail || "Events are unavailable right now.");
      });
    return () => controller.abort();
  }, [from, to, version, onSessionExpired]);

  return (
    <Section title="Events and weddings">
      <p className="text-sm text-muted">Showing {from} to {to}.</p>
      <Notice tone="error">{loadError}</Notice>
      {!events && !loadError && <p role="status" className="mt-3 text-muted">Loading events…</p>}
      {events && events.length === 0 && <p className="mt-3 text-muted">No events in this period.</p>}
      {events && events.length > 0 && (
        <ul className="mt-2 divide-y divide-line">
          {events.map((e) => (
            <EventRow key={e.reference} e={e} role={role} onChanged={refresh} onSessionExpired={onSessionExpired} />
          ))}
        </ul>
      )}
      {ENQUIRE(role) && venues.length > 0 && packages.length > 0 && (
        <NewEvent venues={venues} packages={packages} role={role} onSessionExpired={onSessionExpired} onCreated={refresh} />
      )}
    </Section>
  );
}

function NewEvent({ venues, packages, role, onSessionExpired, onCreated }) {
  const [form, setForm] = useState({
    title: "", eventType: "wedding", packageSlug: packages[0].slug, venueSlug: venues[0].slug,
    startDate: localToday(7), endDate: localToday(7), guestCount: 100,
    status: MANAGER(role) ? "tentative" : "enquiry",
    client: { name: "", email: "", phone: "" },
  });
  const { pending, notice, run } = useAction(onSessionExpired);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const setClient = (key) => (e) => setForm({ ...form, client: { ...form.client, [key]: e.target.value } });
  const statuses = MANAGER(role) ? ["enquiry", "tentative", "confirmed"] : ["enquiry"];

  const submit = (event) => {
    event.preventDefault();
    run(
      () => staffRequest("/admin/events", {
        method: "POST",
        body: { ...form, guestCount: Number(form.guestCount) },
      }),
      form.status === "enquiry" ? "Enquiry saved." : "Event saved and venue held.",
    ).then((ok) => {
      if (ok) {
        setForm({ ...form, title: "", client: { name: "", email: "", phone: "" } });
        onCreated();
      }
    });
  };

  const pkg = packages.find((p) => p.slug === form.packageSlug);
  return (
    <form onSubmit={submit} aria-label="New event" className="mt-8 grid gap-4 rounded-2xl bg-white p-5 ring-1 ring-line sm:grid-cols-2">
      <h3 className="text-lg text-forest-900 sm:col-span-2">New {MANAGER(role) ? "event" : "enquiry"}</h3>
      <Field label="Title"><input className={input} required maxLength={160} value={form.title} onChange={set("title")} /></Field>
      <Field label="Type">
        <select className={input} value={form.eventType} onChange={set("eventType")}>
          {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </Field>
      <Field label="Package">
        <select className={input} value={form.packageSlug} onChange={set("packageSlug")}>
          {packages.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
        </select>
      </Field>
      <Field label="Venue">
        <select className={input} value={form.venueSlug} onChange={set("venueSlug")}>
          {venues.map((v) => <option key={v.slug} value={v.slug}>{v.name} (up to {v.capacity})</option>)}
        </select>
      </Field>
      <Field label="Start date"><input className={input} type="date" required min={localToday()} value={form.startDate} onChange={set("startDate")} /></Field>
      <Field label="End date"><input className={input} type="date" required min={form.startDate} value={form.endDate} onChange={set("endDate")} /></Field>
      <Field label="Guests"><input className={input} type="number" min="1" required value={form.guestCount} onChange={set("guestCount")} /></Field>
      <Field label="Status">
        <select className={input} value={form.status} onChange={set("status")}>
          {statuses.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
      </Field>
      <Field label="Client name"><input className={input} required value={form.client.name} onChange={setClient("name")} /></Field>
      <Field label="Client email"><input className={input} type="email" required value={form.client.email} onChange={setClient("email")} /></Field>
      <Field label="Client phone"><input className={input} type="tel" required value={form.client.phone} onChange={setClient("phone")} /></Field>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button disabled={pending} className="h-11 rounded-xl bg-forest-800 px-5 font-medium text-white disabled:opacity-50">{pending ? "Saving…" : "Save"}</button>
        {pkg && <span className="text-sm text-muted">{pkg.minDays}–{pkg.maxDays} days · {pkg.depositPercent}% deposit</span>}
      </div>
      <div className="sm:col-span-2"><Notice tone={notice.tone}>{notice.text}</Notice></div>
    </form>
  );
}
