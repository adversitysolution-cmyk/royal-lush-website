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
import { createFrontDeskStore } from "./modules/frontdesk/store.ts";
import { createCmsStore } from "./modules/cms/store.ts";
import { createEnquiryStore } from "./modules/enquiries/store.ts";
import { put } from "@vercel/blob";
import { createImageUploader } from "./modules/cms/uploads.ts";

/**
 * Builds the API from environment settings without starting a listener, so the
 * same code runs as a long-lived server (server.ts) and as a Vercel function
 * (api/v1/[...path].ts).
 */
export function createService(env: Record<string, string | undefined> = process.env) {
  const connectionString = env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required");


  const pool = new pg.Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 5_000,
  });
  pool.on("error", () => console.error("An idle database connection failed"));

  const staffDatabase = env.STAFF_DATABASE_URL;
  const staffOrigin = env.STAFF_ORIGIN;
  if (Boolean(staffDatabase) !== Boolean(staffOrigin)) {
    throw new Error("Set both STAFF_DATABASE_URL and STAFF_ORIGIN to enable staff routes");
  }
  const staffPolicy = staffOrigin && staffOriginPolicy(staffOrigin, env.NODE_ENV === "development");
  const staffMfa = staffPolicy && createStaffMfa(readMfaKey(env.STAFF_MFA_KEY));
  const staffPool = staffDatabase && staffPolicy ? new pg.Pool({
    connectionString: staffDatabase,
    max: 5,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 5_000,
  }) : null;
  staffPool?.on("error", () => console.error("An idle staff database connection failed"));

  const bookingDatabase = env.ROOM_BOOKING_DATABASE_URL;
  const bookingOrigin = env.ROOM_BOOKING_ORIGIN;
  if (Boolean(bookingDatabase) !== Boolean(bookingOrigin)) {
    throw new Error("Set ROOM_BOOKING_DATABASE_URL and ROOM_BOOKING_ORIGIN together");
  }
  const bookingPolicy = bookingOrigin && staffOriginPolicy(bookingOrigin, env.NODE_ENV === "development");
  const holdMinutes = Number(env.HOLD_MINUTES ?? 15);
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
  const opsDatabase = env.OPS_DATABASE_URL;
  if (Boolean(opsDatabase) && !(staffPool && staffPolicy && staffMfa)) {
    throw new Error("OPS_DATABASE_URL needs the staff sign-in to be configured (STAFF_DATABASE_URL, STAFF_ORIGIN, STAFF_MFA_KEY)");
  }
  const opsPool = opsDatabase ? new pg.Pool({ connectionString: opsDatabase, max: 5, connectionTimeoutMillis: 5_000, statement_timeout: 5_000 }) : null;
  opsPool?.on("error", () => console.error("An idle operations database connection failed"));
  const staffAuth = staffPool && staffPolicy && staffMfa ? createStaffAuth(createStaffStore(staffPool), staffMfa) : null;

  const app = buildApp(createCatalogue(pool), staffPool && staffPolicy && staffMfa ? {
    ...staffPolicy,
    auth: staffAuth!,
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
  } : undefined, opsPool && staffPolicy && staffAuth ? {
    origin: staffPolicy.origin,
    currentUser: (request) => staffAuth.getUser(readCookie(request.headers.cookie, staffCookieName(staffPolicy.secureCookie))),
    store: createFrontDeskStore(opsPool),
  } : undefined, opsPool && staffPolicy && staffAuth ? {
    origin: staffPolicy.origin,
    currentUser: (request) => staffAuth.getUser(readCookie(request.headers.cookie, staffCookieName(staffPolicy.secureCookie))),
    store: createCmsStore(opsPool),
    uploadImage: createImageUploader(async (pathname, body, contentType) => {
      const blob = await put(pathname, body, { access: "public", contentType, addRandomSuffix: false });
      return { url: blob.url };
    }),
  } : undefined, opsPool && staffPolicy && staffAuth ? {
    origin: staffPolicy.origin,
    currentUser: (request) => staffAuth.getUser(readCookie(request.headers.cookie, staffCookieName(staffPolicy.secureCookie))),
    store: createEnquiryStore(opsPool),
  } : undefined, opsPool && staffPolicy && staffAuth ? {
    currentUser: (request) => staffAuth.getUser(readCookie(request.headers.cookie, staffCookieName(staffPolicy.secureCookie))),
    db: opsPool,
    frontDesk: createFrontDeskStore(opsPool),
  } : undefined);

  const pools = [pool, staffPool, bookingPool, opsPool].filter((p): p is pg.Pool => Boolean(p));
  const ping = () => Promise.all(pools.map((p) => p.query("SELECT 1")));
  return { app, ping, close: () => Promise.all(pools.map((p) => p.end())).then(() => undefined) };
}
