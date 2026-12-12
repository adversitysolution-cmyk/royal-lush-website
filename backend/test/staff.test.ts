import assert from "node:assert/strict";
import test from "node:test";
import { staffOriginPolicy } from "../src/modules/auth/config.ts";
import { registerStaffRoutes } from "../src/modules/auth/routes.ts";
import { createStaffAuth, hashPassword, type StaffAccount } from "../src/modules/auth/service.ts";
import type { FastifyInstance, FastifyReply } from "fastify";

test("staff credentials issue opaque sessions that can be revoked", async () => {
  const password = "example-only test password";
  const account: StaffAccount = {
    id: "staff-1",
    email: "staff@example.test",
    name: "Test Staff",
    role: "reception",
    password_hash: await hashPassword(password),
    is_active: true,
  };
  const sessions = new Set<string>();
  const auth = createStaffAuth({
    async findAccount(email) {
      return email === account.email ? account : null;
    },
    async createSession(digest, _staffId, previous) {
      assert.equal(digest.length, 32);
      if (previous) sessions.delete(previous.toString("hex"));
      sessions.add(digest.toString("hex"));
      return true;
    },
    async findSession(digest) {
      return account.is_active && sessions.has(digest.toString("hex")) ? account : null;
    },
    async deleteSession(digest) {
      sessions.delete(digest.toString("hex"));
    },
  });

  assert.equal(await auth.login(account.email, "wrong password"), null);
  assert.equal(await auth.login("unknown@example.test", password), null);

  const first = await auth.login(" Staff@example.test ", password);
  assert.ok(first);
  assert.equal(first.token.length, 43);
  assert.equal(sessions.has(first.token), false);
  assert.deepEqual(first.user, {
    id: account.id, email: account.email, name: account.name, role: account.role,
  });

  const second = await auth.login(account.email, password, first.token);
  assert.ok(second);
  assert.equal(await auth.getUser(first.token), null);
  assert.deepEqual(await auth.getUser(second.token), second.user);
  account.is_active = false;
  assert.equal(await auth.getUser(second.token), null);
  account.is_active = true;
  await auth.logout(second.token);
  assert.equal(await auth.getUser(second.token), null);
});

test("staff origins require HTTPS except in explicit loopback development", () => {
  assert.deepEqual(staffOriginPolicy("https://staff.example.test", false), {
    origin: "https://staff.example.test", secureCookie: true,
  });
  assert.equal(staffOriginPolicy("http://localhost:5174", true).secureCookie, false);
  assert.throws(() => staffOriginPolicy("http://localhost:5174", false));
  assert.throws(() => staffOriginPolicy("http://staff.example.test", true));
  assert.throws(() => staffOriginPolicy("https://staff.example.test/path", false));
});

type Request = {
  headers: { cookie?: string; origin?: string };
  body?: { email: string; password: string };
};
type Handler = (request: Request, reply: FastifyReply) => Promise<unknown>;

test("staff route handlers check role, origin and cookie policy before serving inventory", async () => {
  const handlers = new Map<string, Handler>();
  const owner = { id: "owner", name: "Owner", email: "owner@example.test", role: "owner" } as const;
  const origin = "https://staff.example.test";
  const token = "e".repeat(43);
  let inventoryReads = 0;
  let sessionRevoked = false;
  registerStaffRoutes({
    get: (url: string, handler: Handler) => handlers.set(`GET ${url}`, handler),
    post: (url: string, options: object | Handler, handler?: Handler) =>
      handlers.set(`POST ${url}`, handler ?? (options as Handler)),
  } as unknown as FastifyInstance, {
    origin,
    secureCookie: true,
    auth: {
      async login() { return { user: owner, token }; },
      async getUser(cookie) {
        if (cookie === token) return owner;
        if (cookie === "accounts-token") return { ...owner, role: "accounts" };
        return null;
      },
      async logout() { sessionRevoked = true; },
    },
    async listRoomUnits() {
      inventoryReads++;
      return [{ code: "D-101" }];
    },
  });

  async function call(route: string, request: Request) {
    const result = { status: 200, headers: {} as Record<string, unknown>, body: undefined as unknown };
    const reply = {
      code(status: number) { result.status = status; return this; },
      header(name: string, value: unknown) { result.headers[name] = value; return this; },
      type() { return this; },
      send(body: unknown) { result.body = body; return this; },
    };
    await handlers.get(route)!(request, reply as unknown as FastifyReply);
    return result;
  }

  const loginRoute = "POST /api/v1/auth/login";
  const unitsRoute = "GET /api/v1/admin/room-units";
  const logoutRoute = "POST /api/v1/auth/logout";
  const body = { email: owner.email, password: "fixture" };

  assert.equal((await call(loginRoute, { headers: { origin: "https://other.example.test" }, body })).status, 403);
  const login = await call(loginRoute, { headers: { origin }, body });
  assert.equal(login.status, 200);
  assert.match(String(login.headers["Set-Cookie"]), /^__Host-rl-staff=.*; Path=\/; HttpOnly; SameSite=Strict; Secure; Max-Age=14400$/);
  assert.deepEqual(login.body, owner);
  assert.equal((await call(unitsRoute, { headers: {} })).status, 401);
  assert.equal((await call(unitsRoute, { headers: { cookie: "__Host-rl-staff=accounts-token" } })).status, 403);
  assert.equal(inventoryReads, 0);
  const cookie = `__Host-rl-staff=${token}`;
  assert.deepEqual((await call(unitsRoute, { headers: { cookie } })).body, { data: [{ code: "D-101" }] });
  assert.equal(inventoryReads, 1);
  assert.equal((await call(logoutRoute, { headers: { cookie } })).status, 403);
  assert.equal(sessionRevoked, false);
  assert.equal((await call(logoutRoute, { headers: { origin, cookie } })).status, 204);
  assert.equal(sessionRevoked, true);

  for (let attempt = 0; attempt < 11; attempt++) {
    assert.equal((await call(loginRoute, { headers: { origin }, body })).status, 200);
  }
  const throttled = await call(loginRoute, { headers: { origin }, body });
  assert.equal(throttled.status, 429);
  assert.ok(Number(throttled.headers["Retry-After"]) > 0);
});
