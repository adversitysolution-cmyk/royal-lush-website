import { getPool } from "../../api";
import { useApi } from "../../api/useApi";

/** Remaining places per slot for one date, optionally ignoring one reservation (when moving it). */
export function useSlotAvailability(date, ignoreId) {
  const { data, loading } = useApi(() => (date ? getPool(date, 1) : Promise.resolve(null)), [date]);
  if (!data) return { slots: [], loading };
  const slots = data.slots.map((s) => {
    const others = data.reservations.filter((r) => r.slotId === s.id && r.id !== ignoreId);
    const party = others.find((r) => r.kind === "party") ?? null;
    const booked = party ? s.capacity : others.reduce((n, r) => n + r.adults + r.children, 0);
    return { ...s, booked, left: Math.max(0, s.capacity - booked), party, reservations: others.length };
  });
  return { slots, loading };
}
