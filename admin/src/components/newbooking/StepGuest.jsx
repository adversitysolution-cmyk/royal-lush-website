import { useEffect, useState } from "react";
import { HiOutlineMagnifyingGlass, HiOutlineCheckCircle } from "react-icons/hi2";
import { listGuests } from "../../api";
import { useApi } from "../../api/useApi";
import { cx, formatMoney, plural } from "../../lib/format";
import { Avatar, Button, ErrorNote, Field, Segmented, Skeleton, inputClass } from "../ui";


function useDebounced(value, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function GuestSearch({ onPick }) {
  const [q, setQ] = useState("");
  const dq = useDebounced(q.trim());
  const { data, loading, error } = useApi(() => (dq.length >= 2 ? listGuests({ q: dq }) : Promise.resolve(null)), [dq]);
  const results = (data ?? []).filter((g) => !g.placeholder).slice(0, 8);
  return (
    <div className="flex flex-col gap-3">
      <Field label="Search guests" hint="Name, email or phone — at least 2 characters">
        {(p) => (
          <div className="relative">
            <HiOutlineMagnifyingGlass aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input {...p} type="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} placeholder="e.g. Meera or 98765" className={cx(inputClass, "pl-9")} />
          </div>
        )}
      </Field>
      <ErrorNote error={error} />
      {dq.length >= 2 && loading && !data && <Skeleton className="h-16" />}
      {dq.length >= 2 && data && (
        <div aria-live="polite">
          {results.length === 0 ? (
            <p className="rounded-xl bg-page px-3 py-3 text-sm text-muted">No guest matches "{dq}". Switch to "New guest" to add them.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-white">
              {results.map((g) => (
                <li key={g.id}>
                  <button type="button" onClick={() => onPick(g)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-forest-50">
                    <Avatar name={g.name} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-ink">{g.name}</span>
                      <span className="block truncate text-sm text-muted">
                        {g.email} · {g.phone}
                      </span>
                    </span>
                    <span className="hidden text-right text-xs text-muted sm:block">
                      {plural(g.stays, "stay")}
                      <span className="block">{formatMoney(g.spend)} spent</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default function StepGuest({ guest, setGuest, requests, setRequests, errors, clearErrors }) {
  const [mode, setMode] = useState(guest.existingId ? "existing" : "new");
  const set = (k) => (e) => setGuest((g) => ({ ...g, [k]: e.target.value }));
  const pick = (g) => setGuest({ existingId: g.id, name: g.name, email: g.email, phone: g.phone, city: g.city || "" });
  const clear = () => setGuest({ existingId: null, name: "", email: "", phone: "", city: "" });

  return (
    <div className="flex flex-col gap-5">
      <Segmented
        label="Guest"
        value={mode}
        onChange={(m) => {
          setMode(m);
          clearErrors();
          if (m === "new" && guest.existingId) clear();
        }}
        options={[
          { value: "existing", label: "Find existing guest" },
          { value: "new", label: "New guest" },
        ]}
      />

      {mode === "existing" && guest.existingId && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-forest-700/40 bg-forest-50 p-4">
          <HiOutlineCheckCircle aria-hidden className="text-2xl text-forest-700" />
          <div className="min-w-0 flex-1">
            <p className="font-medium text-ink">{guest.name}</p>
            <p className="[overflow-wrap:anywhere] text-sm text-muted">
              {guest.email} · {guest.phone}
              {guest.city && ` · ${guest.city}`}
            </p>
          </div>
          <Button size="sm" onClick={clear}>
            Change guest
          </Button>
        </div>
      )}
      {mode === "existing" && !guest.existingId && (
        <>
          <GuestSearch onPick={pick} />
          {errors.name && (
            <p className="text-sm text-st-cancelled" role="alert">
              Choose a guest from the results, or switch to "New guest".
            </p>
          )}
        </>
      )}

      {mode === "new" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" error={errors.name} className="sm:col-span-2">
            {(p) => <input {...p} autoComplete="name" value={guest.name} onChange={set("name")} className={inputClass} />}
          </Field>
          <Field label="Email" error={errors.email} hint="The booking confirmation is emailed here.">
            {(p) => <input {...p} type="email" autoComplete="email" value={guest.email} onChange={set("email")} className={inputClass} />}
          </Field>
          <Field label="Phone" error={errors.phone} hint="For the front desk only — we don't send SMS or WhatsApp.">
            {(p) => <input {...p} type="tel" autoComplete="tel" value={guest.phone} onChange={set("phone")} placeholder="+91 98765 43210" className={inputClass} />}
          </Field>
          <Field label="City (optional)">{(p) => <input {...p} autoComplete="address-level2" value={guest.city} onChange={set("city")} className={inputClass} />}</Field>
        </div>
      )}

      <Field label="Special requests (optional)" hint="Saved as a note on the booking, e.g. early check-in, extra bed, dietary needs.">
        {(p) => <textarea {...p} rows={3} value={requests} onChange={(e) => setRequests(e.target.value)} className={cx(inputClass, "h-auto py-2")} />}
      </Field>
    </div>
  );
}
