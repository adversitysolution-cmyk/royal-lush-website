import type { Pool, PoolClient } from "pg";
import { audit, money, newId, newReference, todayInIndia, withTransaction, type Actor } from "./db.ts";
import {
  OpsError, assertDate, assertPayment, assertPoolTransition, checkSlotCapacity, poolPriceTotal, validateHeadcount,
  addDays, type Held, type Method, type PoolProduct,
} from "./rules.ts";

export type PoolHeadcount = { kind: "day_pass" | "party"; adults: number; children: number; partyGuests: number | null };
export type CreatePoolInput = {
  productSlug: string;
  slotSlug: string;
  visitDate: string;
  adults: number;
  children: number;
  partyGuests: number | null;
  guest: { name: string; email: string; phone: string };
  notes?: string;
  payment?: { amount: number; method: Method } | null;
};

const headcountOf = (h: PoolHeadcount) => (h.kind === "party" ? h.partyGuests ?? 0 : h.adults + h.children);

const RESERVATION_COLUMNS = `
  r.id, r.reference, r.kind, r.visit_date::text AS visit_date, r.adults, r.children, r.party_guests,
  r.guest_name, r.guest_email, r.guest_phone, r.total_paise, r.paid_paise, r.status, r.notes,
  p.slug AS product_slug, p.name AS product_name, s.slug AS slot_slug, s.label AS slot_label, s.capacity AS slot_capacity
`;

type ReservationRow = {
  id: string; reference: string; kind: "day_pass" | "party"; visit_date: string; adults: number; children: number;
  party_guests: number | null; guest_name: string; guest_email: string; guest_phone: string; total_paise: number;
  paid_paise: number; status: string; notes: string; product_slug: string; product_name: string; slot_slug: string;
  slot_label: string; slot_capacity: number;
};

function toReservation(r: ReservationRow) {
  return {
    reference: r.reference,
    kind: r.kind,
    productSlug: r.product_slug,
    productName: r.product_name,
    slotSlug: r.slot_slug,
    slotLabel: r.slot_label,
    visitDate: r.visit_date,
    adults: r.adults,
    children: r.children,
    partyGuests: r.party_guests,
    guest: { name: r.guest_name, email: r.guest_email, phone: r.guest_phone },
    total: money(r.total_paise),
    paid: money(r.paid_paise),
    due: money(r.total_paise - r.paid_paise),
    status: r.status,
    notes: r.notes,
  };
}

async function loadReservation(client: PoolClient | Pool, reference: string) {
  const { rows } = await client.query<ReservationRow>(
    `SELECT ${RESERVATION_COLUMNS} FROM pool_reservations r
     JOIN pool_products p ON p.id = r.product_id
     JOIN pool_slots s ON s.id = r.slot_id
     WHERE r.reference = $1`,
    [reference],
  );
  if (!rows[0]) throw new OpsError(404, "Reservation not found");
  return rows[0];
}

/** Reservations that currently hold places in one slot on one day, excluding `ignoreId`. */
async function heldIn(client: PoolClient, slotId: number, date: string, ignoreId: string | null): Promise<Held[]> {
  const { rows } = await client.query<{ kind: "day_pass" | "party"; headcount: number }>(
    `SELECT kind, CASE WHEN kind = 'party' THEN party_guests ELSE adults + children END AS headcount
     FROM pool_reservations
     WHERE slot_id = $1 AND visit_date = $2 AND status IN ('confirmed', 'completed')
       AND id IS DISTINCT FROM $3::uuid`,
    [slotId, date, ignoreId],
  );
  return rows.map((r) => ({ kind: r.kind, headcount: Number(r.headcount) }));
}

/** Creates the per-day row if needed and locks it, so capacity checks can't race. */
async function lockSlotDay(client: PoolClient, slotId: number, date: string) {
  await client.query("INSERT INTO pool_slot_days (slot_id, visit_date) VALUES ($1, $2) ON CONFLICT DO NOTHING", [slotId, date]);
  await client.query("SELECT 1 FROM pool_slot_days WHERE slot_id = $1 AND visit_date = $2 FOR UPDATE", [slotId, date]);
}

