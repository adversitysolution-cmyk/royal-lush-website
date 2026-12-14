# 02 — Legacy website audit (theroyallush.com)

Source: the old site's XML sitemaps (`page-sitemap.xml`, `product-sitemap.xml`, `mphb_room_type-sitemap.xml`), fetched on 13 Dec 2026, and the public pages read earlier in this project.

## Findings
- The old site is WordPress. Its sitemap index lists 40+ page-type URLs. Many are template or leftover pages, not business pages: `activity-1`, `activity-2`, `adventure-travel`, `safari-tour`, `package-tours`, `pricing-plan`, `run`, `coming-soon`, `purchase-guide`, `product/test-product`, `service-details`, `team-details`, `wellness-retreats`, `spa-menu`, `food-menu`, `shop`, `cart`, `checkout`, `my-account`, `wishlist`. These have no equivalent on the new site and should not be redirected to unrelated pages.
- Business pages with an equivalent: home, about (`about-us`, `about-us-02/03/04`), contact (`contact`, `contact-2/3`), accommodations, rooms & suites, room pages (`suite-room-sewa`, `delux-room-services`, `dormitory-room-retreat`), banquet & wedding, swimming pool, pool parties, daily swimming charges, package 1, privacy policy, terms & conditions.
- Booking-system pages (`booking-confirmation/*`, `search-availability`, `search-results`) belong to the old WordPress booking plugin. Their new equivalents are the room search and the enquiry flows.
- Not compared yet: old page titles, meta descriptions and content. Those require fetching each old page's head, which is listed as remaining work.

## Decisions
- Redirect only pages with a true equivalent (see `03-URL-MIGRATION-MAP.md`).
- Leave unmatched legacy URLs unredirected so they return "not found". Do not send them to the home page.
- Room mapping (`suite-room-sewa` → Suite, `delux-room-services` → Deluxe, `dormitory-room-retreat` → Dormitory) is an inference from the names. Confirm each one with the owner before go-live.
