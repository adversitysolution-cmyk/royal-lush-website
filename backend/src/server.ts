import pg from "pg";
import { buildApp } from "./app.ts";
import { staffOriginPolicy } from "./modules/auth/config.ts";
import { createStaffStore, createRoomUnitReader, createRoomInventorySummary } from "./modules/auth/repository.ts";
import { createStaffMfa, readMfaKey } from "./modules/auth/totp.ts";
import { createStaffAuth } from "./modules/auth/service.ts";
import { createRoomCalendar } from "./modules/booking/calendar.ts";
import { createRoomBooking } from "./modules/booking/repository.ts";
import { createCatalogue } from "./modules/rooms/catalogue.ts";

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

const app = buildApp(createCatalogue(pool), staffPool && staffPolicy && staffMfa ? {
  ...staffPolicy,
  auth: createStaffAuth(createStaffStore(staffPool), staffMfa),
  listRoomUnits: createRoomUnitReader(staffPool),
  summarizeRoomInventory: createRoomInventorySummary(staffPool),
  roomCalendar: bookingStore ? createRoomCalendar(staffPool) : undefined,
  confirmRoomHold: bookingStore?.confirmHold,
} : undefined, bookingStore && bookingPolicy ? {
  store: bookingStore,
  origin: bookingPolicy.origin,
} : undefined);
app.addHook("onClose", async () => {
  await Promise.all([pool.end(), staffPool?.end(), bookingPool?.end()]);
});

try {
  await Promise.all([pool.query("SELECT 1"), staffPool?.query("SELECT 1"), bookingPool?.query("SELECT 1")]);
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
