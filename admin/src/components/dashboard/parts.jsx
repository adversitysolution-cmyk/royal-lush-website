// Building blocks shared by the role-specific dashboard views.
import { useState } from "react";
import { Link } from "react-router-dom";
import { HiOutlineCalendarDays, HiArrowRight, HiOutlineChartBar, HiOutlineSquares2X2 } from "react-icons/hi2";
import { addDays, dateRange, formatDayMonth, formatFullDate, formatWeekday, parseISODate } from "../../lib/dates";
import { cx, formatMoney, formatPercent, plural } from "../../lib/format";
import { Avatar, Card, EmptyState, Legend, Segmented, Skeleton, AreaChart } from "../ui";

// ---------- Header date picker ----------
export function DateControl({ value, onChange, today, loading }) {
  const label = formatFullDate(value);
  return (
    <div className="flex items-center gap-2">
      {value !== today && (
        <button type="button" onClick={() => onChange(today)} className="h-11 rounded-xl px-3 text-sm font-medium text-forest-800 hover:bg-forest-50">
          Back to today
        </button>
      )}
      <label className="relative flex h-11 items-center gap-2.5 rounded-xl border border-line bg-white pl-3.5 pr-3 text-[15px] text-ink shadow-[0_1px_0_rgba(7,29,20,0.03)] focus-within:border-forest-600 focus-within:ring-2 focus-within:ring-forest-600/20">
        <HiOutlineCalendarDays aria-hidden className={cx("text-lg text-forest-800", loading && "animate-pulse")} />
        <span className="sr-only">Dashboard date</span>
        <span aria-hidden className="whitespace-nowrap">{label}</span>
        {/* The native input sits on top (transparent) so the picker, keyboard entry and screen readers all work. */}
        <input
          type="date"
          value={value}
          min={addDays(today, -60)}
          max={addDays(today, 120)}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </label>
    </div>
  );
}

// ---------- Links styled as buttons ----------
const LINK_VARIANTS = {
  primary: "bg-forest-800 text-white hover:bg-forest-900",
  secondary: "border border-line bg-white text-ink hover:border-forest-700/40 hover:bg-forest-50",
  ghost: "text-forest-800 hover:bg-forest-50",
};

export function ButtonLink({ to, variant = "secondary", size = "md", icon: Icon, className, children }) {
  return (
    <Link
      to={to}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors",
        size === "sm" ? "h-9 px-3 text-sm" : "h-11 px-4 text-[15px]",
        LINK_VARIANTS[variant],
        className
      )}
    >
      {Icon && <Icon aria-hidden className="text-[1.1em]" />}
      {children}
    </Link>
  );
}

export function ViewAll({ to, children = "View all" }) {
  return (
    <Link to={to} className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-forest-800 hover:bg-forest-50">
      {children}
      <HiArrowRight aria-hidden />
    </Link>
  );
}

// ---------- KPI tile in the owner-dashboard style ----------
export function KpiTile({ icon: Icon, label, value, hint, image, tone = "forest", children, className }) {
  const tones = {
    forest: "bg-forest-50 text-forest-700",
    gold: "bg-[#f6ecdb] text-copper",
    blue: "bg-st-confirmed-bg text-st-confirmed",
  };
  return (
    <div className={cx("card relative flex min-h-[112px] items-center gap-3.5 overflow-hidden px-4 py-4", className)}>
      {children ?? (
        <>
          {Icon && (
            <span className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[22px]", tones[tone])} aria-hidden>
              <Icon />
            </span>
          )}
          <div className="relative z-10 min-w-0">
            <p className="text-[15px] font-medium text-ink">{label}</p>
            <p className="font-heading text-[32px] leading-tight text-ink">{value}</p>
            {hint && <p className="text-sm text-muted">{hint}</p>}
          </div>
          {image && (
            <img src={image} alt="" className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[38%] object-cover [mask-image:linear-gradient(to_right,transparent,black_45%)] 2xl:block" />
          )}
        </>
      )}
    </div>
  );
}

export function TileSkeletons({ count = 4, className }) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-[112px] rounded-[18px]" />
      ))}
    </div>
  );
}

