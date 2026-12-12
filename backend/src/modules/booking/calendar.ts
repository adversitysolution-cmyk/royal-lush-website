import type { Pool } from "pg";
import { calendarDays } from "./rules.ts";

type CalendarRow = {
  unit_code: string;
  room_type: string;
  unit_status: "active" | "maintenance";
  from_date: string | null;
  to_date: string | null;
  reference: string | null;
  kind: "hold" | "blocked" | "booking";
};

export function createRoomCalendar(db: Pool) {
  return async (from: string, to: string) => {
    calendarDays(from, to);
    const { rows } = await db.query<CalendarRow>(`
      SELECT u.code AS unit_code, r.name AS room_type, u.status AS unit_status,
        n.stay_date::text AS from_date, (n.stay_date + 1)::text AS to_date,
        n.hold_reference AS reference,
        CASE
          WHEN n.hold_reference IS NULL THEN 'blocked'
          WHEN n.expires_at IS NULL THEN 'booking'
          ELSE 'hold'
        END AS kind
      FROM room_units u
      JOIN room_types r ON r.id = u.room_type_id
      LEFT JOIN room_stay_nights n ON n.room_unit_id = u.id
        AND n.stay_date >= $1::date AND n.stay_date < $2::date
        AND (n.expires_at IS NULL OR n.expires_at > CURRENT_TIMESTAMP)
      WHERE u.status <> 'retired'
      ORDER BY r.sort_order, r.slug, u.code, n.stay_date
    `, [from, to]);

    const rooms = new Map<string, {
      unitCode: string;
      roomType: string;
      status: CalendarRow["unit_status"];
      entries: Array<{ from: string; to: string; kind: CalendarRow["kind"]; reference: string | null }>;
    }>();
    for (const row of rows) {
      let room = rooms.get(row.unit_code);
      if (!room) {
        room = { unitCode: row.unit_code, roomType: row.room_type, status: row.unit_status, entries: [] };
        rooms.set(row.unit_code, room);
      }
      if (!row.from_date || !row.to_date) continue;

      const last = room.entries.at(-1);
      if (last?.reference === row.reference && last.kind === row.kind && last.to === row.from_date) {
        last.to = row.to_date;
      } else {
        room.entries.push({
          from: row.from_date,
          to: row.to_date,
          kind: row.kind,
          reference: row.reference,
        });
      }
    }

    return { rooms: [...rooms.values()] };
  };
}
