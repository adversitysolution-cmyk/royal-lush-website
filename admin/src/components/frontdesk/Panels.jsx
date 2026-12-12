import { useState } from "react";
import { Link } from "react-router-dom";
import { recordPayment, searchAvailability, updateBooking } from "../../api";
import { useApi, useMutation } from "../../api/useApi";
import { useRole } from "../../auth/roles";
import { formatMoney } from "../../lib/format";
import { HOUSEKEEPING, PAYMENT_METHOD } from "../../lib/status";
import { Button, ErrorNote, Field, Select, Skeleton, inputClass, useToast } from "../ui";
import { isRoomReady } from "./readiness";

function PanelShell({ title, onSubmit, children }) {
  return (
    <form onSubmit={onSubmit} className="mt-3 rounded-2xl bg-page p-4 ring-1 ring-forest-700/20" aria-label={title}>
      {children}
    </form>
  );
}

const rank = (r) => (r.housekeeping === "inspected" ? 0 : 1);

/** Assign a clean / inspected room of the booked type that's free for the whole stay. */
export function AssignPanel({ booking, rooms, close }) {
  const toast = useToast();
  const { user } = useRole();
  const upd = useMutation(updateBooking);
  const { data, loading, error } = useApi(() => searchAvailability({ checkIn: booking.checkIn, checkOut: booking.checkOut, adults: 1, children: 0 }), [booking.reference, booking.checkIn, booking.checkOut]);
  const freeIds = new Set(data?.find((t) => t.roomType.id === booking.typeId)?.units.map((u) => u.id) ?? []);
  const ready = (rooms ?? []).filter((r) => r.typeId === booking.typeId && r.id !== booking.unitId && freeIds.has(r.id) && isRoomReady(r)).sort((a, b) => rank(a) - rank(b) || a.code.localeCompare(b.code));
  const [unitId, setUnitId] = useState("");
  const chosen = unitId || ready[0]?.id || "";

  const submit = async (e) => {
    e.preventDefault();
    if (!chosen) return;
    try {
      await upd.run(booking.reference, { unitId: chosen }, user.label);
      toast(`Room ${ready.find((r) => r.id === chosen)?.code} assigned to ${booking.guest.name}`);
      close();
    } catch (err) {
      toast(err.detail || err.message, "error");
    }
  };

  return (
    <PanelShell title={`Assign a room to ${booking.guest.name}`} onSubmit={submit}>
      {loading && !data ? (
        <Skeleton className="h-11" />
      ) : ready.length === 0 ? (
        <p className="text-sm text-ink">
          No clean {booking.roomType.name.toLowerCase()} is free for this stay right now. Ask housekeeping to finish a room, or check{" "}
          <Link to="/rooms" className="font-medium text-forest-700 underline">
            Room Operations
          </Link>
          .
        </p>
      ) : (
        <Field label={`Ready ${booking.roomType.plural.toLowerCase()} free for the whole stay`} hint="Only clean or inspected, vacant rooms of the booked type are listed.">
          {(p) => (
            <Select
              {...p}
              value={chosen}
              onChange={(e) => setUnitId(e.target.value)}
              options={ready.map((r) => ({ value: r.id, label: `Room ${r.code} · Floor ${r.floor} · ${HOUSEKEEPING[r.housekeeping].label}` }))}
            />
          )}
        </Field>
      )}
      <ErrorNote error={error || upd.error} />
      <div className="mt-3 flex gap-2">
        {ready.length > 0 && (
          <Button type="submit" variant="primary" size="sm" disabled={upd.pending}>
            Assign room
          </Button>
        )}
        <Button size="sm" onClick={close}>
          Cancel
        </Button>
      </div>
    </PanelShell>
  );
}

/** Record a balance payment taken at the desk. */
export function CollectPanel({ booking, close }) {
  const toast = useToast();
  const { user } = useRole();
  const pay = useMutation(recordPayment);
  const max = Math.round(booking.balance / 100);
  const [amount, setAmount] = useState(String(max));
  const [method, setMethod] = useState("upi");
  const [err, setErr] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    const n = Number(amount);
    if (!Number.isFinite(n) || n <= 0) return setErr("Enter an amount greater than zero.");
    if (n > max) return setErr(`The balance is only ${formatMoney(booking.balance)}.`);
    setErr(null);
    try {
      await pay.run(booking.reference, { amount: Math.round(n * 100), method }, user.label);
      toast(`${formatMoney(Math.round(n * 100))} ${PAYMENT_METHOD[method]} recorded for ${booking.reference}${n < max ? ` — ${formatMoney(booking.balance - n * 100)} still due` : " — fully paid"}`);
      close();
    } catch (e2) {
      toast(e2.detail || e2.message, "error");
    }
  };

  return (
    <PanelShell title={`Collect balance for ${booking.reference}`} onSubmit={submit}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Amount (₹)" error={err} hint={`Balance due ${formatMoney(booking.balance)}`}>
          {(p) => <input {...p} type="number" inputMode="numeric" min="1" max={max} value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />}
        </Field>
        <Field label="Method">{(p) => <Select {...p} value={method} onChange={(e) => setMethod(e.target.value)} options={Object.entries(PAYMENT_METHOD).map(([value, label]) => ({ value, label }))} />}</Field>
      </div>
      {(method === "cash" || method === "bank_transfer") && <p className="mt-2 text-xs text-muted">Cash and bank transfers are marked "To verify" for Accounts.</p>}
      <ErrorNote error={pay.error} />
      <div className="mt-3 flex gap-2">
        <Button type="submit" variant="primary" size="sm" disabled={pay.pending}>
          Record payment
        </Button>
        <Button size="sm" onClick={close}>
          Cancel
        </Button>
      </div>
    </PanelShell>
  );
}
