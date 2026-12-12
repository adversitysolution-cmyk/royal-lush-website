import { HiOutlinePlus, HiOutlineSparkles, HiOutlineExclamationTriangle } from "react-icons/hi2";
import { useRole } from "../../auth/roles";
import { formatDayMonth, formatFullDate, formatWeekday, isWeekend } from "../../lib/dates";
import { cx, formatMoney, formatPercent, plural } from "../../lib/format";
import { Button } from "../ui";
import { CapacityBar, PoolStatusChip } from "./poolUi";
import { KIND_LABEL, TONE_CELL, fillTone } from "./poolStyles";

const dayTotals = (day) => {
  const cap = day.slots.reduce((s, c) => s + c.capacity, 0);
  const booked = day.slots.reduce((s, c) => s + Math.min(c.booked, c.capacity), 0);
  return { cap, booked, pct: cap ? booked / cap : 0 };
};

/** Time-slot rows × day columns, each cell "booked / capacity · x left". */
export function WeekGrid({ data, today, onCell, onDay }) {
  const { slots, grid } = data;
  return (
    <div className="scroll-x rounded-2xl border border-line bg-white">
      <table className="w-full min-w-[860px] border-separate border-spacing-0 text-sm">
        <caption className="sr-only">Pool slots for the week: booked places out of capacity per time slot and day</caption>
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-10 w-[168px] border-b border-line bg-white px-4 py-3 text-left align-bottom font-medium text-ink">
              Time slot
            </th>
            {grid.map((d) => {
              const t = dayTotals(d);
              const tone = t.booked >= t.cap ? "full" : t.pct >= 0.8 ? "high" : "ok";
              return (
                <th key={d.date} scope="col" className={cx("border-b border-l border-line px-2.5 pb-3 pt-2.5 text-center font-normal", d.date === today && "bg-forest-50")}>
                  <button type="button" onClick={() => onDay(d.date)} className="mx-auto block rounded-lg px-2 leading-tight hover:bg-forest-50" title={`Open ${formatFullDate(d.date)} in day view`}>
                    <span className={cx("block font-heading text-lg", d.date === today ? "text-forest-700" : "text-ink")}>{formatWeekday(d.date)}</span>
                    <span className="block text-xs text-muted">
                      {formatDayMonth(d.date)}
                      {d.date === today && " · Today"}
                    </span>
                  </button>
                  <span className="mt-2 flex items-baseline justify-between gap-1 text-xs">
                    <span className={cx("font-semibold", tone === "full" ? "text-st-occupied" : "text-ink")}>{formatPercent(t.pct)}</span>
                    <span className="text-muted">
                      {t.booked} / {t.cap}
                    </span>
                  </span>
                  <CapacityBar className="mt-1" value={t.pct} tone={tone} />
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {slots.map((s, si) => (
            <tr key={s.id}>
              <th scope="row" className="sticky left-0 z-10 whitespace-nowrap border-b border-line bg-white px-4 py-2 text-left font-medium text-ink">
                {s.label}
              </th>
              {grid.map((d) => {
                const c = d.slots[si];
                const tone = fillTone(c.booked, c.capacity, c.party);
                const left = Math.max(0, c.capacity - c.booked);
                const over = !c.party && c.booked > c.capacity;
                return (
                  <td key={d.date} className={cx("border-b border-l border-line p-1.5", d.date === today && "bg-forest-50/60")}>
                    <button
                      type="button"
                      onClick={() => onCell(c.party ? { id: c.party.id } : { date: d.date, slotId: s.id })}
                      aria-label={`${formatFullDate(d.date)}, ${s.label}: ${c.party ? `pool party, ${c.party.guest.name}, ${c.party.adults} guests` : `${c.booked} of ${c.capacity} booked, ${left === 0 ? "full" : `${left} left`}`}`}
                      className={cx("flex h-[58px] w-full flex-col items-center justify-center rounded-xl border px-1 text-center transition-shadow hover:shadow-[0_6px_16px_-10px_rgba(7,29,20,0.5)]", TONE_CELL[tone])}
                    >
                      {c.party ? (
                        <>
                          <span className="flex items-center gap-1 text-[13px] font-semibold">
                            <HiOutlineSparkles aria-hidden /> Pool party
                          </span>
                          <span className="text-xs">({c.party.adults} guests)</span>
                        </>
                      ) : (
                        <>
                          <span className="flex items-center gap-1 text-[15px] font-semibold">
                            {over && <HiOutlineExclamationTriangle aria-hidden />}
                            {c.booked} / {c.capacity}
                          </span>
                          <span className="text-xs">{left === 0 ? "Full" : `${left} left`}</span>
                        </>
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One day: each slot with its reservations listed. */
export function DayView({ data, date, today, onOpen, onSell }) {
  const { can } = useRole();
  const day = data.grid.find((d) => d.date === date);
  if (!day) return null;
  const t = dayTotals(day);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-4">
        <div>
          <p className="font-heading text-2xl text-forest-900">
            {formatFullDate(date)}
            {date === today && <span className="ml-2 align-middle text-sm text-forest-700">Today</span>}
          </p>
          <p className="text-sm text-muted">
            {t.booked} of {t.cap} places booked · {formatPercent(t.pct)} {isWeekend(date) ? "· weekend" : ""}
          </p>
        </div>
        <CapacityBar className="w-48" value={t.pct} tone={t.booked >= t.cap ? "full" : t.pct >= 0.8 ? "high" : "ok"} />
      </div>
      {data.slots.map((s, si) => {
        const c = day.slots[si];
        const list = data.reservations.filter((r) => r.date === date && r.slotId === s.id);
        const tone = fillTone(c.booked, c.capacity, c.party);
        const left = Math.max(0, c.capacity - c.booked);
        return (
          <section key={s.id} className="rounded-2xl border border-line bg-white p-4" aria-label={s.label}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className={cx("rounded-xl border px-3 py-1.5 text-sm font-semibold", TONE_CELL[tone])}>{c.party ? "Pool party" : `${c.booked} / ${c.capacity}`}</span>
                <div>
                  <h3 className="text-lg leading-tight text-forest-900">{s.label}</h3>
                  <p className="text-xs text-muted">{c.party ? "Private — whole slot" : left === 0 ? "Full" : `${left} places left`}</p>
                </div>
              </div>
              {can("pool.manage") && !c.party && left > 0 && date >= today && (
                <Button size="sm" icon={HiOutlinePlus} onClick={() => onSell({ date, slotId: s.id, kind: "day_pass" })}>
                  Sell passes
                </Button>
              )}
            </div>
            {list.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No reservations.</p>
            ) : (
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((r) => (
                  <li key={r.id}>
                    <button type="button" onClick={() => onOpen({ id: r.id })} className={cx("flex w-full items-start justify-between gap-2 rounded-xl p-3 text-left ring-1 hover:ring-forest-600/50", r.kind === "party" ? "bg-st-enquiry-bg/60 ring-st-enquiry/20" : "bg-page/60 ring-line")}>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-ink">{r.guest.name}</span>
                        <span className="block text-xs text-muted">
                          {KIND_LABEL[r.kind]} · {plural(r.adults + r.children, "guest")}
                        </span>
                        {r.total > r.amountPaid && <span className="mt-0.5 block text-xs font-medium text-st-hold">{formatMoney(r.total - r.amountPaid)} due</span>}
                      </span>
                      <PoolStatusChip status={r.status} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
