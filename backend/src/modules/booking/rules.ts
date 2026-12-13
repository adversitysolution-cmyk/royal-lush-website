import { money } from "../rooms/catalogue.ts";
import type { RoomRow } from "../rooms/catalogue.ts";

export type Stay = { checkIn: string; checkOut: string; adults: number; children: number; roomType?: string };
export type Candidate = RoomRow & {
  type_id: string;
  min_nights: number;
  max_nights: number;
  units_available: number;
  nightly_prices: number[];
};

const day = 86_400_000;
const propertyDate = new Intl.DateTimeFormat("en", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class BookingError extends Error {
  statusCode: number;

  constructor(status: 409 | 422, title: string) {
    super(title);
    this.statusCode = status;
  }
}

function dateValue(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value ? date.valueOf() : NaN;
}

export function calendarDays(from: string, to: string) {
  const days = (dateValue(to) - dateValue(from)) / day;
  if (!Number.isFinite(days) || days < 1 || days > 31) {
    throw new BookingError(422, "Choose a calendar range of 1–31 days");
  }
  return days;
}

export function validateStay(stay: Stay, now = new Date()) {
  const fields = Object.fromEntries(propertyDate.formatToParts(now).map(({ type, value }) => [type, value]));
  const today = dateValue(`${fields.year}-${fields.month}-${fields.day}`);
  const checkIn = dateValue(stay.checkIn);
  const checkOut = dateValue(stay.checkOut);
  const nights = (checkOut - checkIn) / day;
  if (!Number.isFinite(nights) || checkIn < today || nights < 1 || nights > 31) {
    throw new BookingError(422, "Choose a valid stay of 1–31 nights starting today or later");
  }
  if (!Number.isInteger(stay.adults) || !Number.isInteger(stay.children) || stay.adults < 1 || stay.adults > 30
      || stay.children < 0 || stay.children > 20) {
    throw new BookingError(422, "Choose a valid guest count");
  }
  if (stay.roomType !== undefined && (stay.roomType.length > 80 || !slugPattern.test(stay.roomType))) {
    throw new BookingError(422, "Choose a valid room type");
  }
  return { nights, checkIn, checkOut };
}

export function compatibleRoom(candidate: Candidate, nights: number) {
  return candidate.units_available > 0 && candidate.nightly_prices.length === nights
    && nights >= candidate.min_nights && nights <= candidate.max_nights;
}

export function nightlyBreakdown(checkIn: number, rates: number[]) {
  return rates.map((rate, index) => ({
    date: new Date(checkIn + index * day).toISOString().slice(0, 10),
    price: money(rate),
  }));
}

export function priceTotal(rates: number[]) {
  return money(rates.reduce((sum, rate) => sum + rate, 0));
}
