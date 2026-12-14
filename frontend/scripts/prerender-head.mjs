// Writes each public page's own <head> (title, description, canonical, robots, social tags, JSON-LD)
// into dist/, so crawlers that do not run JavaScript see the right metadata for every page.
// The page body is still rendered by the app in the browser. Runs after `vite build`.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PAGE_META } from "../src/seo/pages.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
// Same default as src/seo/config.js. Set VITE_SITE_URL at build time to change it.
const SITE_URL = (process.env.VITE_SITE_URL || "https://royal-lush-website.vercel.app").replace(/\/$/, "");
const DEFAULT_IMAGE = `${SITE_URL}/images/The-Royal-Lush-at-Sunset-1.png`;
const HOTEL_ID = `${SITE_URL}/#hotel`;
const BUSINESS = {
  name: "The Royal Lush",
  telephone: "+919153989089",
  email: "royallushresort@gmail.com",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Royal+Lush+Patratu",
};

const hotel = {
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
    streetAddress: "Industrial Area",
    addressLocality: "Patratu",
    addressRegion: "Jharkhand",
    postalCode: "829119",
    addressCountry: "IN",
  },
  hasMap: BUSINESS.mapsUrl,
};

const breadcrumb = (crumbs) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [{ label: "Home", path: "/" }, ...crumbs].map((c, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: c.label,
    item: `${SITE_URL}${c.path}`,
  })),
});

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// Tags the app manages itself. They are removed from the template and written again per page.
const MANAGED = [
  /<title>[\s\S]*?<\/title>\s*/g,
  /<meta name="description"[^>]*>\s*/g,
  /<meta name="robots"[^>]*>\s*/g,
  /<meta property="og:[^"]*"[^>]*>\s*/g,
  /<meta name="twitter:[^"]*"[^>]*>\s*/g,
  /<link rel="canonical"[^>]*>\s*/g,
  /<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/g,
];

const template = readFileSync(join(root, "index.html"), "utf8");
let count = 0;
for (const [path, page] of Object.entries(PAGE_META)) {
  if (page.dynamic || path === "/not-found") continue; // room pages and unknown addresses are handled in the browser
  let head = template;
  for (const re of MANAGED) head = head.replace(re, "");
  const url = `${SITE_URL}${path === "/" ? "/" : path}`;
  const jsonLd = [];
  if (page.home) jsonLd.push(hotel);
  if (page.crumbs?.length) jsonLd.push(breadcrumb(page.crumbs));
  const tags = [
    `<title>${esc(page.title)}</title>`,
    `<meta name="description" content="${esc(page.description)}" />`,
    `<meta name="robots" content="${page.noindex ? "noindex, nofollow" : "index, follow"}" />`,
    page.noindex ? "" : `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="The Royal Lush" />`,
    `<meta property="og:title" content="${esc(page.title)}" />`,
    `<meta property="og:description" content="${esc(page.description)}" />`,
    page.noindex ? "" : `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(DEFAULT_IMAGE)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(page.title)}" />`,
    `<meta name="twitter:description" content="${esc(page.description)}" />`,
    ...jsonLd.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`),
  ].filter(Boolean).join("\n    ");
  head = head.replace("</head>", `    ${tags}\n  </head>`);
  const file = path === "/" ? join(root, "index.html") : join(root, path.slice(1), "index.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, head);
  count++;
}
console.log(`prerender-head: wrote head metadata for ${count} pages`);
