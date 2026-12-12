import { useState } from "react";
import { LuBrush, LuWrench } from "react-icons/lu";
import { HiOutlineCheckCircle, HiOutlineArrowRightEndOnRectangle, HiOutlineArrowLeftStartOnRectangle, HiOutlineClock } from "react-icons/hi2";
import { updateRoom, listBookings, listAudit } from "../../api";
import { useApi, useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { formatDayMonth } from "../../lib/dates";
import { cx } from "../../lib/format";
import { HOUSEKEEPING } from "../../lib/status";
import { Card, StatusChip, Button, EmptyState, Skeleton, ErrorNote, Field, Select, inputClass, useToast } from "../ui";
import { HousekeepingLabel } from "./RoomCard";
import { HK_FLOW, describeAudit, formatEta, formatStamp, localDateTime, nextHousekeeping } from "./roomUtils";

function useQuickUpdate() {
  const { user } = useRole();
  const toast = useToast();
  const save = useMutation(updateRoom);
  const [busy, setBusy] = useState(null);
  const run = async (room, patch, message) => {
    setBusy(room.id);
    try {
      await save.run(room.id, patch, user.name);
      toast(message);
    } catch (e) {
      toast(e.message || "Couldn't update room", "error");
    } finally {
      setBusy(null);
    }
  };
  return { run, busy };
}

const RoomLink = ({ room, onOpen }) => (
  <button type="button" onClick={() => onOpen(room.id)} className="rounded-lg text-left font-heading text-lg text-forest-900 hover:underline" aria-label={`Open room ${room.code}`}>
    {room.code}
  </button>
);

/** Housekeeping task list: every room that is not yet inspected, arrivals first. */
export function HousekeepingPanel({ rooms, onOpen, today }) {
  const { can } = useRole();
  const canManage = can("rooms.manage");
  const q = useQuickUpdate();
  const tasks = rooms
    .filter((r) => r.housekeeping !== "inspected" && r.status !== "maintenance")
    .map((r) => ({ r, arriving: r.status === "reserved" || r.nextBooking?.checkIn === today }))
    .sort((a, b) => Number(b.arriving) - Number(a.arriving) || HK_FLOW.indexOf(a.r.housekeeping) - HK_FLOW.indexOf(b.r.housekeeping) || a.r.code.localeCompare(b.r.code));
  const counts = HK_FLOW.map((s) => ({ s, n: rooms.filter((r) => r.housekeeping === s).length }));

  return (
    <div className="flex flex-col gap-4">
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Housekeeping summary">
        {counts.map(({ s, n }) => (
          <li key={s} className="rounded-2xl border border-line bg-white px-4 py-3">
            <span className="block font-heading text-2xl text-ink">{n}</span>
            <span className={cx("text-sm", HOUSEKEEPING[s].tone)}>{HOUSEKEEPING[s].label}</span>
          </li>
        ))}
      </ul>
      <Card title="Housekeeping tasks" subtitle="Rooms that still need cleaning or inspection. Guests arriving today are listed first." icon={LuBrush} bodyClassName="p-0 pt-3">
        {tasks.length === 0 ? (
          <EmptyState icon={HiOutlineCheckCircle} title="All rooms are ready">
            Every room has been cleaned and inspected.
          </EmptyState>
        ) : (
          <div className="scroll-x">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pl-5 pr-2 font-medium">Room</th>
                  <th scope="col" className="px-2 py-2 font-medium">Type · floor</th>
                  <th scope="col" className="px-2 py-2 font-medium">Room status</th>
                  <th scope="col" className="px-2 py-2 font-medium">Housekeeping</th>
                  <th scope="col" className="px-2 py-2 font-medium">Priority</th>
                  <th scope="col" className="py-2 pl-2 pr-5 text-right font-medium">Next step</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map(({ r, arriving }) => {
                  const next = nextHousekeeping(r.housekeeping);
                  return (
                    <tr key={r.id} className="border-t border-line">
                      <th scope="row" className="py-2.5 pl-5 pr-2 text-left font-normal">
                        <RoomLink room={r} onOpen={onOpen} />
                      </th>
                      <td className="px-2 py-2.5">
                        {r.roomType.name} · Floor {r.floor}
                      </td>
                      <td className="px-2 py-2.5">
                        <StatusChip kind="room" status={r.status} />
                      </td>
                      <td className="px-2 py-2.5">
                        <HousekeepingLabel hk={r.housekeeping} />
                      </td>
                      <td className="px-2 py-2.5">
                        {arriving ? (
                          <span className="rounded-full bg-st-hold-bg px-2 py-0.5 text-xs font-medium text-st-hold">Arrival today</span>
                        ) : r.status === "occupied" ? (
                          <span className="text-muted">Stay-over</span>
                        ) : (
                          <span className="text-muted">Normal</span>
                        )}
                      </td>
                      <td className="py-2.5 pl-2 pr-5 text-right">
                        {canManage && next ? (
                          <Button size="sm" variant={next.to === "inspected" ? "primary" : "secondary"} disabled={q.busy === r.id} onClick={() => q.run(r, { housekeeping: next.to }, `Room ${r.code}: ${next.label.toLowerCase()}`)} aria-label={`${next.label} — room ${r.code}`}>
                            {next.label}
                          </Button>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function FlagForm({ rooms, onDone }) {
  const q = useQuickUpdate();
  const candidates = rooms.filter((r) => !r.maintenance);
  const [unitId, setUnitId] = useState(candidates[0]?.id ?? "");
  const [issue, setIssue] = useState("");
  const [eta, setEta] = useState(localDateTime(4));
  const submit = async (e) => {
    e.preventDefault();
    const room = rooms.find((r) => r.id === unitId);
    if (!room || !issue.trim()) return;
    await q.run(room, { maintenance: { issue: issue.trim(), eta: eta ? new Date(eta).toISOString() : null, reportedAt: new Date().toISOString() } }, `Room ${room.code} flagged for maintenance`);
    onDone();
  };
  return (
    <form onSubmit={submit} className="grid gap-3 border-b border-line px-5 pb-5 md:grid-cols-[160px_1fr_220px_auto] md:items-end">
      <Field label="Room">{(p) => <Select {...p} value={unitId} onChange={(e) => setUnitId(e.target.value)} options={candidates.map((r) => ({ value: r.id, label: `${r.code} · ${r.roomType.name}` }))} />}</Field>
      <Field label="Issue">{(p) => <input {...p} required value={issue} onChange={(e) => setIssue(e.target.value)} placeholder="e.g. Leaking tap" className={inputClass} />}</Field>
      <Field label="Estimated fix by">{(p) => <input {...p} type="datetime-local" value={eta} onChange={(e) => setEta(e.target.value)} className={inputClass} />}</Field>
      <div className="flex gap-2">
        <Button type="submit" variant="primary" disabled={!issue.trim() || q.busy}>
          Flag
        </Button>
        <Button onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}

/** Open maintenance issues and blocked rooms. */
export function MaintenancePanel({ rooms, onOpen }) {
  const { can } = useRole();
  const canManage = can("rooms.manage");
  const q = useQuickUpdate();
  const [adding, setAdding] = useState(false);
  const open = rooms.filter((r) => r.maintenance);
  const blocked = rooms.filter((r) => r.block && !r.maintenance);
  return (
    <Card
      title="Maintenance"
      subtitle="Open issues take the room out of service until resolved."
      icon={LuWrench}
      bodyClassName="p-0 pt-4"
      actions={
        canManage &&
        !adding && (
          <Button size="sm" icon={LuWrench} onClick={() => setAdding(true)}>
            Flag maintenance
          </Button>
        )
      }
    >
      {adding && <FlagForm rooms={rooms} onDone={() => setAdding(false)} />}
      {open.length === 0 && blocked.length === 0 ? (
        <EmptyState icon={HiOutlineCheckCircle} title="No open issues">
          All rooms are in service.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-line">
          {open.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
              <RoomLink room={r} onOpen={onOpen} />
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-ink">{r.maintenance.issue}</span>
                <span className="text-sm text-muted">
                  {r.roomType.name} · Floor {r.floor} · Est. by {formatEta(r.maintenance.eta)}
                </span>
              </span>
              <StatusChip kind="room" status="maintenance">
                Out of service
              </StatusChip>
              {canManage && (
                <Button size="sm" icon={HiOutlineCheckCircle} disabled={q.busy === r.id} onClick={() => q.run(r, { maintenance: null }, `Room ${r.code}: maintenance resolved`)} aria-label={`Resolve issue in room ${r.code}`}>
                  Resolve
                </Button>
              )}
            </li>
          ))}
          {blocked.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
              <RoomLink room={r} onOpen={onOpen} />
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-ink">Blocked: {r.block.reason}</span>
                <span className="text-sm text-muted">
                  {formatDayMonth(r.block.start)} – {formatDayMonth(r.block.end)}
                </span>
              </span>
              <StatusChip kind="room" status="maintenance">
                Blocked
              </StatusChip>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function BookingList({ list, empty, roomByCode, onViewBooking }) {
  return (
    list.length === 0 ? (
      <p className="px-5 pb-5 text-sm text-muted">{empty}</p>
    ) : (
      <ul className="divide-y divide-line">
        {list.map((b) => {
          const r = b.unit && roomByCode[b.unit.code];
          return (
            <li key={b.reference} className="flex items-center gap-3 px-5 py-2.5">
              <span className="min-w-0 flex-1">
                <button type="button" onClick={() => onViewBooking(b.reference)} className="block truncate text-left text-sm font-medium text-ink hover:underline">
                  {b.guest.name}
                </button>
                <span className="text-xs text-muted">
                  {b.unit ? `Room ${b.unit.code}` : "Unassigned"} · {b.roomType.name}
                </span>
              </span>
              {r ? <HousekeepingLabel hk={r.housekeeping} /> : null}
              <StatusChip status={b.status} />
            </li>
          );
        })}
      </ul>
    )
  );
}

/** Today's arrivals, departures and room changes. */
export function ActivityPanel({ rooms, today, onOpen, onViewBooking }) {
  const { data, loading, error } = useApi(() => Promise.all([listBookings(), listAudit(100)]), []);
  if (loading && !data)
    return (
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    );
  if (error) return <ErrorNote error={error} />;
  const [bookings, audit] = data;
  const arrivals = bookings.filter((b) => b.checkIn === today && ["confirmed", "checked_in", "hold", "pending_approval"].includes(b.status));
  const departures = bookings.filter((b) => b.checkOut === today && ["checked_in", "checked_out"].includes(b.status));
  const changes = audit.filter((a) => a.action.startsWith("room."));
  const roomByCode = Object.fromEntries(rooms.map((r) => [r.code, r]));

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card title="Arrivals today" subtitle={`${arrivals.length} expected`} icon={HiOutlineArrowRightEndOnRectangle} bodyClassName="p-0 pt-3">
        <BookingList list={arrivals} empty="No arrivals today." roomByCode={roomByCode} onViewBooking={onViewBooking} />
      </Card>
      <Card title="Departures today" subtitle={`${departures.length} due out`} icon={HiOutlineArrowLeftStartOnRectangle} bodyClassName="p-0 pt-3">
        <BookingList list={departures} empty="No departures today." roomByCode={roomByCode} onViewBooking={onViewBooking} />
      </Card>
      <Card title="Room changes" subtitle="Housekeeping & maintenance updates" icon={HiOutlineClock} bodyClassName="p-0 pt-3">
        {changes.length === 0 ? (
          <p className="px-5 pb-5 text-sm text-muted">No room updates yet in this session.</p>
        ) : (
          <ul className="divide-y divide-line">
            {changes.slice(0, 15).map((a, i) => {
              const r = roomByCode[a.entity];
              return (
                <li key={i} className="px-5 py-2.5 text-sm">
                  {r ? (
                    <button type="button" onClick={() => onOpen(r.id)} className="font-medium text-forest-800 hover:underline">
                      Room {a.entity}
                    </button>
                  ) : (
                    <span className="font-medium">Room {a.entity}</span>
                  )}{" "}
                  — {describeAudit(a)}
                  <span className="block text-xs text-muted">
                    {a.actor} · {formatStamp(a.at)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
