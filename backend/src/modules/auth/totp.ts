import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const period = 30;

export function readMfaKey(encoded: string | undefined) {
  if (!encoded || !/^[0-9a-f]{64}$/i.test(encoded)) {
    throw new Error("STAFF_MFA_KEY must contain 32 random bytes encoded as hex");
  }
  return Buffer.from(encoded, "hex");
}

export function totpCode(seed: Buffer, step: number, digits = 6) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = createHmac("sha1", seed).update(counter).digest();
  const offset = digest[digest.length - 1] & 15;
  const number = digest.readUInt32BE(offset) & 0x7fffffff;
  return String(number % (10 ** digits)).padStart(digits, "0");
}

function base32(seed: Buffer) {
  let bits = 0;
  let value = 0;
  let encoded = "";
  for (const byte of seed) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      encoded += alphabet[(value >>> bits) & 31];
    }
  }
  if (bits) encoded += alphabet[(value << (5 - bits)) & 31];
  return encoded;
}

export function createStaffMfa(key: Buffer) {
  function decrypt(staffId: string, encrypted: string) {
    const [version, iv, tag, ciphertext] = encrypted.split(":");
    if (version !== "v1" || !/^[0-9a-f]{24}$/.test(iv ?? "")
        || !/^[0-9a-f]{32}$/.test(tag ?? "") || !/^[0-9a-f]{40}$/.test(ciphertext ?? "")) {
      throw new Error("Invalid encrypted MFA seed");
    }
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "hex"));
    decipher.setAAD(Buffer.from(staffId));
    decipher.setAuthTag(Buffer.from(tag, "hex"));
    return Buffer.concat([decipher.update(Buffer.from(ciphertext, "hex")), decipher.final()]);
  }

  return {
    enroll(staffId: string, email: string) {
      const seed = randomBytes(20);
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, iv);
      cipher.setAAD(Buffer.from(staffId));
      const encrypted = Buffer.concat([cipher.update(seed), cipher.final()]);
      const sealed = ["v1", iv, cipher.getAuthTag(), encrypted]
        .map((part) => typeof part === "string" ? part : part.toString("hex")).join(":");

      const label = `Royal Lush Staff:${email}`;
      const params = new URLSearchParams({
        secret: base32(seed), issuer: "Royal Lush Staff", algorithm: "SHA1", digits: "6", period: String(period),
      });
      return { sealed, uri: `otpauth://totp/${encodeURIComponent(label)}?${params}` };
    },
    matchStep(staffId: string, encrypted: string, code: string, now = Date.now()) {
      if (!/^\d{6}$/.test(code)) return null;
      const supplied = Buffer.from(code);
      const seed = decrypt(staffId, encrypted);
      const current = Math.floor(now / (period * 1000));
      let matched: number | null = null;
      for (const step of [current - 1, current, current + 1]) {
        if (step >= 0 && timingSafeEqual(supplied, Buffer.from(totpCode(seed, step)))) matched = step;
      }
      return matched;
    },
  };
}
