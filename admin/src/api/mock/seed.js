// Deterministic sample data generated around "today" so every screen looks live.
// Prices come from the public website; room counts, pool slots and venues are
// assumptions (see docs/DASHBOARDS.md §5) until the WordPress audit confirms them.

import { addDays, dateRange, diffDays, isWeekend, today as todayISO } from "../../lib/dates";
import { rupees } from "../../lib/format";

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ROOM_TYPES = [
  {
    id: "suite",
    name: "Suite",
    plural: "Suites",
    baseRate: rupees(4500),
    weekendRate: rupees(5200),
    maxAdults: 4,
    maxChildren: 1,
    image: "/rooms/suite.png",
  },
  {
    id: "deluxe",
    name: "Deluxe Room",
    plural: "Deluxe Rooms",
    baseRate: rupees(3500),
    weekendRate: rupees(4000),
    maxAdults: 3,
    maxChildren: 1,
    image: "/rooms/deluxe.png",
  },
  {
    id: "dormitory",
    name: "Dormitory",
    plural: "Dormitory",
    baseRate: rupees(1200),
    weekendRate: rupees(1400),
    maxAdults: 1,
    maxChildren: 0,
    image: "/rooms/dormitory.png",
  },
];

// 24 units on 4 floors (assumed layout).
function buildUnits() {
  const units = [];
  for (let floor = 1; floor <= 4; floor++) {
    for (let n = 1; n <= 6; n++) {
      const code = `${floor}0${n}`;
      let typeId;
      if (floor === 4) typeId = "dormitory";
      else if (n <= 2) typeId = "suite";
      else typeId = "deluxe";
      units.push({
        id: `unit-${code}`,
        code,
        floor,
        typeId,
        housekeeping: "clean", // clean | dirty | in_progress | inspected
        maintenance: null, // { issue, eta, reportedAt } | null
        notes: [],
      });
    }
  }
  return units;
}

const FIRST = [
  "Aarav", "Neha", "Rohit", "Priya", "Karan", "Ananya", "Vikram", "Meera", "Arjun", "Pooja",
  "Siddharth", "Riya", "Rahul", "Ishita", "Kabir", "Sneha", "Aditya", "Kavya", "Nikhil", "Tanvi",
  "Manish", "Divya", "Rohan", "Anika", "Varun", "Shreya", "Harsh", "Nisha", "Amit", "Simran",
];
const LAST = [
  "Mehta", "Sharma", "Verma", "Nair", "Singh", "Iyer", "Desai", "Joshi", "Kapoor", "Rao",
  "Malhotra", "Gupta", "Jain", "Patel", "Chopra", "Reddy", "Bose", "Das", "Agarwal", "Kumar",
];

function buildGuests(rand) {
  const guests = [];
  for (let i = 0; i < 70; i++) {
    const first = FIRST[Math.floor(rand() * FIRST.length)];
    const last = LAST[Math.floor(rand() * LAST.length)];
    const name = `${first} ${last}`;
    guests.push({
      id: `g-${i + 1}`,
      name,
      email: `${first}.${last}${i}`.toLowerCase() + "@example.com",
      phone: `+91 9${Math.floor(rand() * 9) + 1}${String(Math.floor(rand() * 1e8)).padStart(8, "0")}`,
      city: ["Ranchi", "Patna", "Kolkata", "Dhanbad", "Jamshedpur", "Delhi", "Bokaro", "Hazaribagh"][Math.floor(rand() * 8)],
      createdAt: addDays(todayISO(), -Math.floor(rand() * 400)),
    });
  }
  return guests;
}

const SOURCES = ["website", "website", "website", "phone", "walk_in", "ota"];
const METHODS = ["upi", "upi", "card", "netbanking", "cash", "bank_transfer"];

export function nightlyRate(type, date) {
  return isWeekend(date) ? type.weekendRate : type.baseRate;
}

function priceStay(type, checkIn, nights) {
  return dateRange(checkIn, nights).reduce((sum, d) => sum + nightlyRate(type, d), 0);
}

