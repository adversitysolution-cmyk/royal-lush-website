import { useEffect, useState } from "react";
import { HiOutlineArrowsRightLeft, HiOutlineCheckCircle, HiOutlineExclamationTriangle } from "react-icons/hi2";
import { updateBooking } from "../../api";
import { unitAvailability } from "../../api/bookings-extra";
import { useApi, useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { diffDays, formatFullDate } from "../../lib/dates";
import { cx, formatMoney, plural } from "../../lib/format";
import { roomName } from "./shared";
import { Drawer, Button, Field, inputClass, ErrorNote, StatusChip, Skeleton, useToast } from "../ui";

/**
 * Move / reassign / assign a room and change the stay dates (extend or shorten).
 * `booking` is an expanded booking (from getCalendar / listBookings / getBooking).
 * `initial` can pre-fill { unitId, checkIn, checkOut } — e.g. after a drag on the calendar.
 */
export default function MoveStayDrawer({ booking, initial, roomTypes = [], onClose }) {
  return (
    <Drawer open={Boolean(booking)} onClose={onClose} title={booking ? `Move or change stay ${booking.reference}` : ""} width="w-[480px]">
      {booking && <MoveForm key={booking.reference + JSON.stringify(initial ?? {})} b={booking} initial={initial} roomTypes={roomTypes} onDone={onClose} />}
    </Drawer>
  );
}

function MoveForm({ b, initial, roomTypes, onDone }) {
  const { user } = useRole();
  const toast = useToast();
  const upd = useMutation(updateBooking);
  const [unitId, setUnitId] = useState(initial?.unitId ?? b.unitId ?? "");
  const [checkIn, setCheckIn] = useState(initial?.checkIn ?? b.checkIn);
  const [checkOut, setCheckOut] = useState(initial?.checkOut ?? b.checkOut);
  const [otherTypes, setOtherTypes] = useState(false);
  const inHouse = b.status === "checked_in";
  const datesValid = checkIn && checkOut && checkOut > checkIn;
  const { data: units, loading } = useApi(
    () => (datesValid ? unitAvailability({ checkIn, checkOut, ignore: b.reference }) : Promise.resolve(null)),
    [checkIn, checkOut, b.reference]
  );

  useEffect(() => upd.reset(), [unitId, checkIn, checkOut]); // eslint-disable-line react-hooks/exhaustive-deps

  const typeName = (id) => roomTypes.find((t) => t.id === id)?.name ?? (id === b.typeId ? b.roomType?.name : id);
  const candidates = (units ?? [])
    .filter((u) => (otherTypes ? true : u.typeId === b.typeId))
    .sort((x, y) => Number(y.free) - Number(x.free) || Number(x.typeId !== b.typeId) - Number(y.typeId !== b.typeId) || x.code.localeCompare(y.code));
  const chosen = (units ?? []).find((u) => u.id === unitId);
  const typeChange = chosen && chosen.typeId !== b.typeId;
  const changed = unitId !== (b.unitId ?? "") || checkIn !== b.checkIn || checkOut !== b.checkOut;
  const nights = datesValid ? diffDays(checkIn, checkOut) : 0;

  const submit = async (e) => {
    e.preventDefault();
    const patch = {};
    if (unitId && unitId !== b.unitId) patch.unitId = unitId;
    if (checkIn !== b.checkIn) patch.checkIn = checkIn;
    if (checkOut !== b.checkOut) patch.checkOut = checkOut;
    if (typeChange) patch.allowTypeChange = true;
    try {
      const res = await upd.run(b.reference, patch, user.name);
      const bits = [];
      if (patch.unitId) bits.push(`${b.unitId ? "moved to" : "assigned"} room ${chosen?.code}`);
      if (patch.checkIn || patch.checkOut) bits.push(`stay now ${plural(res.nights, "night")}`);
      toast(`${b.reference} ${bits.join(", ")}`);
      onDone();
    } catch {
      /* shown in ErrorNote */
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">{b.unitId ? "Move / reassign · change dates" : "Assign a room"}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h2 className="text-[26px] leading-tight text-forest-900">{b.reference}</h2>
          <StatusChip status={b.status} />
        </div>
        <p className="mt-1 text-sm text-muted">
          {b.guest?.name} · {b.roomType?.name} · {b.unit ? `now in room ${b.unit.code}` : "no room assigned"} · {formatFullDate(b.checkIn)} → {formatFullDate(b.checkOut)}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Check-in" hint={inHouse ? "Guest is in house — arrival is fixed." : undefined}>
          {(p) => <input {...p} type="date" required disabled={inHouse} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className={inputClass} />}
        </Field>
        <Field label="Check-out" hint={datesValid ? plural(nights, "night") : undefined} error={!datesValid ? "Check-out must be after check-in." : undefined}>
          {(p) => <input {...p} type="date" required min={checkIn} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className={inputClass} />}
        </Field>
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-ink">Room</legend>
        <p className="text-xs text-muted">Checked live for the dates above. Rooms in use can still be picked — the system will refuse the move and say why.</p>
        <label className="mt-2 flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={otherTypes} onChange={(e) => setOtherTypes(e.target.checked)} className="h-4 w-4 accent-forest-700" />
          Show other room types (re-prices the stay)
        </label>
        {loading && !units ? (
          <div className="mt-3 flex flex-col gap-2">
            <Skeleton className="h-11" />
            <Skeleton className="h-11" />
            <Skeleton className="h-11" />
          </div>
        ) : (
          <ul className="mt-3 flex max-h-[320px] flex-col gap-1.5 overflow-y-auto pr-1">
            {candidates.map((u) => (
              <li key={u.id}>
                <label
                  className={cx(
                    "flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors",
                    unitId === u.id ? "border-forest-700 bg-forest-50" : "border-line bg-white hover:border-forest-700/40"
                  )}
                >
                  <input type="radio" name="unit" value={u.id} checked={unitId === u.id} onChange={() => setUnitId(u.id)} className="h-4 w-4 accent-forest-700" />
                  <span className="min-w-0 flex-1">
                    <span className="whitespace-nowrap font-medium text-ink">{roomName(typeName(u.typeId), u.code)}</span>
                    <span className="text-muted"> · Floor {u.floor}</span>
                    {u.id === b.unitId && <span className="text-muted"> · current</span>}
                  </span>
                  {u.free ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-st-available">
                      <HiOutlineCheckCircle aria-hidden /> Free
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-right text-xs font-medium text-st-occupied">
                      <HiOutlineExclamationTriangle aria-hidden /> {u.reason}
                    </span>
                  )}
                </label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>

      {chosen && !chosen.free && (
        <p className="flex items-start gap-2 rounded-xl bg-st-hold-bg px-3 py-2 text-sm text-st-hold">
          <HiOutlineExclamationTriangle aria-hidden className="mt-0.5 shrink-0" /> Room {chosen.code} is not free for these dates ({chosen.reason}). Saving will be refused.
        </p>
      )}
      {typeChange && (
        <p className="rounded-xl bg-st-enquiry-bg px-3 py-2 text-sm text-st-enquiry">
          Changing from {b.roomType?.name} to {typeName(chosen.typeId)} re-prices the stay at {typeName(chosen.typeId)} rates. Current total {formatMoney(b.total)}.
        </p>
      )}

      <ErrorNote error={upd.error && { ...upd.error, title: upd.error.status === 409 ? "Conflict — not saved" : upd.error.title }} />

      <div className="flex gap-2">
        <Button type="submit" variant="primary" icon={HiOutlineArrowsRightLeft} disabled={!changed || !datesValid || !unitId || upd.pending}>
          {upd.pending ? "Saving…" : b.unitId ? "Save changes" : "Assign room"}
        </Button>
        <Button onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}
