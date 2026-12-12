import { LuBed, LuBrush, LuWrench } from "react-icons/lu";
import { HiOutlineUser, HiOutlineCalendarDays, HiOutlineCheck, HiOutlineCheckBadge } from "react-icons/hi2";
import { StatusChip } from "../ui";
import { formatDayMonth } from "../../lib/dates";
import { cx, plural } from "../../lib/format";
import { HOUSEKEEPING, ROOM_STATUS } from "../../lib/status";
import { formatEta } from "./roomUtils";

export function HousekeepingLabel({ hk, className }) {
  const h = HOUSEKEEPING[hk];
  const Icon = hk === "inspected" ? HiOutlineCheckBadge : hk === "clean" ? HiOutlineCheck : LuBrush;
  return (
    <span className={cx("inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium", h.tone, className)}>
      <Icon aria-hidden className="shrink-0" />
      {h.label}
    </span>
  );
}

export function MaintenanceLabel({ room, className }) {
  if (room.maintenance)
    return (
      <span className={cx("inline-flex min-w-0 items-center gap-1 text-xs font-medium text-st-cleaning", className)} title={room.maintenance.issue}>
        <LuWrench aria-hidden className="shrink-0" />
        <span className="truncate">Issue</span>
      </span>
    );
  if (room.block)
    return (
      <span className={cx("inline-flex items-center gap-1 text-xs font-medium text-st-blocked", className)}>
        <LuWrench aria-hidden className="shrink-0" /> Blocked
      </span>
    );
  return (
    <span className={cx("inline-flex items-center gap-1 text-xs text-muted", className)}>
      <LuWrench aria-hidden className="shrink-0" />
      <span aria-hidden>—</span>
      <span className="sr-only">No maintenance issues</span>
    </span>
  );
}

function Middle({ room }) {
  const b = room.currentBooking;
  if (room.status === "maintenance")
    return (
      <div className="flex flex-col items-center justify-center gap-1 text-center text-xs text-muted">
        <LuWrench aria-hidden className="text-2xl text-st-blocked" />
        <span className="font-medium text-ink">{room.maintenance?.issue ?? room.block?.reason ?? "Out of service"}</span>
        {room.maintenance && <span>Est. by {formatEta(room.maintenance.eta)}</span>}
      </div>
    );
  if (b && (room.status === "occupied" || room.status === "reserved"))
    return (
      <div className="flex flex-col gap-1 text-xs text-ink">
        <span className="flex items-center gap-1.5 font-medium">
          <HiOutlineUser aria-hidden className="shrink-0 text-muted" />
          <span className="truncate">{b.guest.name}</span>
        </span>
        <span className="flex items-start gap-1.5 text-muted">
          <HiOutlineCalendarDays aria-hidden className="mt-0.5 shrink-0" />
          <span>
            In: {formatDayMonth(b.checkIn)}
            <br />
            Out: {formatDayMonth(b.checkOut)} ({plural(b.nights, "night")})
          </span>
        </span>
      </div>
    );
  if (room.status === "cleaning")
    return (
      <div className="flex flex-col items-center justify-center gap-1 text-center text-xs text-muted">
        <LuBrush aria-hidden className="text-2xl text-st-cleaning" />
        {room.housekeeping === "in_progress" ? "Housekeeping in progress" : "Waiting for housekeeping"}
      </div>
    );
  return <img src={room.roomType.image} alt="" loading="lazy" className="h-full w-full rounded-lg object-cover" />;
}

/** Grid card from mockup 2. The whole card is a button that opens the room drawer. */
export function RoomCard({ room, selected, onOpen }) {
  const b = room.currentBooking;
  const label = [
    `Room ${room.code}`,
    room.roomType.name,
    ROOM_STATUS[room.status].label,
    b && (room.status === "occupied" || room.status === "reserved") ? `guest ${b.guest.name}` : null,
    `housekeeping ${HOUSEKEEPING[room.housekeeping].label}`,
    room.maintenance ? `maintenance: ${room.maintenance.issue}` : null,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <button
      type="button"
      onClick={() => onOpen(room.id)}
      aria-label={label}
      aria-pressed={selected}
      className={cx(
        "flex min-w-0 flex-col rounded-2xl border bg-white text-left transition-shadow hover:shadow-[0_8px_24px_-16px_rgba(7,29,20,0.45)]",
        selected ? "border-forest-700 ring-2 ring-forest-700" : "border-line"
      )}
    >
      <div className="flex items-start gap-2 px-3 pt-3">
        <LuBed aria-hidden className="mt-1 shrink-0 text-lg text-forest-800" />
        <span className="min-w-0">
          <span className="block font-heading text-lg leading-tight text-ink">{room.code}</span>
          <span className="block truncate text-xs text-muted">{room.roomType.name}</span>
        </span>
      </div>
      <div className="mt-2 flex justify-center px-3">
        <StatusChip kind="room" status={room.status} />
      </div>
      <div className="mx-3 my-2.5 h-[78px]">
        <Middle room={room} />
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-line px-3 py-2">
        <HousekeepingLabel hk={room.housekeeping} />
        <MaintenanceLabel room={room} />
      </div>
    </button>
  );
}

/** List-view row. */
export function RoomRow({ room, selected, onOpen }) {
  const b = room.currentBooking;
  const showGuest = b && (room.status === "occupied" || room.status === "reserved");
  return (
    <tr className={cx("border-t border-line", selected && "bg-forest-50")}>
      <th scope="row" className="py-2 pl-4 pr-2 text-left font-normal">
        <button type="button" onClick={() => onOpen(room.id)} className="flex items-center gap-2 rounded-lg font-heading text-lg text-forest-900 hover:underline" aria-label={`Open room ${room.code}`}>
          <LuBed aria-hidden className="text-base text-forest-800" /> {room.code}
        </button>
      </th>
      <td className="px-2 py-2 text-sm">{room.roomType.name}</td>
      <td className="px-2 py-2 text-sm text-muted">Floor {room.floor}</td>
      <td className="px-2 py-2">
        <StatusChip kind="room" status={room.status} />
      </td>
      <td className="px-2 py-2 text-sm">{showGuest ? b.guest.name : <span className="text-muted">—</span>}</td>
      <td className="px-2 py-2 text-sm text-muted">{showGuest ? `${formatDayMonth(b.checkIn)} – ${formatDayMonth(b.checkOut)}` : room.nextBooking ? `Next: ${formatDayMonth(room.nextBooking.checkIn)}` : "—"}</td>
      <td className="px-2 py-2">
        <HousekeepingLabel hk={room.housekeeping} />
      </td>
      <td className="py-2 pl-2 pr-4 text-sm">{room.maintenance ? <span className="text-st-cleaning">{room.maintenance.issue}</span> : room.block ? <span className="text-st-blocked">{room.block.reason}</span> : <span className="text-muted">—</span>}</td>
    </tr>
  );
}
