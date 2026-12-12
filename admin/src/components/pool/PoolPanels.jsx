import { useMemo, useState } from "react";
import { HiOutlineMagnifyingGlass, HiOutlineSparkles, HiOutlinePlus, HiOutlineSun, HiOutlineTicket } from "react-icons/hi2";
import { getPool, POOL_SLOTS, POOL_PRODUCTS } from "../../api";
import { listPoolReservations } from "../../api/pool-events-extra";
import { useApi } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { addDays, formatDayMonth, formatFullDate, formatWeekday } from "../../lib/dates";
import { cx, formatMoney, formatMoneyShort, formatPercent, plural } from "../../lib/format";
import { BarList, Button, Card, EmptyState, ErrorNote, Ring, Select, Skeleton, inputClass } from "../ui";
import { CapacityBar, CapacityHint, PoolStatusChip } from "./poolUi";
import { KIND_LABEL, fillTone } from "./poolStyles";

/** Overview-sheet panel 5: today's pool slots. */
export function TodaySlots({ today, onSell, onCell }) {
  const { can } = useRole();
  const { data, loading, error } = useApi(() => getPool(today, 1), [today]);
  const day = data?.grid[0];
  const cap = day ? day.slots.reduce((s, c) => s + c.capacity, 0) : 0;
  const booked = day ? day.slots.reduce((s, c) => s + Math.min(c.booked, c.capacity), 0) : 0;
  return (
    <Card title="Today's pool slots" subtitle={formatFullDate(today)} icon={HiOutlineSun}>
      {loading && !data && <Skeleton className="h-40" />}
      <ErrorNote error={error} />
      {day && (
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex flex-col items-center gap-3">
            <Ring value={cap ? booked / cap : 0} size={116} stroke={11} sublabel="Booked" />
            <dl className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-sm">
              <dt className="text-muted">Capacity</dt>
              <dd className="text-right font-medium">{cap}</dd>
              <dt className="text-muted">Booked</dt>
              <dd className="text-right font-medium">{booked}</dd>
              <dt className="text-muted">Available</dt>
              <dd className="text-right font-medium">{cap - booked}</dd>
            </dl>
          </div>
          <ul className="flex flex-1 flex-col gap-2.5">
            {data.slots.map((s, i) => {
              const c = day.slots[i];
              const tone = fillTone(c.booked, c.capacity, c.party);
              return (
                <li key={s.id}>
                  <button type="button" aria-label={`${s.label}: ${c.party ? "pool party" : `${c.booked} of ${c.capacity} booked`}`} onClick={() => onCell(c.party ? { id: c.party.id } : { date: today, slotId: s.id })} className="grid w-full grid-cols-[130px_1fr_64px] items-center gap-3 rounded-lg px-1 py-1 text-left text-sm hover:bg-forest-50">
                    <span className="text-ink">{s.label}</span>
                    <CapacityBar value={c.booked / c.capacity} tone={tone} />
                    <span className={cx("text-right font-medium", tone === "full" ? "text-st-occupied" : tone === "party" ? "text-st-enquiry" : "text-ink")}>{c.party ? "Party" : `${c.booked} / ${c.capacity}`}</span>
                  </button>
                </li>
              );
            })}
            {can("pool.manage") && (
              <li className="pt-1">
                <Button variant="primary" size="sm" className="w-full" icon={HiOutlinePlus} onClick={() => onSell({ date: today, kind: "day_pass" })}>
                  Book pool slot
                </Button>
              </li>
            )}
          </ul>
        </div>
      )}
    </Card>
  );
}

function useParties(from, days) {
  return useApi(() => listPoolReservations({ from, to: addDays(from, days), kind: "party" }), [from, days]);
}

