import Fastify from "fastify";
import type { createCatalogue } from "./modules/rooms/catalogue.ts";
import { registerStaffRoutes, type StaffRoutes } from "./modules/auth/routes.ts";
import { registerOpsRoutes, type OpsRoutes } from "./modules/ops/routes.ts";
import { registerFrontDesk, type FrontDeskRoutes } from "./modules/frontdesk/routes.ts";
import { registerCms, type CmsRoutes } from "./modules/cms/routes.ts";
import { registerEnquiries, type EnquiryRoutes } from "./modules/enquiries/routes.ts";
import { registerOwnerDashboard, type OwnerDashboardRoutes } from "./modules/dashboard/owner.ts";

import { registerRoomBooking } from "./modules/booking/routes.ts";
import { BookingError } from "./modules/booking/rules.ts";
import type { createRoomBooking } from "./modules/booking/repository.ts";

type BookingRoutes = { store: ReturnType<typeof createRoomBooking>; origin: string };

const roomSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function buildApp(catalogue: ReturnType<typeof createCatalogue>, staff?: StaffRoutes, booking?: BookingRoutes, ops?: OpsRoutes, frontDesk?: FrontDeskRoutes, cms?: CmsRoutes, enquiries?: EnquiryRoutes, dashboard?: OwnerDashboardRoutes) {
  const app = Fastify({
    disableRequestLogging: true,
    trustProxy: false,
    bodyLimit: 16_384,
    requestTimeout: 10_000,
  });

  app.addHook("onSend", async (request, reply, payload) => {
    if (/^\/api\/v1\/(auth|admin|availability|quotes|bookings)(?:[/?]|$)/.test(request.url)) reply.header("Cache-Control", "no-store");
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
    if (error instanceof BookingError) {
      return reply.code(error.statusCode).type("application/problem+json").send({
        type: "about:blank", title: error.message, status: error.statusCode,
      });
    }
    if (request.url.startsWith("/api/v1/availability") || request.url.startsWith("/api/v1/quotes") || request.url.startsWith("/api/v1/bookings") || request.url.startsWith("/api/v1/admin/calendar")) {
      const status = (error as { validation?: unknown }).validation ? 422 : null;
      if (status) {
        return reply.code(status).type("application/problem+json").send({
          type: "about:blank", title: "Check the booking request fields", status,
        });
      }
    }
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
  if (booking) registerRoomBooking(app, booking.store, booking.origin);
  if (ops) registerOpsRoutes(app, ops);
  if (frontDesk) registerFrontDesk(app, frontDesk);
  if (cms) registerCms(app, cms);
  if (enquiries) registerEnquiries(app, enquiries);
  if (dashboard) registerOwnerDashboard(app, dashboard);

  return app;
}
