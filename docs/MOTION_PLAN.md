# Website motion plan

Status: proposal. Nothing here is built yet.

## 1. What exists today

- **Smooth scrolling:** Lenis, driven by GSAP's ticker (`frontend/src/lib/motion.js`). Off for reduced-motion users.
- **Reveal on scroll:** elements marked `data-reveal` fade and rise in, staggered in groups. Photos marked `data-reveal="scale"` settle from a slight zoom.
- **Parallax:** hero background and some decorative layers drift with scroll (`data-parallax`, `data-parallax-hero`).
- **Headings:** `RevealText` fills words in one by one as you scroll (section headings).
- **Buttons:** brown circle fill and roll-text on hover (ported from the theme).
- **Cards:** lift on hover (`card-hover`).
- **Sliders:** Swiper for rooms, pool and testimonials.
- **Room list:** cards animate in with Framer Motion when they enter view.
- **Menu:** the mobile drawer opens and closes, and locks page scroll.

## 2. Section by section

| Section (where) | Today | Proposed |
|---|---|---|
| **Hero** (home) | Background parallax only | Intro sequence on first load: headline lines rise in one after another, then the photo settles from a zoom. Keep the parallax. |
| **About experience** (home) | Reveal | Photo wipes in from one side with a soft mask; text reveals line by line. |
| **Rooms** (home slider) | Slider only | Cards enter with a stagger when the section comes into view. Hover: photo zooms slowly, "Explore" arrow slides. |
| **Banquet** (home) | Cards with hover label | Image reveals with a wipe on enter. The "From ₹…" label slides up on hover (already partly there). |
| **Pool** (home slider) | Slider only | Same card entrance as rooms. Party and day-pass cards use the same hover. |
| **Amenities** (home) | Rotating icon on hover | Icons draw in (stroke animation) when visible; a quiet stagger across the row. |
| **Marquee strip** (home) | Continuous scroll | Pause on hover (already partly), keep speed. Nothing else. |
| **Why choose us** (home, about) | Reveal | Each point's icon scales in, then its text. The photo at the bottom settles from zoom. |
| **Hotel & resort** (home) | Reveal | Parallax on the large image; text lines reveal. |
| **Testimonials** (home, banquet) | Slider | Quote text fades word by word on the active card. Arrows get a hover slide. |
| **Call to action** (home, about, pool) | Reveal | Background parallax. Button uses the existing brown fill. |
| **Page titles** (rooms, about, pool, banquet, contact) | Static | Title line reveals; breadcrumb fades in after it. Background image slow zoom on load. |
| **Rooms list page** | Framer cards on view | Keep. Add the same photo wipe as home. |
| **Room detail page** | Gallery and sidebar | Gallery slides with a smooth crossfade. Sidebar fades in after the gallery. Booking panel: no motion while typing. |
| **About story, FAQ** | Reveal | FAQ answers open with a height animation (smooth expand/collapse). |
| **Pool & banquet pages** | Reveal | Facilities icons stagger in. Experience text reveals line by line. |
| **Contact** | Reveal | Form fields rise in order. Success message fades in. No motion on the input itself. |
| **Navigation bar** | Fixed | Hides on scroll down, shows on scroll up. Background gains shadow after 40px scroll. |
| **Mobile menu** | Opens | Links stagger in when the drawer opens. |
| **Page changes** | Instant | Short fade between pages (about 250ms). No slide, so it stays fast. |
| **Footer** | Static | Columns reveal together, once. |

## 3. Site-wide rules

1. **Reduced motion:** every effect above is off or reduced to a simple fade when the visitor's system asks for reduced motion. This is already the rule for Lenis and reveals; extend it to every new effect.
2. **Speed:** entrances 0.5–0.8s, hovers 0.2–0.4s, nothing longer than 1.2s. No motion blocks reading.
3. **Once only:** entrance animations play once per visit, not every time you scroll back.
4. **Performance:** only animate `transform` and `opacity` (cheap on phones). No layout-changing animation on scroll.
5. **Accessibility:** no motion that flashes, no effect that hides content from screen readers, focus states stay visible during hover effects.
6. **Mobile:** fewer parallax layers and smaller offsets under 768px. Sliders keep swipe as the main action.

## 4. Phases

1. **Foundation (small):** page-change fade, navbar hide/show with shadow, mobile menu stagger, page-title reveal. Affects every page, lowest risk.
2. **Sections on home:** hero intro sequence, rooms/pool/banquet card entrances and hover polish, amenity icon draw-in, testimonial word reveal.
3. **Inner pages:** about FAQ expand, room gallery crossfade, pool and banquet facility stagger, contact form stagger.
4. **Polish and check:** reduced-motion check on every page, mobile check at 375px and 768px, performance check (no dropped frames on scroll).

Each phase is shown to you in the local preview before it's deployed.

## 5. Decisions needed

1. **Overall level: decided: subtle.** Quiet fades and small lifts, no wipes or drawn lines.
2. **Hero intro: decided: yes, gentle intro** (headline fades up line by line, then the photo settles).
3. **Page transitions: decided: short fade** (about 250ms, no sliding).
4. **Navbar: decided: hide on scroll down, reappear on scroll up.**
