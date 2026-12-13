import assert from "node:assert/strict";
import test from "node:test";
import { createCatalogue } from "../src/modules/rooms/catalogue.ts";

const testRoom = {
  slug: "deluxe-room",
  name: "Deluxe Room",
  tagline: null,
  bed_type: "King Size",
  max_adults: 2,
  max_children: 1,
  from_price_paise: 350050,
  cover_image_url: "https://example.test/deluxe.webp",
  cover_image_alt: "Deluxe Room",
  internal_note: "private",
};

test("the public catalogue returns paise and exposes only the allowlisted room fields", async () => {
  const catalogue = createCatalogue({
    async query<Row>(sql: string) {
      assert.match(sql, /WHERE r\.is_active/);
      return { rows: [testRoom as Row] };
    },
  });

  const [room] = await catalogue.list();
  assert.deepEqual(room.fromPrice, { amount: 350050, currency: "INR", formatted: "₹3,500.5" });
  assert.deepEqual(room.coverImage, { url: testRoom.cover_image_url, alt: testRoom.cover_image_alt });
  assert.equal("internal_note" in room, false);
});

test("a detail lookup passes the requested slug separately from the SQL", async () => {
  const catalogue = createCatalogue({
    async query(sql, values) {
      assert.match(sql, /r\.slug = \$1/);
      assert.deepEqual(values, ["missing-room"]);
      return { rows: [] };
    },
  });

  assert.equal(await catalogue.get("missing-room"), null);
});
