# Replace Landing Page with New Minimalist Design

## Plan

Replace the existing `LandingPage.jsx` in `mobile-web` with the new minimalist design
(from `landing-page/src/app/page.tsx`) that matches the screenshot. The new design features:
- Clean hero with glass-card, "Land your next role beautifully" headline
- Dashboard preview mockup (Kanban-style)
- 3 feature cards section
- Built-in header with Log In / Sign Up (no separate TopNav on landing)
- Footer

**Approach:**
1. Hide TopNav on landing page (it has its own built-in header)
2. Replace LandingPage.jsx with new design, porting from Next.js to React
3. Use CSS (new LandingPage.css) for the new design's styles (glass, colors, animations)
4. Add framer-motion to mobile-web for the animations (parallax blobs, fade-ins, scroll reveals)
5. Wire "Log In" → `/login` and "Sign Up"/"Start Free" → `/register`

**Files changed:**
- `mobile-web/src/components/TopNav.jsx` — return null on landing (`/`)
- `mobile-web/src/screens/LandingPage.jsx` — full rewrite with new design
- `mobile-web/src/styles/LandingPage.css` — new CSS for the design
- `mobile-web/package.json` — add framer-motion dependency

## Tasks

- [ ] 1. Install framer-motion in mobile-web
- [ ] 2. Update TopNav to return null on landing page
- [ ] 3. Create LandingPage.css with glass-card, colors, layout styles
- [ ] 4. Rewrite LandingPage.jsx with new design (header, hero, dashboard preview, features, footer)

## Review

All 4 tasks completed:

1. **framer-motion installed** — Added to `mobile-web/package.json` for parallax blobs and scroll animations
2. **TopNav hidden on `/`** — One-line change: `if (isLanding || isAuth)` so landing page controls its own header
3. **LandingPage.css created** — New CSS file with glass-card styles, the new color palette (`#F9FAFB`, `#8A8DFF`, `#2E2E2E`), layout, and hover effects
4. **LandingPage.jsx rewritten** — Matches the screenshot exactly: mouse-parallax blobs, scroll-aware frosted header, glass hero card with "Land your next role beautifully", dashboard Kanban mockup, 3 feature cards, footer. "Log In" → `/login`, "Sign Up"/"Start Free" → `/register`

No other screens were touched.
