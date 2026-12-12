import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { createStaffMfa } from "./totp.ts";

export const STAFF_ROLES = ["owner", "manager", "reception", "accounts", "content_editor"] as const;
export type StaffRole = typeof STAFF_ROLES[number];
export type StaffUser = { id: string; name: string; email: string; role: StaffRole };
export type StaffAccount = StaffUser & { password_hash: string; is_active: boolean; mfa_seed: string | null };

export type AuthStore = {
  findAccount(email: string): Promise<StaffAccount | null>;
  createSession(digest: Buffer, staffId: string, previous: Buffer | null, verifiedSeed: string, step: number): Promise<boolean>;
  findSession(digest: Buffer): Promise<StaffUser | null>;
  deleteSession(digest: Buffer): Promise<void>;
};

export const SESSION_SECONDS = 4 * 60 * 60;
const passwordOptions = { N: 131_072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 };
const invalidAccountSalt = randomBytes(16);
const invalidAccountHash = randomBytes(32);
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;

function derivePassword(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 32, passwordOptions, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function validEmail(email: string) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function hashPassword(password: string) {
  if (password.length < 15 || Buffer.byteLength(password) > 256) {
    throw new Error("Password must contain at least 15 characters and at most 256 bytes");
  }
  const salt = randomBytes(16);
  const key = await derivePassword(password, salt);
  return `scrypt-v1:${salt.toString("hex")}:${key.toString("hex")}`;
}

async function verifyPassword(password: string, encoded?: string) {
  const fields = /^scrypt-v1:([0-9a-f]{32}):([0-9a-f]{64})$/.exec(encoded ?? "");
  const salt = fields ? Buffer.from(fields[1], "hex") : invalidAccountSalt;
  const expected = fields ? Buffer.from(fields[2], "hex") : invalidAccountHash;
  const actual = await derivePassword(password, salt);
  return timingSafeEqual(actual, expected) && fields !== null;
}

function digestToken(token: string | undefined) {
  return token && tokenPattern.test(token) ? createHash("sha256").update(token).digest() : null;
}

function publicStaff({ id, name, email, role }: StaffUser): StaffUser {
  return { id, name, email, role };
}

export function createStaffAuth(store: AuthStore, mfa: Pick<ReturnType<typeof createStaffMfa>, "matchStep">) {
  return {
    async login(email: string, password: string, otp: string, previousToken?: string) {
      const normalized = normalizeEmail(email);
      if (!validEmail(normalized) || !password || Buffer.byteLength(password) > 256) return null;

      const account = await store.findAccount(normalized);
      const matches = await verifyPassword(password, account?.password_hash);
      if (!account?.is_active || !matches || !account.mfa_seed) return null;
      const step = mfa.matchStep(account.id, account.mfa_seed, otp);
      if (step === null) return null;

      const token = randomBytes(32).toString("base64url");
      const digest = createHash("sha256").update(token).digest();
      if (!await store.createSession(digest, account.id, digestToken(previousToken), account.mfa_seed, step)) return null;
      return { user: publicStaff(account), token };
    },
    async getUser(token?: string) {
      const digest = digestToken(token);
      if (!digest) return null;
      const user = await store.findSession(digest);
      return user ? publicStaff(user) : null;
    },
    async logout(token?: string) {
      const digest = digestToken(token);
      if (digest) await store.deleteSession(digest);
    },
  };
}

export function canViewRoomUnits(user: StaffUser) {
  return user.role === "owner" || user.role === "manager" || user.role === "reception";
}

export function canConfirmRoomHolds(user: StaffUser) {
  return user.role === "manager" || user.role === "reception";
}
