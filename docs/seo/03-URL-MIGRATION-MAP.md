# 03 — URL migration map (old → new)

The redirects are in `vercel.json` (`redirects`). They become active only when the new site serves `theroyallush.com`. Until then they have no effect on the old site.

| Old path | New path | Status |
|---|---|---|
| `/about-us/`, `/about-us-02/`, `/about-us-03/`, `/about-us-04/` | `/about` | Redirect (permanent) |
| `/contact/`, `/contact-2/`, `/contact-3/` | `/contact` | Redirect |
| `/accommodation/` | `/accommodations` | Redirect |
| `/accommodations/` | `/accommodations` | Redirect |
| `/accommodations/rooms-suites/` | `/accommodations/rooms-suites` | Redirect (trailing slash) |
| `/accommodation/suite-room-sewa/` | `/accommodation/suite-room` | Redirect — owner to confirm |
| `/accommodation/delux-room-services/` | `/accommodation/deluxe-room` | Redirect — owner to confirm |
| `/accommodation/dormitory-room-retreat/` | `/accommodation/dormitory-room` | Redirect — owner to confirm |
| `/accommodation/pool-parties/` | `/swimming-pool` | Redirect |
| `/accommodation/daily-swimming-charges/` | `/swimming-pool` | Redirect |
| `/accommodation/package-1/` | `/banquet-wedding` | Redirect |
| `/banquet-wedding/` | `/banquet-wedding` | Redirect (trailing slash) |
| `/swimming-pool/` | `/swimming-pool` | Redirect (trailing slash) |
| `/privacy-policy/` | `/privacy-policy` | Redirect (trailing slash) |
| `/terms-conditions/` | `/terms-conditions` | Redirect (trailing slash) |
| `/search-availability/` | `/accommodations/rooms-suites` | Redirect — the new site has no separate search page yet |
| `/about/`, `/contact` ... | (same) | Not needed |
| `/food-menu/`, `/spa-menu/`, `/shop/`, `/cart/`, `/checkout/`, `/my-account/`, `/wishlist/`, `/activity-*`, `/safari-tour/`, `/package-tours/`, `/coming-soon/` ... | — | No equivalent. Left unredirected (not found). |

Keep these redirects for at least one year after launch.
