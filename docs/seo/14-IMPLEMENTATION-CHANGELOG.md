# 14 — Implementation changelog (SEO foundation)

Not committed. Review with `git diff` before committing.

## Added
- `frontend/src/seo/config.js`: canonical site address (`VITE_SITE_URL`, defaults to the Vercel address) and business facts taken from the contact data.
- `frontend/src/seo/pages.js`: title, description, breadcrumb and no-index setting for every public page. Unknown addresses map to the "not found" entry.
- `frontend/src/seo/schema.js`: Hotel, HotelRoom (with starting price, INR), and BreadcrumbList builders.
- `frontend/src/seo/useDocumentMeta.js`: sets title, description, robots, canonical, social tags and JSON-LD in the browser on every navigation.
- `frontend/scripts/prerender-head.mjs`: after `vite build`, writes each static page's own head into `dist/<page>/index.html` so non-JavaScript crawlers see the correct metadata.
- `frontend/src/pages/NotFoundPage.jsx`: real "not found" page, marked no-index, linked from `App.jsx` as the catch-all route.
- `frontend/public/robots.txt` and `frontend/public/sitemap.xml`: public pages only (13 URLs). Sitemap date is 13 Dec 2026.
- `admin/public/robots.txt` and `<meta name="robots" content="noindex, nofollow">` in `admin/index.html`: keep the staff portal out of search.
- `vercel.json`: 35 permanent redirects for the legacy paths in `03-URL-MIGRATION-MAP.md`.

## Changed
- `frontend/index.html`: specific title, description, theme colour and default social tags.
- `frontend/src/components/Layout.jsx`: sets page metadata and breadcrumb/hotel data for each route.
- `frontend/src/pages/RoomDetail.jsx`: sets the room's own title, description, image, room and offer data.
- `frontend/src/lib/roomCatalogue.js`: passes the starting price through so room schema can use it.
- `frontend/package.json`: `build` now runs the head-prerender step after Vite.

## Verified
- Website builds; lint has no new warnings.
- Page table: 12 entries with unique titles; unknown addresses are no-index.
- Built home, about and rooms pages contain their own titles.
- `sitemap.xml` parses as valid XML.
- Admin app builds.

## Not verified
- Browser checks of the metadata (the browser pane was unavailable).
- Google Rich Results Test and Schema validator (need live URLs).
- Core Web Vitals (needs a browser and field data).
