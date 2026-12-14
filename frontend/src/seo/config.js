import { CONTACT } from "../data/contact";

/**
 * Canonical site address. The live official domain is https://theroyallush.com/ (the old WordPress site).
 * Until the new site takes over that domain, set VITE_SITE_URL to the address the new site is served from,
 * so canonical tags and the sitemap never point at the old site by mistake.
 */
export const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://royal-lush-website.vercel.app").replace(/\/$/, "");

export const BUSINESS = {
  name: "The Royal Lush",
  telephone: CONTACT.phones[0].tel,
  email: CONTACT.email,
  streetAddress: "Industrial Area",
  locality: "Patratu",
  region: "Jharkhand",
  postalCode: "829119",
  country: "IN",
  mapsUrl: CONTACT.mapsUrl,
};

export const DEFAULT_IMAGE = `${SITE_URL}/images/The-Royal-Lush-at-Sunset-1.png`;
