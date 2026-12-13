import type { Pool, PoolClient } from "pg";
import { audit, money, newId, newReference, todayInIndia, withTransaction, type Actor } from "./db.ts";
import {
  ACTIVE_EVENT_STATUSES, OpsError, assertDate, assertEventTransition, assertPayment, eventPricing, inclusiveDays,
  type EventPackage, type Method,
} from "./rules.ts";

export const EVENT_TYPES = ["wedding", "reception", "sangeet", "corporate", "birthday", "other"] as const;
export const EVENT_STATUSES = ["enquiry", "tentative", "confirmed", "completed", "cancelled"] as const;

export type CreateEventInput = {
  title: string;
  eventType: (typeof EVENT_TYPES)[number];
  packageSlug: string;
  venueSlug: string;
  startDate: string;
  endDate: string;
  guestCount: number;
  status: (typeof EVENT_STATUSES)[number];
  client: { name: string; email: string; phone: string };
  roomsBlocked?: number;
  resources?: string[];
  timeline?: Record<string, string>;
  notes?: string;
};

export type EventPatch = Partial<Omit<CreateEventInput, "client">> & { client?: Partial<CreateEventInput["client"]> };

type EventRow = {
  id: string; reference: string; title: string; event_type: string; start_date: string; end_date: string; days: number;
  guest_count: number; status: string; client_name: string; client_email: string; client_phone: string; rooms_blocked: number;
  timeline: Record<string, string>; resources: string[]; total_paise: number; paid_paise: number; notes: string;
  venue_id: number; venue_slug: string; venue_name: string; venue_capacity: number;
  package_id: number; package_slug: string; package_name: string;
};

const EVENT_COLUMNS = `
  e.id, e.reference, e.title, e.event_type, e.start_date::text AS start_date, e.end_date::text AS end_date, e.days,
  e.guest_count, e.status, e.client_name, e.client_email, e.client_phone, e.rooms_blocked, e.timeline, e.resources,
  e.total_paise, e.paid_paise, e.notes, e.venue_id, v.slug AS venue_slug, v.name AS venue_name, v.capacity AS venue_capacity,
  e.package_id, k.slug AS package_slug, k.name AS package_name
`;

function toEvent(r: EventRow) {
  return {
    reference: r.reference,
    title: r.title,
    eventType: r.event_type,
    status: r.status,
    startDate: r.start_date,
    endDate: r.end_date,
    days: r.days,
    guestCount: r.guest_count,
    venue: { slug: r.venue_slug, name: r.venue_name, capacity: r.venue_capacity },
    package: { slug: r.package_slug, name: r.package_name },
    client: { name: r.client_name, email: r.client_email, phone: r.client_phone },
    roomsBlocked: r.rooms_blocked,
    timeline: r.timeline,
    resources: r.resources,
    total: money(r.total_paise),
    paid: money(r.paid_paise),
    due: money(r.total_paise - r.paid_paise),
    notes: r.notes,
  };
}

async function loadEvent(client: PoolClient | Pool, reference: string) {
  const { rows } = await client.query<EventRow>(
    `SELECT ${EVENT_COLUMNS} FROM events e
     JOIN event_venues v ON v.id = e.venue_id
     JOIN event_packages k ON k.id = e.package_id
     WHERE e.reference = $1`,
    [reference],
  );
  if (!rows[0]) throw new OpsError(404, "Event not found");
  return rows[0];
}

/**
 * Locks every day of a venue for the requested dates, then refuses the save if
 * another tentative or confirmed event already uses the venue on any of them.
 * Enquiries don't hold a venue, so they skip this.
 */
async function claimVenue(client: PoolClient, venueId: number, start: string, end: string, eventId: string) {
  await client.query(
    `INSERT INTO event_venue_days (venue_id, day)
     SELECT $1, d::date FROM generate_series($2::date, $3::date, interval '1 day') AS d
     ON CONFLICT DO NOTHING`,
    [venueId, start, end],
  );
  await client.query(
    "SELECT 1 FROM event_venue_days WHERE venue_id = $1 AND day BETWEEN $2 AND $3 ORDER BY day FOR UPDATE",
    [venueId, start, end],
  );
  const { rows } = await client.query<{ reference: string; title: string }>(
    `SELECT reference, title FROM events
     WHERE venue_id = $1 AND id <> $2 AND status IN ('tentative', 'confirmed')
       AND start_date <= $4::date AND end_date >= $3::date
     LIMIT 1`,
    [venueId, eventId, start, end],
  );
  if (rows[0]) {
    throw new OpsError(409, "Venue already booked", `${rows[0].title} (${rows[0].reference}) uses this venue on some of those days.`);
  }
}

