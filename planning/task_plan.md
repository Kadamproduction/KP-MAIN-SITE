# Task Plan — Foundation + Admin Panel Polish

**Goal:** Ship a shared foundation (config / errors / logging) to both apps, then improve the
two admin panels visually — sizing, spacing, logo scale, touch targets, dark **and** light —
with zero data loss and no changes to colour identity.

**Status:** in_progress

## Phases

### Phase 1: Foundation (both repos)
**Status:** in_progress
- `src/lib/config.ts` — single place for env access, defaults, validation
- `src/lib/errors.ts` — `ActionResult`, `ok()`, `fail()`, `toUserMessage()`
- `src/lib/logger.ts` — structured server-side logging
- Wire the ops app's settings actions to the shared `ActionResult`
- Typecheck both repos

### Phase 2: Ops app admin visual pass
**Status:** pending
- Sidebar logo: cap height/width so it never dominates the panel
- Sidebar header + nav rhythm and spacing
- Touch targets ≥ 44px on mobile for buttons/inputs
- Consistent card padding and section spacing
- Verify dark + light at 390 / 768 / 1440

### Phase 3: Public-site admin — light mode
**Status:** pending
- Introduce semantic surface tokens (page / panel / border / text) over the hard-coded
  zinc + white/10 palette, keeping the current dark look pixel-identical
- Add a light palette + theme toggle for the admin
- Verify both themes at 390 / 768 / 1440

### Phase 4: Verification + handoff
**Status:** pending
- `tsc --noEmit` clean on both repos
- Production build clean
- Live smoke test: both panels load, login works, data unchanged
- Record results in progress.md

## Next Step
Write the foundation modules in both repos, then typecheck.