let refCounter = 7800;
const nextRef = () => `RL-${(refCounter++).toString(36).toUpperCase().padStart(6, "X")}`;

function buildBookings(rand, units, guests, today) {
  const bookings = [];
  const pickGuest = () => guests[Math.floor(rand() * guests.length)];

  for (const unit of units) {
    const type = ROOM_TYPES.find((t) => t.id === unit.typeId);
    let cursor = addDays(today, -24 + Math.floor(rand() * 4));
    while (diffDays(today, cursor) < 45) {
      // gap before next stay
      cursor = addDays(cursor, Math.floor(rand() * (unit.typeId === "dormitory" ? 3 : 4)));
      const nights = 1 + Math.floor(rand() * (unit.typeId === "dormitory" ? 3 : 4));
      const checkIn = cursor;
      const checkOut = addDays(checkIn, nights);
      if (diffDays(today, checkIn) > 45) break;

      const g = pickGuest();
      const adults = unit.typeId === "dormitory" ? 1 : 1 + Math.floor(rand() * type.maxAdults);
      const children = type.maxChildren && rand() < 0.3 ? 1 : 0;
      const total = priceStay(type, checkIn, nights);

      let status;
      if (checkOut <= today) status = rand() < 0.04 ? "no_show" : "checked_out";
      else if (checkIn < today) status = "checked_in";
      else if (checkIn === today) status = rand() < 0.45 ? "checked_in" : "confirmed";
      else {
        const r = rand();
        status = r < 0.08 ? "hold" : r < 0.13 ? "pending_approval" : r < 0.17 ? "cancelled" : "confirmed";
      }

      let amountPaid = 0;
      if (status === "checked_out") amountPaid = total;
      else if (status === "checked_in") amountPaid = rand() < 0.6 ? total : Math.round(total / 2);
      else if (status === "confirmed" || status === "pending_approval") amountPaid = rand() < 0.5 ? total : Math.round(total / 2);
      else if (status === "cancelled") amountPaid = rand() < 0.5 ? Math.round(total / 2) : 0;

      // Bookings are made before arrival, and never in the future.
      const madeBefore = addDays(checkIn, -(2 + Math.floor(rand() * 30)));
      const createdAt = madeBefore < today ? madeBefore : addDays(today, -Math.floor(rand() * 20));
      bookings.push({
        reference: nextRef(),
        domain: "room",
        status,
        unitId: unit.id,
        typeId: unit.typeId,
        guestId: g.id,
        checkIn,
        checkOut,
        nights,
        adults,
        children,
        total,
        amountPaid,
        source: SOURCES[Math.floor(rand() * SOURCES.length)],
        ratePlan: rand() < 0.3 ? "Breakfast included" : "Standard",
        notes: rand() < 0.15 ? [{ at: createdAt, by: "Reception", text: "Requested early check-in if possible." }] : [],
        createdAt,
        holdExpiresAt: status === "hold" ? new Date(Date.now() + (5 + Math.floor(rand() * 10)) * 60000).toISOString() : null,
        history: [{ at: createdAt, status: status === "hold" ? "hold" : "confirmed", by: "System" }],
      });
      cursor = checkOut;
    }
  }

  // Unassigned future reservations (no physical room yet).
  for (let i = 0; i < 3; i++) {
    const type = ROOM_TYPES[i % 2];
    const checkIn = addDays(today, 3 + i * 4);
    const nights = 2 + i;
    const total = priceStay(type, checkIn, nights);
    bookings.push({
      reference: nextRef(),
      domain: "room",
      status: i === 1 ? "hold" : "confirmed",
      unitId: null,
      typeId: type.id,
      guestId: pickGuest().id,
      checkIn,
      checkOut: addDays(checkIn, nights),
      nights,
      adults: 2,
      children: 0,
      total,
      amountPaid: i === 1 ? 0 : Math.round(total / 2),
      source: "website",
      ratePlan: "Standard",
      notes: [],
      createdAt: addDays(today, -1),
      holdExpiresAt: i === 1 ? new Date(Date.now() + 9 * 60000).toISOString() : null,
      history: [{ at: addDays(today, -1), status: "confirmed", by: "System" }],
    });
  }
  return bookings;
}

