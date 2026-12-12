import { useState } from "react";
import {
  HiChevronDown,
  HiOutlineArrowsRightLeft,
  HiOutlineExclamationTriangle,
  HiOutlineLockClosed,
  HiOutlineWrenchScrewdriver,
  HiOutlineCheck,
  HiOutlineClock,
  HiOutlineArrowRightOnRectangle,
} from "react-icons/hi2";
import { LuBedDouble } from "react-icons/lu";
import { addDays, dateRange, formatDayMonth, formatFullDate, formatWeekday, isWeekend } from "../../lib/dates";
import { cx, plural } from "../../lib/format";
import { BOOKING_STATUS } from "../../lib/status";
import { StatusChip } from "../ui";
import { ACTIVE, freeOn, matchesStatus, rowBlocks, span } from "./calendarModel";
import { roomName } from "./shared";

const COL = { 7: 120, 14: 62, 30: 46 };
const LABEL = 208;

const STATUS_ICON = {
  confirmed: LuBedDouble,
  checked_in: HiOutlineArrowRightOnRectangle,
  checked_out: HiOutlineCheck,
  hold: HiOutlineClock,
  pending_approval: HiOutlineClock,
  no_show: HiOutlineExclamationTriangle,
};

/**
 * Rooms (rows, grouped by type) × nights (columns). Bars are buttons; the grid
 * scrolls inside its own container with a sticky room column and date header.
 */
