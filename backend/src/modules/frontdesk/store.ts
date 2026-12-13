import type { Pool, PoolClient } from "pg";
import { audit, todayInIndia, withTransaction } from "../ops/db.ts";
import type { StaffUser } from "../auth/service.ts";

export const HOUSEKEEPING = ["clean", "dirty", "cleaning"] as const;
export type Housekeeping = (typeof HOUSEKEEPING)[number];

export class FrontDeskError extends Error {
  statusCode: number;
  title: string;
  detail?: string;
  constructor(statusCode: number, title: string, detail?: string) {
    super(title);
    this.statusCode = statusCode;
    this.title = title;
    this.detail = detail;
  }
}

type Stay = {
  reference: string;
  guest: { name: string; email: string; phone: string };
  roomCode: string;
  roomType: string;
  checkIn: string;
  checkOut: string;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  total: unknown;
  amountDue: unknown;
};

type StayRow = {
  reference: string;
  response: { guest: Stay["guest"]; total: unknown; amountDue: unknown };
  checked_in_at: Date | null;
  checked_out_at: Date | null;
  check_in: string;
  check_out: string;
  room_code: string;
  room_type: string;
  room_status: string;
  housekeeping: Housekeeping;
};

const STAY_SELECT = `
  SELECT h.reference, h.response, h.checked_in_at, h.checked_out_at,
    min(n.stay_date)::text AS check_in, (max(n.stay_date) + 1)::text AS check_out,
    min(u.code) AS room_code, min(r.name) AS room_type,
    min(u.status) AS room_status, min(u.housekeeping) AS housekeeping
  FROM room_holds h
  JOIN room_stay_nights n ON n.hold_reference = h.reference
  JOIN room_units u ON u.id = n.room_unit_id
  JOIN room_types r ON r.id = u.room_type_id
  WHERE h.confirmed_at IS NOT NULL
`;
const STAY_GROUP = "GROUP BY h.reference, h.response, h.checked_in_at, h.checked_out_at";

function toStay(row: StayRow): Stay {
  return {
    reference: row.reference,
    guest: row.response.guest,
    roomCode: row.room_code,
    roomType: row.room_type,
    checkIn: row.check_in,
    checkOut: row.check_out,
    checkedInAt: row.checked_in_at?.toISOString() ?? null,
    checkedOutAt: row.checked_out_at?.toISOString() ?? null,
    total: row.response.total,
    amountDue: row.response.amountDue,
  };
}

async function loadStay(client: PoolClient | Pool, reference: string): Promise<StayRow & { today?: string }> {
  const { rows } = await client.query<StayRow>(`${STAY_SELECT} AND h.reference = $1 ${STAY_GROUP}`, [reference]);
  if (!rows[0]) throw new FrontDeskError(404, "Booking not found");
  return rows[0];
}