export function createPoolStore(pool: Pool) {
  async function slots() {
    const { rows } = await pool.query<{ slug: string; label: string; starts: string; ends: string; capacity: number }>(
      `SELECT slug, label, to_char(starts_at, 'HH24:MI') AS starts, to_char(ends_at, 'HH24:MI') AS ends, capacity
       FROM pool_slots WHERE is_active ORDER BY sort_order, starts_at`,
    );
    return rows.map((s) => ({ slug: s.slug, label: s.label, starts: s.starts, ends: s.ends, capacity: s.capacity }));
  }

  return {
    async products() {
      const { rows } = await pool.query<{ slug: string; kind: string; name: string; adult_price_paise: number | null; child_price_paise: number | null; child_max_age: number | null; flat_price_paise: number | null }>(
        "SELECT slug, kind, name, adult_price_paise, child_price_paise, child_max_age, flat_price_paise FROM pool_products WHERE is_active ORDER BY id",
      );
      return rows.map((p) => ({
        slug: p.slug,
        kind: p.kind,
        name: p.name,
        adultPrice: p.adult_price_paise == null ? null : money(p.adult_price_paise),
        childPrice: p.child_price_paise == null ? null : money(p.child_price_paise),
        childMaxAge: p.child_max_age,
        flatPrice: p.flat_price_paise == null ? null : money(p.flat_price_paise),
      }));
    },

    slots,

    /** Capacity and bookings for a window of days, one cell per slot per day. */
    async grid(from: string, days: number) {
      assertDate(from, "from");
      const to = addDays(from, days - 1);
      const slotList = await slots();
      const { rows: slotRows } = await pool.query<{ id: number; slug: string; capacity: number }>(
        "SELECT id, slug, capacity FROM pool_slots WHERE is_active ORDER BY sort_order, starts_at",
      );
      const { rows } = await pool.query<ReservationRow & { slot_id: number }>(
        `SELECT ${RESERVATION_COLUMNS}, r.slot_id FROM pool_reservations r
         JOIN pool_products p ON p.id = r.product_id
         JOIN pool_slots s ON s.id = r.slot_id
         WHERE r.visit_date BETWEEN $1 AND $2 AND r.status IN ('confirmed', 'completed')
         ORDER BY r.visit_date, s.starts_at, r.created_at`,
        [from, to],
      );
      const dates = Array.from({ length: days }, (_, i) => addDays(from, i));
      const cells = dates.map((date) => ({
        date,
        slots: slotRows.map((slot) => {
          const here = rows.filter((r) => r.visit_date === date && Number(r.slot_id) === Number(slot.id));
          const party = here.find((r) => r.kind === "party");
          const booked = party ? slot.capacity : here.reduce((s, r) => s + r.adults + r.children, 0);
          return {
            slotSlug: slot.slug,
            capacity: slot.capacity,
            booked,
            remaining: slot.capacity - booked,
            party: party ? { reference: party.reference, guestName: party.guest_name, partyGuests: party.party_guests } : null,
            reservations: here.length,
          };
        }),
      }));
      return { from, to, slots: slotList, dates, cells, reservations: rows.map(toReservation) };
    },

    async create(input: CreatePoolInput, actor: Actor) {
      return withTransaction(pool, async (client) => {
        const { rows: productRows } = await client.query<PoolProduct & { id: number; kind: "day_pass" | "party" }>(
          "SELECT id, kind, adult_price_paise, child_price_paise, flat_price_paise FROM pool_products WHERE slug = $1 AND is_active",
          [input.productSlug],
        );
        const product = productRows[0];
        if (!product) throw new OpsError(422, "Unknown pool product");
        const { rows: slotRows } = await client.query<{ id: number; capacity: number }>(
          "SELECT id, capacity FROM pool_slots WHERE slug = $1 AND is_active",
          [input.slotSlug],
        );
        const slot = slotRows[0];
        if (!slot) throw new OpsError(422, "Unknown time slot");

        const date = assertDate(input.visitDate, "visitDate");
        if (date < (await todayInIndia(client))) throw new OpsError(422, "Date in the past", "Bookings start from today.");

        const head: PoolHeadcount = product.kind === "party"
          ? { kind: "party", adults: 0, children: 0, partyGuests: input.partyGuests }
          : { kind: "day_pass", adults: input.adults, children: input.children, partyGuests: null };
        validateHeadcount(head, slot.capacity);

        await lockSlotDay(client, slot.id, date);
        const held = await heldIn(client, slot.id, date, null);
        checkSlotCapacity(slot.capacity, held, { ...head, headcount: headcountOf(head) });

        const total = poolPriceTotal(product, head);
        const payment = input.payment ?? null;
        if (payment) assertPayment(payment.amount, total, 0);

        const id = newId();
        const reference = await newReference(client, "pool_reservations", "PP");
        await client.query(
          `INSERT INTO pool_reservations
             (id, reference, product_id, kind, slot_id, visit_date, adults, children, party_guests,
              guest_name, guest_email, guest_phone, total_paise, paid_paise, status, notes)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'confirmed',$15)`,
          [
            id, reference, product.id, product.kind, slot.id, date, head.adults, head.children, head.partyGuests,
            input.guest.name.trim(), input.guest.email.trim().toLowerCase(), input.guest.phone.trim(), total,
            payment?.amount ?? 0, (input.notes ?? "").trim(),
          ],
        );
        if (payment) {
          await client.query(
            "INSERT INTO ops_payments (domain, reference, amount_paise, method, recorded_by) VALUES ('pool', $1, $2, $3, $4)",
            [reference, payment.amount, payment.method, actor.id],
          );
        }
        await audit(client, actor, "pool.reservation.create", reference, { date, slot: input.slotSlug, total });
        return toReservation(await loadReservation(client, reference));
      });
    },

    async update(reference: string, patch: { visitDate?: string; slotSlug?: string; status?: string; notes?: string }, actor: Actor) {
      return withTransaction(pool, async (client) => {
        const current = await loadReservation(client, reference);
        const { rows: lockRows } = await client.query<{ id: string; slot_id: number; visit_date: string }>(
          "SELECT id, slot_id, visit_date::text AS visit_date FROM pool_reservations WHERE reference = $1 FOR UPDATE",
          [reference],
        );
        const locked = lockRows[0];
        const date = patch.visitDate ? assertDate(patch.visitDate, "visitDate") : current.visit_date;
        const nextStatus = patch.status ?? current.status;
        assertPoolTransition(current.status, nextStatus);

        let slotId = locked.slot_id;
        if (patch.slotSlug) {
          const { rows } = await client.query<{ id: number }>("SELECT id FROM pool_slots WHERE slug = $1 AND is_active", [patch.slotSlug]);
          if (!rows[0]) throw new OpsError(422, "Unknown time slot");
          slotId = rows[0].id;
        }

        const moving = date !== current.visit_date || slotId !== locked.slot_id;
        const becomesHolding = nextStatus === "confirmed" && current.status !== "confirmed";
        if ((moving || becomesHolding) && nextStatus === "confirmed") {
          if (date < (await todayInIndia(client))) throw new OpsError(422, "Date in the past", "Bookings start from today.");
          const { rows: capRows } = await client.query<{ capacity: number }>("SELECT capacity FROM pool_slots WHERE id = $1", [slotId]);
          const head: PoolHeadcount = current.kind === "party"
            ? { kind: "party", adults: 0, children: 0, partyGuests: current.party_guests }
            : { kind: "day_pass", adults: current.adults, children: current.children, partyGuests: null };
          validateHeadcount(head, capRows[0].capacity);
          await lockSlotDay(client, slotId, date);
          const held = await heldIn(client, slotId, date, locked.id);
          checkSlotCapacity(capRows[0].capacity, held, { ...head, headcount: headcountOf(head) });
        }

        await client.query(
          `UPDATE pool_reservations SET visit_date = $2, slot_id = $3, status = $4, notes = COALESCE($5, notes), updated_at = now()
           WHERE id = $1`,
          [locked.id, date, slotId, nextStatus, patch.notes?.trim() ?? null],
        );
        await audit(client, actor, "pool.reservation.update", reference, { ...patch, from: { date: current.visit_date, status: current.status } });
        return toReservation(await loadReservation(client, reference));
      });
    },

    async recordPayment(reference: string, payment: { amount: number; method: Method }, actor: Actor) {
      return withTransaction(pool, async (client) => {
        const { rows } = await client.query<{ id: string; total_paise: number; paid_paise: number }>(
          "SELECT id, total_paise, paid_paise FROM pool_reservations WHERE reference = $1 FOR UPDATE",
          [reference],
        );
        if (!rows[0]) throw new OpsError(404, "Reservation not found");
        assertPayment(payment.amount, rows[0].total_paise, rows[0].paid_paise);
        await client.query("UPDATE pool_reservations SET paid_paise = paid_paise + $2, updated_at = now() WHERE id = $1", [rows[0].id, payment.amount]);
        await client.query(
          "INSERT INTO ops_payments (domain, reference, amount_paise, method, recorded_by) VALUES ('pool', $1, $2, $3, $4)",
          [reference, payment.amount, payment.method, actor.id],
        );
        await audit(client, actor, "pool.payment.record", reference, { amount: payment.amount, method: payment.method });
        return toReservation(await loadReservation(client, reference));
      });
    },
  };
}

export type PoolStore = ReturnType<typeof createPoolStore>;
