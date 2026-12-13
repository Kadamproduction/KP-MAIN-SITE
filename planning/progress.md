# Progress Log

## Session 1 — 2026-11-28

### Done before this task
- SMTP fix shipped to the ops app (`a72f710`), verified with a real test send to `info@trishulhub.com`.
- Cloudflare zone active; `assets.kadamproduction.in` serving media.

### This task
- Created planning files (`task_plan.md`, `findings.md`, `progress.md`).
- Recon: read `ui.tsx`, `Sidebar.tsx`, `DashboardShell.tsx`, main-site admin markup.
- Found: ops sidebar logo unbounded (`w-full max-h-28`); main-site admin is dark-only with
  hard-coded zinc palette across 2320 lines; global `body` is black so light mode must be scoped.

### Phase 1 — foundation (done)
- Ops app `d25742c`: `src/lib/config.ts`, `errors.ts`, `logger.ts`; settings actions use the shared `ActionResult`.
- Public site `63d6cc5`: same three modules under `src/lib/`.
- `tsc --noEmit` exit 0 on the ops app.

### Phase 2 — ops admin visual pass (done, deployed)
- `3d3eeae`: sidebar logo moved into a fixed 64px slot (was `w-full max-h-28` → rendered 215×112);
  nav rows and buttons/inputs get a 44px touch target on small screens.
- `4acf5c1`: settings cards no longer pinned to 512px — two-column grid on `lg`, stacked on mobile.
- Verified live: logo 64×64, nav row 44px, cards at x=288 and x=856 (552px each), overflowX 0 at 1440 and 390,
  both themes rendered.

### Phase 2b — speed + smoothness (done, deployed `f5eac0b`)
- Root cause of the janky theme switch: `src/lib/theme.tsx` ran a 1s clip-path wipe, waited for it,
  applied the theme, then ran a second 1s wipe. Replaced with a single-frame swap and a
  `.theme-switching` rule that mutes transitions for two frames.
- Measured live: dark 1ms, light 2ms (was 1000ms before the swap even started). Overlay element removed.
- Dead code removed (ponytail): `#theme-overlay` machinery, `theme-wipe-in/out` keyframes, unused
  `getSmtpSettings()`.
- Dark-mode contrast fix on dashboard summary cards (`text-gray-900` had no dark variant).
- `transition-all` narrowed to the animated properties in StatCard and Sidebar.
- Server was never the problem: functions run in `bom1`, public TTFB 120–200ms.

### Phase 2c — measured audit (2026-11-28, deployed `6021d5e`)
- Theme switch now 1–2ms (was 1000ms). Verified in the live app.
- Route skeleton replaces the centred spinner (no flash, no layout jump).
- Measured app: TTFB 6ms (cached shell), first load ~600ms, client-side nav to /finance 301ms + 333ms content, JS ~103KB.
- Measured public site: home 99KB HTML, 0 missing alt, 146 next/image refs, **12 `<video>` elements on the home page**.
- Measured main-site `/admin`: TTFB **0.97s** vs 0.14–0.26s for public pages.
- App `/finance` and `/orders` load every row with no pagination (filters run in JS) — next lever on large data.

### Next
- Per-section spacing/colour audit for orders, inventory, finance, employees, teams.
- Phase 3: public-site admin light mode (currently hard-coded dark across 2320 lines), plus caching to cut its 0.97s TTFB.
- Public site: cut the number of autoplaying videos on the home page (mobile weight).