export default function CalendarGrid({ data, rows, today, statusFilter, conflictRefs, canManage, onOpenBooking, onMove, onOpenBlock, onCellAction }) {
  const { from, days, roomTypes } = data;
  const dates = dateRange(from, days);
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [dragOver, setDragOver] = useState(null);
  const template = { gridTemplateColumns: `${LABEL}px repeat(${days}, minmax(${COL[days] ?? 46}px, 1fr))` };
  const compact = days >= 30;

  const groups = roomTypes.map((t) => ({ type: t, rows: rows.filter((r) => r.unit.typeId === t.id) })).filter((g) => g.rows.length);
  const freeCounts = (list) => dates.map((d) => list.filter((r) => freeOn(r, d, today)).length);
  const inventory = freeCounts(rows);
  const typeName = (id) => roomTypes.find((t) => t.id === id)?.name ?? "";

  const toggle = (id) =>
    setCollapsed((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const dayFromEvent = (e) => {
    const track = e.currentTarget.querySelector("[data-track]");
    const rect = track.getBoundingClientRect();
    return Math.max(0, Math.min(days - 1, Math.floor(((e.clientX - rect.left) / rect.width) * days)));
  };

  const onDrop = (e, row) => {
    e.preventDefault();
    setDragOver(null);
    let payload;
    try {
      payload = JSON.parse(e.dataTransfer.getData("application/x-rl-booking"));
    } catch {
      return;
    }
    const b = rows.flatMap((r) => r.bookings).find((x) => x.reference === payload.reference);
    if (!b) return;
    const day = dayFromEvent(e);
    const shift = b.status === "checked_in" ? 0 : day - payload.grab - Math.floor(span(b.checkIn, b.checkOut, from, days).left);
    onMove(b, { unitId: row.unit.id, checkIn: addDays(b.checkIn, shift), checkOut: addDays(b.checkOut, shift) });
  };

  return (
    <div className="scroll-x max-h-[72vh] overflow-y-auto rounded-2xl border border-line bg-white" role="region" aria-label="Room booking calendar" tabIndex={0}>
      <div className="min-w-max" style={{ minWidth: "100%" }}>
        {/* Date header */}
        <div className="sticky top-0 z-20 grid border-b border-line bg-white" style={template}>
          <div className="sticky left-0 z-10 flex items-end border-r border-line bg-white px-4 pb-2 pt-3">
            <span className="text-[15px] font-medium text-ink">Rooms ({rows.length})</span>
          </div>
          {dates.map((d) => {
            const isToday = d === today;
            return (
              <div key={d} className={cx("flex flex-col items-center justify-center border-r border-line px-1 py-2 text-center leading-tight last:border-r-0", isToday ? "bg-forest-800 text-white" : isWeekend(d) ? "bg-page/70" : "")}>
                <span className={cx("text-xs", isToday ? "text-white/85" : "text-muted")}>{isToday ? "Today" : formatWeekday(d)}</span>
                <span className={cx("text-sm font-medium", isToday ? "text-white" : "text-ink")}>{compact ? d.slice(8).replace(/^0/, "") : formatDayMonth(d)}</span>
              </div>
            );
          })}
        </div>

        {/* Available inventory */}
        <div className="grid border-b border-line bg-forest-50/70" style={template}>
          <div className="sticky left-0 z-10 flex items-center border-r border-line bg-[#f4f9f5] px-4 py-2 text-sm font-medium text-forest-800">Available inventory</div>
          {inventory.map((n, i) => (
            <div
              key={dates[i]}
              className={cx(
                "flex items-center justify-center border-r border-line py-2 text-sm font-semibold last:border-r-0",
                n === 0 ? "bg-st-occupied-bg text-st-occupied" : n <= 2 ? "bg-st-hold-bg text-st-hold" : "text-st-available",
                dates[i] === today && "ring-2 ring-inset ring-forest-700/40"
              )}
              aria-label={`${formatFullDate(dates[i])}: ${plural(n, "room")} free`}
            >
              {n}
            </div>
          ))}
        </div>

        {groups.map(({ type, rows: list }) => {
          const isCollapsed = collapsed.has(type.id);
          const counts = freeCounts(list);
          return (
            <div key={type.id} role="rowgroup">
              <div className="grid border-b border-line bg-white" style={template}>
                <div className="sticky left-0 z-10 border-r border-line bg-white">
                  <button
                    type="button"
                    aria-expanded={!isCollapsed}
                    onClick={() => toggle(type.id)}
                    className="flex h-full w-full items-center gap-2 px-3 py-2.5 text-left font-heading text-[17px] text-forest-900 hover:bg-forest-50"
                  >
                    <HiChevronDown aria-hidden className={cx("text-base transition-transform", isCollapsed && "-rotate-90")} />
                    {type.plural ?? type.name} ({list.length})
                  </button>
                </div>
                {counts.map((n, i) => (
                  <div key={dates[i]} className={cx("flex items-center justify-center border-r border-line text-xs last:border-r-0", dates[i] === today && "bg-gold-light/20")}>
                    {isCollapsed && <span className={n === 0 ? "font-semibold text-st-occupied" : "text-muted"} aria-label={`${n} free`}>{n} free</span>}
                  </div>
                ))}
              </div>

              {!isCollapsed &&
                list.map((row) => {
                  const name = roomName(typeName(row.unit.typeId), row.unit.code);
                  const bookings = row.bookings.filter((b) => matchesStatus(b, statusFilter));
                  const blocks = rowBlocks(row, today);
                  return (
                    <div
                      key={row.unit.id}
                      className={cx("grid border-b border-line last:border-b-0", dragOver === row.unit.id && "bg-forest-50")}
                      style={template}
                      onDragOver={
                        canManage
                          ? (e) => {
                              if (!e.dataTransfer.types.includes("application/x-rl-booking")) return;
                              e.preventDefault();
                              setDragOver(row.unit.id);
                            }
                          : undefined
                      }
                      onDragLeave={() => setDragOver((v) => (v === row.unit.id ? null : v))}
                      onDrop={canManage ? (e) => onDrop(e, row) : undefined}
                    >
                      <div className="sticky left-0 z-10 flex items-center gap-2.5 border-r border-line bg-white px-4 py-2" style={{ gridRow: 1, gridColumn: 1 }}>
                        <LuBedDouble aria-hidden className="shrink-0 text-lg text-muted" />
                        <span className="min-w-0 flex-1 truncate text-sm text-ink">{name}</span>
                        <span className="text-xs text-muted">Fl {row.unit.floor}</span>
                      </div>
                      {dates.map((d, i) => (
                        <div
                          key={d}
                          style={{ gridRow: 1, gridColumn: i + 2 }}
                          onClick={canManage ? () => onCellAction(row.unit, d) : undefined}
                          className={cx(
                            "h-11 border-r border-line/70 last:border-r-0",
                            d === today ? "bg-gold-light/20" : isWeekend(d) && "bg-page/50",
                            canManage && "cursor-cell hover:bg-forest-50"
                          )}
                        />
                      ))}
                      <div data-track className="pointer-events-none relative" style={{ gridRow: 1, gridColumn: "2 / -1" }}>
                        {blocks.map((k) => {
                          const s = span(k.start, k.end, from, days);
                          if (!s.visible) return null;
                          const Icon = k.kind === "maintenance" ? HiOutlineWrenchScrewdriver : HiOutlineLockClosed;
                          return (
                            <button
                              key={k.id}
                              type="button"
                              onClick={() => onOpenBlock({ block: k, unit: row.unit, kind: k.kind })}
                              aria-label={`${name}: ${k.reason}, ${formatFullDate(k.start)} to ${formatFullDate(k.end)}`}
                              title={k.reason}
                              className={cx("hatch pointer-events-auto absolute top-1.5 flex h-8 items-center gap-1.5 overflow-hidden rounded-lg border border-st-blocked/25 px-2 text-left text-xs font-medium text-st-blocked", s.clipLeft && "rounded-l-none", s.clipRight && "rounded-r-none")}
                              style={{ left: `calc(${(s.left / days) * 100}% + 2px)`, width: `calc(${(s.width / days) * 100}% - 4px)` }}
                            >
                              <Icon aria-hidden className="shrink-0 text-sm" />
                              <span className="truncate rounded bg-white/85 px-1">{k.reason}</span>
                            </button>
                          );
                        })}
                        {bookings.map((b) => {
                          const s = span(b.checkIn, b.checkOut, from, days);
                          if (!s.visible) return null;
                          const st = BOOKING_STATUS[b.status] ?? BOOKING_STATUS.confirmed;
                          const conflict = conflictRefs.has(b.reference);
                          const movable = canManage && ACTIVE.has(b.status);
                          const Icon = conflict ? HiOutlineExclamationTriangle : STATUS_ICON[b.status] ?? LuBedDouble;
                          const label = `${b.guest.name}, ${b.reference}, ${st.label}, ${name}, ${formatFullDate(b.checkIn)} to ${formatFullDate(b.checkOut)}, ${plural(b.nights, "night")}${conflict ? ", has a conflict" : ""}. Open booking`;
                          return (
                            <div
                              key={b.reference}
                              className="group pointer-events-auto absolute top-1.5 h-8 @container"
                              style={{ left: `calc(${(s.left / days) * 100}% + 2px)`, width: `calc(${(s.width / days) * 100}% - 4px)` }}
                            >
                              <button
                                type="button"
                                draggable={movable}
                                onDragStart={(e) => {
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const grab = Math.floor(((e.clientX - rect.left) / rect.width) * s.width);
                                  e.dataTransfer.setData("application/x-rl-booking", JSON.stringify({ reference: b.reference, grab }));
                                  e.dataTransfer.effectAllowed = "move";
                                }}
                                onClick={() => onOpenBooking(b.reference)}
                                aria-label={label}
                                title={`${b.guest.name} · ${b.reference} · ${formatDayMonth(b.checkIn)} – ${formatDayMonth(b.checkOut)}${movable ? " · drag to move" : ""}`}
                                className={cx(
                                  "flex h-full w-full items-center gap-1.5 overflow-hidden rounded-lg border px-2 text-left text-[13px] font-medium shadow-[0_1px_0_rgba(0,0,0,0.04)] transition-shadow hover:shadow-md",
                                  st.bar,
                                  conflict && "ring-2 ring-st-occupied ring-offset-1",
                                  s.clipLeft && "rounded-l-none border-l-0",
                                  s.clipRight && "rounded-r-none border-r-0",
                                  movable && "cursor-grab active:cursor-grabbing"
                                )}
                              >
                                <Icon aria-hidden className={cx("hidden shrink-0 text-sm @[4.5rem]:block", conflict && "text-st-occupied")} />
                                <span className="min-w-0 flex-1 truncate">{b.guest.name}</span>
                                <span className="hidden shrink-0 @[14rem]:block">
                                  <StatusChip status={b.status} className="bg-white/70" />
                                </span>
                              </button>
                              {movable && (
                                <button
                                  type="button"
                                  onClick={() => onMove(b)}
                                  aria-label={`Move or change dates for ${b.guest.name} (${b.reference})`}
                                  title="Move / reassign / extend"
                                  className="absolute -top-2 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs text-forest-800 opacity-0 shadow ring-1 ring-line transition-opacity focus:opacity-100 group-hover:opacity-100"
                                >
                                  <HiOutlineArrowsRightLeft aria-hidden />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
            </div>
          );
        })}
        {rows.length === 0 && <p className="px-6 py-10 text-center text-sm text-muted">No rooms match these filters.</p>}
      </div>
    </div>
  );
}