function deriveHousekeeping(rand, units, bookings, today) {
  for (const unit of units) {
    const departedToday = bookings.some((b) => b.unitId === unit.id && b.checkOut === today && b.status === "checked_out");
    const occupied = bookings.some((b) => b.unitId === unit.id && b.status === "checked_in");
    if (departedToday) unit.housekeeping = rand() < 0.5 ? "in_progress" : "dirty";
    else if (occupied) unit.housekeeping = rand() < 0.7 ? "clean" : "dirty";
    else unit.housekeeping = rand() < 0.85 ? "inspected" : "clean";
  }
  // Two rooms under maintenance.
  const maint = [
    { code: "106", issue: "AC service", hours: 6 },
    { code: "303", issue: "Bathroom fixture repair", hours: 30 },
  ];
  for (const m of maint) {
    const unit = units.find((u) => u.code === m.code);
    if (!unit) continue;
    unit.maintenance = { issue: m.issue, eta: new Date(Date.now() + m.hours * 3600000).toISOString(), reportedAt: today };
  }
}

// ---------- Pool ----------
export const POOL_SLOTS = [
  { id: "s1", label: "9:00 – 11:00 AM", start: "09:00", end: "11:00", capacity: 25 },
  { id: "s2", label: "11:00 AM – 1:00 PM", start: "11:00", end: "13:00", capacity: 25 },
  { id: "s3", label: "2:00 – 4:00 PM", start: "14:00", end: "16:00", capacity: 25 },
  { id: "s4", label: "4:00 – 6:00 PM", start: "16:00", end: "18:00", capacity: 25 },
];

export const POOL_PRODUCTS = [
  { id: "daily-swimming", kind: "day_pass", name: "Daily Swimming", adultPrice: rupees(500), childPrice: rupees(400), childMaxAge: 10 },
  { id: "pool-party", kind: "party", name: "Pool Party", flatPrice: rupees(25000) },
];

function buildPool(rand, guests, today) {
  const reservations = [];
  let n = 1;
  for (const date of dateRange(addDays(today, -14), 42)) {
    const partySlot = rand() < 0.12 ? POOL_SLOTS[1 + Math.floor(rand() * 3)].id : null;
    for (const slot of POOL_SLOTS) {
      if (slot.id === partySlot) {
        const g = guests[Math.floor(rand() * guests.length)];
        reservations.push({
          id: `PP-${String(n++).padStart(4, "0")}`,
          kind: "party",
          date,
          slotId: slot.id,
          guestId: g.id,
          adults: 30 + Math.floor(rand() * 30),
          children: 0,
          total: rupees(25000),
          amountPaid: rupees(rand() < 0.5 ? 25000 : 12500),
          status: date < today ? "completed" : "confirmed",
        });
        continue;
      }
      const busy = isWeekend(date) ? 0.75 : 0.45;
      let filled = Math.round(slot.capacity * (busy + (rand() - 0.5) * 0.5));
      filled = Math.max(2, Math.min(slot.capacity, filled));
      // split into 2–5 reservations
      let left = filled;
      while (left > 0) {
        const size = Math.min(left, 1 + Math.floor(rand() * 6));
        const children = size > 1 && rand() < 0.4 ? 1 : 0;
        const adults = size - children;
        const g = guests[Math.floor(rand() * guests.length)];
        const total = adults * rupees(500) + children * rupees(400);
        reservations.push({
          id: `DP-${String(n++).padStart(4, "0")}`,
          kind: "day_pass",
          date,
          slotId: slot.id,
          guestId: g.id,
          adults,
          children,
          total,
          amountPaid: date < today || rand() < 0.8 ? total : 0,
          status: date < today ? "completed" : "confirmed",
        });
        left -= size;
      }
    }
  }
  return reservations;
}

