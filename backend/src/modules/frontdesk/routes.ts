import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { problem } from "../auth/routes.ts";
import type { StaffUser } from "../auth/service.ts";
import { FrontDeskError, HOUSEKEEPING, type FrontDeskStore, type Housekeeping } from "./store.ts";

export type FrontDeskRoutes = {
  origin: string;
  currentUser: (request: FastifyRequest) => Promise<StaffUser | null>;
  store: FrontDeskStore;
};

/** Reception runs the front desk. Managers and the owner can do the same. Accounts cannot. */
export function canUseFrontDesk(user: StaffUser) {
  return user.role === "owner" || user.role === "manager" || user.role === "reception";
}

const date = { type: "string", pattern: "^[0-9]{4}-[0-9]{2}-[0-9]{2}$", minLength: 10, maxLength: 10 };
const reference = { type: "string", pattern: "^RL-[0-9A-F]{24}$" };
const roomCode = { type: "string", minLength: 1, maxLength: 20, pattern: "^[A-Za-z0-9-]+$" };

function fail(reply: FastifyReply, error: unknown): FastifyReply {
  if (error instanceof FrontDeskError) return problem(reply, error.statusCode, error.title, error.detail);
  throw error;
}

export function registerFrontDesk(app: FastifyInstance, frontDesk: FrontDeskRoutes) {
  app.addHook("onRequest", async (request, reply) => {
    if (request.method === "GET" || !request.url.startsWith("/api/v1/frontdesk")) return;
    if (request.headers.origin !== frontDesk.origin) return problem(reply, 403, "Origin not allowed");
  });

  async function allow(request: FastifyRequest, reply: FastifyReply): Promise<StaffUser | null> {
    const user = await frontDesk.currentUser(request);
    if (!user) {
      problem(reply, 401, "Sign in required");
      return null;
    }
    if (!canUseFrontDesk(user)) {
      problem(reply, 403, "Access denied");
      return null;
    }
    return user;
  }

  app.get<{ Querystring: { date?: string } }>("/api/v1/frontdesk", {
    schema: { querystring: { type: "object", properties: { date } } },
  }, async (request, reply) => {
    const user = await allow(request, reply);
    if (!user) return reply;
    try {
      return reply.header("Cache-Control", "no-store").send(await frontDesk.store.board(request.query.date));
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.post<{ Params: { reference: string } }>("/api/v1/frontdesk/stays/:reference/check-in", {
    schema: { params: { type: "object", required: ["reference"], properties: { reference } } },
  }, async (request, reply) => {
    const user = await allow(request, reply);
    if (!user) return reply;
    try {
      return reply.header("Cache-Control", "no-store").send(await frontDesk.store.checkIn(request.params.reference, user));
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.post<{ Params: { reference: string } }>("/api/v1/frontdesk/stays/:reference/check-out", {
    schema: { params: { type: "object", required: ["reference"], properties: { reference } } },
  }, async (request, reply) => {
    const user = await allow(request, reply);
    if (!user) return reply;
    try {
      return reply.header("Cache-Control", "no-store").send(await frontDesk.store.checkOut(request.params.reference, user));
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.post<{ Params: { code: string }; Body: { status: Housekeeping } }>("/api/v1/frontdesk/rooms/:code/housekeeping", {
    schema: {
      params: { type: "object", required: ["code"], properties: { code: roomCode } },
      body: {
        type: "object",
        required: ["status"],
        additionalProperties: false,
        properties: { status: { type: "string", enum: [...HOUSEKEEPING] } },
      },
    },
  }, async (request, reply) => {
    const user = await allow(request, reply);
    if (!user) return reply;
    try {
      return reply.header("Cache-Control", "no-store").send(
        await frontDesk.store.setHousekeeping(request.params.code, request.body.status, user),
      );
    } catch (error) {
      return fail(reply, error);
    }
  });
}
