import { BUSINESS, DEFAULT_IMAGE, SITE_URL } from "./config";

export const HOTEL_ID = `${SITE_URL}/#hotel`;

/** The resort itself. Only facts the resort publishes are included. */
export function hotelSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Hotel",
    "@id": HOTEL_ID,
    name: BUSINESS.name,
    url: `${SITE_URL}/`,
    image: [DEFAULT_IMAGE],
    telephone: BUSINESS.telephone,
    email: BUSINESS.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: BUSINESS.streetAddress,
      addressLocality: BUSINESS.locality,
      addressRegion: BUSINESS.region,
      postalCode: BUSINESS.postalCode,
      addressCountry: BUSINESS.country,
    },
    hasMap: BUSINESS.mapsUrl,
  };
}

/** One room type. `fromPrice` is shown as a starting price, not a guaranteed rate. */
export function roomSchema(room) {
  const gallery = (room.gallery ?? []).map((g) => g.url).filter(Boolean);
  const maxGuests = (room.maxAdults ?? 0) + (room.maxChildren ?? 0);
  const schema = {
    "@context": "https://schema.org",
    "@type": "HotelRoom",
    "@id": `${SITE_URL}/accommodation/${room.slug}#room`,
    name: room.name,
    description: room.description || room.tagline || room.name,
    url: `${SITE_URL}/accommodation/${room.slug}`,
    image: gallery.length ? gallery : [room.cover].filter(Boolean),
    containedInPlace: { "@id": HOTEL_ID },
    occupancy: { "@type": "QuantitativeValue", maxValue: maxGuests },
  };
  if (room.bedType) schema.bed = { "@type": "BedDetails", typeOfBed: room.bedType };
  if (room.fromPrice?.amount) {
    schema.offers = {
      "@type": "Offer",
      price: room.fromPrice.amount / 100,
      priceCurrency: "INR",
      description: "Starting price per night. Final rate depends on dates and availability.",
      url: `${SITE_URL}/accommodation/${room.slug}`,
    };
  }
  return schema;
}

export function breadcrumbSchema(crumbs) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ label: "Home", path: "/" }, ...crumbs].map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      item: `${SITE_URL}${c.path}`,
    })),
  };
}
