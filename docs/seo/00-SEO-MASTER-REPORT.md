# 00 — SEO master report (The Royal Lush)

## A. Current state (before this work)
- Every page had the same title, "Royal Lush". No descriptions, social tags, canonicals, sitemap, robots file or structured data.
- Unknown addresses returned an empty page with HTTP 200.
- The old WordPress site (theroyallush.com) remains the official domain. Its sitemap includes many template pages with no new equivalent.

## B. Implemented (not committed)
- Page-specific titles, descriptions, canonicals, robots and social tags for all 12 public pages, set in the browser and written into the build output for static pages.
- Hotel, room (with starting price in INR) and breadcrumb structured data.
- Real "not found" page, kept out of search.
- `robots.txt` and `sitemap.xml` for the public site. The staff portal is blocked from search.
- 35 permanent redirects for legacy addresses, ready for the domain move.

## C. Remaining actions
See `15-REMAINING-ACTIONS.md`. The main ones: owner confirmation of redirects and canonical domain, Search Console and Business Profile access, room-page head generation, full content prerendering, true 404 status, keyword research.

## D. Risks
- **Canonical domain:** setting canonicals to `theroyallush.com` before the new site serves it would mislead search engines. Keep `VITE_SITE_URL` on the Vercel address until the switch.
- **Client-rendered content:** body content is still rendered by JavaScript. Only the head is per page for static pages.
- **Soft 404:** unknown addresses return HTTP 200 until the host returns a real 404.
- **Redirect coverage:** only business pages with equivalents are mapped. Other legacy URLs will return "not found" after the move; that is intended but should be watched in Search Console.
- **Untested in browser:** the metadata and redirects were checked by build output and tests, not by a live crawl.

## E. 30/60/90-day roadmap
- **30 days:** owner confirms redirects and canonical plan; commit this work; deploy to the Vercel address; set up Search Console and Business Profile access; check the robots and sitemap files on the live site.
- **60 days:** room-page head generation; image alt audit; keyword and competitor research; visible FAQ sections on commercial pages; structured data for venues and pools.
- **90 days:** decide prerendering vs SSR; cutover to `theroyallush.com` with redirects and sitemap submission; monitor coverage, queries and booking conversions; start a travel-guide plan based on research.
