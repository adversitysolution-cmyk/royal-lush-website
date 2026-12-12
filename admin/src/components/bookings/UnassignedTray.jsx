import { HiOutlineInboxStack, HiOutlineClock } from "react-icons/hi2";
import { LuBedDouble } from "react-icons/lu";
import { formatDayMonth } from "../../lib/dates";
import { plural } from "../../lib/format";
import { Button, StatusChip } from "../ui";

/** "Unassigned reservations" tray under the calendar. */
export default function UnassignedTray({ items, canManage, onOpen, onAssign }) {
  return (
    <section aria-labelledby="unassigned-h" className="rounded-2xl border border-[#f1dcc0] bg-[#fdf6ec] px-5 py-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <h2 id="unassigned-h" className="flex items-center gap-2.5 font-body text-[15px] font-semibold text-ink">
          <HiOutlineInboxStack aria-hidden className="text-xl text-copper" />
          Unassigned reservations ({items.length})
        </h2>
        {items.length === 0 && <p className="text-sm text-muted">Every reservation has a room.</p>}
        <ul className="flex flex-1 flex-col gap-2">
          {items.map((b) => {
            const Icon = b.status === "hold" || b.status === "pending_approval" ? HiOutlineClock : LuBedDouble;
            return (
              <li key={b.reference} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line bg-white px-3 py-2 text-sm">
                <Icon aria-hidden className="text-base text-muted" />
                <button type="button" onClick={() => onOpen(b.reference)} className="font-semibold text-forest-800 underline-offset-2 hover:underline">
                  {b.reference}
                </button>
                <span className="text-ink">{b.guest.name}</span>
                <span className="text-muted">·</span>
                <span className="text-ink">{b.roomType.name}</span>
                <span className="text-muted">·</span>
                <span className="text-ink">
                  {formatDayMonth(b.checkIn)} – {formatDayMonth(b.checkOut)} ({plural(b.nights, "night")})
                </span>
                <StatusChip status={b.status} />
                <span className="ml-auto">
                  {canManage && (
                    <Button size="sm" variant="primary" onClick={() => onAssign(b)} aria-label={`Assign room to ${b.reference} (${b.guest.name})`}>
                      Assign room
                    </Button>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
