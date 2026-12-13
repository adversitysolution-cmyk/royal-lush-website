import type { FastifyInstance, FastifyReply } from "fastify";
import type { createRoomBooking } from "../booking/repository.ts";
import type { createRoomCalendar } from "../booking/calendar.ts";
import { canConfirmRoomHolds, canViewRoomUnits, SESSION_SECONDS, type createStaffAuth } from "./service.ts";

export type StaffRoutes = {
  auth: ReturnType<typeof createStaffAuth>;
  origin: string;
  secureCookie: boolean;
  summarizeRoomInventory: () => Promise<{ total: number; active: number; maintenance: number }>;
  listRoomUnits: () => Promise<unknown[]>;
  roomCalendar?: ReturnType<typeof createRoomCalendar>;
  confirmRoomHold?: ReturnType<typeof createRoomBooking>["confirmHold"];
};

export function readCookie(header: string | undefined, name: string) {
  const prefix = `${name}=`;
  const matches = header?.split(";").map((part) => part.trim()).filter((part) => part.startsWith(prefix));
  return matches?.length === 1 ? matches[0].slice(prefix.length) : undefined;
}

export function problem(reply: FastifyReply, status: number, title: string, detail?: string) {
  return reply.code(status).type("application/problem+json").send({
    type: "about:blank", title, status, ...(detail ? { detail } : {}),
  });
}

export const staffCookieName = (secure: boolean) => (secure ? "__Host-rl-staff" : "rl-staff-dev");

export function registerStaffRoutes(app: FastifyInstance, staff: StaffRoutes) {
  const cookieName = staffCookieName(staff.secureCookie);
  const cookieFlags = `Path=/; HttpOnly; SameSite=Strict${staff.secureCookie ? "; Secure" : ""}`;
  const setCookie = (value: string, seconds: number) =>
    `${cookieName}=${value}; ${cookieFlags}; Max-Age=${seconds}`;

  let loginStarts = 0;
  let loginWindowEnds = 0;
  let activeLogins = 0;

  app.post<{ Body: { email: string; password: string; otp: string } }>("/api/v1/auth/login", {
    schema: {
      body: {
        type: "object",
        required: ["email", "password", "otp"],
        properties: {
          email: { type: "string", maxLength: 254 },
          password: { type: "string", minLength: 1, maxLength: 256 },
          otp: { type: "string", pattern: "^[0-9]{6}$" },
        },
      },
    },
  }, async (request, reply) => {
    if (request.headers.origin !== staff.origin) return problem(reply, 403, "Origin not allowed");
    const now = Date.now();
    if (now >= loginWindowEnds) {
      loginStarts = 0;
      loginWindowEnds = now + 60_000;
    }
    if (activeLogins >= 2 || loginStarts >= 12) {
      reply.header("Retry-After", activeLogins >= 2 ? 1 : Math.ceil((loginWindowEnds - now) / 1_000));
      return problem(reply, 429, "Too many sign-in attempts");
    }

    loginStarts += 1;
    activeLogins += 1;
    try {
      const previous = readCookie(request.headers.cookie, cookieName);
      const result = await staff.auth.login(request.body.email, request.body.password, request.body.otp, previous);
      if (!result) return problem(reply, 401, "Invalid sign-in details");
      return reply.header("Set-Cookie", setCookie(result.token, SESSION_SECONDS)).send(result.user);
    } finally {
      activeLogins -= 1;
    }
  });

  app.post("/api/v1/auth/logout", async (request, reply) => {
    if (request.headers.origin !== staff.origin) return problem(reply, 403, "Origin not allowed");
    await staff.auth.logout(readCookie(request.headers.cookie, cookieName));
    return reply.header("Set-Cookie", setCookie("", 0)).code(204).send();
  });

  app.get("/api/v1/auth/me", async (request, reply) => {
    const user = await staff.auth.getUser(readCookie(request.headers.cookie, cookieName));
    if (!user) return problem(reply, 401, "Sign in required");
    return reply.send(user);
  });

  app.get("/api/v1/admin/dashboard", async (request, reply) => {
    const user = await staff.auth.getUser(readCookie(request.headers.cookie, cookieName));
    if (!user) return problem(reply, 401, "Sign in required");
    const roomInventory = canViewRoomUnits(user) ? await staff.summarizeRoomInventory() : null;
    return reply.send({ roomInventory });
  });

  const roomCalendar = staff.roomCalendar;
  if (roomCalendar) {
    app.get<{ Querystring: { from: string; to: string } }>("/api/v1/admin/calendar", {
      schema: {
        querystring: {
          type: "object",
          required: ["from", "to"],
          properties: {
            from: { type: "string", minLength: 10, maxLength: 10 },
            to: { type: "string", minLength: 10, maxLength: 10 },
          },
        },
      },
    }, async (request, reply) => {
      const user = await staff.auth.getUser(readCookie(request.headers.cookie, cookieName));
      if (!user) return problem(reply, 401, "Sign in required");
      if (!canViewRoomUnits(user)) return problem(reply, 403, "Access denied");
      return reply.send(await roomCalendar(request.query.from, request.query.to));
    });
  }

  const confirmRoomHold = staff.confirmRoomHold;
  if (confirmRoomHold) {
    app.post<{ Params: { reference: string } }>("/api/v1/admin/bookings/:reference/confirm", {
      schema: {
        params: {
          type: "object",
          required: ["reference"],
          properties: { reference: { type: "string", pattern: "^RL-[0-9A-F]{24}$" } },
        },
      },
    }, async (request, reply) => {
      if (request.headers.origin !== staff.origin) return problem(reply, 403, "Origin not allowed");
      const user = await staff.auth.getUser(readCookie(request.headers.cookie, cookieName));
      if (!user) return problem(reply, 401, "Sign in required");
      if (!canConfirmRoomHolds(user)) return problem(reply, 403, "Access denied");
      return reply.send(await confirmRoomHold(request.params.reference, user.id));
    });
  }

  app.get("/api/v1/admin/room-units", async (request, reply) => {
    const user = await staff.auth.getUser(readCookie(request.headers.cookie, cookieName));
    if (!user) return problem(reply, 401, "Sign in required");
    if (!canViewRoomUnits(user)) return problem(reply, 403, "Access denied");
    return reply.send({ data: await staff.listRoomUnits() });
  });
}
