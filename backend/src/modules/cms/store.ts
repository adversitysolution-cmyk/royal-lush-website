import type { Pool, PoolClient } from "pg";
import { audit, money, withTransaction } from "../ops/db.ts";
import type { StaffUser } from "../auth/service.ts";

export class CmsError extends Error {
  statusCode: number;
  title: string;
  detail?: string;
  constructor(statusCode: number, title: string, detail?: string) {
    super(title);
    this.statusCode = statusCode;
    this.title = title;
    this.detail = detail;
  }
}

type Image = { url: string; alt: string };

// Maps the API's camelCase field names to database columns. Only these can be changed.
const ROOM_TYPE_FIELDS = {
  name: "name", tagline: "tagline", description: "description", bedType: "bed_type",
  maxAdults: "max_adults", maxChildren: "max_children", fromPricePaise: "from_price_paise",
  coverImageUrl: "cover_image_url", coverImageAlt: "cover_image_alt", amenities: "amenities",
  included: "included", sortOrder: "sort_order", isActive: "is_active",
} as const;
const POOL_PRODUCT_FIELDS = {
  name: "name", description: "description", highlights: "highlights", imageUrl: "image_url", imageAlt: "image_alt",
  adultPricePaise: "adult_price_paise", childPricePaise: "child_price_paise", childMaxAge: "child_max_age",
  flatPricePaise: "flat_price_paise", sortOrder: "sort_order", isActive: "is_active",
} as const;
const VENUE_FIELDS = {
  name: "name", capacity: "capacity", description: "description", imageUrl: "image_url", imageAlt: "image_alt",
  sortOrder: "sort_order", isActive: "is_active",
} as const;
const PACKAGE_FIELDS = {
  name: "name", description: "description", imageUrl: "image_url", imageAlt: "image_alt",
  pricePerDayPaise: "price_per_day_paise", multiDayPricePerDayPaise: "multi_day_price_per_day_paise",
  minDays: "min_days", maxDays: "max_days", depositPercent: "deposit_percent", inclusions: "inclusions",
  sortOrder: "sort_order", isActive: "is_active",
} as const;

type Fields = Record<string, string>;

/** Builds an UPDATE for only the fields the request sent. Unknown fields never reach the SQL. */
async function patchRow(client: PoolClient, table: string, key: string, value: string, fields: Fields, patch: Record<string, unknown>) {
  const entries = Object.entries(patch).filter(([, v]) => v !== undefined);
  if (!entries.length) throw new CmsError(400, "Nothing to change");
  const sets: string[] = [];
  const values: unknown[] = [value];
  for (const [field, raw] of entries) {
    const column = fields[field];
    if (!column) throw new CmsError(400, "Unknown field", field);
    values.push(raw);
    sets.push(`${column} = $${values.length}`);
  }
  try {
    const { rows } = await client.query<{ id: string }>(
      `UPDATE ${table} SET ${sets.join(", ")} WHERE ${key} = $1 RETURNING id`,
      values,
    );
    if (!rows[0]) throw new CmsError(404, "Not found");
    return rows[0].id;
  } catch (error) {
    if (error instanceof CmsError) throw error;
    const code = (error as { code?: string }).code;
    if (code === "23514") throw new CmsError(422, "Check the values", "A value is outside the allowed range or the pricing rules for this item.");
    if (code === "23505") throw new CmsError(409, "Already in use");
    throw error;
  }
}

const roomTypeId = async (client: PoolClient, slug: string) => {
  const { rows } = await client.query<{ id: string }>("SELECT id FROM room_types WHERE slug = $1", [slug]);
  if (!rows[0]) throw new CmsError(404, "Room not found");
  return rows[0].id;
};

