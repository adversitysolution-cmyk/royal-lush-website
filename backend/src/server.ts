import pg from "pg";
import { buildApp } from "./app.ts";
import { staffOriginPolicy } from "./modules/auth/config.ts";
import { createStaffStore, createRoomUnitReader, createRoomInventorySummary } from "./modules/auth/repository.ts";
import { createStaffMfa, readMfaKey } from "./modules/auth/totp.ts";
import { createStaffAuth } from "./modules/auth/service.ts";
import { createRoomCalendar } from "./modules/booking/calendar.ts";
import { createRoomBooking } from "./modules/booking/repository.ts";
import { createCatalogue } from "./modules/rooms/catalogue.ts";
import { readCookie, staffCookieName } from "./modules/auth/routes.ts";
import { createPoolStore } from "./modules/ops/pool.ts";
import { createEventStore } from "./modules/ops/events.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required");

const port = Number(process.env.PORT ?? 4000);
if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error("PORT must be a valid TCP port");
}

const pool = new pg.Pool({
  connectionString,
  max: 5,
  connectionTimeoutMillis: 5_000,
  statement_timeout: 5_000,
});
pool.on("error", () => console.error("An idle database connection failed"));

const staffDatabase = process.env.STAFF_DATABASE_URL;
const staffOrigin = process.env.STAFF_ORIGIN;
if (Boolean(staffDatabase) !== Boolean(staffOrigin)) {
  throw new Error("Set both STAFF_DATABASE_URL and STAFF_ORIGIN to enable staff routes");
}
const staffPolicy = staffOrigin && staffOriginPolicy(staffOrigin, process.env.NODE_ENV === "development");
const staffMfa = staffPolicy && createStaffMfa(readMfaKey(process.env.STAFF_MFA_KEY));
const staffPool = staffDatabase && staffPolicy ? new pg.Pool({
  connectionString: staffDatabase,
  max: 5,
  connectionTimeoutMillis: 5_000,
  statement_timeout: 5_000,
}) : null;
staffPool?.on("error", () => console.error("An idle staff database connection failed"));

const bookingDatabase = process.env.ROOM_BOOKING_DATABASE_URL;
const bookingOrigin = process.env.ROOM_BOOKING_ORIGIN;
if (Boolean(bookingDatabase) !== Boolean(bookingOrigin)) {
  throw new Error("Set ROOM_BOOKING_DATABASE_URL and ROOM_BOOKING_ORIGIN together");
}
const bookingPolicy = bookingOrigin && staffOriginPolicy(bookingOrigin, process.env.NODE_ENV === "development");
const holdMinutes = Number(process.env.HOLD_MINUTES ?? 15);
if (bookingPolicy && (!Number.isInteger(holdMinutes) || holdMinutes < 1 || holdMinutes > 60)) {
  throw new Error("HOLD_MINUTES must be between 1 and 60");
}
const bookingPool = bookingDatabase && bookingPolicy ? new pg.Pool({
  connectionString: bookingDatabase,
  max: 5,
  connectionTimeoutMillis: 5_000,
  statement_timeout: 5_000,
}) : null;
bookingPool?.on("error", () => console.error("An idle room booking database connection failed"));

const bookingStore = bookingPool ? createRoomBooking(bookingPool, holdMinutes) : null;

// Pool, events and staff audit use their own database role (see backend/README.md).
const opsDatabase = process.env.OPS_DATABASE_URL;
if (Boolean(opsDatabase) && !(staffPool && staffPolicy && staffMfa)) {
  throw new Error("OPS_DATABASE_URL needs the staff sign-in to be configured (STAFF_DATABASE_URL, STAFF_ORIGIN, STAFF_MFA_KEY)");
}
const opsPool = opsDatabase ? new pg.Pool({ connectionString: opsDatabase, max: 5, connectionTimeoutMillis: 5_000, statement_timeout: 5_000 }) : null;
opsPool?.on("error", () => console.error("An idle operations database connection failed"));
const staffAuth = staffPool && staffPolicy && staffMfa ? createStaffAuth(createStaffStore(staffPool), staffMfa) : null;

const app = buildApp(createCatalogue(pool), staffPool && staffPolicy && staffMfa ? {
  ...staffPolicy,
  auth: staffAuth!,
  ...staffPolicy,
  listRoomUnits: createRoomUnitReader(staffPool),
  summarizeRoomInventory: createRoomInventorySummary(staffPool),
  roomCalendar: bookingStore ? createRoomCalendar(staffPool) : undefined,
  confirmRoomHold: bookingStore?.confirmHold,
} : undefined, bookingStore && bookingPolicy ? {
  store: bookingStore,
  origin: bookingPolicy.origin,
} : undefined, opsPool && staffPolicy && staffAuth ? {
  origin: staffPolicy.origin,
  currentUser: (request) => staffAuth.getUser(readCookie(request.headers.cookie, staffCookieName(staffPolicy.secureCookie))),
  pool: createPoolStore(opsPool),
  events: createEventStore(opsPool),
} : undefined);
app.addHook("onClose", async () => {
  await Promise.all([pool.end(), staffPool?.end(), bookingPool?.end(), opsPool?.end()]);
});

try {
  await Promise.all([pool.query("SELECT 1"), staffPool?.query("SELECT 1"), bookingPool?.query("SELECT 1"), opsPool?.query("SELECT 1")]);
  await app.listen({ host: "127.0.0.1", port });
  console.info(`Royal Lush API listening on 127.0.0.1:${port}`);
} catch {
  console.error("The API could not start. Check the database connection and port.");
  await app.close();
  process.exitCode = 1;
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    void app.close().catch(() => {
      console.error("The API could not shut down cleanly.");
      process.exitCode = 1;
    });
  });
}
