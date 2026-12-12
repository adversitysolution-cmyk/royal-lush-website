import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  HiChevronLeft,
  HiChevronRight,
  HiOutlineCalendarDays,
  HiOutlineChartBar,
  HiOutlineExclamationTriangle,
  HiOutlineListBullet,
  HiOutlinePlus,
  HiOutlineSparkles,
  HiOutlineTicket,
  HiOutlineUserGroup,
  HiOutlineCheckCircle,
} from "react-icons/hi2";
import { getPool, getToday } from "../api";
import { useApi } from "../api/useApi";
import { useRole } from "../auth/roles";
import { addDays, formatDayMonth, formatFullDate, startOfWeek } from "../lib/dates";
import { cx, formatPercent } from "../lib/format";
import { Button, ErrorNote, IconButton, Legend, PageHeader, Segmented, Skeleton, StatTile, Tabs, Ring } from "../components/ui";
import { DayView, WeekGrid } from "../components/pool/PoolCalendar";
import { BookingsList, CapacityOverview, PartiesList, TodaySlots, UpcomingParties } from "../components/pool/PoolPanels";
import ReservationDrawer from "../components/pool/ReservationDrawer";
import NewReservation from "../components/pool/NewReservation";
import { CapacityHint } from "../components/pool/poolUi";

function summarize(grid, reservations) {
  const cap = grid.reduce((s, d) => s + d.slots.reduce((n, c) => n + c.capacity, 0), 0);
  const booked = grid.reduce((s, d) => s + d.slots.reduce((n, c) => n + Math.min(c.booked, c.capacity), 0), 0);
  const passes = reservations.filter((r) => r.kind === "day_pass").reduce((s, r) => s + r.adults + r.children, 0);
  const parties = reservations.filter((r) => r.kind === "party").length;
  const full = grid.reduce((s, d) => s + d.slots.filter((c) => !c.party && c.booked >= c.capacity).length, 0);
  const over = grid.reduce((s, d) => s + d.slots.filter((c) => !c.party && c.booked > c.capacity).length, 0);
  return { occupancy: cap ? booked / cap : 0, passes, bookings: reservations.length, parties, full, over };
}