export function createCmsStore(db: Pool) {
  return {
    // ----- Public reads: only what a guest may see -----
    async publicPool() {
      const { rows: products } = await db.query(`
        SELECT slug, kind, name, description, highlights, image_url, image_alt,
          adult_price_paise, child_price_paise, child_max_age, flat_price_paise
        FROM pool_products WHERE is_active ORDER BY sort_order, slug`);
      const { rows: slots } = await db.query(`
        SELECT slug, label, to_char(starts_at, 'HH24:MI') AS starts_at, to_char(ends_at, 'HH24:MI') AS ends_at
        FROM pool_slots WHERE is_active ORDER BY sort_order, slug`);
      return {
        passes: products.map((p) => ({
          slug: p.slug,
          kind: p.kind,
          name: p.name,
          description: p.description,
          highlights: p.highlights,
          image: p.image_url ? { url: p.image_url, alt: p.image_alt } : null,
          adultPrice: p.adult_price_paise === null ? null : money(p.adult_price_paise),
          childPrice: p.child_price_paise === null ? null : money(p.child_price_paise),
          childMaxAge: p.child_max_age,
          flatPrice: p.flat_price_paise === null ? null : money(p.flat_price_paise),
        })),
        slots: slots.map((s) => ({ slug: s.slug, label: s.label, startsAt: s.starts_at, endsAt: s.ends_at })),
      };
    },

    async publicBanquet() {
      const { rows: venues } = await db.query(`
        SELECT slug, name, capacity, description, image_url, image_alt
        FROM event_venues WHERE is_active ORDER BY sort_order, slug`);
      const { rows: packages } = await db.query(`
        SELECT slug, name, description, image_url, image_alt, price_per_day_paise, multi_day_price_per_day_paise,
          min_days, max_days, deposit_percent, inclusions
        FROM event_packages WHERE is_active ORDER BY sort_order, slug`);
      return {
        venues: venues.map((v) => ({
          slug: v.slug, name: v.name, capacity: v.capacity, description: v.description,
          image: v.image_url ? { url: v.image_url, alt: v.image_alt } : null,
        })),
        packages: packages.map((p) => ({
          slug: p.slug, name: p.name, description: p.description,
          image: p.image_url ? { url: p.image_url, alt: p.image_alt } : null,
          pricePerDay: money(p.price_per_day_paise),
          multiDayPricePerDay: p.multi_day_price_per_day_paise === null ? null : money(p.multi_day_price_per_day_paise),
          minDays: p.min_days, maxDays: p.max_days, depositPercent: p.deposit_percent, inclusions: p.inclusions,
        })),
      };
    },

    async publicGallery(section?: string) {
      const { rows } = await db.query(`
        SELECT section, url, alt FROM gallery_images
        WHERE is_active AND ($1::text IS NULL OR section = $1)
        ORDER BY section, sort_order, id`, [section ?? null]);
      return { images: rows.map((r) => ({ section: r.section, url: r.url, alt: r.alt })) };
    },

    // ----- Staff reads: includes inactive items so the owner can finish editing -----
    async catalogue() {
      const { rows: roomTypes } = await db.query(`
        SELECT slug, name, tagline, description, bed_type, max_adults, max_children, from_price_paise,
          cover_image_url, cover_image_alt, amenities, included, sort_order, is_active,
          (SELECT coalesce(json_agg(json_build_object('url', i.url, 'alt', i.alt) ORDER BY i.sort_order, i.id), '[]'::json)
             FROM room_type_images i WHERE i.room_type_id = room_types.id) AS images,
          (SELECT is_open FROM room_checkout_rules c WHERE c.room_type_id = room_types.id) AS is_open,
          (SELECT min_nights FROM room_checkout_rules c WHERE c.room_type_id = room_types.id) AS min_nights,
          (SELECT max_nights FROM room_checkout_rules c WHERE c.room_type_id = room_types.id) AS max_nights
        FROM room_types ORDER BY sort_order, slug`);
      const { rows: products } = await db.query("SELECT * FROM pool_products ORDER BY sort_order, slug");
      const { rows: venues } = await db.query("SELECT * FROM event_venues ORDER BY sort_order, slug");
      const { rows: packages } = await db.query("SELECT * FROM event_packages ORDER BY sort_order, slug");
      const { rows: gallery } = await db.query("SELECT id, section, url, alt, sort_order, is_active FROM gallery_images ORDER BY section, sort_order, id");
      return {
        roomTypes: roomTypes.map((r) => ({
          slug: r.slug, name: r.name, tagline: r.tagline, description: r.description, bedType: r.bed_type,
          maxAdults: r.max_adults, maxChildren: r.max_children, fromPrice: money(r.from_price_paise),
          coverImage: { url: r.cover_image_url, alt: r.cover_image_alt }, amenities: r.amenities, included: r.included,
          sortOrder: r.sort_order, isActive: r.is_active, images: r.images,
          sale: { isOpen: r.is_open ?? false, minNights: r.min_nights ?? null, maxNights: r.max_nights ?? null },
        })),
        poolProducts: products.map((p) => ({
          slug: p.slug, kind: p.kind, name: p.name, description: p.description, highlights: p.highlights,
          imageUrl: p.image_url, imageAlt: p.image_alt, adultPricePaise: p.adult_price_paise,
          childPricePaise: p.child_price_paise, childMaxAge: p.child_max_age, flatPricePaise: p.flat_price_paise,
          sortOrder: p.sort_order, isActive: p.is_active,
        })),
        eventVenues: venues.map((v) => ({
          slug: v.slug, name: v.name, capacity: v.capacity, description: v.description, imageUrl: v.image_url,
          imageAlt: v.image_alt, sortOrder: v.sort_order, isActive: v.is_active,
        })),
        eventPackages: packages.map((p) => ({
          slug: p.slug, name: p.name, description: p.description, imageUrl: p.image_url, imageAlt: p.image_alt,
          pricePerDayPaise: p.price_per_day_paise, multiDayPricePerDayPaise: p.multi_day_price_per_day_paise,
          minDays: p.min_days, maxDays: p.max_days, depositPercent: p.deposit_percent, inclusions: p.inclusions,
          sortOrder: p.sort_order, isActive: p.is_active,
        })),
        gallery: gallery.map((g) => ({ id: g.id, section: g.section, url: g.url, alt: g.alt, sortOrder: g.sort_order, isActive: g.is_active })),
      };
    },

    // ----- Owner and content editor writes -----
    async updateRoomType(slug: string, patch: Record<string, unknown>, actor: StaffUser) {
      return withTransaction(db, async (client) => {
        await patchRow(client, "room_types", "slug", slug, ROOM_TYPE_FIELDS, patch);
        await audit(client, actor, "cms.room_type", "room_type", { slug, changed: Object.keys(patch) });
        return { slug };
      });
    },

    async replaceRoomImages(slug: string, images: Image[], actor: StaffUser) {
      return withTransaction(db, async (client) => {
        const id = await roomTypeId(client, slug);
        await client.query("DELETE FROM room_type_images WHERE room_type_id = $1", [id]);
        for (const [order, image] of images.entries()) {
          await client.query(
            "INSERT INTO room_type_images (room_type_id, url, alt, sort_order) VALUES ($1, $2, $3, $4)",
            [id, image.url, image.alt, order + 1],
          );
        }
        await audit(client, actor, "cms.room_images", "room_type", { slug, count: images.length });
        return { slug, images };
      });
    },

    async setRoomSale(slug: string, sale: { isOpen: boolean; minNights: number; maxNights: number; maxGuests: number }, actor: StaffUser) {
      if (sale.maxNights < sale.minNights) throw new CmsError(422, "Check the stay limits");
      return withTransaction(db, async (client) => {
        const id = await roomTypeId(client, slug);
        await client.query(`
          INSERT INTO room_checkout_rules (room_type_id, max_guests, min_nights, max_nights, is_open)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (room_type_id) DO UPDATE SET max_guests = EXCLUDED.max_guests,
            min_nights = EXCLUDED.min_nights, max_nights = EXCLUDED.max_nights, is_open = EXCLUDED.is_open`,
          [id, sale.maxGuests, sale.minNights, sale.maxNights, sale.isOpen]);
        await audit(client, actor, "cms.room_sale", "room_type", { slug, ...sale });
        return { slug, sale };
      });
    },

    async setRoomRates(slug: string, rates: Array<{ date: string; pricePaise: number }>, actor: StaffUser) {
      for (const rate of rates) {
        const parsed = new Date(`${rate.date}T00:00:00Z`);
        if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== rate.date) {
          throw new CmsError(422, "Check the rate dates", `${rate.date} is not a real date`);
        }
      }
      return withTransaction(db, async (client) => {
        const id = await roomTypeId(client, slug);
        const { rows } = await client.query<{ open: boolean }>(
          "SELECT is_open AS open FROM room_checkout_rules WHERE room_type_id = $1", [id],
        );
        if (!rows[0]) throw new CmsError(409, "Set the sale rules before adding rates");
        for (const rate of rates) {
          await client.query(`
            INSERT INTO room_nightly_rates (room_type_id, stay_date, price_paise) VALUES ($1, $2::date, $3)
            ON CONFLICT (room_type_id, stay_date) DO UPDATE SET price_paise = EXCLUDED.price_paise`,
            [id, rate.date, rate.pricePaise]);
        }
        await audit(client, actor, "cms.room_rates", "room_type", { slug, days: rates.length });
        return { slug, saved: rates.length };
      });
    },

    async updatePoolProduct(slug: string, patch: Record<string, unknown>, actor: StaffUser) {
      return withTransaction(db, async (client) => {
        await patchRow(client, "pool_products", "slug", slug, POOL_PRODUCT_FIELDS, patch);
        await audit(client, actor, "cms.pool_product", "pool_product", { slug, changed: Object.keys(patch) });
        return { slug };
      });
    },

    async updateEventVenue(slug: string, patch: Record<string, unknown>, actor: StaffUser) {
      return withTransaction(db, async (client) => {
        await patchRow(client, "event_venues", "slug", slug, VENUE_FIELDS, patch);
        await audit(client, actor, "cms.event_venue", "event_venue", { slug, changed: Object.keys(patch) });
        return { slug };
      });
    },

    async updateEventPackage(slug: string, patch: Record<string, unknown>, actor: StaffUser) {
      return withTransaction(db, async (client) => {
        await patchRow(client, "event_packages", "slug", slug, PACKAGE_FIELDS, patch);
        await audit(client, actor, "cms.event_package", "event_package", { slug, changed: Object.keys(patch) });
        return { slug };
      });
    },

    async replaceGallery(section: string, images: Image[], actor: StaffUser) {
      return withTransaction(db, async (client) => {
        await client.query("DELETE FROM gallery_images WHERE section = $1", [section]);
        for (const [order, image] of images.entries()) {
          await client.query(
            "INSERT INTO gallery_images (section, url, alt, sort_order) VALUES ($1, $2, $3, $4)",
            [section, image.url, image.alt, order + 1],
          );
        }
        await audit(client, actor, "cms.gallery", "gallery", { section, count: images.length });
        return { section, images };
      });
    },
  };
}

export type CmsStore = ReturnType<typeof createCmsStore>;
