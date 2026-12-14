import { useCallback, useEffect, useState } from "react";

import { staffRequest } from "../api/staff";

const KIND = { contact: "Contact", pool: "Pool", banquet: "Banquet & wedding" };

/** Plain-language summary of the details a guest sent, for example "Visit 10 Jan · 2 guests". */
function summarise(details = {}) {
  const parts = [];
  if (details.product) parts.push(details.product);
  if (details.package) parts.push(details.package);
  if (details.visitDate) parts.push(`Visit ${details.visitDate}`);
  if (details.startDate) parts.push(`From ${details.startDate}${details.endDate ? ` to ${details.endDate}` : ""}`);
  if (details.guests) parts.push(`${details.guests} guests`);
  return parts.join(" · ");
}

export default function EnquiriesPanel({ onSessionExpired }) {
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState("open");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await staffRequest("/admin/enquiries?limit=200");
      setItems(data);
      setFailed(false);
    } catch (error) {
      if (error.status === 401) onSessionExpired();
      else setFailed(true);
    }
  }, [onSessionExpired]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggle(item) {
    setBusy(item.id);
    try {
      await staffRequest(`/admin/enquiries/${item.id}`, { method: "PATCH", body: { handled: !item.handled } });
      await load();
    } catch (error) {
      if (error.status === 401) onSessionExpired();
      else setFailed(true);
    } finally {
      setBusy("");
    }
  }

  if (failed) return <p role="alert" className="mt-6">Enquiries are temporarily unavailable.</p>;
  if (!items) return <p role="status" className="mt-6">Loading enquiries…</p>;

  const open = items.filter((i) => !i.handled).length;
  const shown = filter === "open" ? items.filter((i) => !i.handled) : items;

  return (
    <section className="mt-8 border-t border-line pt-6" aria-labelledby="enquiries-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="enquiries-heading" className="font-heading text-2xl text-forest-900">Enquiries</h2>
          <p className="text-sm text-muted">{open} waiting for a reply</p>
        </div>
        <div className="flex gap-2">
          {[["open", "Waiting"], ["all", "All"]].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={`rounded-lg px-3 py-2 text-sm ${filter === value ? "bg-forest-800 text-white" : "border border-line"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="mt-6 text-sm text-muted">{filter === "open" ? "No enquiries are waiting." : "No enquiries yet."}</p>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {shown.map((item) => (
            <li key={item.id} className="py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-forest-900">
                    {item.name} <span className="text-sm font-normal text-muted">· {KIND[item.kind] ?? item.kind}</span>
                  </p>
                  <p className="text-sm text-muted">
                    <a href={`mailto:${item.email}`} className="underline">{item.email}</a>
                    {item.phone ? <> · <a href={`tel:${item.phone}`} className="underline">{item.phone}</a></> : null}
                  </p>
                  {summarise(item.details) && <p className="mt-1 text-sm text-forest-900">{summarise(item.details)}</p>}
                  {item.message && <p className="mt-2 whitespace-pre-line text-sm text-brand-text">{item.message}</p>}
                  <p className="mt-2 text-xs text-muted">{new Date(item.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
                </div>
                <button
                  type="button"
                  disabled={busy === item.id}
                  onClick={() => toggle(item)}
                  className={`shrink-0 rounded-lg px-3 py-2 text-sm disabled:opacity-50 ${item.handled ? "border border-line" : "bg-forest-800 text-white"}`}
                >
                  {item.handled ? "Mark as waiting" : "Mark as handled"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
