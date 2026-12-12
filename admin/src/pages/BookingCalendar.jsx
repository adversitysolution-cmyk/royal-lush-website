import { useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  HiChevronLeft,
  HiChevronRight,
  HiOutlineCalendarDays,
  HiOutlinePlus,
  HiOutlineLockClosed,
  HiOutlineExclamationTriangle,
  HiOutlineKey,
  HiOutlineCheckBadge,
} from "react-icons/hi2";
import { LuBedDouble, LuBedSingle } from "react-icons/lu";
import { getCalendar, getToday } from "../api";
import { useApi } from "../api/useApi";
import { useRole } from "../auth/roles";
import { addDays, formatDayMonth, formatFullDate } from "../lib/dates";
import { cx } from "../lib/format";
import { PageHeader, StatTile, Segmented, Select, Skeleton, ErrorNote, Legend, Ring, Button, Drawer, IconButton } from "../components/ui";
import BookingDrawer from "../components/booking/BookingDrawer";
import CalendarGrid from "../components/bookings/CalendarGrid";
import UnassignedTray from "../components/bookings/UnassignedTray";
import MoveStayDrawer from "../components/bookings/MoveStayDrawer";
import { roomName, linkButton } from "../components/bookings/shared";
import BlockDatesDrawer from "../components/bookings/BlockDatesDrawer";
import { STATUS_FILTERS, findConflicts, stats as computeStats } from "../components/bookings/calendarModel";

const RANGES = [
  { value: 7, label: "7 Days" },
  { value: 14, label: "14 Days" },
  { value: 30, label: "30 Days" },
];

