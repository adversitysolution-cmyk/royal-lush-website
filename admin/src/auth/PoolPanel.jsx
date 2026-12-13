import { useCallback, useEffect, useState } from "react";
import { staffRequest } from "../api/staff";
import { METHODS, Field, Notice, Section, input, localToday, useAction } from "./OpsShared";

const MANAGE = (role) => role === "manager" || role === "reception";
const COLLECT = (role) => role === "owner" || role === "reception" || role === "accounts";
const STATUS_ACTIONS = {
  confirmed: [["completed", "Mark completed"], ["no_show", "No-show"], ["cancelled", "Cancel"]],
  completed: [],
  no_show: [["confirmed", "Reinstate"]],
  cancelled: [["confirmed", "Reinstate"]],
};

function rupees(money) {
  return money?.formatted ?? "₹0";
}

function ReservationRow({ r, role, onChanged, onSessionExpired }) {
  const [paying, setPaying] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("upi");
  const { pending, notice, run } = useAction(onSessionExpired);

  const change = (body, text) => run(
    () => staffRequest(`/admin/pool/reservations/${r.reference}`, { method: "PATCH", body }),
    text,
  ).then((ok) => ok && onChanged());

  const pay = (event) => {
    event.preventDefault();
    run(
      () => staffRequest(`/admin/pool/reservations/${r.reference}/payments`, {
        method: "POST",
        body: { amount: Math.round(Number(amount) * 100), method },
      }),
      "Payment recorded. Accounts will verify it.",
    ).then((ok) => {
      if (ok) {
        setPaying(false);
        setAmount("");
        onChanged();
      }
    });
  };

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="text-sm">
          <p className="font-medium text-ink">{r.guest.name} <span className="font-normal text-muted">· {r.reference}</span></p>
          <p className="text-muted">
            {r.visitDate} · {r.slotLabel} · {r.productName}
            {r.kind === "party" ? ` · ${r.partyGuests} guests` : ` · ${r.adults} adult${r.adults === 1 ? "" : "s"}${r.children ? `, ${r.children} child${r.children === 1 ? "" : "ren"}` : ""}`}
          </p>
          <p className="text-muted">Total {rupees(r.total)} · paid {rupees(r.paid)} · due {rupees(r.due)} · {r.status.replace("_", " ")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {MANAGE(role) && (STATUS_ACTIONS[r.status] ?? []).map(([to, label]) => (
            <button key={to} type="button" disabled={pending} onClick={() => change({ status: to }, `${r.reference}: ${label.toLowerCase()}.`)}
              className="h-9 rounded-lg border border-line px-3 text-sm hover:bg-forest-50 disabled:opacity-50">{label}</button>
          ))}
          {COLLECT(role) && r.due.amount > 0 && r.status !== "cancelled" && (
            <button type="button" onClick={() => setPaying((v) => !v)} aria-expanded={paying}
              className="h-9 rounded-lg bg-forest-800 px-3 text-sm text-white hover:bg-forest-900">Record payment</button>
          )}
        </div>
      </div>
      {paying && (
        <form onSubmit={pay} className="mt-3 flex flex-wrap items-end gap-3 rounded-xl bg-forest-50 p-3">
          <Field label="Amount (₹)">
            <input className={input} type="number" min="1" step="1" required value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          <Field label="Method">
            <select className={input} value={method} onChange={(e) => setMethod(e.target.value)}>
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

export default function PoolPanel({ role, onSessionExpired }) {
  const [from, setFrom] = useState(localToday());
  const [days, setDays] = useState(7);
  const [grid, setGrid] = useState(null);
  const [products, setProducts] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    staffRequest("/admin/pool/products").then(({ data }) => setProducts(data)).catch(() => setProducts([]));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    staffRequest(`/admin/pool?from=${from}&days=${days}`, { signal: controller.signal })
      .then((data) => { setGrid(data); setLoadError(""); })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error.status === 401) onSessionExpired();
        else setLoadError(error.detail || "The pool calendar is unavailable right now.");
      });
    return () => controller.abort();
  }, [from, days, version, onSessionExpired]);

  return (
    <Section
      title="Swimming pool"
      action={
        <div className="flex flex-wrap items-end gap-3">
          <Field label="From"><input className={input} type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="Days">
            <select className={input} value={days} onChange={(e) => setDays(Number(e.target.value))}>
              {[1, 7, 14].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Field>
        </div>
      }
    >
      <Notice tone="error">{loadError}</Notice>
      {!grid && !loadError && <p role="status" className="text-muted">Loading the pool calendar…</p>}
      {grid && (
        <div className="scroll-x overflow-x-auto">
          <table className="min-w-full border-separate border-spacing-1 text-sm">
            <caption className="sr-only">Pool capacity by slot and day</caption>
            <thead>
              <tr>
                <th scope="col" className="text-left font-medium">Slot</th>
                {grid.cells.map((c) => <th scope="col" key={c.date} className="font-medium">{c.date}</th>)}
              </tr>
            </thead>
            <tbody>
              {grid.slots.map((slot, i) => (
                <tr key={slot.slug}>
                  <th scope="row" className="pr-3 text-left font-medium">{slot.label}<span className="block text-xs font-normal text-muted">cap. {slot.capacity}</span></th>
                  {grid.cells.map((c) => {
                    const cell = c.slots[i];
                    const full = cell.remaining <= 0;
                    return (
                      <td key={c.date} className={`min-w-[7rem] rounded-lg p-2 text-center ${cell.party ? "bg-[#ece6fb] text-[#5a3fa3]" : full ? "bg-st-cancelled-bg text-st-cancelled" : cell.booked / cell.capacity >= 0.8 ? "bg-st-cleaning-bg text-st-cleaning" : "bg-st-available-bg text-st-available"}`}>
                        <span className="block font-medium">{cell.party ? "Party" : `${cell.booked} / ${cell.capacity}`}</span>
                        <span className="block text-xs">{cell.party ? cell.party.guestName : full ? "Full" : `${cell.remaining} left`}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {grid && (
        <>
          <h3 className="mt-6 text-lg text-forest-900">Reservations</h3>
          {grid.reservations.length === 0 && <p className="mt-2 text-muted">No pool bookings in these days yet.</p>}
          <ul className="mt-2 divide-y divide-line">
            {grid.reservations.map((r) => (
              <ReservationRow key={r.reference} r={r} role={role} onChanged={refresh} onSessionExpired={onSessionExpired} />
            ))}
          </ul>
        </>
      )}

      {MANAGE(role) && grid && <NewPoolBooking products={products} slots={grid.slots} onSessionExpired={onSessionExpired} onCreated={refresh} role={role} />}
    </Section>
  );
}

function NewPoolBooking({ products, slots, role, onSessionExpired, onCreated }) {
  const [productSlug, setProductSlug] = useState("");
  const [slotSlug, setSlotSlug] = useState("");
  const [visitDate, setVisitDate] = useState(localToday());
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [partyGuests, setPartyGuests] = useState(10);
  const [guest, setGuest] = useState({ name: "", email: "", phone: "" });
  const [notes, setNotes] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("upi");
  const { pending, notice, run } = useAction(onSessionExpired);

  const product = products.find((p) => p.slug === (productSlug || products[0]?.slug));
  const slot = slots.find((s) => s.slug === (slotSlug || slots[0]?.slug));
  const isParty = product?.kind === "party";
  const price = product && (isParty ? product.flatPrice?.amount : (adults * (product.adultPrice?.amount ?? 0) + children * (product.childPrice?.amount ?? 0)));

  const submit = (event) => {
    event.preventDefault();
    run(
      () => staffRequest("/admin/pool/reservations", {
        method: "POST",
        body: {
          productSlug: product.slug,
          slotSlug: slot.slug,
          visitDate,
          ...(isParty ? { partyGuests: Number(partyGuests) } : { adults: Number(adults), children: Number(children) }),
          guest,
          notes: notes || undefined,
          ...(payAmount && COLLECT(role) ? { payment: { amount: Math.round(Number(payAmount) * 100), method: payMethod } } : {}),
        },
      }),
      "Pool booking created.",
    ).then((ok) => {
      if (ok) {
        setGuest({ name: "", email: "", phone: "" });
        setNotes("");
        setPayAmount("");
        onCreated();
      }
    });
  };

  if (!product || !slot) return <p className="mt-6 text-muted">Pool products or time slots aren't set up yet.</p>;

  return (
    <form onSubmit={submit} className="mt-8 grid gap-4 rounded-2xl bg-white p-5 ring-1 ring-line sm:grid-cols-2" aria-label="New pool booking">
      <h3 className="text-lg text-forest-900 sm:col-span-2">New pool booking</h3>
      <Field label="Pass or party">
        <select className={input} value={product.slug} onChange={(e) => setProductSlug(e.target.value)}>
          {products.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
        </select>
      </Field>
      <Field label="Time slot">
        <select className={input} value={slot.slug} onChange={(e) => setSlotSlug(e.target.value)}>
          {slots.map((s) => <option key={s.slug} value={s.slug}>{s.label}</option>)}
        </select>
      </Field>
      <Field label="Visit date"><input className={input} type="date" required min={localToday()} value={visitDate} onChange={(e) => setVisitDate(e.target.value)} /></Field>
      {isParty ? (
        <Field label="Party guests"><input className={input} type="number" min="1" max={slot.capacity} required value={partyGuests} onChange={(e) => setPartyGuests(e.target.value)} /></Field>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Adults"><input className={input} type="number" min="0" required value={adults} onChange={(e) => setAdults(e.target.value)} /></Field>
          <Field label="Children (under 10)"><input className={input} type="number" min="0" value={children} onChange={(e) => setChildren(e.target.value)} /></Field>
        </div>
      )}
      <Field label="Guest name"><input className={input} required value={guest.name} onChange={(e) => setGuest({ ...guest, name: e.target.value })} /></Field>
      <Field label="Email"><input className={input} type="email" required value={guest.email} onChange={(e) => setGuest({ ...guest, email: e.target.value })} /></Field>
      <Field label="Phone"><input className={input} type="tel" required value={guest.phone} onChange={(e) => setGuest({ ...guest, phone: e.target.value })} /></Field>
      <Field label="Notes"><input className={input} value={notes} maxLength={1000} onChange={(e) => setNotes(e.target.value)} /></Field>
      {COLLECT(role) && (
        <div className="grid grid-cols-2 gap-3 sm:col-span-2">
          <Field label="Payment now (₹, optional)"><input className={input} type="number" min="1" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} /></Field>
          <Field label="Method">
            <select className={input} value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
              {METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button disabled={pending} className="h-11 rounded-xl bg-forest-800 px-5 font-medium text-white disabled:opacity-50">{pending ? "Saving…" : "Create booking"}</button>
        {price != null && <span className="text-sm text-muted">Price {price ? `₹${(price / 100).toLocaleString("en-IN")}` : "to confirm"}</span>}
      </div>
      <div className="sm:col-span-2"><Notice tone={notice.tone}>{notice.text}</Notice></div>
    </form>
  );
}
