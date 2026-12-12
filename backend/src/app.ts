import Fastify from "fastify";
import type { createCatalogue } from "./modules/rooms/catalogue.ts";
import { registerStaffRoutes, type StaffRoutes } from "./modules/auth/routes.ts";

const roomSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function buildApp(catalogue: ReturnType<typeof createCatalogue>, staff?: StaffRoutes) {
  const app = Fastify({
    disableRequestLogging: true,
    trustProxy: false,
    bodyLimit: 16_384,
    requestTimeout: 10_000,
  });

  app.addHook("onSend", async (request, reply, payload) => {
    if (/^\/api\/v1\/(auth|admin)(?:[/?]|$)/.test(request.url)) reply.header("Cache-Control", "no-store");
    reply.header("X-Content-Type-Options", "nosniff");
    return payload;
  });

  app.setNotFoundHandler((_request, reply) => {
    return reply.code(404).type("application/problem+json").send({
      type: "about:blank",
      title: "Not Found",
      status: 404,
    });
  });

  app.setErrorHandler((error, request, reply) => {
    const candidate = (error as { statusCode?: number }).statusCode ?? 500;
    const status = candidate >= 400 && candidate < 500 ? candidate : 500;
    if (status === 500) {
      console.error("API request failed", { requestId: request.id });
    }
    return reply.code(status).type("application/problem+json").send({
      type: "about:blank",
      title: status === 500 ? "Internal Server Error" : "Request rejected",
      status,
    });
  });

  app.get("/api/v1/rooms", async (_request, reply) => {
    const data = await catalogue.list();
    return reply.header("Cache-Control", "public, max-age=60").send({ data });
  });

  app.get<{ Params: { slug: string } }>("/api/v1/rooms/:slug", async (request, reply) => {
    const { slug } = request.params;
    if (slug.length > 80 || !roomSlug.test(slug)) return reply.callNotFound();

    const room = await catalogue.get(slug);
    if (!room) return reply.callNotFound();

    return reply.header("Cache-Control", "public, max-age=60").send(room);
  });

  if (staff) registerStaffRoutes(app, staff);

  return app;
}
