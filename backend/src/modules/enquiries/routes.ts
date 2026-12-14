import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { problem } from "../auth/routes.ts";
import type { StaffUser } from "../auth/service.ts";
import type { EnquiryStore } from "./store.ts";

export type EnquiryRoutes = {
  origin: string;
  currentUser: (request: FastifyRequest) => Promise<StaffUser | null>;
  store: EnquiryStore;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[+\d][\d\s()-]{6,}$/;

/** Team members who follow up on enquiries. */
export const canReadEnquiries = (user: StaffUser) =>
  user.role === "owner" || user.role === "manager" || user.role === "reception";

export function registerEnquiries(app: FastifyInstance, routes: EnquiryRoutes) {
  app.addHook("onRequest", async (request, reply) => {
    if (request.method !== "PATCH" || !request.url.startsWith("/api/v1/admin/enquiries")) return;
    if (request.headers.origin !== routes.origin) return problem(reply, 403, "Origin not allowed");
  });

  app.post<{ Body: Record<string, unknown> }>("/api/v1/enquiries", {
    config: { rateLimit: false },
    schema: {
      body: {
        type: "object",
        required: ["kind", "name", "email"],
        additionalProperties: false,
        properties: {
          kind: { type: "string", enum: ["contact", "pool", "banquet"] },
          name: { type: "string", minLength: 1, maxLength: 120 },
          email: { type: "string", minLength: 3, maxLength: 254 },
          phone: { type: "string", maxLength: 20 },
          subject: { type: "string", maxLength: 200 },
          message: { type: "string", maxLength: 2000 },
          details: { type: "object", maxProperties: 20 },
          // Hidden from people; robots tend to fill it in.
          website: { type: "string", maxLength: 200 },
        },
      },
    },
  }, async (request: FastifyRequest<{ Body: Record<string, any> }>, reply: FastifyReply) => {
    const body = request.body;
    // A filled-in hidden field means a robot: accept quietly, store nothing.
    if (body.website) return reply.code(201).send({ received: true });
    if (!EMAIL.test(String(body.email).trim())) return problem(reply, 422, "Check your email address");
    if (body.phone && !PHONE.test(String(body.phone).trim())) return problem(reply, 422, "Check your phone number");
    if (body.kind === "contact" && !String(body.message ?? "").trim()) return problem(reply, 422, "Please write your message");
    const { id } = await routes.store.save({
      kind: body.kind, name: body.name, email: body.email, phone: body.phone, subject: body.subject,
      message: body.message, details: body.details,
    });
    return reply.code(201).send({ received: true, id });
  });

  app.get<{ Querystring: { limit?: number } }>("/api/v1/admin/enquiries", {
    schema: { querystring: { type: "object", properties: { limit: { type: "integer", minimum: 1, maximum: 200 } } } },
  }, async (request, reply) => {
    const user = await routes.currentUser(request);
    if (!user) return problem(reply, 401, "Sign in required");
    if (!canReadEnquiries(user)) return problem(reply, 403, "Access denied");
    return reply.header("Cache-Control", "no-store").send({ data: await routes.store.latest(request.query.limit ?? 100) });
  });

  app.patch<{ Params: { id: string }; Body: { handled: boolean } }>("/api/v1/admin/enquiries/:id", {
    schema: {
      params: { type: "object", required: ["id"], properties: { id: { type: "string", pattern: "^[0-9a-f-]{36}$" } } },
      body: { type: "object", required: ["handled"], additionalProperties: false, properties: { handled: { type: "boolean" } } },
    },
  }, async (request, reply) => {
    const user = await routes.currentUser(request);
    if (!user) return problem(reply, 401, "Sign in required");
    if (!canReadEnquiries(user)) return problem(reply, 403, "Access denied");
    const updated = await routes.store.setHandled(request.params.id, request.body.handled);
    if (!updated) return problem(reply, 404, "Enquiry not found");
    return reply.header("Cache-Control", "no-store").send(updated);
  });
}
