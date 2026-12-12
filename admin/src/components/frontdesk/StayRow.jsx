import { useId, useState } from "react";
import {
  HiOutlineArrowRightOnRectangle,
  HiOutlineArrowLeftOnRectangle,
  HiOutlineBanknotes,
  HiOutlineHomeModern,
  HiOutlineArrowsRightLeft,
  HiOutlineEllipsisHorizontalCircle,
} from "react-icons/hi2";
import { updateBooking } from "../../api";
import { useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { cx, formatMoney, plural } from "../../lib/format";
import { HOUSEKEEPING } from "../../lib/status";
import { Avatar, Button, StatusChip, useToast } from "../ui";
import { AssignPanel, CollectPanel } from "./Panels";
import { checkInBlocker, roomReadiness } from "./readiness";

function Balance({ booking }) {
  if (booking.balance <= 0) return <span className="whitespace-nowrap rounded-full bg-st-available-bg px-2.5 py-0.5 text-xs font-medium text-st-available">Paid in full</span>;
  return <span className="whitespace-nowrap rounded-full bg-st-hold-bg px-2.5 py-0.5 text-xs font-medium text-st-hold">{formatMoney(booking.balance)} due</span>;
}

/**
 * One arrival or departure on the front desk board.
 * kind: "arrival" | "departure"
 */
export default function StayRow({ kind, booking: b, room, rooms, today, onOpen }) {
  const { can, user } = useRole();
  const toast = useToast();
  const upd = useMutation(updateBooking);
  const [panel, setPanel] = useState(null); // assign | collect
  const reasonId = useId();
  const manage = can("bookings.manage");
  const collect = can("payments.collect");

  const isArrival = kind === "arrival";
  const ready = roomReadiness(b, room);
  const arrived = b.status === "checked_in";
  const left = b.status === "checked_out";

  const inBlocker = isArrival && !arrived ? checkInBlocker(b, room, today) : null;
  const outBlocker = !isArrival && !left ? (b.balance > 0 ? `Collect the ${formatMoney(b.balance)} balance before check-out.` : b.checkOut > today ? "Departure is on a later date." : null) : null;
  const reason = isArrival ? inBlocker : outBlocker;

  const setStatus = async (status) => {
    try {
      await upd.run(b.reference, { status }, user.label);
      if (status === "checked_in") toast(`${b.guest.name} checked in to room ${b.unit.code}`);
      else toast(`${b.guest.name} checked out — room ${b.unit?.code ?? ""} sent to housekeeping`);
    } catch (e) {
      toast(e.detail || e.message, "error");
    }
  };

  const toggle = (p) => setPanel((x) => (x === p ? null : p));
  const hk = room ? HOUSEKEEPING[room.housekeeping] : null;

  return (
    <li className="px-4 py-4 sm:px-5">
      <div className="flex items-start gap-3">
        <Avatar name={b.guest.name} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="font-medium text-ink">{b.guest.name}</p>
            <Balance booking={b} />
          </div>
          <p className="mt-0.5 text-sm text-muted">
            <button type="button" onClick={() => onOpen(b.reference)} className="font-medium text-forest-700 underline-offset-2 hover:underline">
              {b.reference}
            </button>{" "}
            · {b.roomType.name} · {plural(b.nights, "night")} · {plural(b.adults + b.children, "guest")}
          </p>

          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <HiOutlineHomeModern aria-hidden className="text-base text-muted" />
            {b.unit ? <span className="text-ink">Room {b.unit.code}</span> : <span className="font-medium text-st-hold">No room assigned</span>}
            {isArrival && !arrived && b.unit && (
              <span className={cx("font-medium", ready.tone)}>
                <span aria-hidden>· </span>
                {ready.label}
              </span>
            )}
            {b.status !== "confirmed" && <StatusChip status={b.status} />}
            {!isArrival && left && hk && <span className={cx("font-medium", hk.tone)}>· Housekeeping: {hk.label.toLowerCase()}</span>}
          </p>

          {(manage || collect) && !left && (!(isArrival && arrived) || (collect && b.balance > 0)) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {isArrival && manage && b.status === "confirmed" && (!b.unit || !ready.ok) && (
                <Button size="sm" icon={HiOutlineArrowsRightLeft} aria-expanded={panel === "assign"} onClick={() => toggle("assign")}>
                  {b.unit ? "Assign another room" : "Assign ready room"}
                </Button>
              )}
              {collect && b.balance > 0 && (
                <Button size="sm" icon={HiOutlineBanknotes} aria-expanded={panel === "collect"} onClick={() => toggle("collect")}>
                  Collect {formatMoney(b.balance)}
                </Button>
              )}
              {manage && isArrival && !arrived && (
                <Button size="sm" variant="primary" icon={HiOutlineArrowRightOnRectangle} disabled={Boolean(inBlocker) || upd.pending} aria-describedby={inBlocker ? reasonId : undefined} onClick={() => setStatus("checked_in")}>
                  Check in
                </Button>
              )}
              {manage && !isArrival && (
                <Button size="sm" variant="primary" icon={HiOutlineArrowLeftOnRectangle} disabled={Boolean(outBlocker) || upd.pending} aria-describedby={outBlocker ? reasonId : undefined} onClick={() => setStatus("checked_out")}>
                  Check out
                </Button>
              )}
              <Button size="sm" variant="ghost" icon={HiOutlineEllipsisHorizontalCircle} onClick={() => onOpen(b.reference)}>
                Details
              </Button>
            </div>
          )}
          {reason && (manage || collect) && (
            <p id={reasonId} className="mt-2 text-xs text-muted">
              {reason}
              {!collect && b.balance > 0 && " Payments are collected by Reception or Accounts."}
            </p>
          )}
          {isArrival && arrived && <p className="mt-2 text-xs text-muted">In house{b.unit ? ` in room ${b.unit.code}` : ""}{b.balance > 0 ? " — balance can be settled any time before check-out." : " — no front-desk action needed."}</p>}
          {left && <p className="mt-2 text-xs text-muted">Checked out. Housekeeping decides when the room is ready for the next guest.</p>}

          {panel === "assign" && <AssignPanel booking={b} rooms={rooms} close={() => setPanel(null)} />}
          {panel === "collect" && <CollectPanel booking={b} close={() => setPanel(null)} />}
        </div>
      </div>
    </li>
  );
}
