import assert from "node:assert/strict";
import test from "node:test";
import { checkImage, createImageUploader, MAX_IMAGE_BYTES } from "../src/modules/cms/uploads.ts";

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]).toString("base64");
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32)]).toString("base64");
const WEBP = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBP"), Buffer.alloc(16)]).toString("base64");

test("only real JPG, PNG and WebP images under 4 MB are accepted", () => {
  assert.equal(checkImage("image/png", PNG).ok, true);
  assert.equal(checkImage("image/jpeg", JPG).ok, true);
  assert.equal(checkImage("image/webp", WEBP).ok, true);
  assert.equal(checkImage("image/gif", PNG).ok, false);                    // type not allowed
  assert.equal(checkImage("image/png", JPG).ok, false);                    // bytes do not match the type
  assert.equal(checkImage("image/png", Buffer.from("<script>").toString("base64")).ok, false);
  assert.equal(checkImage("image/png", "").ok, false);                     // empty
  const big = Buffer.alloc(MAX_IMAGE_BYTES + 1, 0).toString("base64");
  big.length; // size check below
  const bigPng = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(MAX_IMAGE_BYTES)]).toString("base64");
  assert.equal(checkImage("image/png", bigPng).ok, false);                 // too large
});

test("an accepted image is stored under a random name in its section", async () => {
  const stored: string[] = [];
  const upload = createImageUploader(async (pathname, body, contentType) => {
    stored.push(`${pathname}|${contentType}|${body.length}`);
    return { url: `https://store.example.test/${pathname}` };
  });
  const ok = await upload("rooms", "image/jpeg", JPG);
  assert.equal(ok.ok, true);
  assert.match(stored[0], /^cms\/rooms\/[0-9a-f-]{36}\.jpg\|image\/jpeg\|/);
  const bad = await upload("rooms", "image/png", JPG);
  assert.equal(bad.ok, false);
  assert.equal(stored.length, 1);                                          // rejected files are never stored
});