export function Delta({ value, suffix = "vs. last 7 days" }) {
  const pts = Math.round(value * 100);
  const up = pts >= 0;
  return (
    <p className="text-sm text-muted">
      <span className={cx("font-medium", up ? "text-st-available" : "text-st-occupied")}>
        <span aria-hidden>{up ? "▲" : "▼"} </span>
        <span className="sr-only">{up ? "Up" : "Down"} </span>
        {up ? "+" : "−"}
        {Math.abs(pts)}%
      </span>{" "}
      {suffix}
    </p>
  );
}

// ---------- Multi-segment donut ----------
export function Donut({ segments, size = 190, stroke = 30, centre, caption }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const starts = segments.map((_, i) => segments.slice(0, i).reduce((t, x) => t + (x.value / total) * c, 0));
  const label = segments.map((s) => `${s.label} ${s.value}`).join(", ");
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${centre} ${caption}: ${label}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eef2ef" strokeWidth={stroke} />
        {segments.map((s, i) => {
          const len = (s.value / total) * c;
          return (
            <circle
              key={s.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={stroke}
              strokeDasharray={`${len} ${c - len}`}
              strokeDashoffset={-starts[i]}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          );
        })}
      </svg>
      <span className="absolute flex flex-col items-center leading-none" aria-hidden>
        <span className="font-heading text-[34px] text-ink">{centre}</span>
        <span className="mt-1.5 text-[15px] text-ink">{caption}</span>
      </span>
    </div>
  );
}

