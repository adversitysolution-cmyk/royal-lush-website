// One place for every status label + colour pair (docs/DASHBOARDS.md §1).
// Classes are written out in full so Tailwind can see them.

export const BOOKING_STATUS = {
  hold: { label: "On hold", chip: "bg-st-hold-bg text-st-hold", bar: "bg-st-hold-bg text-st-hold border-st-hold/40 border-dashed" },
  pending_approval: { label: "Pending", chip: "bg-st-hold-bg text-st-hold", bar: "bg-st-hold-bg text-st-hold border-st-hold/40" },
  confirmed: { label: "Confirmed", chip: "bg-st-confirmed-bg text-st-confirmed", bar: "bg-st-confirmed-bg text-st-confirmed border-st-confirmed/30" },
  checked_in: { label: "Checked-in", chip: "bg-st-checkedin-bg text-st-checkedin", bar: "bg-st-checkedin-bg text-st-checkedin border-st-checkedin/30" },
  checked_out: { label: "Checked-out", chip: "bg-st-checkedout-bg text-st-checkedout", bar: "bg-st-checkedout-bg text-st-checkedout border-st-checkedout/20" },
  no_show: { label: "No-show", chip: "bg-st-cancelled-bg text-st-cancelled", bar: "bg-st-cancelled-bg text-st-cancelled border-st-cancelled/30" },
  cancelled: { label: "Cancelled", chip: "bg-st-cancelled-bg text-st-cancelled", bar: "bg-st-cancelled-bg text-st-cancelled border-st-cancelled/30" },
  expired: { label: "Expired", chip: "bg-st-checkedout-bg text-st-checkedout", bar: "bg-st-checkedout-bg text-st-checkedout" },
};

export const ROOM_STATUS = {
  available: { label: "Available", chip: "bg-st-available-bg text-st-available", dot: "bg-st-available" },
  occupied: { label: "Occupied", chip: "bg-st-occupied-bg text-st-occupied", dot: "bg-st-occupied" },
  reserved: { label: "Reserved", chip: "bg-st-confirmed-bg text-st-confirmed", dot: "bg-st-confirmed" },
  cleaning: { label: "Cleaning", chip: "bg-st-cleaning-bg text-st-cleaning", dot: "bg-st-cleaning" },
  maintenance: { label: "Maintenance", chip: "bg-st-blocked-bg text-st-blocked", dot: "bg-st-blocked" },
};

export const HOUSEKEEPING = {
  inspected: { label: "Ready", tone: "text-st-available" },
  clean: { label: "Clean", tone: "text-st-available" },
  in_progress: { label: "In progress", tone: "text-st-cleaning" },
  dirty: { label: "Needs cleaning", tone: "text-st-occupied" },
};

export const EVENT_STATUS = {
  enquiry: { label: "Enquiry", chip: "bg-st-enquiry-bg text-st-enquiry" },
  tentative: { label: "Tentative hold", chip: "bg-st-hold-bg text-st-hold" },
  confirmed: { label: "Confirmed", chip: "bg-st-checkedin-bg text-st-checkedin" },
  completed: { label: "Completed", chip: "bg-st-checkedout-bg text-st-checkedout" },
  cancelled: { label: "Cancelled", chip: "bg-st-cancelled-bg text-st-cancelled" },
};

export const PAYMENT_STATUS = {
  captured: { label: "Received", chip: "bg-st-available-bg text-st-available" },
  pending_verification: { label: "To verify", chip: "bg-st-hold-bg text-st-hold" },
  refund_pending: { label: "Refund pending", chip: "bg-st-enquiry-bg text-st-enquiry" },
  refunded: { label: "Refunded", chip: "bg-st-checkedout-bg text-st-checkedout" },
  failed: { label: "Failed", chip: "bg-st-cancelled-bg text-st-cancelled" },
};

export const PAYMENT_METHOD = {
  upi: "UPI",
  card: "Card",
  netbanking: "Net banking",
  cash: "Cash",
  bank_transfer: "Bank transfer",
};

export const SOURCE = { website: "Website", phone: "Phone", walk_in: "Walk-in", ota: "OTA" };
