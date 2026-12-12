// Pool colour + label tables (kept out of .jsx so fast refresh stays happy).

export const POOL_STATUS = {
  confirmed: { label: "Confirmed", chip: "bg-st-confirmed-bg text-st-confirmed" },
  checked_in: { label: "Checked-in", chip: "bg-st-checkedin-bg text-st-checkedin" },
  completed: { label: "Completed", chip: "bg-st-checkedout-bg text-st-checkedout" },
  cancelled: { label: "Cancelled", chip: "bg-st-cancelled-bg text-st-cancelled" },
};

export const KIND_LABEL = { day_pass: "Day pass", party: "Pool party" };

/** Colour by fill: green, amber ≥ 80 %, red when full, violet for a pool party. */
export function fillTone(booked, capacity, party) {
  if (party) return "party";
  if (booked >= capacity) return "full";
  if (booked / capacity >= 0.8) return "high";
  return "ok";
}

export const TONE_CELL = {
  ok: "bg-st-available-bg text-st-available border-st-available/15",
  high: "bg-st-hold-bg text-st-hold border-st-hold/20",
  full: "bg-st-occupied-bg text-st-occupied border-st-occupied/20",
  party: "bg-st-enquiry-bg text-st-enquiry border-st-enquiry/25",
};

export const TONE_BAR = { ok: "bg-forest-600", high: "bg-[#c98a1a]", full: "bg-st-occupied", party: "bg-st-enquiry" };