export function UpcomingParties({ today, onOpen }) {
  const { data, loading, error } = useParties(today, 30);
  const list = (data ?? []).filter((r) => r.status !== "cancelled").slice(0, 5);
  return (
    <Card title="Upcoming pool parties" subtitle="Next 30 days" icon={HiOutlineSparkles}>
      {loading && !data && <Skeleton className="h-40" />}
      <ErrorNote error={error} />
      {data && list.length === 0 && <p className="text-sm text-muted">No pool parties booked in the next 30 days.</p>}
      <ul className="flex flex-col divide-y divide-line">
        {list.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => onOpen({ id: r.id })} className="flex w-full items-center gap-3 rounded-lg py-2.5 text-left hover:bg-forest-50">
              <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-st-enquiry-bg text-st-enquiry">
                <span className="text-[10px] font-semibold uppercase leading-none">{formatWeekday(r.date)}</span>
                <span className="font-heading text-lg leading-none">{r.date.slice(8)}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">{r.guest.name}</span>
                <span className="block text-xs text-muted">
                  {formatDayMonth(r.date)} · {r.slot.label} · {r.adults} guests
                </span>
              </span>
              {r.balance > 0 ? <span className="text-xs font-medium text-st-hold">{formatMoney(r.balance)} due</span> : <span className="text-xs text-st-available">Paid</span>}
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Capacity overview tab: per-day stacked usage and per-slot averages for the week. */
export function CapacityOverview({ data }) {
  const { slots, grid, reservations } = data;
  const rows = grid.map((d) => {
    const cap = d.slots.reduce((s, c) => s + c.capacity, 0);
    const party = d.slots.filter((c) => c.party).reduce((s, c) => s + c.capacity, 0);
    const passes = d.slots.filter((c) => !c.party).reduce((s, c) => s + Math.min(c.booked, c.capacity), 0);
    return { date: d.date, cap, party, passes, free: Math.max(0, cap - party - passes) };
  });
  const perSlot = slots.map((s, i) => {
    const booked = grid.reduce((n, d) => n + Math.min(d.slots[i].booked, d.slots[i].capacity), 0);
    const cap = grid.reduce((n, d) => n + d.slots[i].capacity, 0);
    const v = cap ? booked / cap : 0;
    const tone = fillTone(booked, cap, false);
    return { label: s.label, value: Math.round(v * 100), className: tone === "full" ? "bg-st-occupied" : tone === "high" ? "bg-[#c98a1a]" : "bg-forest-600" };
  });
  const revenuePasses = reservations.filter((r) => r.kind === "day_pass").reduce((s, r) => s + r.total, 0);
  const revenueParties = reservations.filter((r) => r.kind === "party").reduce((s, r) => s + r.total, 0);
  const collected = reservations.reduce((s, r) => s + r.amountPaid, 0);
  return (
    <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
      <Card title="Daily capacity use" subtitle="Day-pass guests, private party slots and free places per day">
        <ul className="flex flex-col gap-3">
          {rows.map((r) => (
            <li key={r.date} className="grid grid-cols-[88px_1fr_70px] items-center gap-3 text-sm">
              <span>
                <span className="font-medium text-ink">{formatWeekday(r.date)}</span> <span className="text-muted">{formatDayMonth(r.date)}</span>
              </span>
              <span className="flex h-6 overflow-hidden rounded-lg bg-forest-50" role="img" aria-label={`${r.passes} day-pass guests, ${r.party / 25} party slots, ${r.free} free of ${r.cap}`}>
                <span className="bg-forest-600" style={{ width: `${(r.passes / r.cap) * 100}%` }} />
                <span className="bg-st-enquiry" style={{ width: `${(r.party / r.cap) * 100}%` }} />
              </span>
              <span className="text-right text-muted">{formatPercent((r.passes + r.party) / r.cap)}</span>
            </li>
          ))}
        </ul>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-forest-600" aria-hidden /> Day-pass guests
          </li>
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-st-enquiry" aria-hidden /> Pool party (whole slot)
          </li>
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-forest-50 ring-1 ring-line" aria-hidden /> Free
          </li>
        </ul>
        <CapacityHint className="mt-4" />
      </Card>
      <div className="flex flex-col gap-5">
        <Card title="Average occupancy by slot" subtitle="This week">
          <BarList items={perSlot} format={(v) => `${v}%`} />
        </Card>
        <Card title="Pool revenue this week" subtitle="Booked value, before refunds">
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-muted">Day passes</dt>
            <dd className="text-right font-medium">{formatMoney(revenuePasses)}</dd>
            <dt className="text-muted">Pool parties</dt>
            <dd className="text-right font-medium">{formatMoney(revenueParties)}</dd>
            <dt className="border-t border-line pt-2 text-muted">Collected</dt>
            <dd className="border-t border-line pt-2 text-right font-heading text-xl text-forest-900">{formatMoneyShort(collected)}</dd>
          </dl>
        </Card>
      </div>
    </div>
  );
}

/** Bookings list tab. */
export function BookingsList({ from, onOpen }) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState("");
  const { data, loading, error } = useApi(() => listPoolReservations({ from, to: addDays(from, 6) }), [from]);
  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return (data ?? [])
      .filter((r) => !kind || r.kind === kind)
      .filter((r) => !status || r.status === status)
      .filter((r) => !n || r.id.toLowerCase().includes(n) || r.guest.name.toLowerCase().includes(n) || r.guest.email.includes(n) || r.guest.phone.replace(/\s/g, "").includes(n.replace(/\s/g, "")));
  }, [data, q, kind, status]);
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
        <label className="relative min-w-[220px] flex-1">
          <span className="sr-only">Search pool bookings</span>
          <HiOutlineMagnifyingGlass aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search guest, phone, email or ID" className={cx(inputClass, "pl-9")} />
        </label>
        <Select aria-label="Type" value={kind} onChange={(e) => setKind(e.target.value)} className="w-44!" options={[{ value: "", label: "All types" }, { value: "day_pass", label: "Day passes" }, { value: "party", label: "Pool parties" }]} />
        <Select
          aria-label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-44!"
          options={[{ value: "", label: "All statuses" }, { value: "confirmed", label: "Confirmed" }, { value: "checked_in", label: "Checked-in" }, { value: "completed", label: "Completed" }, { value: "cancelled", label: "Cancelled" }]}
        />
        <span className="text-sm text-muted">{data ? plural(rows.length, "booking") : ""}</span>
      </div>
      <ErrorNote error={error} />
      {loading && !data ? (
        <div className="flex flex-col gap-2 p-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState icon={HiOutlineTicket} title="No bookings match">
          Try another search or filter, or move to another week.
        </EmptyState>
      ) : (
        <div className="scroll-x max-h-[620px] overflow-y-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="sticky top-0 z-10 bg-white text-left text-xs uppercase tracking-wide text-muted">
              <tr className="border-b border-line">
                <th scope="col" className="px-4 py-3 font-medium">Booking</th>
                <th scope="col" className="px-3 py-3 font-medium">Guest</th>
                <th scope="col" className="px-3 py-3 font-medium">Date &amp; slot</th>
                <th scope="col" className="px-3 py-3 font-medium">Type</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Guests</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Amount</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Balance</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-forest-50/60">
                  <td className="px-4 py-2.5">
                    <button type="button" onClick={() => onOpen({ id: r.id })} className="rounded font-medium text-forest-700 hover:underline">
                      {r.id}
                    </button>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="block text-ink">{r.guest.name}</span>
                    <span className="block text-xs text-muted">{r.guest.phone}</span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="block text-ink">{formatFullDate(r.date)}</span>
                    <span className="block text-xs text-muted">{r.slot.label}</span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={cx("inline-flex items-center gap-1", r.kind === "party" && "text-st-enquiry")}>
                      {r.kind === "party" ? <HiOutlineSparkles aria-hidden /> : <HiOutlineTicket aria-hidden />}
                      {KIND_LABEL[r.kind]}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right">{r.kind === "party" ? r.adults : `${r.adults}A${r.children ? ` + ${r.children}C` : ""}`}</td>
                  <td className="px-3 py-2.5 text-right">{formatMoney(r.total)}</td>
                  <td className={cx("px-3 py-2.5 text-right", r.balance > 0 && r.status !== "cancelled" ? "font-medium text-st-hold" : "text-muted")}>{r.balance > 0 && r.status !== "cancelled" ? formatMoney(r.balance) : "—"}</td>
                  <td className="px-4 py-2.5">
                    <PoolStatusChip status={r.status} />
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

/** Pool parties tab: upcoming private-slot reservations. */
export function PartiesList({ today, onOpen, onReserve }) {
  const { can } = useRole();
  const { data, loading, error } = useParties(today, 60);
  const list = (data ?? []).filter((r) => r.status !== "cancelled");
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Pool Party — {formatMoney(POOL_PRODUCTS[1].flatPrice)} flat, reserves a whole slot privately. Showing the next 60 days.
        </p>
        {can("pool.manage") && (
          <Button variant="primary" icon={HiOutlineSparkles} onClick={() => onReserve({ kind: "party", date: "" })}>
            Reserve private slot
          </Button>
        )}
      </div>
      <ErrorNote error={error} />
      {loading && !data && <Skeleton className="h-48" />}
      {data && list.length === 0 && (
        <div className="card">
          <EmptyState icon={HiOutlineSparkles} title="No pool parties booked">
            Reserve a private slot for a birthday or group celebration.
          </EmptyState>
        </div>
      )}
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => onOpen({ id: r.id })} className="card flex w-full flex-col overflow-hidden text-left transition-shadow hover:shadow-[0_10px_28px_-18px_rgba(7,29,20,0.55)]">
              <span className="flex items-center gap-3 bg-st-enquiry-bg/70 px-4 py-3">
                <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-white text-st-enquiry">
                  <span className="text-[10px] font-semibold uppercase leading-none">{formatWeekday(r.date)}</span>
                  <span className="font-heading text-xl leading-none">{r.date.slice(8)}</span>
                </span>
                <span>
                  <span className="block font-heading text-lg leading-tight text-forest-900">{formatDayMonth(r.date)}</span>
                  <span className="block text-sm text-st-enquiry">{POOL_SLOTS.find((s) => s.id === r.slotId).label}</span>
                </span>
              </span>
              <span className="flex flex-col gap-1 px-4 py-3 text-sm">
                <span className="flex items-center justify-between">
                  <span className="font-medium text-ink">{r.guest.name}</span>
                  <PoolStatusChip status={r.status} />
                </span>
                <span className="text-muted">
                  {r.adults} guests · {r.id}
                </span>
                <span className="flex items-center justify-between">
                  <span className="text-muted">Paid {formatMoney(r.amountPaid)} of {formatMoney(r.total)}</span>
                  {r.balance > 0 && <span className="font-medium text-st-hold">{formatMoney(r.balance)} due</span>}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
