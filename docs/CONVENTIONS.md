# Conventions — Main Site + Admin

## Files and folders

- Route files are fixed by Next.js: `page.tsx`, `route.ts`, `layout.tsx`.
- React components: `PascalCase.tsx` (`ProjectsSection.tsx`, `AdminDashboard.tsx`).
- Modules/hooks/helpers: `camelCase.ts` (`adminToken.ts`, `vercelDb.ts`).
- Feature folders group by domain, not by file type: `features/admin/{types,api}.ts`.
- UI that only one feature uses lives in that feature; shared visual primitives live in
  `src/components`.

## Imports

- Use the `@/` alias for anything outside the current folder.
- Order: framework → third-party → `@/` modules → relative → types.
- Server-only helpers must never be imported by a `'use client'` file.

## Components

- One exported component per file; helpers stay unexported.
- Keep `'use client'` at the leaves. Pages should stay server components unless they need
  browser state.
- Props are typed inline for small components, named `Props` for reused ones.
- No display logic in API routes, no `fetch` in presentational components.

## Naming

- Booleans: `is/has/can` prefix (`isLocal`, `hasChanges`).
- Handlers: `handleX` for UI events; `onX` for props.
- API helpers: verb-first (`fetchAdminData`, `saveAdminData`, `uploadToR2`).
- Types/interfaces: `PascalCase`; no `I`/`T` prefixes.
- Constants: `SCREAMING_SNAKE_CASE` (`ADMIN_CATEGORIES`).

## Errors and logging

- Return expected failures as `{ error, status }`; never throw for user input errors.
- Log with `logger`, never `console.log`, on the server.
- Never log passwords, tokens, cookies or full request bodies.
- Wrap route handlers in `handleRoute` so unknown failures are logged once.

## Environment

- Read env only through `src/lib/config.ts`.
- New variables need a row in `docs/ARCHITECTURE.md` and `.env.example`.
- `.env.local` is never committed.

## State

- Public pages: data comes from the server; client state is local UI state only.
- Admin: `AdminDashboard` owns staged content state; the session lives in `AuthContext`.
- Prefer derived values over duplicated state; snapshots (`initial*`) exist only for
  dirty checking.
