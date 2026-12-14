import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { problem } from "../auth/routes.ts";
import type { StaffUser } from "../auth/service.ts";
import { CmsError, type CmsStore } from "./store.ts";

export type CmsRoutes = {
  origin: string;
  currentUser: (request: FastifyRequest) => Promise<StaffUser | null>;
  store: CmsStore;
  uploadImage?: (section: string, contentType: string, base64: string) => Promise<{ ok: true; url: string } | { ok: false; error: { statusCode: number; title: string; detail?: string } }>;
};

/** Content (names, photos, descriptions, pool and banquet details) is for the owner and content editors. */
export const canEditContent = (user: StaffUser) => user.role === "owner" || user.role === "content_editor";
/** Rates and sale status can also be changed by the manager. */
export const canEditRates = (user: StaffUser) => user.role === "owner" || user.role === "manager";
export const canReadCatalogue = (user: StaffUser) => canEditContent(user) || canEditRates(user);

const slug = { type: "string", minLength: 1, maxLength: 80, pattern: "^[a-z0-9]+(-[a-z0-9]+)*$" };
const url = { type: "string", minLength: 8, maxLength: 2048, pattern: "^https://" };
const text = (max: number) => ({ type: "string", maxLength: max });
const images = {
  type: "array", maxItems: 20,
  items: { type: "object", required: ["url", "alt"], additionalProperties: false, properties: { url, alt: text(200) } },
};
const money = { type: "integer", minimum: 0, maximum: 100_000_000 };
const list = (max: number) => ({ type: "array", maxItems: max, items: text(200) });
const bool = { type: "boolean" };
const count = { type: "integer", minimum: 0, maximum: 500 };

function fail(reply: FastifyReply, error: unknown): FastifyReply {
  if (error instanceof CmsError) return problem(reply, error.statusCode, error.title, error.detail);
  throw error;
}

