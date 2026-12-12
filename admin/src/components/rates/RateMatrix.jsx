import { formatDayMonth, formatFullDate, formatWeekday, isWeekend } from "../../lib/dates";
import { cx, formatMoney, formatPercent, plural } from "../../lib/format";
import { AVAIL, availKind, dayOccupancy, occTone, totalsFor, typeOccupancy } from "./rateUtils";

const CAT_W = "w-[190px] min-w-[190px]";
const LBL_W = "w-[74px] min-w-[74px]";
const stickyCat = "sticky left-0 z-10 bg-white";
const stickyLbl = "sticky left-[190px] z-10 bg-white";

function OccBadge({ value }) {
  if (value == null) return <span className="rounded-full bg-st-blocked-bg px-2 py-0.5 text-xs font-medium text-st-blocked">Closed</span>;
  return <span className={cx("rounded-full px-2 py-0.5 text-xs font-medium", occTone(value))}>{formatPercent(value)}</span>;
}

/** A matrix cell: a button for editors, plain text otherwise. */
function Cell({ editable, onEdit, label, className, children }) {
  if (!editable)
    return (
      <span className={cx("flex h-7 items-center justify-center rounded-md text-[13px]", className)} title={label}>
        {children}
      </span>
    );
  return (
    <button type="button" onClick={onEdit} aria-label={label} title={label} className={cx("flex h-7 w-full items-center justify-center rounded-md text-[13px] transition-shadow hover:ring-2 hover:ring-forest-600/40", className)}>
      {children}
    </button>
  );
}

const METRICS = {
  rates: [
    { key: "avail", label: "Avail." },
    { key: "rate", label: "Rate" },
    { key: "min", label: "Min stay" },
  ],
  occupancy: [
    { key: "occ", label: "Occupancy" },
    { key: "booked", label: "Booked" },
  ],
  restrictions: [
    { key: "sale", label: "Sale" },
    { key: "min", label: "Min stay" },
    { key: "max", label: "Max stay" },
  ],
};

function cellFor(metric, t, d, today) {
  const name = t.roomType.name;
  const when = formatFullDate(d.date);
  const k = availKind(d);
  switch (metric) {
    case "avail":
      return {
        className: cx(AVAIL[k].cell, "font-medium"),
        content: d.closed ? "–" : d.available,
        label: `${name}, ${when}: ${d.closed ? "closed to sale" : `${d.available} of ${t.totalUnits} available`}`,
      };
    case "rate":
      return {
        className: cx(d.closed ? "text-muted" : "text-ink", d.overridden && "font-semibold text-forest-800"),
        content: d.closed ? "–" : formatMoney(d.rate),
        label: `${name}, ${when}: nightly rate ${formatMoney(d.rate)}${d.overridden ? " (custom)" : ""}`,
      };
    case "min":
      return { className: cx(d.minStay > 1 ? "font-medium text-forest-800" : "text-muted"), content: d.minStay, label: `${name}, ${when}: minimum stay ${plural(d.minStay, "night")}` };
    case "max":
      return { className: "text-muted", content: d.maxStay ?? "–", label: `${name}, ${when}: ${d.maxStay ? `maximum stay ${plural(d.maxStay, "night")}` : "no maximum stay"}` };
    case "sale":
      return {
        className: d.closed ? "hatch font-medium text-st-blocked" : "bg-st-available-bg text-st-available",
        content: d.closed ? "Closed" : "Open",
        label: `${name}, ${when}: ${d.closed ? "closed to sale" : "open for sale"}`,
      };
    case "occ": {
      const o = dayOccupancy(d, t.totalUnits);
      return { className: cx(occTone(o), "font-medium"), content: o == null ? "–" : formatPercent(o), label: `${name}, ${when}: occupancy ${o == null ? "closed" : formatPercent(o)}` };
    }
    case "booked":
      return { className: "text-ink", content: d.closed ? "–" : `${t.totalUnits - d.available}/${t.totalUnits}`, label: `${name}, ${when}: ${t.totalUnits - d.available} of ${t.totalUnits} taken` };
    default:
      return { content: null, label: "", today };
  }
}

/**
 * Room-type × date matrix (mockup 4). `mode` = rates | occupancy | restrictions.
 * Editors get a button per cell that opens the edit drawer for that type + date.
 */
