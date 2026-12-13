import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { problem } from "../auth/routes.ts";
import type { StaffUser } from "../auth/service.ts";
import type { EventStore } from "./events.ts";
import { EVENT_STATUSES, EVENT_TYPES } from "./events.ts";
import type { PoolStore } from "./pool.ts";
import {
  METHODS, OpsError, canCollectPayments, canEnquireEvents, canManageEvents, canManagePool, canViewOps,
  type Method, type Role,
} from "./rules.ts";

export type OpsRoutes = {
  origin: string;
  currentUser: (request: FastifyRequest) => Promise<StaffUser | null>;
  pool: PoolStore;
  events: EventStore;
};

const date = { type: "string", minLength: 10, maxLength: 10 };
const slug = { type: "string", minLength: 1, maxLength: 80, pattern: "^[a-z0-9]+(-[a-z0-9]+)*$" };
const reference = { type: "string", pattern: "^(PP|EV)-[0-9A-HJ-NP-Z]{6}$" };
const money = { type: "integer", minimum: 1, maximum: 100_000_000 };
const method = { type: "string", enum: METHODS };
const count = { type: "integer", minimum: 0, maximum: 500 };
const text = (max: number) => ({ type: "string", maxLength: max });
const contact = {
  type: "object",
  required: ["name", "email", "phone"],
  properties: {
    name: { type: "string", minLength: 1, maxLength: 120 },
    email: { type: "string", minLength: 3, maxLength: 254 },
    phone: { type: "string", minLength: 6, maxLength: 20 },
  },
};

function run<T>(reply: FastifyReply, work: () => Promise<T>, status = 200) {
  return work().then(
    (data) => reply.code(status).send(data),
    (error: unknown) => {
      if (error instanceof OpsError) return problem(reply, error.statusCode, error.title, error.detail);
      throw error;
    },
  );
}

