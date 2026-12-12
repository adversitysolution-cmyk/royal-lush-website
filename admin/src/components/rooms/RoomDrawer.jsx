import { useState } from "react";
import { LuBed, LuBrush, LuWrench } from "react-icons/lu";
import {
  HiOutlineUser,
  HiOutlinePhone,
  HiOutlineEnvelope,
  HiOutlineCalendarDays,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineChatBubbleLeftEllipsis,
  HiOutlineSparkles,
  HiOutlineCheckCircle,
  HiChevronDown,
  HiOutlineClock,
} from "react-icons/hi2";
import { updateRoom, listBookings, listAudit } from "../../api";
import { useApi, useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { formatDayMonth, formatFullDate } from "../../lib/dates";
import { cx, plural } from "../../lib/format";
import { HOUSEKEEPING } from "../../lib/status";
import { Drawer, StatusChip, Button, Tabs, Field, inputClass, ErrorNote, Skeleton, useToast } from "../ui";
import { HousekeepingLabel } from "./RoomCard";
import { AMENITIES, HK_ACTIONS, HK_FLOW, describeAudit, formatEta, formatStamp, localDateTime, nextHousekeeping } from "./roomUtils";

function Box({ title, icon: Icon, action, children }) {
  return (
    <section className="mt-3 rounded-2xl bg-white p-4 ring-1 ring-line">
      <header className="mb-2 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-lg text-forest-900">
          {Icon && <Icon aria-hidden className="text-muted" />}
          {title}
        </h3>
        {action}
      </header>
      {children}
    </section>
  );
}

function OpsRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line py-2.5 first:border-t-0">
      <span className="flex items-center gap-2 text-sm text-ink">
        <Icon aria-hidden className="text-muted" /> {label}
      </span>
      <span className="text-right text-sm">{children}</span>
    </div>
  );
}

function Pill({ tone, children }) {
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", tone)}>{children}</span>;
}

function GuestBox({ room, onViewBooking }) {
  const b = room.currentBooking;
  if (!b)
    return (
      <Box title="Guest details" icon={HiOutlineUser}>
        <p className="text-sm text-muted">No guest in the room today.</p>
        {room.nextBooking ? (
          <p className="mt-2 text-sm">
            Next arrival: <span className="font-medium">{room.nextBooking.guest.name}</span> on {formatFullDate(room.nextBooking.checkIn)}{" "}
            <button type="button" onClick={() => onViewBooking(room.nextBooking.reference)} className="font-medium text-forest-700 underline-offset-2 hover:underline">
              View booking
            </button>
          </p>
        ) : (
          <p className="mt-2 text-sm text-muted">No upcoming bookings assigned to this room.</p>
        )}
      </Box>
    );
  return (
    <Box
      title={room.status === "reserved" ? "Arriving guest" : "Guest details"}
      icon={HiOutlineUser}
      action={
        <button type="button" onClick={() => onViewBooking(b.reference)} className="inline-flex items-center gap-1 rounded-lg text-sm font-medium text-forest-700 hover:underline">
          View booking <HiOutlineArrowTopRightOnSquare aria-hidden />
        </button>
      }
    >
      <p className="font-medium text-ink">{b.guest.name}</p>
      <p className="text-sm text-muted">
        {plural(b.adults, "adult")} · {plural(b.children, "child", "children")} · {b.reference}
      </p>
      <a href={`tel:${b.guest.phone.replace(/\s/g, "")}`} className="mt-2 flex items-center gap-2 text-sm text-ink hover:underline">
        <HiOutlinePhone aria-hidden className="text-muted" /> {b.guest.phone}
      </a>
      <a href={`mailto:${b.guest.email}`} className="mt-1 flex items-center gap-2 text-sm text-ink hover:underline">
        <HiOutlineEnvelope aria-hidden className="text-muted" /> {b.guest.email}
      </a>
      <div className="mt-3 grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 rounded-xl bg-page px-3 py-2.5 text-sm">
        <span className="flex items-start gap-2">
          <HiOutlineCalendarDays aria-hidden className="mt-0.5 text-muted" />
          <span>
            <span className="block text-xs text-muted">Check-in</span>
            {formatFullDate(b.checkIn)} · 12:00 PM
          </span>
        </span>
        <Pill tone="bg-st-available-bg text-st-available">{plural(b.nights, "night")}</Pill>
        <span className="flex items-start gap-2">
          <HiOutlineCalendarDays aria-hidden className="mt-0.5 text-muted" />
          <span>
            <span className="block text-xs text-muted">Check-out</span>
            {formatFullDate(b.checkOut)} · 11:00 AM
          </span>
        </span>
      </div>
    </Box>
  );
}

