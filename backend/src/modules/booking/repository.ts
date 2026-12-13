import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { money, roomColumns, toSummary } from "../rooms/catalogue.ts";
import { BookingError, compatibleRoom, nightlyBreakdown, priceTotal, validateStay, type Candidate, type Stay } from "./rules.ts";

type Db = Pool | PoolClient;
type Guest = { name: string; email: string; phone: string; country?: string };
type QuoteRow = {
  room_type: string;
  check_in: string;
  check_out: string;
  adults: number;
  children: number;
  nightly_prices: number[];
  expired: boolean;
};
type Booking = {
  reference: string;
  domain: "room";
  status: "hold" | "expired" | "confirmed";
  guest: Guest;
  total: ReturnType<typeof money>;
  amountPaid: ReturnType<typeof money>;
  amountDue: ReturnType<typeof money>;
  createdAt: string;
  holdExpiresAt: string | null;
  items: Array<{ label: string; from: string; to: string; amount: ReturnType<typeof money> }>;
};

const quoteMinutes = 15;
const hash = (input: string) => createHash("sha256").update(input).digest("hex");

async function candidates(db: Db, stay: Stay) {
  const { rows } = await db.query<Candidate>(`
    SELECT ${roomColumns}, r.id AS type_id, rules.min_nights, rules.max_nights,
      ARRAY(
        SELECT rate.price_paise FROM room_nightly_rates rate
        WHERE rate.room_type_id = r.id AND rate.stay_date >= $1::date AND rate.stay_date < $2::date
        ORDER BY rate.stay_date
      ) AS nightly_prices,
      (SELECT count(*)::int FROM room_units u
        WHERE u.room_type_id = r.id AND u.status = 'active'
          AND NOT EXISTS (
            SELECT 1 FROM room_stay_nights n
            WHERE n.room_unit_id = u.id AND n.stay_date >= $1::date AND n.stay_date < $2::date
              AND (n.expires_at IS NULL OR n.expires_at > CURRENT_TIMESTAMP)
          )
      ) AS units_available
    FROM room_types r JOIN room_checkout_rules rules ON rules.room_type_id = r.id
    WHERE r.is_active AND rules.is_open AND r.max_adults >= $3 AND r.max_children >= $4
      AND rules.max_guests >= $3 + $4 AND ($5::text IS NULL OR r.slug = $5)
    ORDER BY r.sort_order, r.slug
  `, [stay.checkIn, stay.checkOut, stay.adults, stay.children, stay.roomType ?? null]);
  return rows;
}

async function priorBooking(db: Db, key: string, requestHash: string): Promise<Booking | null> {
  const { rows } = await db.query<{ request_hash: string; response: Booking; expired: boolean; confirmed_at: Date | null }>(`
    SELECT request_hash, response, confirmed_at, expires_at <= CURRENT_TIMESTAMP AS expired
    FROM room_holds WHERE idempotency_hash = $1
  `, [key]);
  const prior = rows[0];
  if (!prior) return null;
  if (prior.request_hash !== requestHash) throw new BookingError(409, "This request key has already been used");
  if (prior.confirmed_at) return { ...prior.response, status: "confirmed", holdExpiresAt: null };
  return { ...prior.response, status: prior.expired ? "expired" : "hold" };
}

async function lockRoomType(db: PoolClient, slug: string) {
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [`royal-lush:room:${slug}`]);
}