export default function RateMatrix({ data, types, mode, editable, onEditCell, today }) {
  const { dates } = data;
  const metrics = METRICS[mode];
  const totals = totalsFor(types, dates);
  const totalUnits = types.reduce((s, t) => s + t.totalUnits, 0);

  return (
    <div className="card scroll-x">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <caption className="sr-only">
          {mode === "rates" ? "Availability and nightly rates" : mode === "occupancy" ? "Occupancy" : "Restrictions"} by room type and date
        </caption>
        <thead>
          <tr>
            <th scope="col" className={cx(stickyCat, CAT_W, "rounded-tl-[18px] border-b border-line px-4 py-3 text-left align-bottom font-heading text-[15px] font-normal text-forest-900")}>
              Room category
              <span className="block font-body text-xs text-muted">(total rooms)</span>
            </th>
            <th scope="col" className={cx(stickyLbl, LBL_W, "border-b border-r border-line")}>
              <span className="sr-only">Metric</span>
            </th>
            {dates.map((d) => (
              <th key={d} scope="col" className={cx("min-w-[56px] border-b border-line px-0.5 py-2 text-center text-xs font-medium", isWeekend(d) ? "bg-gold-light/25" : "", d === today ? "text-forest-800" : "text-muted")}>
                <span className="block">{formatWeekday(d)}</span>
                <span className={cx("block whitespace-nowrap", d === today ? "font-semibold" : "text-ink")}>{formatDayMonth(d)}</span>
                {d === today && <span className="sr-only">(today)</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {types.map((t) =>
            metrics.map((m, mi) => (
              <tr key={`${t.roomType.id}-${m.key}`}>
                {mi === 0 && (
                  <th scope="rowgroup" rowSpan={metrics.length} className={cx(stickyCat, CAT_W, "border-b border-line px-4 py-2.5 text-left align-middle font-normal")}>
                    <span className="flex items-center gap-3">
                      <img src={t.roomType.image} alt="" className="h-12 w-14 shrink-0 rounded-lg object-cover" />
                      <span className="min-w-0">
                        <span className="block font-heading text-base leading-tight text-forest-900">{t.roomType.name}</span>
                        <span className="block text-xs text-muted">({plural(t.totalUnits, "room")})</span>
                        <span className="mt-1 inline-block">
                          <OccBadge value={typeOccupancy(t)} />
                        </span>
                      </span>
                    </span>
                  </th>
                )}
                <th scope="row" className={cx(stickyLbl, LBL_W, "border-r border-line px-2 py-1 text-left text-xs font-normal text-muted", mi === metrics.length - 1 && "border-b")}>
                  {m.label}
                  <span className="sr-only"> — {t.roomType.name}</span>
                </th>
                {t.days.map((d) => {
                  const c = cellFor(m.key, t, d, today);
                  return (
                    <td key={d.date} className={cx("px-0.5 py-0.5 text-center", isWeekend(d.date) && "bg-gold-light/15", mi === metrics.length - 1 && "border-b border-line")}>
                      <Cell editable={editable} onEdit={() => onEditCell(t.roomType.id, d.date)} label={editable ? `${c.label}. Edit` : c.label} className={c.className}>
                        {c.content}
                      </Cell>
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
        <tfoot>
          <tr>
            <th scope="rowgroup" rowSpan={2} className={cx(stickyCat, CAT_W, "rounded-bl-[18px] bg-page px-4 py-2 text-left font-heading text-[15px] font-normal text-forest-900")}>
              Total <span className="font-body text-sm text-muted">({plural(totalUnits, "room")})</span>
            </th>
            <th scope="row" className={cx(stickyLbl, LBL_W, "border-r border-line bg-page px-2 py-1 text-left text-xs font-normal text-muted")}>
              Availability
            </th>
            {totals.map((x) => (
              <td key={x.date} className="bg-page py-1 text-center font-heading text-base text-ink">
                {x.available}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row" className={cx(stickyLbl, LBL_W, "border-r border-line bg-page px-2 py-1 text-left text-xs font-normal text-muted")}>
              Occupancy
            </th>
            {totals.map((x) => (
              <td key={x.date} className="bg-page px-0.5 pb-1.5 text-center">
                <span className={cx("flex h-7 items-center justify-center rounded-md text-[13px] font-medium", occTone(x.occupancy))}>{x.occupancy == null ? "–" : formatPercent(x.occupancy)}</span>
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