export default function Pool() {
  const today = getToday();
  const { can } = useRole();
  const [params, setParams] = useSearchParams();
  const [day, setDay] = useState(() => (/^\d{4}-\d{2}-\d{2}$/.test(params.get("date") ?? "") ? params.get("date") : today));
  const [view, setView] = useState("week");
  const [tab, setTab] = useState("calendar");
  const [target, setTarget] = useState(null);
  const [form, setForm] = useState(() => (params.get("new") && can("pool.manage") ? { kind: params.get("new") === "party" ? "party" : "day_pass", date: params.get("date") ?? "" } : null));

  const weekStart = startOfWeek(day);
  const { data, loading, error } = useApi(() => getPool(addDays(weekStart, -7), 14), [weekStart]);

  const week = useMemo(() => {
    if (!data) return null;
    const inWeek = (r) => r.date >= weekStart;
    return {
      ...data,
      dates: data.dates.slice(7),
      grid: data.grid.slice(7),
      reservations: data.reservations.filter(inWeek),
      prev: summarize(data.grid.slice(0, 7), data.reservations.filter((r) => !inWeek(r))),
    };
  }, [data, weekStart]);
  const stats = week ? summarize(week.grid, week.reservations) : null;
  const dailyCap = data ? data.slots.reduce((s, x) => s + x.capacity, 0) : 100;

  const step = view === "day" ? 1 : 7;
  const rangeLabel = view === "day" ? formatFullDate(day) : `${formatDayMonth(weekStart)} – ${formatDayMonth(addDays(weekStart, 6))}, ${addDays(weekStart, 6).slice(0, 4)}`;
  const closeForm = () => {
    setForm(null);
    if (params.get("new")) setParams({}, { replace: true });
  };
  const pctDelta = (a, b) => (b ? `${a >= b ? "+" : "-"}${Math.abs(Math.round(((a - b) / b) * 100))}%` : undefined);

  return (
    <div>
      <PageHeader
        title="Pool & Day Passes"
        subtitle="Daily pool capacity, day passes, group bookings and pool party reservations."
        actions={
          <>
            <div className="flex items-center rounded-xl border border-line bg-white">
              <IconButton label={view === "day" ? "Previous day" : "Previous week"} icon={HiChevronLeft} onClick={() => setDay(addDays(day, -step))} />
              <span className="flex min-w-[190px] items-center justify-center gap-2 px-2 text-[15px] font-medium text-ink" aria-live="polite">
                <HiOutlineCalendarDays aria-hidden className="text-muted" />
                {rangeLabel}
              </span>
              <IconButton label={view === "day" ? "Next day" : "Next week"} icon={HiChevronRight} onClick={() => setDay(addDays(day, step))} />
            </div>
            {day !== today && <Button onClick={() => setDay(today)}>Today</Button>}
            {can("pool.manage") && (
              <Button variant="primary" icon={HiOutlinePlus} onClick={() => setForm({ kind: "day_pass", date: day >= today ? day : today })}>
                New reservation
              </Button>
            )}
          </>
        }
      />

      {/* Stat strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {!stats ? (
          [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-[92px]" />)
        ) : (
          <>
            <StatTile icon={HiOutlineUserGroup} label="Daily capacity" value={dailyCap} hint="Max guests / day" />
            <StatTile icon={HiOutlineTicket} label="Passes this week" value={stats.passes} delta={pctDelta(stats.passes, week.prev.passes)} hint="vs last week" />
            <StatTile icon={HiOutlineCalendarDays} label="Bookings" value={stats.bookings} hint={`Pool parties: ${stats.parties} · Day passes: ${stats.bookings - stats.parties}`} />
            <div className="flex items-center gap-3.5 rounded-2xl border border-line bg-white px-4 py-4">
              <Ring value={stats.occupancy} size={48} stroke={6} label="" />
              <span>
                <span className="block font-heading text-[28px] leading-none text-ink">{formatPercent(stats.occupancy)}</span>
                <span className="mt-1 block text-sm text-muted">Avg. occupancy</span>
                <span className="mt-0.5 block text-xs text-muted">
                  {Math.round((stats.occupancy - week.prev.occupancy) * 100) === 0 ? (
                    <span className="font-medium text-ink">Same</span>
                  ) : (
                    <span className={cx("font-medium", stats.occupancy >= week.prev.occupancy ? "text-st-available" : "text-st-occupied")}>
                      {stats.occupancy >= week.prev.occupancy ? "▲" : "▼"} {Math.abs(Math.round((stats.occupancy - week.prev.occupancy) * 100))} pp
                    </span>
                  )}{" "}
                  vs last week
                </span>
              </span>
            </div>
            {stats.full + stats.over > 0 ? (
              <StatTile
                tone="red"
                icon={HiOutlineExclamationTriangle}
                value={stats.full}
                label={stats.full === 1 ? "Full slot this week" : "Full slots this week"}
                hint={stats.over ? `${stats.over} over capacity — move guests` : "No more passes can be sold there"}
                onClick={() => (setTab("calendar"), setView("week"))}
              />
            ) : (
              <StatTile tone="green" icon={HiOutlineCheckCircle} value="0" label="Full slots" hint="No capacity conflicts this week" />
            )}
          </>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <Tabs
          label="Pool views"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "calendar", label: "Pool calendar", icon: HiOutlineCalendarDays },
            { value: "capacity", label: "Capacity overview", icon: HiOutlineChartBar },
            { value: "list", label: "Bookings list", icon: HiOutlineListBullet },
            { value: "parties", label: "Pool parties", icon: HiOutlineSparkles },
          ]}
        />
        {tab === "calendar" && (
          <Segmented
            label="Calendar view"
            value={view}
            onChange={setView}
            options={[
              { value: "week", label: "Week" },
              { value: "day", label: "Day" },
            ]}
          />
        )}
      </div>

      <div className="mt-5" role="tabpanel" aria-label={tab}>
        <ErrorNote error={error} />
        {tab === "calendar" && (
          <>
            {!week ? (
              <Skeleton className="h-[380px]" />
            ) : view === "week" ? (
              <WeekGrid data={week} today={today} onCell={setTarget} onDay={(d) => (setDay(d), setView("day"))} />
            ) : (
              <DayView data={week} date={day} today={today} onOpen={setTarget} onSell={setForm} />
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <Legend
                items={[
                  { label: "Available", className: "bg-st-available-bg ring-1 ring-st-available/40" },
                  { label: "80%+ booked", className: "bg-st-hold-bg ring-1 ring-st-hold/40" },
                  { label: "Full", className: "bg-st-occupied-bg ring-1 ring-st-occupied/40" },
                  { label: "Pool party (private)", className: "bg-st-enquiry-bg ring-1 ring-st-enquiry/40" },
                ]}
              />
              <CapacityHint />
            </div>
            {loading && week && <span className="sr-only">Updating…</span>}
            <div className="mt-6 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
              <TodaySlots today={today} onSell={setForm} onCell={setTarget} />
              <UpcomingParties today={today} onOpen={setTarget} />
            </div>
          </>
        )}
        {tab === "capacity" && (week ? <CapacityOverview data={week} /> : <Skeleton className="h-[380px]" />)}
        {tab === "list" && <BookingsList from={weekStart} onOpen={setTarget} />}
        {tab === "parties" && <PartiesList today={today} onOpen={setTarget} onReserve={setForm} />}
      </div>

      <ReservationDrawer
        target={target}
        onClose={() => setTarget(null)}
        onSell={(f) => {
          setTarget(null);
          setForm(f);
        }}
      />
      <NewReservation open={Boolean(form)} initial={form} onClose={closeForm} onCreated={(r) => setDay(r.date)} />
    </div>
  );
}
