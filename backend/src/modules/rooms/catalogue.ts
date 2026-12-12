type Image = { url: string; alt: string };

export type RoomRow = {
  slug: string;
  name: string;
  tagline: string | null;
  bed_type: string | null;
  max_adults: number;
  max_children: number;
  from_price_paise: number;
  cover_image_url: string;
  cover_image_alt: string;
};

type DetailRow = RoomRow & {
  description: string;
  gallery: Image[];
  amenities: string[];
  included: string[];
};

type Database = {
  query<Row extends RoomRow>(sql: string, values?: string[]): Promise<{ rows: Row[] }>;
};

export const roomColumns = `
  r.slug, r.name, r.tagline, r.bed_type, r.max_adults, r.max_children,
  r.from_price_paise, r.cover_image_url, r.cover_image_alt
`;
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function money(amount: number) {
  return { amount, currency: "INR", formatted: inr.format(amount / 100) };
}

export function toSummary(row: RoomRow) {
  return {
    slug: row.slug,
    name: row.name,
    tagline: row.tagline ?? undefined,
    bedType: row.bed_type ?? undefined,
    maxAdults: row.max_adults,
    maxChildren: row.max_children,
    fromPrice: money(row.from_price_paise),
    coverImage: { url: row.cover_image_url, alt: row.cover_image_alt },
  };
}

export function createCatalogue(db: Database) {
  return {
    async list() {
      const result = await db.query<RoomRow>(`
        SELECT ${roomColumns}
        FROM room_types r
        WHERE r.is_active
        ORDER BY r.sort_order, r.slug
      `);
      return result.rows.map(toSummary);
    },
    async get(slug: string) {
      const result = await db.query<DetailRow>(`
        SELECT ${roomColumns}, r.description, r.amenities, r.included,
          COALESCE((
            SELECT json_agg(
              json_build_object('url', i.url, 'alt', i.alt)
              ORDER BY i.sort_order, i.id
            )
            FROM room_type_images i
            WHERE i.room_type_id = r.id
          ), '[]'::json) AS gallery
        FROM room_types r
        WHERE r.is_active AND r.slug = $1
      `, [slug]);
      const room = result.rows[0];
      if (!room) return null;

      return {
        ...toSummary(room),
        description: room.description,
        gallery: room.gallery,
        amenities: room.amenities,
        included: room.included,
      };
    },
  };
}