export function createFrontDeskStore(db: Pool) {
  return {
    async board(date?: string) {
      const today = await todayInIndia(db);
      const day = date ?? today;

      // Arrivals include guests who are late but still expected (check-out not yet passed).
      const { rows: arrivalRows } = await db.query<StayRow>(`
        ${STAY_SELECT} AND h.checked_out_at IS NULL AND h.checked_in_at IS NULL ${STAY_GROUP}
        HAVING min(n.stay_date) <= $1::date AND max(n.stay_date) + 1 > $1::date
        ORDER BY min(n.stay_date), min(u.code)
      `, [day]);
      const { rows: departureRows } = await db.query<StayRow>(`
        ${STAY_SELECT} AND h.checked_in_at IS NOT NULL AND h.checked_out_at IS NULL ${STAY_GROUP}
        HAVING max(n.stay_date) + 1 = $1::date
        ORDER BY min(u.code)
      `, [day]);
      const { rows: inHouseRows } = await db.query<StayRow>(`
        ${STAY_SELECT} AND h.checked_in_at IS NOT NULL AND h.checked_out_at IS NULL ${STAY_GROUP}
        ORDER BY min(u.code)
      `);

      const { rows: units } = await db.query<{
        code: string; room_type: string; floor: string | null; status: string; housekeeping: Housekeeping; occupied_by: string | null;
      }>(`
        SELECT u.code, r.name AS room_type, u.floor, u.status, u.housekeeping,
          (SELECT h.reference FROM room_stay_nights n JOIN room_holds h ON h.reference = n.hold_reference
            WHERE n.room_unit_id = u.id AND n.stay_date = $1::date AND h.checked_in_at IS NOT NULL
              AND h.checked_out_at IS NULL LIMIT 1) AS occupied_by
        FROM room_units u JOIN room_types r ON r.id = u.room_type_id
        WHERE u.status <> 'retired'
        ORDER BY r.sort_order, u.code
      `, [day]);

      return {
        date: day,
        today,
        arrivals: arrivalRows.map(toStay),
        departures: departureRows.map(toStay),
        inHouse: inHouseRows.map(toStay),
        rooms: units.map((unit) => ({
          code: unit.code,
          roomType: unit.room_type,
          floor: unit.floor,
          status: unit.status,
          housekeeping: unit.housekeeping,
          occupiedBy: unit.occupied_by,
        })),
      };
    },

    async checkIn(reference: string, actor: StaffUser) {
      return withTransaction(db, async (client) => {
        const { rows: locked } = await client.query<{ reference: string }>(
          "SELECT reference FROM room_holds WHERE reference = $1 AND confirmed_at IS NOT NULL FOR UPDATE",
          [reference],
        );
        if (!locked[0]) throw new FrontDeskError(409, "Booking is not confirmed");
        const row = await loadStay(client, reference);
        const today = await todayInIndia(client);

        if (row.checked_out_at) throw new FrontDeskError(409, "Guest has already checked out");
        if (row.checked_in_at) throw new FrontDeskError(409, "Guest is already checked in");
        if (row.check_out <= today) throw new FrontDeskError(409, "This stay has ended");
        if (row.check_in > today) throw new FrontDeskError(409, "Check-in opens on the arrival date", `Arrival is ${row.check_in}`);
        if (row.room_status !== "active") throw new FrontDeskError(409, "Room is under maintenance");
        if (row.housekeeping !== "clean") throw new FrontDeskError(409, "Room is not ready", "Mark the room clean before check-in");

        await client.query(
          "UPDATE room_holds SET checked_in_at = clock_timestamp(), checked_in_by = $2 WHERE reference = $1",
          [reference, actor.id],
        );
        await audit(client, actor, "stay.check_in", "room_hold", { reference, room: row.room_code });
        return toStay({ ...(await loadStay(client, reference)) });
      });
    },

    async checkOut(reference: string, actor: StaffUser) {
      return withTransaction(db, async (client) => {
        const { rows: locked } = await client.query<{ reference: string }>(
          "SELECT reference FROM room_holds WHERE reference = $1 AND confirmed_at IS NOT NULL FOR UPDATE",
          [reference],
        );
        if (!locked[0]) throw new FrontDeskError(409, "Booking is not confirmed");
        const row = await loadStay(client, reference);
        if (row.checked_out_at) throw new FrontDeskError(409, "Guest has already checked out");
        if (!row.checked_in_at) throw new FrontDeskError(409, "Guest is not checked in");

        await client.query(
          "UPDATE room_holds SET checked_out_at = clock_timestamp(), checked_out_by = $2 WHERE reference = $1",
          [reference, actor.id],
        );
        await client.query(`
          UPDATE room_units SET housekeeping = 'dirty'
          WHERE id IN (SELECT room_unit_id FROM room_stay_nights WHERE hold_reference = $1 LIMIT 1)
        `, [reference]);
        await audit(client, actor, "stay.check_out", "room_hold", { reference, room: row.room_code });
        return toStay({ ...(await loadStay(client, reference)) });
      });
    },

    async setHousekeeping(code: string, status: Housekeeping, actor: StaffUser) {
      return withTransaction(db, async (client) => {
        const { rows } = await client.query<{ code: string }>(
          "UPDATE room_units SET housekeeping = $2 WHERE code = $1 AND status <> 'retired' RETURNING code",
          [code, status],
        );
        if (!rows[0]) throw new FrontDeskError(404, "Room not found");
        await audit(client, actor, "room.housekeeping", "room_unit", { code, status });
        return { code, housekeeping: status };
      });
    },
  };
}

export type FrontDeskStore = ReturnType<typeof createFrontDeskStore>;
