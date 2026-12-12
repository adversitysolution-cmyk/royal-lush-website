import { HiOutlineCalendarDays, HiOutlineClock, HiOutlineHomeModern, HiOutlineUserGroup, HiOutlineUser } from "react-icons/hi2";
import { diffDays, formatDayMonth, formatFullDate, formatWeekday, isWeekend } from "../../lib/dates";
import { cx, formatMoney, plural } from "../../lib/format";
import { SOURCE } from "../../lib/status";
import { BREAKFAST_PER_NIGHT, payNowAmount } from "./pricing";

function Line({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <Icon aria-hidden className="mt-0.5 shrink-0 text-lg text-forest-700" />
      <div className="min-w-0 flex-1">
        <p className="text-xs uppercase tracking-[0.08em] text-muted">{label}</p>
        <div className="text-[15px] text-ink">{children}</div>
      </div>
    </div>
  );
}

/** Persistent booking summary shown beside every wizard step. */
export default function Summary({ stay, quote, sel, guest, pay, hold, done }) {
  const validDates = stay.checkIn && stay.checkOut && stay.checkOut > stay.checkIn;
  const nights = validDates ? diffDays(stay.checkIn, stay.checkOut) : 0;
  const breakfast = sel.ratePlan === "Breakfast included" && quote ? BREAKFAST_PER_NIGHT * quote.nightly.length : 0;
  const total = quote?.total ?? 0;
  const now = payNowAmount(total, pay);

  return (
    <aside aria-labelledby="summary-title" className="card overflow-hidden">
      {quote?.roomType?.image && <img src={quote.roomType.image} alt="" className="h-32 w-full object-cover" />}
      <div className="p-5">
        <h2 id="summary-title" className="text-xl text-forest-900">
          Booking summary
        </h2>
        <div className="mt-2 divide-y divide-line">
          <Line icon={HiOutlineCalendarDays} label="Stay">
            {validDates ? (
              <>
                {formatFullDate(stay.checkIn)} → {formatFullDate(stay.checkOut)}
                <span className="block text-sm text-muted">{plural(nights, "night")}</span>
              </>
            ) : (
              <span className="text-muted">Choose dates</span>
            )}
          </Line>
          <Line icon={HiOutlineUserGroup} label="Guests">
            {plural(stay.adults, "adult")}
            {stay.children > 0 && ` · ${plural(stay.children, "child", "children")}`}
            <span className="block text-sm text-muted">{SOURCE[stay.source]} booking</span>
          </Line>
          <Line icon={HiOutlineHomeModern} label="Room">
            {quote ? (
              <>
                {quote.roomType.name}
                <span className="block text-sm text-muted">
                  {sel.unitId ? `Room ${quote.unitCode}` : "Room assigned at check-in"} · {sel.ratePlan}
                </span>
              </>
            ) : (
              <span className="text-muted">Not chosen yet</span>
            )}
          </Line>
          {guest.name && (
            <Line icon={HiOutlineUser} label="Guest">
              {guest.name}
              <span className="block [overflow-wrap:anywhere] text-sm text-muted">{guest.email}</span>
            </Line>
          )}
        </div>

        {quote && (
          <div className="mt-3 rounded-2xl bg-page p-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Nightly breakdown</h3>
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {quote.nightly.map((n) => (
                <li key={n.date} className="flex justify-between gap-2">
                  <span>
                    {formatWeekday(n.date)} {formatDayMonth(n.date)}
                    {isWeekend(n.date) && <span className="ml-1.5 text-xs text-copper">weekend</span>}
                  </span>
                  <span className="tabular-nums">{formatMoney(n.rate)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex justify-between border-t border-line pt-3 font-medium">
              <span>Room total</span>
              <span className="tabular-nums">{formatMoney(total)}</span>
            </div>
            {breakfast > 0 && (
              <div className="mt-2 text-sm">
                <div className="flex justify-between gap-2">
                  <span>Breakfast · ₹500 × {quote.nightly.length}</span>
                  <span className="tabular-nums">+{formatMoney(breakfast)}</span>
                </div>
                <p className="mt-0.5 text-xs text-muted">Display only in this sample build — not added to the charged total; settle at the desk.</p>
              </div>
            )}
            <dl className="mt-3 flex flex-col gap-1 border-t border-line pt-3 text-sm">
              <div className="flex justify-between">
                <dt className={cx(pay.mode === "now" ? "font-medium text-forest-900" : "text-muted")}>{pay.mode === "now" ? "Due now" : "Due now (pay at check-in)"}</dt>
                <dd className="tabular-nums font-medium">{formatMoney(now)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Balance at check-in</dt>
                <dd className="tabular-nums">{formatMoney(total - now)}</dd>
              </div>
            </dl>
          </div>
        )}

        {hold && !done && (
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-st-hold-bg px-3 py-2 text-sm text-st-hold">
            <HiOutlineClock aria-hidden className="mt-0.5 shrink-0" />
            <span>
              {sel.unitId ? `Room ${hold.unitCode}` : `One ${quote?.roomType.name ?? "room"}`} is held for this booking until {new Date(hold.expiresAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}. Confirm before then or it's released.
            </span>
          </p>
        )}
      </div>
    </aside>
  );
}
