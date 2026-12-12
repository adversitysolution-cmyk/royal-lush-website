import { useState } from "react";
import { HiChevronLeft, HiChevronRight, HiOutlineCheckCircle, HiOutlineClock, HiOutlineExclamationTriangle, HiOutlineInboxStack, HiOutlineMagnifyingGlass, HiOutlinePlus, HiCheck } from "react-icons/hi2";
import { getToday, VENUES, EVENT_PACKAGES } from "../../api";
import { setEventStatus, venueBusy } from "../../api/pool-events-extra";
import { useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { addDays, dateRange, formatDayMonth, formatFullDate, formatRange, formatWeekday, isWeekend } from "../../lib/dates";
import { cx, formatMoney, plural } from "../../lib/format";
import { Button, EmptyState, IconButton, Select, StatusChip, inputClass, useToast } from "../ui";
import { chipClass } from "./eventStyles";

const when = (e) => (e.startDate === e.endDate ? formatFullDate(e.startDate) : `${formatRange(e.startDate, e.endDate)} · ${plural(e.days, "day")}`);

export function EventsList({ events, conflictIds, onOpen }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [when_, setWhen] = useState("upcoming");
  const today = getToday();
  const rows = events
    .filter((e) => !status || e.status === status)
    .filter((e) => when_ === "all" || (when_ === "upcoming" ? e.endDate >= today : e.endDate < today))
    .filter((e) => {
      const n = q.trim().toLowerCase();
      return !n || e.title.toLowerCase().includes(n) || e.client.name.toLowerCase().includes(n) || e.venue.name.toLowerCase().includes(n) || e.id.toLowerCase().includes(n);
    });
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
        <label className="relative min-w-[220px] flex-1">
          <span className="sr-only">Search events</span>
          <HiOutlineMagnifyingGlass aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events, clients or venues" className={cx(inputClass, "pl-9")} />
        </label>
        <Select aria-label="Period" value={when_} onChange={(e) => setWhen(e.target.value)} className="w-40!" options={[{ value: "upcoming", label: "Upcoming" }, { value: "past", label: "Past" }, { value: "all", label: "All dates" }]} />
        <Select
          aria-label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-44!"
          options={[{ value: "", label: "All statuses" }, { value: "enquiry", label: "Enquiry" }, { value: "tentative", label: "Tentative hold" }, { value: "confirmed", label: "Confirmed" }, { value: "completed", label: "Completed" }, { value: "cancelled", label: "Cancelled" }]}
        />
        <span className="text-sm text-muted">{plural(rows.length, "event")}</span>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="No events match">Try another search or filter.</EmptyState>
      ) : (
        <div className="scroll-x">
          <table className="w-full min-w-[920px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted">
              <tr className="border-b border-line">
                <th scope="col" className="px-4 py-3 font-medium">Event</th>
                <th scope="col" className="px-3 py-3 font-medium">Dates</th>
                <th scope="col" className="px-3 py-3 font-medium">Venue</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Guests</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Rooms</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Total</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Balance</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((e) => (
                <tr key={e.id} className="hover:bg-forest-50/60">
                  <td className="px-4 py-2.5">
                    <button type="button" onClick={() => onOpen(e.id)} className="flex items-center gap-1.5 rounded text-left font-medium text-forest-700 hover:underline">
                      {conflictIds.has(e.id) && <HiOutlineExclamationTriangle aria-label="Conflict" className="text-st-occupied" />}
                      {e.title}
                    </button>
                    <span className="block text-xs text-muted">
                      {e.type} · {e.client.name}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">{when(e)}</td>
                  <td className="px-3 py-2.5">{e.venue.name}</td>
                  <td className="px-3 py-2.5 text-right">{e.guests}</td>
                  <td className="px-3 py-2.5 text-right">{e.roomsBlocked || "—"}</td>
                  <td className="px-3 py-2.5 text-right">{formatMoney(e.total)}</td>
                  <td className={cx("px-3 py-2.5 text-right", e.balance && !["cancelled", "enquiry"].includes(e.status) ? "font-medium text-st-hold" : "text-muted")}>{e.balance && e.status !== "cancelled" ? formatMoney(e.balance) : "—"}</td>
                  <td className="px-4 py-2.5">
                    <StatusChip kind="event" status={e.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function PipelineCard({ e, onOpen, conflicted }) {
  const { can, user } = useRole();
  const toast = useToast();
  const m = useMutation(setEventStatus);
  const go = async (s, msg) => {
    try {
      await m.run(e.id, s, user.name);
      toast(msg);
    } catch (err) {
      toast(err.detail || err.message, "error");
    }
  };
  const deposit = Math.round((e.total * (e.package?.depositPercent ?? 25)) / 100);
  return (
    <li className="card flex flex-col gap-2 p-4">
      <div className="flex items-start justify-between gap-2">
        <button type="button" onClick={() => onOpen(e.id)} className="rounded text-left font-heading text-lg leading-tight text-forest-900 hover:underline">
          {e.title}
        </button>
        <StatusChip kind="event" status={e.status} />
      </div>
      <p className="text-sm text-muted">
        {when(e)} · {e.venue.name} · {e.guests} guests
      </p>
      <p className="text-sm text-ink">
        {e.client.name} · <a href={`mailto:${e.client.email}`} className="text-forest-700 hover:underline">{e.client.email}</a>
      </p>
      <p className="text-sm">
        Quote {formatMoney(e.total)} <span className="text-muted">· advance {formatMoney(deposit)}</span>
        {e.amountPaid > 0 && <span className="text-st-available"> · paid {formatMoney(e.amountPaid)}</span>}
      </p>
      {conflicted && (
        <p className="flex items-center gap-1.5 text-sm text-st-occupied">
          <HiOutlineExclamationTriangle aria-hidden /> Venue clash — open to resolve
        </p>
      )}
      <div className="mt-1 flex flex-wrap gap-2">
        {can("events.manage") && e.status === "enquiry" && (
          <Button size="sm" variant="primary" icon={HiOutlineClock} disabled={m.pending} onClick={() => go("tentative", `Dates held for ${e.title}`)}>
            Hold dates
          </Button>
        )}
        {can("events.manage") && e.status === "tentative" && (
          <Button size="sm" variant="primary" icon={HiOutlineCheckCircle} disabled={m.pending} onClick={() => go("confirmed", `${e.title} confirmed`)}>
            Confirm
          </Button>
        )}
        <Button size="sm" onClick={() => onOpen(e.id)}>
          {can("events.enquiries") ? "Quote & details" : "Details"}
        </Button>
      </div>
    </li>
  );
}

/** Enquiries & holds: enquiry → tentative hold → confirmed. */
export function EnquiriesHolds({ events, conflictIds, onOpen, onCreate }) {
  const { can } = useRole();
  const enquiries = events.filter((e) => e.status === "enquiry");
  const holds = events.filter((e) => e.status === "tentative");
  const col = (title, hint, list, icon) => (
    <section aria-label={title}>
      <h2 className="flex items-center gap-2 text-xl text-forest-900">
        {icon} {title} <span className="rounded-full bg-gold-light/50 px-2 text-sm text-copper">{list.length}</span>
      </h2>
      <p className="mb-3 text-sm text-muted">{hint}</p>
      {list.length === 0 ? (
        <div className="card">
          <EmptyState title="Nothing here">All caught up.</EmptyState>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map((e) => (
            <PipelineCard key={e.id} e={e} onOpen={onOpen} conflicted={conflictIds.has(e.id)} />
          ))}
        </ul>
      )}
    </section>
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ol className="flex flex-wrap items-center gap-2 text-sm text-muted" aria-label="Booking stages">
          <li><StatusChip kind="event" status="enquiry" /></li>
          <li aria-hidden>→</li>
          <li><StatusChip kind="event" status="tentative" /></li>
          <li aria-hidden>→</li>
          <li><StatusChip kind="event" status="confirmed" /></li>
          <li className="ml-2">Quote by email, hold the dates, confirm on the {EVENT_PACKAGES[0].depositPercent}% advance.</li>
        </ol>
        {can("events.enquiries") && (
          <Button variant="gold" icon={HiOutlinePlus} onClick={() => onCreate({})}>
            New enquiry
          </Button>
        )}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {col("Enquiries", "Prepare a quotation, then hold the dates.", enquiries, <HiOutlineInboxStack aria-hidden />)}
        {col("Tentative holds", "Dates are held — confirm once the advance is in.", holds, <HiOutlineClock aria-hidden />)}
      </div>
    </div>
  );
}

/** Venues × 14 days. */
export function VenueAvailability({ events, today, onOpen, onCreate }) {
  const { can } = useRole();
  const [from, setFrom] = useState(today);
  const days = dateRange(from, 14);
  const active = events.filter((e) => e.status !== "cancelled");
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center rounded-xl border border-line bg-white">
          <IconButton label="Previous 14 days" icon={HiChevronLeft} onClick={() => setFrom(addDays(from, -14))} disabled={from <= today} className="disabled:opacity-40" />
          <span className="px-2 text-[15px] font-medium" aria-live="polite">
            {formatRange(from, addDays(from, 13))}
          </span>
          <IconButton label="Next 14 days" icon={HiChevronRight} onClick={() => setFrom(addDays(from, 14))} />
        </div>
        <p className="text-sm text-muted">Click a free day to start an event there.</p>
      </div>
      <div className="scroll-x rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[1100px] table-fixed border-separate border-spacing-0 text-xs">
          <caption className="sr-only">Venue availability for 14 days</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-40 border-b border-line bg-white px-4 py-2 text-left text-sm font-medium text-ink">
                Venue
              </th>
              {days.map((d) => (
                <th key={d} scope="col" className={cx("border-b border-l border-line px-1 py-2 text-center font-normal", d === today && "bg-forest-50", isWeekend(d) && "text-copper")}>
                  <span className="block font-medium text-ink">{formatWeekday(d)}</span>
                  <span className="block text-muted">{formatDayMonth(d)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {VENUES.map((v) => (
              <tr key={v.id}>
                <th scope="row" className="sticky left-0 z-10 border-b border-line bg-white px-4 py-2 text-left font-normal">
                  <span className="block text-sm font-medium text-ink">{v.name}</span>
                  <span className="text-muted">up to {v.capacity}</span>
                </th>
                {days.map((d) => {
                  const here = venueBusy(active, v.id, d);
                  const clash = here.filter((e) => ["confirmed", "tentative"].includes(e.status)).length > 1;
                  return (
                    <td key={d} className="h-[64px] border-b border-l border-line p-1 align-top">
                      {here.length === 0 ? (
                        can("events.enquiries") && d >= today ? (
                          <button type="button" onClick={() => onCreate({ venueId: v.id, startDate: d, endDate: d })} aria-label={`${v.name} free on ${formatFullDate(d)} — create event`} className="flex h-full w-full items-center justify-center rounded-lg bg-st-available-bg/60 text-st-available hover:bg-st-available-bg">
                            Free
                          </button>
                        ) : (
                          <span className="flex h-full items-center justify-center rounded-lg bg-st-available-bg/60 text-st-available">Free</span>
                        )
                      ) : (
                        <div className="flex h-full flex-col gap-0.5">
                          {here.map((e) => (
                            <button key={e.id} type="button" onClick={() => onOpen(e.id)} title={e.title} className={cx("flex min-h-0 flex-1 items-center gap-0.5 truncate rounded-lg border px-1 text-left", chipClass(e))}>
                              {clash && <HiOutlineExclamationTriangle aria-label="Clash" className="shrink-0 text-st-occupied" />}
                              {e.status === "confirmed" && <HiCheck aria-hidden className="shrink-0 text-st-checkedin" />}
                              <span className="truncate">{e.title.replace(/^(Hold|Enquiry): /, "")}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Packages({ onCreate }) {
  const { can } = useRole();
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {EVENT_PACKAGES.map((p, i) => (
        <article key={p.id} className="card flex flex-col overflow-hidden">
          {i === 0 && <img src="/wedding.jpg" alt="" className="h-40 w-full object-cover" />}
          <div className="flex flex-1 flex-col gap-3 p-5">
            <h2 className="text-xl leading-tight text-forest-900">{p.name}</h2>
            <div>
              <p className="font-heading text-3xl text-forest-900">
                {formatMoney(p.pricePerDay)}
                <span className="font-body text-sm text-muted"> / day</span>
              </p>
              {p.multiDayPricePerDay && <p className="text-sm text-ink">{formatMoney(p.multiDayPricePerDay)} / day when booked for 2–3 days</p>}
              <p className="text-sm text-muted">{p.depositPercent}% advance to confirm</p>
            </div>
            <ul className="flex flex-col gap-1.5 text-sm">
              {p.inclusions.map((x) => (
                <li key={x} className="flex items-center gap-2">
                  <HiCheck aria-hidden className="text-st-checkedin" /> {x}
                </li>
              ))}
            </ul>
            {can("events.enquiries") && (
              <Button className="mt-auto" onClick={() => onCreate({ packageId: p.id, type: p.id === "corporate-day" ? "Corporate" : p.id === "celebration" ? "Birthday" : "Wedding" })}>
                Create event with this package
              </Button>
            )}
          </div>
        </article>
      ))}
      <p className="text-xs text-muted lg:col-span-3">Wedding Venue Package prices are from the resort website; corporate and celebration packages are sample values until the resort confirms them.</p>
    </div>
  );
}
