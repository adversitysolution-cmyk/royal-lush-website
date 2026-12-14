import { randomUUID } from "node:crypto";

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const TYPES: Record<string, { ext: string; magic: (b: Buffer) => boolean }> = {
  "image/jpeg": { ext: "jpg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": { ext: "png", magic: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  "image/webp": { ext: "webp", magic: (b) => b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP" },
};

export type UploadError = { statusCode: number; title: string; detail?: string };

/** Checks the file is a real image of an allowed type and size. Returns the bytes and extension, or an error. */
export function checkImage(contentType: string, base64: string): { ok: true; bytes: Buffer; ext: string } | { ok: false; error: UploadError } {
  const type = TYPES[contentType];
  if (!type) return { ok: false, error: { statusCode: 422, title: "Use a JPG, PNG or WebP photo" } };
  const bytes = Buffer.from(base64, "base64");
  if (bytes.length === 0) return { ok: false, error: { statusCode: 422, title: "The photo is empty" } };
  if (bytes.length > MAX_IMAGE_BYTES) return { ok: false, error: { statusCode: 422, title: "The photo is too large", detail: "Choose a photo under 4 MB." } };
  if (!type.magic(bytes)) return { ok: false, error: { statusCode: 422, title: "The file is not a valid image of that type" } };
  return { ok: true, bytes, ext: type.ext };
}

export type Putter = (pathname: string, body: Buffer, contentType: string) => Promise<{ url: string }>;

/** Stores an image in Vercel Blob (public) under a random name, and returns its address. */
export function createImageUploader(put: Putter) {
  return async (section: string, contentType: string, base64: string) => {
    const checked = checkImage(contentType, base64);
    if (!checked.ok) return checked;
    const pathname = `cms/${section}/${randomUUID()}.${checked.ext}`;
    const { url } = await put(pathname, checked.bytes, contentType);
    return { ok: true as const, url };
  };
}