export function createRoomBooking(db: Pool, holdMinutes: number) {
  return {
    async availability(stay: Stay) {
      const { nights, checkIn } = validateStay(stay);
      const rooms = await candidates(db, stay);
      return {
        checkIn: stay.checkIn,
        checkOut: stay.checkOut,
        nights,
        results: rooms.filter((room) => compatibleRoom(room, nights)).map((room) => ({
          roomType: toSummary(room),
          unitsAvailable: room.units_available,
          nightlyPrices: nightlyBreakdown(checkIn, room.nightly_prices),
          total: priceTotal(room.nightly_prices),
        })),
      };
    },

    async quote(stay: Stay & { roomType: string }) {
      const { nights } = validateStay(stay);
      const [room] = await candidates(db, stay);
      if (!room || !compatibleRoom(room, nights)) throw new BookingError(409, "Room is unavailable for this stay");

      const id = randomUUID();
      const { rows } = await db.query<{ expires_at: Date }>(`
        INSERT INTO room_quotes (id, room_type_id, check_in, check_out, adults, children, nightly_prices, expires_at)
        VALUES ($1, $2, $3::date, $4::date, $5, $6, $7, CURRENT_TIMESTAMP + $8::integer * INTERVAL '1 minute')
        RETURNING expires_at
      `, [id, room.type_id, stay.checkIn, stay.checkOut, stay.adults, stay.children, room.nightly_prices, quoteMinutes]);
      const total = priceTotal(room.nightly_prices);
      return {
        id,
        expiresAt: rows[0].expires_at.toISOString(),
        lines: [{ label: `${room.name} × ${nights} ${nights === 1 ? "night" : "nights"}`, amount: total }],
        subtotal: total,
        taxes: [],
        total,
      };
    },

    async confirmHold(reference: string, staffId: string) {
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        const { rows: roomTypes } = await client.query<{ slug: string }>(`
          SELECT r.slug FROM room_holds h JOIN room_quotes q ON q.id = h.quote_id
          JOIN room_types r ON r.id = q.room_type_id
          WHERE h.reference = $1
        `, [reference]);
        if (!roomTypes[0]) throw new BookingError(409, "Room hold is unavailable");

        await lockRoomType(client, roomTypes[0].slug);
        const { rows: holds } = await client.query<{ confirmed_at: Date | null; active: boolean; nights: number }>(`
          SELECT h.confirmed_at, h.expires_at > clock_timestamp() AS active,
            q.check_out - q.check_in AS nights
          FROM room_holds h JOIN room_quotes q ON q.id = h.quote_id
          WHERE h.reference = $1 FOR UPDATE OF h
        `, [reference]);
        const hold = holds[0];
        if (!hold || (!hold.active && !hold.confirmed_at)) {
          throw new BookingError(409, "Room hold has expired or is unavailable");
        }
        if (hold.confirmed_at) {
          await client.query("COMMIT");
          return { reference, status: "confirmed" as const, confirmedAt: hold.confirmed_at.toISOString() };
        }

        const nights = await client.query(`
          UPDATE room_stay_nights n SET expires_at = NULL
          FROM room_units u
          WHERE n.hold_reference = $1 AND n.expires_at > clock_timestamp()
            AND u.id = n.room_unit_id AND u.status = 'active'
        `, [reference]);
        if (nights.rowCount !== hold.nights) {
          throw new BookingError(409, "The room is no longer reserved for the entire stay");
        }
        const { rows: confirmed } = await client.query<{ confirmed_at: Date }>(`
          WITH moment AS (SELECT clock_timestamp() AS ts)
          UPDATE room_holds SET confirmed_at = moment.ts, confirmed_by = $2
          FROM moment WHERE reference = $1 AND expires_at > moment.ts
          RETURNING confirmed_at
        `, [reference, staffId]);
        if (!confirmed[0]) throw new BookingError(409, "Room hold has expired");
        await client.query("INSERT INTO room_confirmation_emails (reference) VALUES ($1)", [reference]);

        await client.query("COMMIT");
        return { reference, status: "confirmed" as const, confirmedAt: confirmed[0].confirmed_at.toISOString() };
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },

    async hold(quoteId: string, guest: Guest, specialRequests: string | null, requestKey: string): Promise<Booking> {
      const idempotencyHash = hash(requestKey);
      const requestHash = hash(JSON.stringify({ quoteId, guest, specialRequests }));
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        const existing = await priorBooking(client, idempotencyHash, requestHash);
        if (existing) {
          await client.query("COMMIT");
          return existing;
        }

        const { rows } = await client.query<QuoteRow>(`
          SELECT r.slug AS room_type, q.check_in::text, q.check_out::text, q.adults, q.children,
            q.nightly_prices, q.expires_at <= clock_timestamp() AS expired
          FROM room_quotes q JOIN room_types r ON r.id = q.room_type_id
          WHERE q.id = $1 FOR UPDATE OF q
        `, [quoteId]);
        const quote = rows[0];
        const retry = await priorBooking(client, idempotencyHash, requestHash);
        if (retry) {
          await client.query("COMMIT");
          return retry;
        }
        if (!quote || quote.expired) throw new BookingError(409, "Quote is unavailable or expired");

        const stay = {
          roomType: quote.room_type, checkIn: quote.check_in, checkOut: quote.check_out,
          adults: quote.adults, children: quote.children,
        };
        await lockRoomType(client, stay.roomType);
        const { nights } = validateStay(stay);
        const [room] = await candidates(client, stay);
        if (!room || !compatibleRoom(room, nights)) throw new BookingError(409, "Room is unavailable for this stay");
        if (room.nightly_prices.some((rate, index) => rate !== quote.nightly_prices[index])) {
          throw new BookingError(409, "The room price has changed. Request a new quote");
        }

        const { rows: units } = await client.query<{ id: string }>(`
          SELECT u.id FROM room_units u
          WHERE u.room_type_id = $1 AND u.status = 'active' AND NOT EXISTS (
            SELECT 1 FROM room_stay_nights n
            WHERE n.room_unit_id = u.id AND n.stay_date >= $2::date AND n.stay_date < $3::date
              AND (n.expires_at IS NULL OR n.expires_at > CURRENT_TIMESTAMP)
          )
          ORDER BY u.id
          LIMIT 1
        `, [room.type_id, stay.checkIn, stay.checkOut]);
        if (!units[0]) throw new BookingError(409, "Room is unavailable for this stay");

        const { rows: timestamps } = await client.query<{ created_at: Date; expires_at: Date }>(`
          SELECT t AS created_at, t + $1::integer * INTERVAL '1 minute' AS expires_at
          FROM (SELECT clock_timestamp() AS t) clock
          WHERE EXISTS (SELECT 1 FROM room_quotes WHERE id = $2 AND expires_at > t)
        `, [holdMinutes, quoteId]);
        if (!timestamps[0]) throw new BookingError(409, "Quote has expired");

        const { created_at: created, expires_at: expires } = timestamps[0];
        const total = priceTotal(room.nightly_prices);
        const booking: Booking = {
          reference: `RL-${randomBytes(12).toString("hex").toUpperCase()}`,
          domain: "room", status: "hold",
          guest, total, amountDue: total, amountPaid: money(0),
          createdAt: created.toISOString(), holdExpiresAt: expires.toISOString(),
          items: [{ label: room.name, from: stay.checkIn, to: stay.checkOut, amount: total }],
        };

        const saved = await client.query(`
          INSERT INTO room_holds (reference, quote_id, idempotency_hash, request_hash, response, special_requests, expires_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING
        `, [booking.reference, quoteId, idempotencyHash, requestHash, booking, specialRequests, expires]);
        if (saved.rowCount !== 1) {
          const previous = await priorBooking(client, idempotencyHash, requestHash);
          if (!previous) throw new BookingError(409, "This quote already has a hold");
          await client.query("COMMIT");
          return previous;
        }

        const allocation = await client.query(`
          INSERT INTO room_stay_nights (room_unit_id, stay_date, hold_reference, expires_at)
          SELECT $1, $2::date + n, $4, $5
          FROM generate_series(0, ($3::date - $2::date) - 1) AS days(n)
          ON CONFLICT (room_unit_id, stay_date) DO UPDATE
          SET hold_reference = EXCLUDED.hold_reference, expires_at = EXCLUDED.expires_at
          WHERE room_stay_nights.expires_at <= CURRENT_TIMESTAMP
        `, [units[0].id, stay.checkIn, stay.checkOut, booking.reference, expires]);
        if (allocation.rowCount !== nights) throw new BookingError(409, "Room was just taken. Search again");
        await client.query("COMMIT");
        return booking;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
