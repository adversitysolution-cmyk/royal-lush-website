# 15 — Remaining actions

## Needs a decision from the owner
1. Confirm the three room redirects (`suite-room-sewa`, `delux-room-services`, `dormitory-room-retreat`).
2. Confirm the canonical domain plan: the new site must serve `theroyallush.com` before canonicals point there. Set `VITE_SITE_URL` at that cutover.
3. Approve the redirects going live with the domain move.
4. Confirm the business facts used in metadata (address, phone, email, hours) — they match the website today.

## Needs access that the work could not reach
- Google Search Console: ownership, sitemap submission, index coverage, queries.
- Google Business Profile: audit, categories, photos, reviews, duplicates.
- Analytics: no analytics tool is configured in this project. Nothing was installed.
- Keyword and competitor research: needs search-tool access. Not done. Nothing was invented.
- Rich Results Test and Schema validator: needs live URLs.
- Core Web Vitals (LCP, INP, CLS): needs a browser run and real-user data.

## Technical work still open (highest impact first)
1. **Room pages in head prerender.** Room titles and schema are set in the browser only. Generate `dist/accommodation/<slug>/index.html` at build time, fetching room data from the API.
2. **Full prerender of content.** The head is per page, but the body is still filled by the app. Non-JavaScript crawlers see no body text. Options: a headless-browser prerender of the static pages, or SSR. Decide with the owner.
3. **Real 404 status.** Unknown addresses return HTTP 200 with the not-found page and no-index. A true 404 needs the host to serve a 404 for unknown paths (Vercel rewrite `/(.*)` → `index.html` currently catches them).
4. **Image alt text audit.** Not done in this pass. Decorative images with empty alt are fine; meaningful images (rooms, venue, pool) need descriptive text.
5. **Content work.** FAQ answers are written but need owner review (see the note at the end of the FAQ work). Add visible FAQ sections to the room, wedding and pool pages.
6. **Structured data for venues and pools.** `EventVenue` and pool `Service` schema are not implemented.
7. **Blog or travel guides.** Not started. Needs keyword research first.
8. **llms.txt.** Optional, not created.

## Documents not produced in this pass
`04-KEYWORD-RESEARCH.md`, `05-COMPETITOR-ANALYSIS.md`, `07-AEO-GEO-STRATEGY.md`, `08-LOCAL-SEO.md`, `09-PERFORMANCE-REPORT.md`, `10-CONTENT-ROADMAP.md`, `11-ANALYTICS-PLAN.md`, `12-MIGRATION-CHECKLIST.md`, `13-QA-RESULTS.md`, `06-STRUCTURED-DATA.md`. Each needs the access listed above or a dedicated session.
