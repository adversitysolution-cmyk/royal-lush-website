import { useState } from "react";
import { HiOutlineLockClosed, HiOutlineTrash } from "react-icons/hi2";
import { blockDates } from "../../api";
import { removeBlock } from "../../api/bookings-extra";
import { useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { addDays, diffDays, formatFullDate } from "../../lib/dates";
import { cx, plural } from "../../lib/format";
import { Drawer, Button, Field, Select, inputClass, ErrorNote, useToast } from "../ui";
import { roomName } from "./shared";

const REASONS = ["Maintenance", "Owner use", "Renovation", "Deep cleaning", "Staff use", "Other"];

/**
 * Block dates on one physical room, or inspect / release an existing block.
 *   state = { mode: "create", unitId?, start?, end? } | { mode: "view", block, unit, kind: "block" | "maintenance" }
 */
export default function BlockDatesDrawer({ state, units = [], roomTypes = [], today, onClose }) {
  return (
    <Drawer open={Boolean(state)} onClose={onClose} title={state?.mode === "view" ? "Blocked dates" : "Block dates"} width="w-[440px]">
      {state?.mode === "create" && <CreateForm key={JSON.stringify(state)} init={state} units={units} roomTypes={roomTypes} today={today} onDone={onClose} />}
      {state?.mode === "view" && <ViewBlock state={state} roomTypes={roomTypes} onDone={onClose} />}
    </Drawer>
  );
}

function CreateForm({ init, units, roomTypes, today, onDone }) {
  const { user } = useRole();
  const toast = useToast();
  const save = useMutation(blockDates);
  const [unitId, setUnitId] = useState(init.unitId ?? "");
  const [start, setStart] = useState(init.start ?? today);
  const [end, setEnd] = useState(init.end ?? addDays(init.start ?? today, 1));
  const [reason, setReason] = useState("Maintenance");
  const [detail, setDetail] = useState("");
  const valid = start && end && end > start;
  const unit = units.find((u) => u.id === unitId);
  const typeName = (id) => roomTypes.find((t) => t.id === id)?.name ?? id;

  const submit = async (e) => {
    e.preventDefault();
    const text = detail.trim() ? `${reason} – ${detail.trim()}` : reason;
    try {
      await save.run({ unitId, start, end, reason: text }, user.name);
      toast(`Room ${unit?.code} blocked ${formatFullDate(start)} → ${formatFullDate(end)}`);
      onDone();
    } catch {
      /* ErrorNote */
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Inventory</p>
        <h2 className="text-[26px] leading-tight text-forest-900">Block dates</h2>
        <p className="mt-1 text-sm text-muted">Takes one room off sale. Existing bookings in the range must be moved first.</p>
      </div>
      <Field label="Room">
        {(p) => (
          <select {...p} required value={unitId} onChange={(e) => { setUnitId(e.target.value); save.reset(); }} className={cx(inputClass, "pr-8")}>
            <option value="">Choose a room…</option>
            {roomTypes.map((t) => (
              <optgroup key={t.id} label={t.plural ?? t.name}>
                {units
                  .filter((u) => u.typeId === t.id)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {roomName(typeName(u.typeId), u.code)} · Floor {u.floor}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="From (first night)">
          {(p) => <input {...p} type="date" required value={start} onChange={(e) => { setStart(e.target.value); save.reset(); }} className={inputClass} />}
        </Field>
        <Field label="Until (back on sale)" hint={valid ? plural(diffDays(start, end), "night") : undefined} error={!valid ? "Must be after the start date." : undefined}>
          {(p) => <input {...p} type="date" required min={addDays(start, 1)} value={end} onChange={(e) => { setEnd(e.target.value); save.reset(); }} className={inputClass} />}
        </Field>
      </div>
      <Field label="Reason">{(p) => <Select {...p} value={reason} onChange={(e) => setReason(e.target.value)} options={REASONS.map((r) => ({ value: r, label: r }))} />}</Field>
      <Field label="Details (optional)">
        {(p) => <input {...p} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="e.g. Repaint walls, replace curtains" className={inputClass} />}
      </Field>
      <ErrorNote error={save.error && { ...save.error, title: save.error.status === 409 ? "Can't block — bookings in the way" : save.error.title }} />
      <div className="flex gap-2">
        <Button type="submit" variant="primary" icon={HiOutlineLockClosed} disabled={!valid || !unitId || save.pending}>
          {save.pending ? "Blocking…" : "Block dates"}
        </Button>
        <Button onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}

function ViewBlock({ state, roomTypes, onDone }) {
  const { can, user } = useRole();
  const toast = useToast();
  const rm = useMutation(removeBlock);
  const { block, unit, kind } = state;
  const typeName = roomTypes.find((t) => t.id === unit.typeId)?.name ?? "";
  const release = async () => {
    try {
      await rm.run(block.id, user.name);
      toast(`Room ${unit.code} back on sale`);
      onDone();
    } catch {
      /* ErrorNote */
    }
  };
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">{kind === "maintenance" ? "Maintenance" : "Blocked inventory"}</p>
        <h2 className="text-[26px] leading-tight text-forest-900">{roomName(typeName, unit.code)}</h2>
      </div>
      <div className="hatch rounded-2xl p-4 ring-1 ring-line">
        <div className="rounded-xl bg-white/90 p-3 text-sm">
          <p className="font-medium text-ink">{block.reason}</p>
          <p className="mt-1 text-muted">
            {formatFullDate(block.start)} → {kind === "maintenance" ? "expected back " : ""}
            {formatFullDate(block.end)}
          </p>
        </div>
      </div>
      {kind === "maintenance" ? (
        <p className="text-sm text-muted">Maintenance is cleared from Room Operations once the work is done.</p>
      ) : (
        can("bookings.manage") && (
          <>
            <ErrorNote error={rm.error} />
            <div className="flex gap-2">
              <Button variant="danger" icon={HiOutlineTrash} onClick={release} disabled={rm.pending}>
                Release block
              </Button>
              <Button onClick={onDone}>Close</Button>
            </div>
          </>
        )
      )}
    </div>
  );
}
