# Findings

## Repos (authoritative)
- Ops app: `Kadamproduction/app` → Vercel `kadamproduction-opencode` (`prj_QquljzOCQ2A1V72q0FRvX6tl6VGv`), domain `app.kadamproduction.in`. Clean clone at `work/app-fix`.
- Public site: `Kadamproduction/KP-MAIN-SITE` → Vercel `kp-main-site` (`prj_rSFfZQtTeTfvMNeL87e07KCFLh66`), domains `kadamproduction.in` + `www`. Clone at `src/KP-MAIN-SITE`.
- Do **not** touch `Kadamproduction/gdrive-panel` or Turso DB `kp-g-drive`.
- `src/app` in this workspace is a **scratch extraction**, not a git checkout of the ops app (its remote points at KP-MAIN-SITE). Do not edit or commit there.

## Ops app (`work/app-fix`)
- Next 15.1, React 19, Tailwind v4 (`@import "tailwindcss"`), Turso/libSQL + Drizzle.
- UI primitives in `src/components/ui.tsx`: Button (sm h-8 / md h-10 / lg h-12), Input h-10, Select h-10, Card `glass-card rounded-xl`, Modal, Badge, EmptyState.
- Shell: `DashboardShell.tsx` (sidebar + mobile drawer + header), `Sidebar.tsx` (`glass-sidebar`, brand header `px-5 py-5`).
- **Logo bug:** sidebar renders `className="h-auto w-full max-h-28"` → can occupy 112px tall and full sidebar width.
- Theming already works: `.dark` class toggle + `dark:` variants + CSS vars (`--accent`, `--nav-active-bg`, …). Light mode exists.
- Server actions live in `src/server/*.ts` and return results only in settings (after the SMTP fix); most others still throw.

## Public site admin (`src/KP-MAIN-SITE`)
- `src/app/admin/page.tsx` is **2320 lines**, single component file.
- **Dark only:** hard-coded `bg-zinc-950`, `bg-black/40`, `border-white/10`, `text-zinc-400`, `text-white`, plus a purple/pink accent (`#8B5CF6`, `#EC4899`).
- Logo: sidebar `w-16 h-16`, mobile header `w-8 h-8`, both `/logo.png`.
- Nav items `h-12 px-4`, login page separate at `src/app/admin/login/page.tsx` (347 lines).
- `src/app/globals.css` sets `:root { --background:#000; --foreground:#fff }` and `body` black — global, so a light admin needs scoped tokens, not a global flip.

## Constraints from the user
- Visual improvements only. Data untouched. Colours stay.
- Both dark and light must work.
- Focus on element size, spacing, logo size.
- Admin panels first, foundation before visuals.
