import assert from "node:assert/strict";
import test from "node:test";
import { buildApp } from "../src/app.ts";

test("catalogue routes serve list data and return problem documents for unknown rooms", async () => {
  const app = buildApp({ list: async () => [], get: async () => null });

  try {
    const list = await app.inject("/api/v1/rooms");
    assert.equal(list.statusCode, 200);
    assert.equal(list.headers["x-content-type-options"], "nosniff");
    assert.deepEqual(list.json(), { data: [] });

    const missing = await app.inject("/api/v1/rooms/unknown-room");
    assert.equal(missing.statusCode, 404);
    assert.match(missing.headers["content-type"] ?? "", /^application\/problem\+json/);

    const adminMutation = await app.inject({ method: "POST", url: "/api/v1/admin/bookings" });
    assert.equal(adminMutation.statusCode, 404);
  } finally {
    await app.close();
  }
});