export function createEventStore(pool: Pool) {
  async function venueBySlug(client: PoolClient, slug: string) {
    const { rows } = await client.query<{ id: number; capacity: number }>("SELECT id, capacity FROM event_venues WHERE slug = $1 AND is_active", [slug]);
    if (!rows[0]) throw new OpsError(422, "Unknown venue");
    return rows[0];
  }

  async function packageBySlug(client: PoolClient, slug: string) {
    const { rows } = await client.query<{ id: number } & EventPackage>(
      `SELECT id, price_per_day_paise, multi_day_price_per_day_paise, min_days, max_days, deposit_percent
       FROM event_packages WHERE slug = $1 AND is_active`,
      [slug],
    );
    if (!rows[0]) throw new OpsError(422, "Unknown package");
    return rows[0];
  }

  return {
    async venues() {
      const { rows } = await pool.query<{ slug: string; name: string; capacity: number }>(
        "SELECT slug, name, capacity FROM event_venues WHERE is_active ORDER BY sort_order, name",
      );
      return rows;
    },

    async packages() {
      const { rows } = await pool.query<{
        slug: string; name: string; price_per_day_paise: number; multi_day_price_per_day_paise: number | null;
        min_days: number; max_days: number; deposit_percent: number; inclusions: string[];
      }>("SELECT slug, name, price_per_day_paise, multi_day_price_per_day_paise, min_days, max_days, deposit_percent, inclusions FROM event_packages WHERE is_active ORDER BY id");
      return rows.map((p) => ({
        slug: p.slug,
        name: p.name,
        pricePerDay: money(p.price_per_day_paise),
        multiDayPricePerDay: p.multi_day_price_per_day_paise == null ? null : money(p.multi_day_price_per_day_paise),
        minDays: p.min_days,
        maxDays: p.max_days,
        depositPercent: p.deposit_percent,
        inclusions: p.inclusions,
      }));
    },

    async list(filters: { from?: string; to?: string; status?: string; venueSlug?: string }) {
      const { rows } = await pool.query<EventRow>(
        `SELECT ${EVENT_COLUMNS} FROM events e
         JOIN event_venues v ON v.id = e.venue_id
         JOIN event_packages k ON k.id = e.package_id
         WHERE ($1::date IS NULL OR e.end_date >= $1::date)
           AND ($2::date IS NULL OR e.start_date <= $2::date)
           AND ($3::text IS NULL OR e.status = $3)
           AND ($4::text IS NULL OR v.slug = $4)
         ORDER BY e.start_date, e.reference`,
        [filters.from ?? null, filters.to ?? null, filters.status ?? null, filters.venueSlug ?? null],
      );
      return rows.map(toEvent);
    },

    async create(input: CreateEventInput, actor: Actor) {
      return withTransaction(pool, async (client) => {
        const start = assertDate(input.startDate, "startDate");
        const end = assertDate(input.endDate, "endDate");
        if (end < start) throw new OpsError(422, "Dates out of order", "The end date must be on or after the start date.");
        if (start < (await todayInIndia(client))) throw new OpsError(422, "Date in the past", "Events start from today.");
        const days = inclusiveDays(start, end);
        const pkg = await packageBySlug(client, input.packageSlug);
        const venue = await venueBySlug(client, input.venueSlug);
        if (input.guestCount > venue.capacity) {
          throw new OpsError(409, "Venue too small", `${input.venueSlug} holds up to ${venue.capacity} guests.`);
        }
        const { total } = eventPricing(pkg, days);
        const id = newId();
        if (ACTIVE_EVENT_STATUSES.includes(input.status as never)) await claimVenue(client, venue.id, start, end, id);

        const reference = await newReference(client, "events", "EV");
        await client.query(
          `INSERT INTO events
             (id, reference, title, event_type, package_id, venue_id, start_date, end_date, days, guest_count, status,
              client_name, client_email, client_phone, rooms_blocked, timeline, resources, total_paise, paid_paise, notes)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,0,$19)`,
          [
            id, reference, input.title.trim(), input.eventType, pkg.id, venue.id, start, end, days, input.guestCount,
            input.status, input.client.name.trim(), input.client.email.trim().toLowerCase(), input.client.phone.trim(),
            input.roomsBlocked ?? 0, JSON.stringify(input.timeline ?? {}), input.resources ?? [], total, (input.notes ?? "").trim(),
          ],
        );
        await audit(client, actor, "event.create", reference, { status: input.status, venue: input.venueSlug, start, end });
        return toEvent(await loadEvent(client, reference));
      });
    },

    async update(reference: string, patch: EventPatch, actor: Actor) {
      return withTransaction(pool, async (client) => {
        const current = await loadEvent(client, reference);
        const { rows: lockRows } = await client.query<{ id: string }>("SELECT id FROM events WHERE reference = $1 FOR UPDATE", [reference]);
        const eventId = lockRows[0].id;

        const status = patch.status ?? current.status;
        assertEventTransition(current.status, status);
        const start = patch.startDate ? assertDate(patch.startDate, "startDate") : current.start_date;
        const end = patch.endDate ? assertDate(patch.endDate, "endDate") : current.end_date;
        if (end < start) throw new OpsError(422, "Dates out of order", "The end date must be on or after the start date.");
        const pkg = patch.packageSlug ? await packageBySlug(client, patch.packageSlug) : null;
        const venue = patch.venueSlug ? await venueBySlug(client, patch.venueSlug) : { id: current.venue_id, capacity: current.venue_capacity };
        const guests = patch.guestCount ?? current.guest_count;
        if (guests > venue.capacity) throw new OpsError(409, "Venue too small", `This venue holds up to ${venue.capacity} guests.`);

        const days = inclusiveDays(start, end);
        const pricing = pkg || start !== current.start_date || end !== current.end_date
          ? eventPricing(pkg ?? (await packageBySlug(client, current.package_slug)), days)
          : null;
        const total = pricing ? pricing.total : current.total_paise;
        if (total < current.paid_paise) {
          throw new OpsError(409, "Payments exceed the new total", "Record a refund or lower the change before saving.");
        }

        const becomesActive = ACTIVE_EVENT_STATUSES.includes(status as never);
        const occupiesVenue = becomesActive && (
          !ACTIVE_EVENT_STATUSES.includes(current.status as never) || start !== current.start_date || end !== current.end_date || venue.id !== current.venue_id
        );
        if (occupiesVenue) await claimVenue(client, venue.id, start, end, eventId);

        await client.query(
          `UPDATE events SET
             title = COALESCE($2, title), event_type = COALESCE($3, event_type), package_id = $4, venue_id = $5,
             start_date = $6, end_date = $7, days = $8, guest_count = $9, status = $10,
             client_name = COALESCE($11, client_name), client_email = COALESCE($12, client_email), client_phone = COALESCE($13, client_phone),
             rooms_blocked = COALESCE($14, rooms_blocked), timeline = COALESCE($15::jsonb, timeline), resources = COALESCE($16, resources),
             total_paise = $17, notes = COALESCE($18, notes), updated_at = now()
           WHERE id = $1`,
          [
            eventId, patch.title?.trim() ?? null, patch.eventType ?? null, pkg ? pkg.id : current.package_id, venue.id,
            start, end, days, guests, status,
            patch.client?.name?.trim() ?? null, patch.client?.email?.trim().toLowerCase() ?? null, patch.client?.phone?.trim() ?? null,
            patch.roomsBlocked ?? null, patch.timeline ? JSON.stringify(patch.timeline) : null, patch.resources ?? null,
            total, patch.notes?.trim() ?? null,
          ],
        );
        await audit(client, actor, "event.update", reference, { ...patch, from: { status: current.status, start: current.start_date, end: current.end_date } });
        return toEvent(await loadEvent(client, reference));
      });
    },

    async recordPayment(reference: string, payment: { amount: number; method: Method }, actor: Actor) {
      return withTransaction(pool, async (client) => {
        const { rows } = await client.query<{ id: string; total_paise: number; paid_paise: number }>(
          "SELECT id, total_paise, paid_paise FROM events WHERE reference = $1 FOR UPDATE",
          [reference],
        );
        if (!rows[0]) throw new OpsError(404, "Event not found");
        assertPayment(payment.amount, rows[0].total_paise, rows[0].paid_paise);
        await client.query("UPDATE events SET paid_paise = paid_paise + $2, updated_at = now() WHERE id = $1", [rows[0].id, payment.amount]);
        await client.query(
          "INSERT INTO ops_payments (domain, reference, amount_paise, method, recorded_by) VALUES ('event', $1, $2, $3, $4)",
          [reference, payment.amount, payment.method, actor.id],
        );
        await audit(client, actor, "event.payment.record", reference, { amount: payment.amount, method: payment.method });
        return toEvent(await loadEvent(client, reference));
      });
    },
  };
}

export type EventStore = ReturnType<typeof createEventStore>;