export default function BookingCalendar() {
  const today = getToday();
  const { can } = useRole();
  const canManage = can("bookings.manage");
  const [params, setParams] = useSearchParams();
  const from = /^\d{4}-\d{2}-\d{2}$/.test(params.get("from") ?? "") ? params.get("from") : today;
  const days = [7, 14, 30].includes(Number(params.get("days"))) ? Number(params.get("days")) : 14;
  const typeId = params.get("type") ?? "";
  const status = params.get("status") ?? "";
  const set = (patch) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        for (const [k, v] of Object.entries(patch)) {
          if (v === "" || v == null) n.delete(k);
          else n.set(k, String(v));
        }
        return n;
      },
      { replace: true }
    );

  const { data, loading, error } = useApi(() => getCalendar(from, days), [from, days]);
  const [drawerRef, setDrawerRef] = useState(null);
  const [move, setMove] = useState(null); // { booking, initial }
  const [block, setBlock] = useState(null);
  const [quick, setQuick] = useState(null); // { unit, date }
  const dateInput = useRef(null);

  const rows = useMemo(() => (data ? data.rows.filter((r) => !typeId || r.unit.typeId === typeId) : []), [data, typeId]);
  const conflicts = useMemo(() => (data ? findConflicts(rows, today) : []), [data, rows, today]);
  const conflictRefs = useMemo(() => new Set(conflicts.map((c) => c.booking.reference)), [conflicts]);
  const anchor = today >= from && today < addDays(from, days) ? today : from;
  const s = useMemo(() => (data ? computeStats(rows, from, days, anchor, today) : null), [data, rows, from, days, anchor, today]);
  const unassigned = data ? data.unassigned.filter((b) => !typeId || b.typeId === typeId).filter((b) => !status || b.status === status || (status === "hold" && b.status === "pending_approval")) : [];
  const typeOptions = [{ value: "", label: "Room type: All" }, ...(data?.roomTypes ?? []).map((t) => ({ value: t.id, label: t.name }))];
  const to = addDays(from, days - 1);
  const onAnchor = anchor === today ? "today" : `on ${formatDayMonth(anchor)}`;

  return (
    <div>
      <PageHeader
        eyebrow="Bookings"
        title="Booking Calendar"
        subtitle="Room allocation, availability and reservations for The Royal Lush Resort"
        actions={
          canManage && (
            <>
              <Button icon={HiOutlineLockClosed} onClick={() => setBlock({ mode: "create" })} disabled={!data}>
                Block dates
              </Button>
              <Link to="/bookings/new" className={linkButton}>
                <HiOutlinePlus aria-hidden className="text-[1.1em]" /> New booking
              </Link>
            </>
          )
        }
      />

      {/* Stat strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {s ? (
          <>
            <StatTile icon={LuBedDouble} label="Total rooms" value={s.total} hint={typeId ? "in this type" : undefined} />
            <StatTile icon={HiOutlineCheckBadge} tone="green" label="Occupied" value={s.occupied} hint={onAnchor} />
            <StatTile icon={HiOutlineCalendarDays} tone="blue" label="Reserved" value={s.reserved} hint={onAnchor} />
            <StatTile icon={HiOutlineKey} tone="amber" label="On hold" value={s.onHold} hint={onAnchor} />
            <StatTile icon={LuBedSingle} label="Available" value={s.available} hint={s.blocked ? `${s.blocked} blocked` : onAnchor} />
            <div className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3">
              <Ring value={s.occupancy} size={62} stroke={7} />
              <span>
                <span className="block text-[15px] font-medium text-ink">Occupancy</span>
                <span className="block text-sm text-muted">Next {days} days</span>
              </span>
            </div>
          </>
        ) : (
          Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[84px]" />)
        )}
      </div>

      {/* Toolbar */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <IconButton label={`Previous ${days} days`} icon={HiChevronLeft} onClick={() => set({ from: addDays(from, -days) })} className="border border-line bg-white" />
        <div className="relative flex h-11 items-center gap-2 rounded-xl border border-line bg-white px-3 text-[15px] text-ink focus-within:ring-2 focus-within:ring-forest-600">
          <HiOutlineCalendarDays aria-hidden className="text-lg text-muted" />
          <span aria-hidden>
            {formatDayMonth(from)} – {formatFullDate(to).replace(/^\w+, /, "")} <span className="text-muted">({days} days)</span>
          </span>
          <input
            ref={dateInput}
            type="date"
            aria-label="Calendar start date"
            value={from}
            onChange={(e) => e.target.value && set({ from: e.target.value })}
            onClick={() => dateInput.current?.showPicker?.()}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>
        <IconButton label={`Next ${days} days`} icon={HiChevronRight} onClick={() => set({ from: addDays(from, days) })} className="border border-line bg-white" />
        <Button onClick={() => set({ from: "" })} disabled={from === today}>
          Today
        </Button>
        <Segmented label="Range" value={days} onChange={(v) => set({ days: v === 14 ? "" : v })} options={RANGES} />
        <div className="ml-auto flex gap-2">
          <Select aria-label="Room type" value={typeId} onChange={(e) => set({ type: e.target.value })} options={typeOptions} className="w-auto min-w-[160px]" />
          <Select aria-label="Status" value={status} onChange={(e) => set({ status: e.target.value })} options={STATUS_FILTERS} className="w-auto min-w-[160px]" />
        </div>
      </div>

      <ErrorNote error={error} />

      {conflicts.length > 0 && (
        <div role="alert" className="mt-4 rounded-2xl border border-st-occupied/30 bg-st-occupied-bg/60 px-4 py-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-st-occupied">
            <HiOutlineExclamationTriangle aria-hidden className="text-lg" />
            {conflicts.length === 1 ? "1 conflict" : `${conflicts.length} conflicts`} in this range
          </p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {conflicts.map((c, i) => (
              <li key={i} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink">
                <span>
                  <strong className="font-medium">{c.booking.reference}</strong> ({c.booking.guest.name}) in{" "}
                  {roomName(data.roomTypes.find((t) => t.id === c.unit.typeId)?.name ?? "", c.unit.code)}, {formatDayMonth(c.booking.checkIn)} – {formatDayMonth(c.booking.checkOut)} overlaps{" "}
                  {c.kind === "double" ? `booking ${c.with}` : c.with}
                </span>
                <span className="flex gap-1.5">
                  <Button size="sm" onClick={() => setDrawerRef(c.booking.reference)}>
                    Inspect
                  </Button>
                  {canManage && (
                    <Button size="sm" variant="primary" onClick={() => setMove({ booking: c.booking })}>
                      Move
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4">
        {data ? (
          <div className={cx("transition-opacity", loading && "opacity-70")} aria-busy={loading}>
            <CalendarGrid
              data={data}
              rows={rows}
              today={today}
              statusFilter={status}
              conflictRefs={conflictRefs}
              canManage={canManage}
              onOpenBooking={setDrawerRef}
              onMove={(booking, initial) => setMove({ booking, initial })}
              onOpenBlock={(b) => setBlock({ mode: "view", ...b })}
              onCellAction={(unit, date) => setQuick({ unit, date })}
            />
          </div>
        ) : (
          !error && (
            <div className="rounded-2xl border border-line bg-white p-4" aria-busy="true" aria-label="Loading calendar">
              <Skeleton className="h-12" />
              <div className="mt-3 flex flex-col gap-2">
                {Array.from({ length: 9 }, (_, i) => (
                  <Skeleton key={i} className="h-9" />
                ))}
              </div>
            </div>
          )
        )}
      </div>

      {data && (
        <div className="mt-4">
          <UnassignedTray items={unassigned} canManage={canManage} onOpen={setDrawerRef} onAssign={(b) => setMove({ booking: b })} />
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Legend
          items={[
            { label: "Confirmed", className: "bg-st-confirmed" },
            { label: "Checked-in", className: "bg-st-checkedin" },
            { label: "Checked-out", className: "bg-[#b9b9b9]" },
            { label: "On hold / Pending", className: "bg-[#e7a93a]" },
            { label: "Blocked / Maintenance", className: "hatch ring-1 ring-line" },
            { label: "Conflict", className: "bg-white ring-2 ring-st-occupied" },
            { label: "Today", className: "bg-forest-800" },
          ]}
        />
        {canManage && <p className="text-xs text-muted">Tip: drag a bar onto another room or date to move it; click an empty cell for quick actions.</p>}
      </div>

      <BookingDrawer reference={drawerRef} onClose={() => setDrawerRef(null)} />
      <MoveStayDrawer booking={move?.booking} initial={move?.initial} roomTypes={data?.roomTypes} onClose={() => setMove(null)} />
      <BlockDatesDrawer state={block} units={data?.rows.map((r) => r.unit) ?? []} roomTypes={data?.roomTypes ?? []} today={today} onClose={() => setBlock(null)} />
      <QuickActions state={quick} roomTypes={data?.roomTypes ?? []} onClose={() => setQuick(null)} onBlock={(unit, date) => setBlock({ mode: "create", unitId: unit.id, start: date, end: addDays(date, 1) })} />
    </div>
  );
}

function QuickActions({ state, roomTypes, onClose, onBlock }) {
  const name = state ? roomName(roomTypes.find((t) => t.id === state.unit.typeId)?.name ?? "", state.unit.code) : "";
  const q = state ? new URLSearchParams({ checkIn: state.date, checkOut: addDays(state.date, 1), typeId: state.unit.typeId, unitId: state.unit.id }) : null;
  return (
    <Drawer open={Boolean(state)} onClose={onClose} title={`Quick actions for ${name}`} width="w-[400px]">
      {state && (
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Quick actions</p>
            <h2 className="text-[26px] leading-tight text-forest-900">{name}</h2>
            <p className="mt-1 text-sm text-muted">Night of {formatFullDate(state.date)}</p>
          </div>
          <Link to={`/bookings/new?${q}`} className={linkButton}>
            <HiOutlinePlus aria-hidden /> New booking from this night
          </Link>
          <Button
            icon={HiOutlineLockClosed}
            onClick={() => {
              onClose();
              onBlock(state.unit, state.date);
            }}
          >
            Block this room from this night
          </Button>
        </div>
      )}
    </Drawer>
  );
}