// ---------- Events ----------
export const VENUES = [
  { id: "banquet", name: "Banquet Hall", capacity: 400 },
  { id: "lawn", name: "Main Lawn", capacity: 800 },
  { id: "terrace", name: "Garden Terrace", capacity: 250 },
  { id: "poolside", name: "Poolside", capacity: 120 },
];

export const EVENT_PACKAGES = [
  {
    id: "wedding-venue-package",
    name: "Wedding Venue Package (1–3 Days)",
    pricePerDay: rupees(350000),
    multiDayPricePerDay: rupees(300000),
    depositPercent: 25,
    inclusions: ["15 rooms", "Banquet hall", "Lawn", "Swimming pool access"],
  },
  { id: "corporate-day", name: "Corporate Day Event", pricePerDay: rupees(120000), depositPercent: 25, inclusions: ["Banquet hall", "Projector & sound", "Lunch & tea"] },
  { id: "celebration", name: "Celebration (Birthday / Anniversary)", pricePerDay: rupees(60000), depositPercent: 25, inclusions: ["Poolside or terrace", "Decor", "Sound"] },
];

function buildEvents(rand, guests, today) {
  const plan = [
    { off: -9, days: 1, type: "Corporate", title: "Corporate Retreat – Lumi Events", venue: "lawn", guestsN: 80, status: "completed", pkg: "corporate-day" },
    { off: -2, days: 2, type: "Wedding", title: "Kapoor Wedding", venue: "lawn", guestsN: 350, status: "completed", pkg: "wedding-venue-package" },
    { off: 1, days: 1, type: "Birthday", title: "Birthday Celebration – Jain Family", venue: "poolside", guestsN: 45, status: "confirmed", pkg: "celebration" },
    { off: 3, days: 2, type: "Wedding", title: "Mehta Wedding", venue: "terrace", guestsN: 320, status: "confirmed", pkg: "wedding-venue-package", rooms: 12 },
    { off: 3, days: 1, type: "Birthday", title: "Birthday Celebration – Rao", venue: "poolside", guestsN: 60, status: "confirmed", pkg: "celebration", conflictWith: "Mehta Wedding" },
    { off: 6, days: 1, type: "Corporate", title: "Team Offsite – TechNova", venue: "banquet", guestsN: 90, status: "confirmed", pkg: "corporate-day" },
    { off: 8, days: 1, type: "Wedding", title: "Hold: Anniversary – Desai", venue: "terrace", guestsN: 120, status: "tentative", pkg: "celebration" },
    { off: 11, days: 3, type: "Wedding", title: "Sharma Wedding", venue: "lawn", guestsN: 500, status: "confirmed", pkg: "wedding-venue-package", rooms: 15 },
    { off: 15, days: 1, type: "Corporate", title: "Corporate Gala – Ranchi Chamber", venue: "lawn", guestsN: 250, status: "tentative", pkg: "corporate-day" },
    { off: 19, days: 1, type: "Sangeet", title: "Sangeet – Malhotra", venue: "banquet", guestsN: 200, status: "confirmed", pkg: "wedding-venue-package" },
    { off: 24, days: 2, type: "Wedding", title: "Enquiry: Gupta Wedding", venue: "lawn", guestsN: 400, status: "enquiry", pkg: "wedding-venue-package" },
    { off: 30, days: 1, type: "Corporate", title: "Enquiry: Annual Day – Jharkhand Steel", venue: "banquet", guestsN: 300, status: "enquiry", pkg: "corporate-day" },
  ];
  return plan.map((p, i) => {
    const pkg = EVENT_PACKAGES.find((k) => k.id === p.pkg);
    const perDay = p.days > 1 && pkg.multiDayPricePerDay ? pkg.multiDayPricePerDay : pkg.pricePerDay;
    const total = perDay * p.days;
    const g = guests[(i * 7) % guests.length];
    const start = addDays(today, p.off);
    return {
      id: `EV-${String(201 + i)}`,
      title: p.title,
      type: p.type,
      status: p.status, // enquiry | tentative | confirmed | completed | cancelled
      venueId: p.venue,
      packageId: p.pkg,
      startDate: start,
      endDate: addDays(start, p.days - 1),
      days: p.days,
      guests: p.guestsN,
      clientId: g.id,
      timeline: { setup: "10:00 AM – 2:00 PM", event: "5:00 PM – 11:00 PM", teardown: "11:00 PM – 1:00 AM" },
      roomsBlocked: p.rooms ?? 0,
      resources: p.type === "Wedding" ? ["Catering (Wedding menu)", "Decor & styling", "Sound & lighting", "Mandap setup"] : ["Catering", "Sound", "Seating"],
      total,
      amountPaid: p.status === "completed" ? total : p.status === "confirmed" ? Math.round((total * pkg.depositPercent) / 100) : 0,
      notes: [],
      conflictWith: p.conflictWith ?? null,
    };
  });
}

