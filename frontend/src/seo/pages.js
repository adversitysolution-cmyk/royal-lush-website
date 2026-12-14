// Titles, descriptions and breadcrumbs for every public page.
// Facts here come from the resort's own content. Prices are never written into metadata.
export const PAGE_META = {
  "/": {
    title: "The Royal Lush | Resort in Patratu, Jharkhand",
    description: "Comfortable rooms, a wedding and banquet venue and a swimming pool at The Royal Lush in Industrial Area, Patratu, Jharkhand. View rooms and send an enquiry.",
    crumbs: [],
    home: true,
  },
  "/about": {
    title: "About The Royal Lush | Patratu, Jharkhand",
    description: "Learn about The Royal Lush, a resort in Industrial Area, Patratu, Jharkhand 829119: our rooms, venues, swimming pool and guest care.",
    crumbs: [{ label: "About", path: "/about" }],
  },
  "/contact": {
    title: "Contact The Royal Lush | Patratu, Jharkhand",
    description: "Call or email The Royal Lush in Patratu, Jharkhand. Find our address, opening hours and directions.",
    crumbs: [{ label: "Contact", path: "/contact" }],
  },
  "/accommodations": {
    title: "Rooms, Venues & Pool | The Royal Lush, Patratu",
    description: "Browse rooms and suites, wedding venue packages and swimming pool passes at The Royal Lush in Patratu, Jharkhand.",
    crumbs: [{ label: "Accommodations", path: "/accommodations" }],
  },
  "/accommodations/rooms-suites": {
    title: "Rooms & Suites in Patratu | The Royal Lush",
    description: "Compare Suite, Deluxe and Dormitory rooms at The Royal Lush, Patratu. See guest limits, facilities and nightly rates.",
    crumbs: [{ label: "Accommodations", path: "/accommodations" }, { label: "Rooms & Suites", path: "/accommodations/rooms-suites" }],
  },
  "/banquet-wedding": {
    title: "Wedding & Banquet Venues in Patratu | The Royal Lush",
    description: "Wedding venue packages for one to three days at The Royal Lush, Patratu, Jharkhand. View packages and send a venue enquiry.",
    crumbs: [{ label: "Banquet & Wedding", path: "/banquet-wedding" }],
  },
  "/swimming-pool": {
    title: "Swimming Pool & Pool Parties in Patratu | The Royal Lush",
    description: "Day swimming and private pool parties at The Royal Lush, Patratu, Jharkhand. View pool passes and send an enquiry.",
    crumbs: [{ label: "Swimming Pool", path: "/swimming-pool" }],
  },
  "/faq": {
    title: "Frequently Asked Questions | The Royal Lush",
    description: "Answers about booking, check-in and check-out, payments, rooms, the swimming pool and weddings at The Royal Lush, Patratu.",
    crumbs: [{ label: "FAQ", path: "/faq" }],
  },
  "/privacy-policy": {
    title: "Privacy Policy | The Royal Lush",
    description: "How The Royal Lush collects, uses and protects your personal information when you visit our website or book a stay.",
    crumbs: [{ label: "Privacy Policy", path: "/privacy-policy" }],
  },
  "/terms-conditions": {
    title: "Terms & Conditions | The Royal Lush",
    description: "Booking, check-in, payment, cancellation and resort rules for guests of The Royal Lush, Patratu.",
    crumbs: [{ label: "Terms & Conditions", path: "/terms-conditions" }],
  },
  "/availability": {
    title: "Room Availability | The Royal Lush",
    description: "Check room availability at The Royal Lush, Patratu.",
    crumbs: [{ label: "Availability", path: "/availability" }],
    noindex: true,
  },
  "/accommodation": {
    // Room detail pages set their own title and description once the room has loaded.
    dynamic: true,
    crumbs: [{ label: "Accommodations", path: "/accommodations" }, { label: "Rooms & Suites", path: "/accommodations/rooms-suites" }],
  },
  "/not-found": {
    title: "Page not found | The Royal Lush",
    description: "This page could not be found. Return to The Royal Lush home page.",
    crumbs: [],
    noindex: true,
  },
};

/** Returns the metadata entry for a path, or the not-found entry for unknown paths. */
export function pageMetaFor(pathname) {
  const clean = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  if (PAGE_META[clean]) return { path: clean, ...PAGE_META[clean] };
  if (clean.startsWith("/accommodation/")) return { path: clean, ...PAGE_META["/accommodation"] };
  return { path: clean, ...PAGE_META["/not-found"] };
}