function HkStepper({ hk }) {
  const at = HK_FLOW.indexOf(hk);
  return (
    <ol className="mt-1 grid grid-cols-4 gap-1" aria-label="Housekeeping progress">
      {HK_FLOW.map((s, i) => (
        <li key={s} className="flex flex-col gap-1.5" aria-current={i === at ? "step" : undefined}>
          <span className={cx("h-1.5 rounded-full", i <= at ? (at === 3 ? "bg-st-available" : "bg-st-cleaning") : "bg-line")} aria-hidden />
          <span className={cx("text-xs", i === at ? "font-medium text-ink" : "text-muted")}>{HOUSEKEEPING[s].label}</span>
        </li>
      ))}
    </ol>
  );
}

function History({ room }) {
  const { data, loading, error } = useApi(() => Promise.all([listBookings(), listAudit(200)]), [room.code]);
  if (loading && !data)
    return (
      <div className="mt-3 flex flex-col gap-2">
        <Skeleton className="h-14" />
        <Skeleton className="h-14" />
      </div>
    );
  if (error) return <ErrorNote error={error} />;
  const [bookings, audit] = data;
  const stays = bookings.filter((b) => b.unit?.code === room.code && b.status !== "cancelled").slice(0, 8);
  const ops = audit.filter((a) => a.entity === room.code);
  return (
    <>
      <Box title="Room activity" icon={HiOutlineClock}>
        {ops.length === 0 ? (
          <p className="text-sm text-muted">No housekeeping or maintenance changes recorded this session.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {ops.map((a, i) => (
              <li key={i} className="text-sm">
                <span className="text-ink">{describeAudit(a)}</span>
                <span className="block text-xs text-muted">
                  {a.actor} · {formatStamp(a.at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Box>
      <Box title="Stays" icon={HiOutlineCalendarDays}>
        {stays.length === 0 ? (
          <p className="text-sm text-muted">No stays recorded for this room.</p>
        ) : (
          <ul className="divide-y divide-line">
            {stays.map((b) => (
              <li key={b.reference} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{b.guest.name}</span>
                  <span className="text-xs text-muted">
                    {formatDayMonth(b.checkIn)} – {formatDayMonth(b.checkOut)} · {b.reference}
                  </span>
                </span>
                <StatusChip status={b.status} />
              </li>
            ))}
          </ul>
        )}
      </Box>
    </>
  );
}

function Notes({ notes }) {
  if (!notes.length) return null;
  return (
    <Box title="Notes" icon={HiOutlineChatBubbleLeftEllipsis}>
      <ul className="flex flex-col gap-2">
        {notes.map((n, i) => (
          <li key={i} className="rounded-xl bg-page p-3 text-sm">
            {n.text}
            <span className="mt-1 block text-xs text-muted">
              {n.by} · {formatStamp(n.at)}
            </span>
          </li>
        ))}
      </ul>
    </Box>
  );
}

function MaintenanceForm({ room, onDone }) {
  const { user } = useRole();
  const toast = useToast();
  const save = useMutation(updateRoom);
  const [issue, setIssue] = useState("");
  const [eta, setEta] = useState(localDateTime(4));
  const [err, setErr] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    if (!issue.trim()) return setErr("Describe the issue.");
    try {
      await save.run(room.id, { maintenance: { issue: issue.trim(), eta: eta ? new Date(eta).toISOString() : null, reportedAt: new Date().toISOString() } }, user.name);
      toast(`Room ${room.code} flagged for maintenance`);
      onDone();
    } catch {
      /* shown below */
    }
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <Field label="Issue" error={err}>
        {(p) => <input {...p} value={issue} onChange={(e) => (setIssue(e.target.value), setErr(null))} placeholder="e.g. AC not cooling" className={inputClass} />}
      </Field>
      <Field label="Estimated fix by">{(p) => <input {...p} type="datetime-local" value={eta} onChange={(e) => setEta(e.target.value)} className={inputClass} />}</Field>
      <ErrorNote error={save.error} />
      <div className="flex gap-2">
        <Button type="submit" variant="primary" size="sm" disabled={save.pending}>
          {save.pending ? "Saving…" : "Flag maintenance"}
        </Button>
        <Button size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function NoteForm({ room, onDone }) {
  const { user } = useRole();
  const toast = useToast();
  const save = useMutation(updateRoom);
  const [text, setText] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await save.run(room.id, { note: text.trim() }, user.name);
      toast("Note added");
      onDone();
    } catch {
      /* shown below */
    }
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <Field label={`Note for room ${room.code}`}>
        {(p) => <textarea {...p} rows={3} value={text} onChange={(e) => setText(e.target.value)} className={cx(inputClass, "h-auto py-2")} placeholder="e.g. Extra pillows requested" />}
      </Field>
      <ErrorNote error={save.error} />
      <div className="flex gap-2">
        <Button type="submit" variant="primary" size="sm" disabled={save.pending || !text.trim()}>
          Save note
        </Button>
        <Button size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function useRoomAction(room) {
  const { user } = useRole();
  const toast = useToast();
  const save = useMutation(updateRoom);
  const run = async (patch, message) => {
    try {
      await save.run(room.id, patch, user.name);
      toast(message);
    } catch (e) {
      toast(e.message || "Couldn't update room", "error");
    }
  };
  return { run, pending: save.pending };
}

/** Room detail drawer (mockup 2, right panel). */
export default function RoomDrawer({ room, onClose, onViewBooking }) {
  const { can } = useRole();
  const canManage = can("rooms.manage");
  const [tab, setTab] = useState("overview");
  const [panel, setPanel] = useState(null); // status | maint | note
  const action = useRoomAction(room ?? { id: null });

  const close = () => {
    setTab("overview");
    setPanel(null);
    onClose();
  };

  const setHk = (hk) => action.run({ housekeeping: hk }, `Room ${room.code}: ${HOUSEKEEPING[hk].label.toLowerCase()}`).then(() => setPanel(null));
  const resolve = () => action.run({ maintenance: null }, `Room ${room.code}: maintenance resolved`);
  const next = room && nextHousekeeping(room.housekeeping);

  return (
    <Drawer
      open={Boolean(room)}
      onClose={close}
      title={room ? `Room ${room.code}` : ""}
      image={room?.roomType.image}
      width="w-[480px]"
      footer={
        room &&
        (canManage ? (
          <div className="flex flex-col gap-3">
            {panel === "status" && (
              <div role="group" aria-label="Update housekeeping status" className="grid grid-cols-2 gap-2">
                {HK_ACTIONS.map((a) => (
                  <button
                    key={a.value}
                    type="button"
                    disabled={action.pending}
                    aria-pressed={room.housekeeping === a.value}
                    onClick={() => setHk(a.value)}
                    className={cx(
                      "rounded-xl border px-3 py-2 text-left text-sm transition-colors",
                      room.housekeeping === a.value ? "border-forest-700 bg-forest-50" : "border-line bg-white hover:bg-forest-50"
                    )}
                  >
                    <span className="block font-medium text-ink">{a.label}</span>
                    <span className="block text-xs text-muted">{a.hint}</span>
                  </button>
                ))}
              </div>
            )}
            {panel === "maint" && <MaintenanceForm room={room} onDone={() => setPanel(null)} />}
            {panel === "note" && <NoteForm room={room} onDone={() => setPanel(null)} />}
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => setPanel(panel === "status" ? null : "status")} aria-expanded={panel === "status"}>
                Update status <HiChevronDown aria-hidden />
              </Button>
              {room.maintenance ? (
                <Button icon={HiOutlineCheckCircle} onClick={resolve} disabled={action.pending}>
                  Resolve issue
                </Button>
              ) : (
                <Button icon={LuWrench} onClick={() => setPanel(panel === "maint" ? null : "maint")} aria-expanded={panel === "maint"}>
                  Flag issue
                </Button>
              )}
              <Button icon={HiOutlineChatBubbleLeftEllipsis} onClick={() => setPanel(panel === "note" ? null : "note")} aria-expanded={panel === "note"}>
                Add note
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">View only — your role can see room status but not change it.</p>
        ))
      }
    >
      {room && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-start gap-3">
              <LuBed aria-hidden className="mt-2 text-2xl text-forest-800" />
              <div>
                <h2 className="text-[28px] leading-tight text-forest-900">Room {room.code}</h2>
                <p className="text-sm text-muted">
                  {room.roomType.name} · Floor {room.floor}
                </p>
              </div>
            </div>
            <StatusChip kind="room" status={room.status} className="mt-2" />
          </div>

          <Tabs
            className="mt-4"
            label="Room sections"
            value={tab}
            onChange={setTab}
            tabs={[
              { value: "overview", label: "Overview" },
              { value: "housekeeping", label: "Housekeeping" },
              { value: "maintenance", label: "Maintenance", count: room.maintenance ? 1 : null },
              { value: "history", label: "History" },
            ]}
          />

          {tab === "overview" && (
            <>
              <GuestBox room={room} onViewBooking={onViewBooking} />
              <Box title="Room & operations" icon={HiOutlineSparkles}>
                <OpsRow icon={LuBrush} label="Housekeeping">
                  {room.housekeeping === "inspected" ? (
                    <Pill tone="bg-st-available-bg text-st-available">Clean & ready</Pill>
                  ) : (
                    <HousekeepingLabel hk={room.housekeeping} />
                  )}
                </OpsRow>
                <OpsRow icon={LuWrench} label="Maintenance">
                  {room.maintenance ? (
                    <Pill tone="bg-st-cleaning-bg text-st-cleaning">{room.maintenance.issue}</Pill>
                  ) : room.block ? (
                    <Pill tone="bg-st-blocked-bg text-st-blocked">Blocked · {room.block.reason}</Pill>
                  ) : (
                    <Pill tone="bg-st-available-bg text-st-available">No issues</Pill>
                  )}
                </OpsRow>
                <OpsRow icon={HiOutlineCheckCircle} label="Amenities">
                  <span className="text-xs text-muted">All equipped</span>
                </OpsRow>
                <ul className="mt-1 flex flex-wrap gap-1.5" aria-label="Amenities">
                  {(AMENITIES[room.typeId] ?? []).map((a) => (
                    <li key={a} className="rounded-full bg-page px-2.5 py-0.5 text-xs text-ink">
                      {a}
                    </li>
                  ))}
                </ul>
              </Box>
              <Notes notes={room.notes} />
            </>
          )}

          {tab === "housekeeping" && (
            <>
              <Box title="Housekeeping" icon={LuBrush}>
                <HkStepper hk={room.housekeeping} />
                {room.status === "reserved" && room.housekeeping !== "inspected" && (
                  <p className="mt-3 rounded-xl bg-st-hold-bg px-3 py-2 text-sm text-st-hold">Guest arriving today — finish and inspect before releasing for check-in.</p>
                )}
                {canManage && next && (
                  <Button variant="primary" size="sm" className="mt-3" disabled={action.pending} onClick={() => setHk(next.to)}>
                    {next.label}
                  </Button>
                )}
                {room.housekeeping === "inspected" && <p className="mt-3 text-sm text-st-available">Inspected and released for check-in.</p>}
              </Box>
              <Notes notes={room.notes} />
            </>
          )}

          {tab === "maintenance" && (
            <Box title="Maintenance" icon={LuWrench}>
              {room.maintenance ? (
                <div className="text-sm">
                  <p className="font-medium text-ink">{room.maintenance.issue}</p>
                  <p className="text-muted">Estimated fix by {formatEta(room.maintenance.eta)}</p>
                  {canManage && (
                    <Button size="sm" icon={HiOutlineCheckCircle} className="mt-3" onClick={resolve} disabled={action.pending}>
                      Resolve issue
                    </Button>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted">No open maintenance issues.</p>
              )}
              {room.block && (
                <p className="mt-3 rounded-xl bg-st-blocked-bg px-3 py-2 text-sm text-st-blocked">
                  Blocked {formatDayMonth(room.block.start)} – {formatDayMonth(room.block.end)}: {room.block.reason}
                </p>
              )}
              {canManage && !room.maintenance && panel !== "maint" && (
                <Button size="sm" icon={LuWrench} className="mt-3" onClick={() => setPanel("maint")}>
                  Flag an issue
                </Button>
              )}
            </Box>
          )}

          {tab === "history" && <History room={room} />}
        </>
      )}
    </Drawer>
  );
}