// ---------- Payments ----------
function buildPayments(rand, bookings, pool, events, today) {
  const payments = [];
  let n = 1;
  const push = (o) => payments.push({ id: `PAY-${String(n++).padStart(5, "0")}`, ...o });
  for (const b of bookings) {
    if (!b.amountPaid) continue;
    const method = METHODS[Math.floor(rand() * METHODS.length)];
    const online = ["upi", "card", "netbanking"].includes(method);
    push({
      domain: "room",
      reference: b.reference,
      guestId: b.guestId,
      amount: b.amountPaid,
      method,
      provider: online ? "razorpay" : null,
      providerRef: online ? `pay_${Math.floor(rand() * 1e14).toString(36)}` : null,
      status: online ? "captured" : rand() < 0.25 ? "pending_verification" : "captured",
      date: b.createdAt <= today ? b.createdAt : today,
      kind: b.amountPaid < b.total ? "deposit" : "full",
    });
    if (b.status === "cancelled" && b.amountPaid) {
      push({ domain: "room", reference: b.reference, guestId: b.guestId, amount: -b.amountPaid, method, provider: online ? "razorpay" : null, providerRef: null, status: rand() < 0.5 ? "refund_pending" : "refunded", date: today, kind: "refund" });
    }
  }
  for (const r of pool.filter((x) => x.amountPaid).slice(-60)) {
    push({ domain: "pool", reference: r.id, guestId: r.guestId, amount: r.amountPaid, method: rand() < 0.6 ? "upi" : "cash", provider: null, providerRef: null, status: "captured", date: r.date <= today ? r.date : today, kind: "full" });
  }
  for (const e of events.filter((x) => x.amountPaid)) {
    push({ domain: "event", reference: e.id, guestId: e.clientId, amount: e.amountPaid, method: "bank_transfer", provider: null, providerRef: null, status: rand() < 0.3 ? "pending_verification" : "captured", date: addDays(e.startDate, -20) < today ? addDays(e.startDate, -20) : today, kind: e.amountPaid < e.total ? "deposit" : "full" });
  }
  return payments.sort((a, b) => (a.date < b.date ? 1 : -1));
}

// ---------- Rate overrides & blocks ----------
function buildRates(today) {
  // Sparse overrides keyed `${typeId}|${date}` — everything else falls back to base/weekend rate.
  const overrides = {};
  for (const d of dateRange(addDays(today, 10), 4)) overrides[`suite|${d}`] = { rate: rupees(5800), minStay: 2 };
  return { overrides, closed: {} };
}

export function createSeed() {
  const rand = mulberry32(20261212);
  const today = todayISO();
  const units = buildUnits();
  const guests = buildGuests(rand);
  const bookings = buildBookings(rand, units, guests, today);
  deriveHousekeeping(rand, units, bookings, today);
  const pool = buildPool(rand, guests, today);
  const events = buildEvents(rand, guests, today);
  const payments = buildPayments(rand, bookings, pool, events, today);
  const rates = buildRates(today);
  const blocks = [
    { id: "blk-1", unitId: "unit-102", start: addDays(today, 6), end: addDays(today, 9), reason: "Owner use" },
  ];
  return { today, roomTypes: ROOM_TYPES, units, guests, bookings, pool, events, payments, rates, blocks, audit: [] };
}