export function registerOpsRoutes(app: FastifyInstance, ops: OpsRoutes) {
  // Every change is checked against the staff origin before validation or sign-in.
  app.addHook("onRequest", async (request, reply) => {
    if (request.method === "GET" || !/^\/api\/v1\/admin\/(pool|events)(\/|$)/.test(request.url)) return;
    if (request.headers.origin !== ops.origin) return problem(reply, 403, "Origin not allowed");
  });

  /** Returns the signed-in user when allowed, or sends the error and returns null. */
  async function allow(request: FastifyRequest, reply: FastifyReply, permission: (role: Role) => boolean): Promise<StaffUser | null> {
    const user = await ops.currentUser(request);
    if (!user) {
      problem(reply, 401, "Sign in required");
      return null;
    }
    if (!permission(user.role)) {
      problem(reply, 403, "Access denied");
      return null;
    }
    return user;
  }

  // ---------- Pool ----------
  app.get("/api/v1/admin/pool/products", async (request, reply) => {
    if (!(await allow(request, reply, canViewOps))) return;
    return run(reply, () => ops.pool.products().then((data) => ({ data })));
  });

  app.get("/api/v1/admin/pool/slots", async (request, reply) => {
    if (!(await allow(request, reply, canViewOps))) return;
    return run(reply, () => ops.pool.slots().then((data) => ({ data })));
  });

  app.get<{ Querystring: { from: string; days?: number } }>("/api/v1/admin/pool", {
    schema: {
      querystring: {
        type: "object",
        required: ["from"],
        properties: { from: date, days: { type: "integer", minimum: 1, maximum: 31, default: 7 } },
      },
    },
  }, async (request, reply) => {
    if (!(await allow(request, reply, canViewOps))) return;
    return run(reply, () => ops.pool.grid(request.query.from, request.query.days ?? 7));
  });

  app.post<{ Body: Record<string, unknown> }>("/api/v1/admin/pool/reservations", {
    schema: {
      body: {
        type: "object",
        required: ["productSlug", "slotSlug", "visitDate", "guest"],
        additionalProperties: false,
        properties: {
          productSlug: slug,
          slotSlug: slug,
          visitDate: date,
          adults: count,
          children: count,
          partyGuests: { type: ["integer", "null"], minimum: 1, maximum: 500 },
          guest: contact,
          notes: text(1000),
          payment: { type: ["object", "null"], required: ["amount", "method"], properties: { amount: money, method } },
        },
      },
    },
  }, async (request, reply) => {
    const user = await allow(request, reply, canManagePool);
    if (!user) return;
    const b = request.body as never as {
      productSlug: string; slotSlug: string; visitDate: string; adults?: number; children?: number; partyGuests?: number | null;
      guest: { name: string; email: string; phone: string }; notes?: string; payment?: { amount: number; method: Method } | null;
    };
    if (b.payment && !canCollectPayments(user.role)) {
      return problem(reply, 403, "Access denied", "Only reception or accounts can record payments.");
    }
    return run(reply, () => ops.pool.create({
      productSlug: b.productSlug,
      slotSlug: b.slotSlug,
      visitDate: b.visitDate,
      adults: b.adults ?? 0,
      children: b.children ?? 0,
      partyGuests: b.partyGuests ?? null,
      guest: b.guest,
      notes: b.notes,
      payment: b.payment ?? null,
    }, user), 201);
  });

  app.patch<{ Params: { reference: string }; Body: Record<string, unknown> }>("/api/v1/admin/pool/reservations/:reference", {
    schema: {
      params: { type: "object", required: ["reference"], properties: { reference } },
      body: {
        type: "object",
        additionalProperties: false,
        properties: {
          visitDate: date,
          slotSlug: slug,
          status: { type: "string", enum: ["confirmed", "completed", "cancelled", "no_show"] },
          notes: text(1000),
        },
      },
    },
  }, async (request, reply) => {
    const user = await allow(request, reply, canManagePool);
    if (!user) return;
    return run(reply, () => ops.pool.update(request.params.reference, request.body as never, user));
  });

  app.post<{ Params: { reference: string }; Body: { amount: number; method: Method } }>("/api/v1/admin/pool/reservations/:reference/payments", {
    schema: {
      params: { type: "object", required: ["reference"], properties: { reference } },
      body: { type: "object", required: ["amount", "method"], additionalProperties: false, properties: { amount: money, method } },
    },
  }, async (request, reply) => {
    const user = await allow(request, reply, canCollectPayments);
    if (!user) return;
    return run(reply, () => ops.pool.recordPayment(request.params.reference, request.body, user));
  });

  // ---------- Events ----------
  app.get("/api/v1/admin/events/venues", async (request, reply) => {
    if (!(await allow(request, reply, canViewOps))) return;
    return run(reply, () => ops.events.venues().then((data) => ({ data })));
  });

  app.get("/api/v1/admin/events/packages", async (request, reply) => {
    if (!(await allow(request, reply, canViewOps))) return;
    return run(reply, () => ops.events.packages().then((data) => ({ data })));
  });

  app.get<{ Querystring: { from?: string; to?: string; status?: string; venue?: string } }>("/api/v1/admin/events", {
    schema: {
      querystring: {
        type: "object",
        properties: {
          from: date,
          to: date,
          status: { type: "string", enum: EVENT_STATUSES },
          venue: slug,
        },
      },
    },
  }, async (request, reply) => {
    if (!(await allow(request, reply, canViewOps))) return;
    const q = request.query;
    return run(reply, () => ops.events.list({ from: q.from, to: q.to, status: q.status, venueSlug: q.venue }).then((data) => ({ data })));
  });

  app.post<{ Body: Record<string, unknown> }>("/api/v1/admin/events", {
    schema: {
      body: {
        type: "object",
        required: ["title", "eventType", "packageSlug", "venueSlug", "startDate", "endDate", "guestCount", "status", "client"],
        additionalProperties: false,
        properties: {
          title: { type: "string", minLength: 1, maxLength: 160 },
          eventType: { type: "string", enum: EVENT_TYPES },
          packageSlug: slug,
          venueSlug: slug,
          startDate: date,
          endDate: date,
          guestCount: { type: "integer", minimum: 1, maximum: 5000 },
          status: { type: "string", enum: EVENT_STATUSES },
          client: contact,
          roomsBlocked: count,
          resources: { type: "array", maxItems: 30, items: text(120) },
          timeline: { type: "object", additionalProperties: text(60) },
          notes: text(2000),
        },
      },
    },
  }, async (request, reply) => {
    const body = request.body as never as Parameters<EventStore["create"]>[0];
    const user = await allow(request, reply, (role) => (body.status === "enquiry" ? canEnquireEvents(role) : canManageEvents(role)));
    if (!user) return;
    return run(reply, () => ops.events.create(body, user), 201);
  });

  app.patch<{ Params: { reference: string }; Body: Record<string, unknown> }>("/api/v1/admin/events/:reference", {
    schema: {
      params: { type: "object", required: ["reference"], properties: { reference } },
      body: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string", minLength: 1, maxLength: 160 },
          eventType: { type: "string", enum: EVENT_TYPES },
          packageSlug: slug,
          venueSlug: slug,
          startDate: date,
          endDate: date,
          guestCount: { type: "integer", minimum: 1, maximum: 5000 },
          status: { type: "string", enum: EVENT_STATUSES },
          client: { type: "object", additionalProperties: false, properties: { name: { type: "string", maxLength: 120 }, email: { type: "string", maxLength: 254 }, phone: { type: "string", maxLength: 20 } } },
          roomsBlocked: count,
          resources: { type: "array", maxItems: 30, items: text(120) },
          timeline: { type: "object", additionalProperties: text(60) },
          notes: text(2000),
        },
      },
    },
  }, async (request, reply) => {
    const user = await allow(request, reply, canManageEvents);
    if (!user) return;
    return run(reply, () => ops.events.update(request.params.reference, request.body as never, user));
  });

  app.post<{ Params: { reference: string }; Body: { amount: number; method: Method } }>("/api/v1/admin/events/:reference/payments", {
    schema: {
      params: { type: "object", required: ["reference"], properties: { reference } },
      body: { type: "object", required: ["amount", "method"], additionalProperties: false, properties: { amount: money, method } },
    },
  }, async (request, reply) => {
    const user = await allow(request, reply, canCollectPayments);
    if (!user) return;
    return run(reply, () => ops.events.recordPayment(request.params.reference, request.body, user));
  });
}