export function OccupancyDonutCard({ rooms, icon }) {
  const occupied = rooms.occupied;
  const oos = rooms.outOfService;
  const available = Math.max(0, rooms.total - occupied - oos);
  const pct = (n) => formatPercent(n / rooms.total);
  const rows = [
    { label: "Occupied", value: occupied, color: "#185936", dot: "bg-forest-700" },
    { label: "Available", value: available, color: "#a9cfae", dot: "bg-[#a9cfae]" },
    { label: "Out of service", value: oos, color: "#d9b77e", dot: "bg-[#d9b77e]" },
  ];
  return (
    <Card title="Overall Occupancy" subtitle="All rooms on the selected night" icon={icon} className="h-full">
      <div className="flex flex-col items-center gap-6 sm:flex-row xl:flex-col 2xl:flex-row">
        <Donut segments={rows} centre={pct(occupied)} caption="Occupied" size={176} stroke={28} />
        <ul className="w-full flex-1 divide-y divide-line">
          {rows.map((r) => (
            <li key={r.label} className="flex items-center justify-between gap-3 py-2.5">
              <span className="flex items-start gap-2.5">
                <span className={cx("mt-1.5 h-3 w-3 shrink-0 rounded-[4px]", r.dot)} aria-hidden />
                <span>
                  <span className="block text-[15px] font-medium text-ink">{r.label}</span>
                  <span className="block text-sm text-muted">{plural(r.value, "room")}</span>
                </span>
              </span>
              <span className="font-heading text-xl text-ink">{pct(r.value)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

// ---------- Occupancy trend ----------
export function OccupancyTrendCard({ trend }) {
  const [days, setDays] = useState(7);
  const pts = trend.slice(-days).map((t) => ({ label: formatDayMonth(t.date), value: t.occupancy }));
  const avg = pts.reduce((s, p) => s + p.value, 0) / (pts.length || 1);
  return (
    <Card
      title="Occupancy Trend"
      subtitle={`Last ${days} days · average ${formatPercent(avg)}`}
      icon={HiOutlineChartBar}
      className="h-full"
      actions={
        <Segmented
          label="Trend period"
          value={days}
          onChange={setDays}
          options={[
            { value: 7, label: "7 days" },
            { value: 30, label: "30 days" },
          ]}
        />
      }
    >
      <AreaChart points={pts} height={250} ariaLabel={`Occupancy over the last ${days} days, average ${formatPercent(avg)}; latest ${formatPercent(pts.at(-1)?.value ?? 0)}.`} />
    </Card>
  );
}

// ---------- This-week heatmap ----------
const BANDS = [
  { max: 0.4, cell: "bg-[#eef1ee] text-ink", dot: "bg-[#c3cec6]", label: "< 40%" },
  { max: 0.7, cell: "bg-st-available-bg text-st-available", dot: "bg-st-available", label: "40–70%" },
  { max: 0.9, cell: "bg-st-hold-bg text-st-hold", dot: "bg-[#d99a2b]", label: "70–90%" },
  { max: Infinity, cell: "bg-st-occupied-bg text-st-occupied", dot: "bg-st-occupied", label: "> 90%" },
];
const band = (v) => (v < 0.4 ? BANDS[0] : v < 0.7 ? BANDS[1] : v <= 0.9 ? BANDS[2] : BANDS[3]);

export function HeatmapCard({ heatmap, selected, today, onSelect }) {
  const first = heatmap[0]?.date;
  const weeks = [];
  for (let i = 0; i < heatmap.length; i += 7) weeks.push(heatmap.slice(i, i + 7));
  const heads = first ? dateRange(first, 7).map((d) => formatWeekday(d)) : [];
  return (
    <Card title="This Week's Occupancy" subtitle={first ? `${formatDayMonth(first)} – ${formatDayMonth(heatmap.at(-1).date)} · pick a day to view it` : ""} icon={HiOutlineSquares2X2} className="h-full">
      <table className="w-full table-fixed border-separate border-spacing-1.5 text-center">
        <caption className="sr-only">Nightly occupancy by day. Choose a day to load the dashboard for that date.</caption>
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h} scope="col" className="pb-1 text-xs font-medium text-muted">
                {h.slice(0, 2)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w[0].date}>
              {w.map((d) => {
                const b = band(d.occupancy);
                const isSel = d.date === selected;
                return (
                  <td key={d.date} className="p-0">
                    <button
                      type="button"
                      onClick={() => onSelect(d.date)}
                      aria-pressed={isSel}
                      aria-label={`${formatFullDate(d.date)}: ${formatPercent(d.occupancy)} occupied${d.date === today ? " (today)" : ""}`}
                      title={`${formatDayMonth(d.date)} · ${formatPercent(d.occupancy)}`}
                      className={cx(
                        "flex h-9 w-full flex-col items-center justify-center rounded-lg text-sm font-medium leading-none transition-shadow hover:shadow-[inset_0_0_0_2px_rgba(18,59,42,0.35)]",
                        b.cell,
                        isSel && "shadow-[inset_0_0_0_2px_#123b2a]",
                        d.date === today && "underline decoration-2 underline-offset-2"
                      )}
                    >
                      {parseISODate(d.date).getDate()}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4">
        <Legend items={BANDS.map((b) => ({ label: b.label, className: b.dot }))} />
      </div>
    </Card>
  );
}

// ---------- Room availability by type ----------
export function AvailabilityCard({ byType, icon, className }) {
  const totals = byType.reduce((s, t) => ({ total: s.total + t.total, occupied: s.occupied + t.occupied, oos: s.oos + t.outOfService }), { total: 0, occupied: 0, oos: 0 });
  const free = (t) => Math.max(0, t.total - t.occupied - t.outOfService);
  return (
    <Card title="Room Availability" subtitle="Inventory by room type on the selected night" icon={icon} className={cx("h-full", className)} actions={<ViewAll to="/rooms">Room board</ViewAll>}>
      <div className="scroll-x -mx-1 px-1">
        <table className="w-full min-w-[420px] text-left text-[15px]">
          <thead>
            <tr className="border-b border-line text-sm text-muted">
              <th scope="col" className="py-2 pr-3 font-medium">Room type</th>
              <th scope="col" className="px-3 py-2 text-center font-medium">Total</th>
              <th scope="col" className="px-3 py-2 text-center font-medium">Occupied</th>
              <th scope="col" className="px-3 py-2 text-center font-medium">Out of service</th>
              <th scope="col" className="py-2 pl-3 text-center font-medium">Available</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {byType.map((t) => {
              const f = free(t);
              return (
                <tr key={t.roomType.id}>
                  <th scope="row" className="py-2.5 pr-3 font-normal text-ink">
                    <span className="flex items-center gap-3">
                      <img src={t.roomType.image} alt="" className="h-8 w-10 rounded-md object-cover" />
                      {t.roomType.plural}
                    </span>
                  </th>
                  <td className="px-3 py-2.5 text-center">{t.total}</td>
                  <td className="px-3 py-2.5 text-center">{t.occupied}</td>
                  <td className="px-3 py-2.5 text-center text-muted">{t.outOfService || "—"}</td>
                  <td className="py-2.5 pl-3 text-center">
                    <span className={cx("inline-flex min-w-12 justify-center rounded-full px-3 py-0.5 text-sm font-semibold", f ? "bg-st-available-bg text-st-available" : "bg-st-occupied-bg text-st-occupied")}>
                      {f}
                      {!f && <span className="sr-only"> (sold out)</span>}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-line font-medium">
              <th scope="row" className="py-2.5 pr-3 text-left">All rooms</th>
              <td className="px-3 py-2.5 text-center">{totals.total}</td>
              <td className="px-3 py-2.5 text-center">{totals.occupied}</td>
              <td className="px-3 py-2.5 text-center">{totals.oos || "—"}</td>
              <td className="py-2.5 pl-3 text-center">{Math.max(0, totals.total - totals.occupied - totals.oos)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}

// ---------- Arrivals / departures list ----------
/** Status pill with caller-chosen colours (StatusChip maps fixed statuses). */
export function Chip({ className, children }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  );
}

/** status(b) → { label, chip } lets each view pick its own wording. */
export function StayTable({ bookings, onOpen, status, empty, showBalance = false, caption }) {
  if (!bookings.length) {
    return (
      <EmptyState icon={HiOutlineCalendarDays} title={empty?.title ?? "Nothing scheduled"}>
        {empty?.body}
      </EmptyState>
    );
  }
  return (
    <div className="scroll-x -mx-1 px-1">
      <table className="w-full min-w-[440px] text-left text-[15px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-sm text-muted">
            <th scope="col" className="py-2 pr-3 font-medium">Guest</th>
            <th scope="col" className="px-3 py-2 font-medium">Room</th>
            <th scope="col" className="px-3 py-2 text-center font-medium">Nights</th>
            <th scope="col" className={cx("py-2 font-medium", showBalance ? "px-3" : "pl-3")}>Status</th>
            {showBalance && (
              <th scope="col" className="py-2 pl-3 text-right font-medium">Balance</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {bookings.map((b) => {
            const s = status(b);
            return (
              <tr key={b.reference} className="cursor-pointer transition-colors hover:bg-forest-50/70" onClick={() => onOpen(b.reference)}>
                <td className="py-2 pr-3">
                  <button type="button" onClick={(e) => (e.stopPropagation(), onOpen(b.reference))} className="flex items-center gap-2.5 rounded-lg text-left font-medium text-ink hover:text-forest-700">
                    <Avatar name={b.guest?.name} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate">{b.guest?.name}</span>
                      <span className="block text-xs font-normal text-muted">{b.reference}</span>
                    </span>
                  </button>
                </td>
                <td className="px-3 py-2 leading-tight text-ink">
                  <span className="block whitespace-nowrap">{b.unit ? `Room ${b.unit.code}` : <span className="text-st-hold">Unassigned</span>}</span>
                  <span className="block whitespace-nowrap text-xs text-muted">{b.roomType?.name}</span>
                </td>
                <td className="px-3 py-2 text-center">{b.nights}</td>
                <td className={cx("py-2", showBalance ? "px-3" : "pl-3")}>
                  <Chip className={s.chip}>{s.label}</Chip>
                </td>
                {showBalance && (
                  <td className={cx("py-2 pl-3 text-right tabular-nums", b.balance ? "font-medium text-st-occupied" : "text-muted")}>{b.balance ? formatMoney(b.balance) : "Paid"}</td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function ListSkeleton({ rows = 4 }) {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-10" />
      ))}
    </div>
  );
}
