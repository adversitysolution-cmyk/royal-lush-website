import { diffDays } from "../../lib/dates";

export function validateStay(stay, today) {
  const e = {};
  if (!stay.checkIn) e.checkIn = "Choose a check-in date.";
  else if (stay.checkIn < today) e.checkIn = "Check-in can't be in the past.";
  if (!stay.checkOut) e.checkOut = "Choose a check-out date.";
  else if (stay.checkIn && stay.checkOut <= stay.checkIn) e.checkOut = "Check-out must be at least one night after check-in.";
  else if (stay.checkIn && diffDays(stay.checkIn, stay.checkOut) > 30) e.checkOut = "Stays longer than 30 nights need a manager quote.";
  if (stay.adults < 1) e.adults = "At least one adult is required.";
  return e;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateGuest(g) {
  const e = {};
  if (!g.name.trim() || g.name.trim().length < 2) e.name = "Enter the guest's full name.";
  if (!g.email.trim()) e.email = "Email is required — confirmations are sent by email only.";
  else if (!EMAIL.test(g.email.trim())) e.email = "Enter a valid email address, e.g. name@example.com.";
  const digits = g.phone.replace(/\D/g, "");
  if (!digits) e.phone = "Enter a contact phone number.";
  else if (digits.length < 10 || digits.length > 13) e.phone = "Phone number should have 10 digits (country code optional).";
  return e;
}
