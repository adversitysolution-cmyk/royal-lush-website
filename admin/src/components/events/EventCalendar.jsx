import { HiCheck, HiOutlineExclamationTriangle, HiOutlineMapPin, HiOutlineUserGroup } from "react-icons/hi2";
import { addDays, dateRange, formatDayMonth, formatFullDate, formatRange, formatWeekday, startOfMonth, startOfWeek } from "../../lib/dates";
import { cx } from "../../lib/format";
import { EmptyState, StatusChip } from "../ui";
import { chipClass } from "./eventStyles";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const on = (events, d) => events.filter((e) => e.startDate <= d && d <= e.endDate);

function Chip({ e, conflicted, onOpen, compact }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(e.id)}
      title={`${e.title} · ${e.venue.name}`}
      aria-label={`${e.title}, ${e.venue.name}, ${e.status}${conflicted ? ", has a scheduling conflict" : ""}`}
      className={cx("flex w-full items-start gap-1 rounded-lg border px-1.5 py-1 text-left text-xs leading-snug transition-shadow hover:shadow-[0_4px_12px_-6px_rgba(7,29,20,0.45)]", chipClass(e))}
    >
      {conflicted && <HiOutlineExclamationTriangle aria-hidden className="mt-0.5 shrink-0 text-st-occupied" />}
      {e.status === "confirmed" && <HiCheck aria-hidden className="mt-0.5 shrink-0 text-st-checkedin" />}
      <span className="min-w-0">
        <span className="block truncate font-medium">{e.title}</span>
        {!compact && <span className="block truncate opacity-90">({e.venue.name})</span>}
      </span>
    </button>
  );
}

export function MonthView({ month, events, today, conflictIds, onOpen }) {
  const start = startOfWeek(startOfMonth(month));
  const days = dateRange(start, 42);
  const weeks = [0, 1, 2, 3, 4, 5].map((w) => days.slice(w * 7, w * 7 + 7)).filter((w) => w.some((d) => d.slice(0, 7) === month.slice(0, 7)));
  return (
    <div className="scroll-x rounded-2xl border border-line bg-white">
      <div className="grid min-w-[760px] grid-cols-7" role="table" aria-label="Events calendar">
        <div role="row" className="contents">
          {WEEKDAYS.map((w) => (
            <div key={w} role="columnheader" className="border-b border-line py-2.5 text-center font-heading text-[15px] text-ink">
              {w}
            </div>
          ))}
        </div>
        {weeks.map((w) => (
          <div role="row" className="contents" key={w[0]}>
            {w.map((d, i) => {
              const inMonth = d.slice(0, 7) === month.slice(0, 7);
              const list = on(events, d);
              return (
                <div
                  key={d}
                  role="cell"
                  aria-label={formatFullDate(d)}
                  className={cx("flex min-h-[112px] flex-col gap-1 border-b border-line p-1.5", i > 0 && "border-l", !inMonth && "bg-page/50", d === today && "bg-forest-50 ring-2 ring-inset ring-forest-600/40")}
                >
                  <span className={cx("px-1 text-sm", inMonth ? "font-medium text-ink" : "text-muted", d === today && "text-forest-700")}>
                    {Number(d.slice(8))}
                    {d === today && <span className="sr-only"> (today)</span>}
                  </span>
                  {list.slice(0, 3).map((e) => (
                    <Chip key={e.id} e={e} onOpen={onOpen} conflicted={conflictIds.has(e.id)} compact={list.length > 2} />
                  ))}
                  {list.length > 3 && <span className="px-1 text-xs text-muted">+{list.length - 3} more</span>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export function WeekView({ anchor, events, today, conflictIds, onOpen }) {
  const days = dateRange(startOfWeek(anchor), 7);
  return (
    <div className="scroll-x rounded-2xl border border-line bg-white">
      <div className="grid min-w-[900px] grid-cols-7">
        {days.map((d, i) => {
          const list = on(events, d);
          return (
            <section key={d} aria-label={formatFullDate(d)} className={cx("flex min-h-[360px] flex-col gap-2 p-2", i > 0 && "border-l border-line", d === today && "bg-forest-50")}>
              <header className="border-b border-line pb-2 text-center">
                <span className="block font-heading text-lg text-ink">{formatWeekday(d)}</span>
                <span className={cx("block text-xs", d === today ? "font-medium text-forest-700" : "text-muted")}>{formatDayMonth(d)}</span>
              </header>
              {list.length === 0 && <p className="pt-2 text-center text-xs text-muted">No events</p>}
              {list.map((e) => (
                <button key={e.id} type="button" onClick={() => onOpen(e.id)} className={cx("flex flex-col gap-1 rounded-xl border p-2 text-left text-xs hover:shadow-[0_4px_12px_-6px_rgba(7,29,20,0.45)]", chipClass(e))}>
                  <span className="flex items-start gap-1 font-medium">
                    {conflictIds.has(e.id) && <HiOutlineExclamationTriangle aria-label="Conflict" className="mt-0.5 shrink-0 text-st-occupied" />}
                    {e.status === "confirmed" && <HiCheck aria-hidden className="mt-0.5 shrink-0 text-st-checkedin" />}
                    {e.title}
                  </span>
                  <span className="flex items-center gap-1">
                    <HiOutlineMapPin aria-hidden /> {e.venue.name}
                  </span>
                  <span className="flex items-center gap-1">
                    <HiOutlineUserGroup aria-hidden /> {e.guests} guests
                  </span>
                  <span>{e.timeline?.event}</span>
                </button>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function AgendaView({ month, events, conflictIds, onOpen }) {
  const first = startOfMonth(month);
  const last = addDays(startOfMonth(addDays(first, 32)), -1);
  const list = events.filter((e) => e.endDate >= first && e.startDate <= last);
  if (!list.length)
    return (
      <div className="card">
        <EmptyState title="No events this month">Change the month or venue filter, or create an event.</EmptyState>
      </div>
    );
  return (
    <ul className="card divide-y divide-line">
      {list.map((e) => (
        <li key={e.id}>
          <button type="button" onClick={() => onOpen(e.id)} className="flex w-full flex-wrap items-center gap-4 px-5 py-3.5 text-left hover:bg-forest-50/60">
            <span className={cx("flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border", chipClass(e))}>
              <span className="text-[10px] font-semibold uppercase leading-none">{formatWeekday(e.startDate)}</span>
              <span className="font-heading text-xl leading-none">{Number(e.startDate.slice(8))}</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 font-medium text-ink">
                {e.title}
                {conflictIds.has(e.id) && <HiOutlineExclamationTriangle aria-label="Has a scheduling conflict" className="text-st-occupied" />}
              </span>
              <span className="block text-sm text-muted">
                {e.startDate === e.endDate ? formatFullDate(e.startDate) : formatRange(e.startDate, e.endDate)} · {e.venue.name} · {e.guests} guests · {e.client.name}
              </span>
            </span>
            <StatusChip kind="event" status={e.status} />
          </button>
        </li>
      ))}
    </ul>
  );
}
