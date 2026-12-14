# 01 — Project discovery

## Stack
- React 19 with Vite (frontend), React Router 7 (`react-router-dom`), Tailwind CSS 4, Swiper, Framer Motion, GSAP/Lenis.
- Client-side rendered single-page app. No SSR framework. No Helmet-style library.
- Backend: Node 24, Fastify, PostgreSQL (Neon). Serves `/api/v1/*` on a separate Vercel project.
- Staff portal: separate Vite app (`admin/`), not public.
- Deployment: Vercel. Website project `royal-lush-website`, API `royal-lush-api`, staff portal `royal-lush-admin`.

## Public routes (frontend)
| Path | Page | Dynamic content |
|---|---|---|
| `/` | Home | Rooms, pool and banquet from API |
| `/about` | About | — |
| `/contact` | Contact (form posts to `/api/v1/enquiries`) | — |
| `/accommodations` | Accommodations overview | Rooms, banquet, pool from API |
| `/accommodations/rooms-suites` | Rooms list | Rooms from API |
| `/accommodation/:slug` | Room detail (suite-room, deluxe-room, dormitory-room) | Room from API |
| `/banquet-wedding` | Banquet & wedding | Packages from API, enquiry form |
| `/swimming-pool` | Pool | Passes from API, enquiry form |
| `/faq` | FAQ (tabs, search) | — |
| `/privacy-policy` | Privacy policy | — |
| `/terms-conditions` | Terms & conditions | — |
| `/availability` | Room availability (only when `VITE_LIVE_ROOM_SEARCH` is on) | API |
| `*` | Not found | — |

## Existing SEO before this work
- `index.html` had only `<title>Royal Lush</title>`. No description, no social tags, no canonical, no structured data.
- Every route shared that one title.
- No `robots.txt` or `sitemap.xml` existed in the repository.
- Unknown addresses rendered an empty page with HTTP 200 (soft 404).

## Protected functionality (not changed)
Booking, quotes, holds, payments logic, the enquiry API, the staff portal and the room data were not altered for SEO.

## Migration risks
- The old WordPress site is served from `theroyallush.com`. The new site is currently on `royal-lush-website.vercel.app`. Canonical tags must not point at `theroyallush.com` until the new site serves that domain, or search engines would credit the old URLs with content they don't serve.
- Client-only metadata is invisible to crawlers that do not run JavaScript. The build step in `frontend/scripts/prerender-head.mjs` fixes this for the static pages. Room pages still depend on JavaScript for their title and details.
