import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Pool } from "pg";
import { problem } from "../auth/routes.ts";
import type { StaffUser } from "../auth/service.ts";
import { todayInIndia } from "../ops/db.ts";
import type { FrontDeskStore } from "../frontdesk/store.ts";

export type OwnerDashboardRoutes = {
  currentUser: (request: FastifyRequest) => Promise<StaffUser | null>;
  db: Pool;
  frontDesk: FrontDeskStore;
};

/** The owner and managers see the whole picture. */
export const canViewOwnerDashboard = (user: StaffUser) => user.role === "owner" || user.role === "manager";

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

export function createOwnerDashboard(routes: OwnerDashboardRoutes) {
  const { db } = routes;
  return {
    async summary(date?: string) {
      const today = await todayInIndia(db);
      const day = date ?? today;

      const { rows: typeRows } = await db.query<{ room_type: string; total: number; active: number; maintenance: number }>(`
        SELECT r.name AS room_type,
          count(*)::int AS total,
          count(*) FILTER (WHERE u.status = 'active')::int AS active,
          count(*) FILTER (WHERE u.status = 'maintenance')::int AS maintenance
        FROM room_units u JOIN room_types r ON r.id = u.room_type_id
        WHERE u.status <> 'retired'
        GROUP BY r.name, r.sort_order ORDER BY r.sort_order, r.name`);

      // Booked = confirmed nights on the day. Held = unconfirmed and still within its hold time.
      const { rows: dayRows } = await db.query<{ room_type: string; booked: number; held: number }>(`
        SELECT r.name AS room_type,
          count(DISTINCT n.room_unit_id) FILTER (WHERE n.expires_at IS NULL)::int AS booked,
          count(DISTINCT n.room_unit_id) FILTER (WHERE n.expires_at > now())::int AS held
        FROM room_stay_nights n
        JOIN room_units u ON u.id = n.room_unit_id
        JOIN room_types r ON r.id = u.room_type_id
        WHERE n.stay_date = $1::date AND u.status = 'active'
        GROUP BY r.name`, [day]);
      const dayByType = new Map(dayRows.map((r) => [r.room_type, r]));

      const roomTypes = typeRows.map((t) => {
        const d = dayByType.get(t.room_type);
        const booked = d?.booked ?? 0;
        const held = d?.held ?? 0;
        return {
          name: t.room_type,
          total: t.total,
          maintenance: t.maintenance,
          booked,
          held,
          available: Math.max(0, t.active - booked - held),
          occupancyPercent: pct(booked, t.active),
        };
      });

      const active = roomTypes.reduce((sum, t) => sum + (t.total - t.maintenance), 0);
      const booked = roomTypes.reduce((sum, t) => sum + t.booked, 0);
      const held = roomTypes.reduce((sum, t) => sum + t.held, 0);
      const available = roomTypes.reduce((sum, t) => sum + t.available, 0);
      const maintenance = roomTypes.reduce((sum, t) => sum + t.maintenance, 0);

      // Seven days ending on the chosen day.
      const { rows: trendRows } = await db.query<{ day: string; booked: number }>(`
        SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
          coalesce((SELECT count(DISTINCT n.room_unit_id)::int FROM room_stay_nights n
            JOIN room_units u ON u.id = n.room_unit_id
            WHERE n.stay_date = d.day AND n.expires_at IS NULL AND u.status = 'active'), 0) AS booked
        FROM generate_series($1::date - 6, $1::date, interval '1 day') AS d(day)
        ORDER BY d.day`, [day]);

      const { rows: [holds] } = await db.query<{ awaiting: number }>(
        "SELECT count(*)::int AS awaiting FROM room_holds WHERE confirmed_at IS NULL AND expires_at > now()",
      );

      const board = await routes.frontDesk.board(day);

      return {
        date: day,
        totals: {
          rooms: roomTypes.reduce((s, t) => s + t.total, 0),
          active,
          booked,
          held,
          available,
          maintenance,
          occupancyPercent: pct(booked, active),
          arrivals: board.arrivals.length,
          departures: board.departures.length,
          inHouse: board.inHouse.length,
          holdsAwaitingConfirmation: holds.awaiting,
        },
        trend: trendRows.map((r) => ({ date: r.day, occupancyPercent: pct(r.booked, active) })),
        roomTypes,
        arrivals: board.arrivals,
        departures: board.departures,
      };
    },
  };
}

export function registerOwnerDashboard(app: FastifyInstance, routes: OwnerDashboardRoutes) {
  const dashboard = createOwnerDashboard(routes);
  app.get<{ Querystring: { date?: string } }>("/api/v1/admin/dashboard/owner", {
    schema: { querystring: { type: "object", properties: { date: { type: "string", pattern: "^[0-9]{4}-[0-9]{2}-[0-9]{2}$" } } } },
  }, async (request, reply: FastifyReply) => {
    const user = await routes.currentUser(request);
    if (!user) return problem(reply, 401, "Sign in required");
    if (!canViewOwnerDashboard(user)) return problem(reply, 403, "Access denied");
    return reply.header("Cache-Control", "no-store").send(await dashboard.summary(request.query.date));
  });
}