export function registerCms(app: FastifyInstance, cms: CmsRoutes) {
  app.addHook("onRequest", async (request, reply) => {
    if (request.method === "GET" || !request.url.startsWith("/api/v1/admin/cms")) return;
    if (request.headers.origin !== cms.origin) return problem(reply, 403, "Origin not allowed");
  });

  async function allow(request: FastifyRequest, reply: FastifyReply, permission: (user: StaffUser) => boolean) {
    const user = await cms.currentUser(request);
    if (!user) {
      problem(reply, 401, "Sign in required");
      return null;
    }
    if (!permission(user)) {
      problem(reply, 403, "Access denied");
      return null;
    }
    return user;
  }

  const noStore = (reply: FastifyReply) => reply.header("Cache-Control", "no-store");
  const publicCache = (reply: FastifyReply) => reply.header("Cache-Control", "public, max-age=60, s-maxage=60, stale-while-revalidate=300");

  // ----- Public -----
  app.get("/api/v1/pool", async (_request, reply) => publicCache(reply).send(await cms.store.publicPool()));
  app.get("/api/v1/banquet", async (_request, reply) => publicCache(reply).send(await cms.store.publicBanquet()));
  app.get<{ Querystring: { section?: string } }>("/api/v1/gallery", {
    schema: { querystring: { type: "object", properties: { section: { type: "string", enum: ["home", "rooms", "pool", "banquet", "about"] } } } },
  }, async (request, reply) => publicCache(reply).send(await cms.store.publicGallery(request.query.section)));

  // ----- Staff -----
  app.get("/api/v1/admin/cms", async (request, reply) => {
    const user = await allow(request, reply, canReadCatalogue);
    if (!user) return reply;
    return noStore(reply).send(await cms.store.catalogue());
  });

  type Slug = { Params: { slug: string } };
  const slugParams = { type: "object", required: ["slug"], properties: { slug } };

  app.patch<Slug & { Body: Record<string, unknown> }>("/api/v1/admin/cms/room-types/:slug", {
    schema: {
      params: slugParams,
      body: {
        type: "object", additionalProperties: false, minProperties: 1,
        properties: {
          name: text(120), tagline: text(200), description: text(4000), bedType: text(60),
          maxAdults: { type: "integer", minimum: 1, maximum: 20 }, maxChildren: { type: "integer", minimum: 0, maximum: 20 },
          fromPricePaise: money, coverImageUrl: url, coverImageAlt: text(200),
          amenities: list(40), included: list(40), sortOrder: count, isActive: bool,
        },
      },
    },
  }, async (request, reply) => {
    const user = await allow(request, reply, canEditContent);
    if (!user) return reply;
    try {
      return noStore(reply).send(await cms.store.updateRoomType(request.params.slug, request.body, user));
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.put<Slug & { Body: { images: Array<{ url: string; alt: string }> } }>("/api/v1/admin/cms/room-types/:slug/images", {
    schema: { params: slugParams, body: { type: "object", required: ["images"], additionalProperties: false, properties: { images } } },
  }, async (request, reply) => {
    const user = await allow(request, reply, canEditContent);
    if (!user) return reply;
    try {
      return noStore(reply).send(await cms.store.replaceRoomImages(request.params.slug, request.body.images, user));
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.put<Slug & { Body: { isOpen: boolean; minNights: number; maxNights: number; maxGuests: number } }>("/api/v1/admin/cms/room-types/:slug/sale", {
    schema: {
      params: slugParams,
      body: {
        type: "object", required: ["isOpen", "minNights", "maxNights", "maxGuests"], additionalProperties: false,
        properties: {
          isOpen: bool,
          minNights: { type: "integer", minimum: 1, maximum: 31 },
          maxNights: { type: "integer", minimum: 1, maximum: 31 },
          maxGuests: { type: "integer", minimum: 1, maximum: 20 },
        },
      },
    },
  }, async (request, reply) => {
    const user = await allow(request, reply, canEditRates);
    if (!user) return reply;
    try {
      return noStore(reply).send(await cms.store.setRoomSale(request.params.slug, request.body, user));
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.put<Slug & { Body: { rates: Array<{ date: string; pricePaise: number }> } }>("/api/v1/admin/cms/room-types/:slug/rates", {
    schema: {
      params: slugParams,
      body: {
        type: "object", required: ["rates"], additionalProperties: false,
        properties: {
          rates: {
            type: "array", minItems: 1, maxItems: 366,
            items: {
              type: "object", required: ["date", "pricePaise"], additionalProperties: false,
              properties: { date: { type: "string", pattern: "^[0-9]{4}-[0-9]{2}-[0-9]{2}$" }, pricePaise: money },
            },
          },
        },
      },
    },
  }, async (request, reply) => {
    const user = await allow(request, reply, canEditRates);
    if (!user) return reply;
    try {
      return noStore(reply).send(await cms.store.setRoomRates(request.params.slug, request.body.rates, user));
    } catch (error) {
      return fail(reply, error);
    }
  });

  const pool = {
    name: text(120), description: text(4000), highlights: list(20), imageUrl: url, imageAlt: text(200),
    adultPricePaise: money, childPricePaise: money, childMaxAge: { type: "integer", minimum: 0, maximum: 17 },
    flatPricePaise: money, sortOrder: count, isActive: bool,
  };
  app.patch<Slug & { Body: Record<string, unknown> }>("/api/v1/admin/cms/pool-products/:slug", {
    schema: { params: slugParams, body: { type: "object", additionalProperties: false, minProperties: 1, properties: pool } },
  }, async (request, reply) => {
    const user = await allow(request, reply, canEditContent);
    if (!user) return reply;
    try {
      return noStore(reply).send(await cms.store.updatePoolProduct(request.params.slug, request.body, user));
    } catch (error) {
      return fail(reply, error);
    }
  });

  const venue = {
    name: text(120), capacity: { type: "integer", minimum: 1, maximum: 5000 }, description: text(4000),
    imageUrl: url, imageAlt: text(200), sortOrder: count, isActive: bool,
  };
  app.patch<Slug & { Body: Record<string, unknown> }>("/api/v1/admin/cms/event-venues/:slug", {
    schema: { params: slugParams, body: { type: "object", additionalProperties: false, minProperties: 1, properties: venue } },
  }, async (request, reply) => {
    const user = await allow(request, reply, canEditContent);
    if (!user) return reply;
    try {
      return noStore(reply).send(await cms.store.updateEventVenue(request.params.slug, request.body, user));
    } catch (error) {
      return fail(reply, error);
    }
  });

  const eventPackage = {
    name: text(120), description: text(4000), imageUrl: url, imageAlt: text(200),
    pricePerDayPaise: money, multiDayPricePerDayPaise: money,
    minDays: { type: "integer", minimum: 1, maximum: 14 }, maxDays: { type: "integer", minimum: 1, maximum: 14 },
    depositPercent: { type: "integer", minimum: 0, maximum: 100 }, inclusions: list(40), sortOrder: count, isActive: bool,
  };
  app.patch<Slug & { Body: Record<string, unknown> }>("/api/v1/admin/cms/event-packages/:slug", {
    schema: { params: slugParams, body: { type: "object", additionalProperties: false, minProperties: 1, properties: eventPackage } },
  }, async (request, reply) => {
    const user = await allow(request, reply, canEditContent);
    if (!user) return reply;
    try {
      return noStore(reply).send(await cms.store.updateEventPackage(request.params.slug, request.body, user));
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.put<{ Params: { section: string }; Body: { images: Array<{ url: string; alt: string }> } }>("/api/v1/admin/cms/gallery/:section", {
    schema: {
      params: { type: "object", required: ["section"], properties: { section: { type: "string", enum: ["home", "rooms", "pool", "banquet", "about"] } } },
      body: { type: "object", required: ["images"], additionalProperties: false, properties: { images } },
    },
  }, async (request, reply) => {
    const user = await allow(request, reply, canEditContent);
    if (!user) return reply;
    try {
      return noStore(reply).send(await cms.store.replaceGallery(request.params.section, request.body.images, user));
    } catch (error) {
      return fail(reply, error);
    }
  });

  // Photo upload: owner and content editors. The file is checked as a real image before it is stored.
  if (cms.uploadImage) {
    app.post<{ Body: { section: string; contentType: string; data: string } }>("/api/v1/admin/cms/uploads", {
      bodyLimit: 6 * 1024 * 1024,
      schema: {
        body: {
          type: "object", required: ["section", "contentType", "data"], additionalProperties: false,
          properties: {
            section: { type: "string", enum: ["rooms", "pool", "banquet", "gallery"] },
            contentType: { type: "string", enum: ["image/jpeg", "image/png", "image/webp"] },
            data: { type: "string", minLength: 4, maxLength: 6 * 1024 * 1024 },
          },
        },
      },
    }, async (request, reply) => {
      const user = await allow(request, reply, canEditContent);
      if (!user) return reply;
      const result = await cms.uploadImage!(request.body.section, request.body.contentType, request.body.data);
      if (!result.ok) return problem(reply, result.error.statusCode, result.error.title, result.error.detail);
      return noStore(reply).code(201).send({ url: result.url });
    });
  }
}
