// Event colours and labels (legend from mockup 5).

const WEDDING_TYPES = new Set(["Wedding", "Sangeet", "Reception", "Mehendi", "Engagement"]);
export const isWedding = (e) => WEDDING_TYPES.has(e.type);

export const EVENT_TYPES = ["Wedding", "Sangeet", "Reception", "Mehendi", "Engagement", "Corporate", "Birthday", "Anniversary", "Other"];

/** Chip classes: enquiry lavender, tentative dashed amber, otherwise wedding rose / event blue. */
export function chipClass(e) {
  if (e.status === "enquiry") return "bg-st-enquiry-bg text-st-enquiry border-st-enquiry/30";
  if (e.status === "tentative") return "bg-st-hold-bg text-st-hold border-st-hold/70 border-dashed";
  if (e.status === "cancelled") return "bg-st-cancelled-bg text-st-cancelled border-st-cancelled/20 line-through";
  if (e.status === "completed") return "bg-st-checkedout-bg text-st-checkedout border-st-checkedout/20";
  return isWedding(e) ? "bg-st-occupied-bg text-st-occupied border-st-occupied/20" : "bg-st-confirmed-bg text-st-confirmed border-st-confirmed/20";
}

export const LEGEND = [
  { label: "Wedding", className: "bg-st-occupied-bg ring-1 ring-st-occupied/40" },
  { label: "Event", className: "bg-st-confirmed-bg ring-1 ring-st-confirmed/40" },
  { label: "Tentative hold", className: "bg-st-hold-bg border border-dashed border-st-hold" },
  { label: "Confirmed (✓)", className: "bg-st-checkedin" },
  { label: "Enquiry", className: "bg-st-enquiry-bg ring-1 ring-st-enquiry/40" },
];

export const NEXT_STATUS = { enquiry: "tentative", tentative: "confirmed" };

export const shortVenue = (name = "") => name.replace(/^(Main|Garden) /, "");
