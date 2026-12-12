# frontend/

The public website for The Royal Lush: React 19, Vite, Tailwind CSS v4, GSAP + Lenis for scroll motion, Swiper for carousels.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run lint     # oxlint
```

- Pages live in `src/pages/`, sections in `src/components/` (grouped per page: `about/`, `banquet/`, `pool/`, `rooms/`, `contact/`).
- Design tokens and the theme's button/hover effects are in `src/index.css`; scroll motion is in `src/lib/motion.js`.
- Forms are client-side only for now. In Phase 2 they call the backend through a client generated from [`../api/openapi.yaml`](../api/openapi.yaml) — see [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md#13-how-the-frontend-connects).
