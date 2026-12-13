import type { FastifyInstance } from "fastify";
import { BookingError, type Stay } from "./rules.ts";
import type { createRoomBooking } from "./repository.ts";

type QuoteRequest = {
  domain: string;
  checkIn: string;
  checkOut: string;
  couponCode?: string;
  rooms?: Array<{ roomType: string; ratePlan?: string; adults: number; children?: number }>;
};

type HoldRequest = {
  quoteId: string;
  guest: { name: string; email: string; phone: string; country?: string };
  specialRequests?: string;
};

const date = { type: "string", minLength: 10, maxLength: 10 };
const adults = { type: "integer", minimum: 1, maximum: 30 };
const children = { type: "integer", minimum: 0, maximum: 20, default: 0 };
const roomType = { type: "string", minLength: 1, maxLength: 80 };
const quoteId = { type: "string", pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$" };

export function registerRoomBooking(app: FastifyInstance, booking: ReturnType<typeof createRoomBooking>, origin: string) {
  async function checkOrigin(request: { headers: { origin?: string } }) {
    if (request.headers.origin !== origin) {
      throw Object.assign(new Error("Origin not allowed"), { statusCode: 403 });
    }
  }

  app.get<{ Querystring: Stay }>("/api/v1/availability", {
    schema: {
      querystring: {
        type: "object",
        required: ["checkIn", "checkOut", "adults"],
        properties: { checkIn: date, checkOut: date, adults, children, roomType },
      },
    },
  }, async (request) => booking.availability(request.query));

  app.post<{ Body: QuoteRequest }>("/api/v1/quotes", {
    onRequest: checkOrigin,
    schema: {
      body: {
        type: "object",
        required: ["domain", "checkIn", "checkOut", "rooms"],
        properties: {
          domain: { type: "string" }, checkIn: date, checkOut: date,
          couponCode: { type: "string", maxLength: 80 },
          rooms: {
            type: "array", minItems: 1, maxItems: 1,
            items: {
              type: "object", required: ["roomType", "adults"],
              properties: { roomType, adults, children, ratePlan: { type: "string", maxLength: 80 } },
            },
          },
        },
      },
    },
  }, async (request) => {
    const { domain, checkIn, checkOut, rooms, couponCode } = request.body;
    const room = rooms?.[0];
    if (domain !== "room" || !room || couponCode !== undefined || room.ratePlan !== undefined) {
      throw new BookingError(422, "Only single-room quotes with the configured nightly rate are available");
    }
    return booking.quote({
      checkIn, checkOut, roomType: room.roomType, adults: room.adults, children: room.children ?? 0,
    });
  });

  app.post<{ Body: HoldRequest }>("/api/v1/bookings", {
    onRequest: checkOrigin,
    schema: {
      body: {
        type: "object",
        required: ["quoteId", "guest"],
        properties: {
          quoteId,
          guest: {
            type: "object",
            required: ["name", "email", "phone"],
            properties: {
              name: { type: "string", minLength: 1, maxLength: 120 },
              email: { type: "string", minLength: 3, maxLength: 254 },
              phone: { type: "string", pattern: "^\\+[1-9][0-9]{6,14}$" },
              country: { type: "string", pattern: "^[A-Z]{2}$" },
            },
          },
          specialRequests: { type: "string", maxLength: 1000 },
        },
      },
    },
  }, async (request, reply) => {
    const key = request.headers["idempotency-key"];
    if (typeof key !== "string" || !/^[A-Za-z0-9_-]{32,128}$/.test(key)) {
      throw new BookingError(422, "A valid Idempotency-Key is required");
    }
    const { quoteId: id, guest: input, specialRequests } = request.body;
    const guest = {
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone,
      country: input.country,
    };
    if (!guest.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guest.email)) {
      throw new BookingError(422, "Provide a valid guest name and email");
    }
    return reply.code(201).send(await booking.hold(id, guest, specialRequests?.trim() || null, key));
  });
}
