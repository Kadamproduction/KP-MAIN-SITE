# Architecture — Main Site + Admin

Kadam Production's public website and its admin panel, built with Next.js App Router.
The public pages and the admin UI live in the same deployment; the admin is gated by a
signed session cookie and middleware.

## Runtime

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19 |
| Styling | Tailwind CSS 4 |
| Content store | `database.json` in Cloudflare R2, accessed through `src/utils/vercelDb.ts` |
| Media | Cloudflare R2 (`@aws-sdk/client-s3`), served from `R2_PUBLIC_URL` |
| Admin auth | HMAC-signed token in an HttpOnly `admin_token` cookie (`src/lib/adminToken.ts`) |
| Email | Nodemailer, SMTP settings stored in the content store |

## Directory map

```
src/
  app/                     routes only
    (public pages)         /, /about, /services, /gallery, /contact, /fast
    admin/page.tsx         thin entry -> features/admin/AdminDashboard
    admin/login|reset-password
    api/                   route handlers (see API map)
  features/admin/          admin feature module
    AdminDashboard.tsx     UI composition + local UI state
    api.ts                 typed HTTP client (all admin endpoints)
    types.ts               domain types + gallery categories
  components/              public-site presentation components
  context/AuthContext.tsx  admin session + public site settings provider
  lib/                     config, API response helpers, errors, logger, auth token
  utils/                   R2 store, S3 client, password hashing
  middleware.ts            admin route gate
```

### Layering rules

1. **Routes** (`src/app/**/page.tsx`) compose features and read params. They contain no
   fetch/HTTP detail.
2. **Feature UI** owns presentation and local UI state. Network calls go through
   `features/admin/api.ts`, never inline `fetch`.
3. **API routes** own request validation, authorization and response shape. They call
   `vercelDb`; they never render UI.
4. **Data access** is confined to `src/utils/vercelDb.ts` and `src/utils/s3.ts`.
5. **Cross-cutting concerns** live in `src/lib`: `config`, `api`, `errors`, `logger`,
   `adminToken`.

## Request flows

### Public page
`app/page.tsx` (server component) → `vercelDb.get*()` → R2 `database.json` → rendered HTML.

### Admin dashboard
`app/admin/page.tsx` → `features/admin/AdminDashboard` (client) → `AuthContext` verifies
the session cookie → `features/admin/api.ts` → `/api/public/data` + `/api/admin/*`.

### Admin save
Dashboard stages edits and R2 uploads → `saveAdminData()` → `POST /api/admin/save`
(signature checked by `adminTokenFrom`) → `vercelDb.set*()` → R2 → dashboard reloads.

## Environment configuration

All environment reads belong in `src/lib/config.ts`; do not read `process.env` in
features or components.

| Variable | Required | Purpose |
| --- | --- | --- |
| `R2_ACCOUNT_ID` | yes | R2 endpoint |
| `R2_ACCESS_KEY_ID` | yes | R2 credentials |
| `R2_SECRET_ACCESS_KEY` | yes | R2 credentials |
| `R2_BUCKET_NAME` | no | defaults to `kadam-assets` |
| `R2_PUBLIC_URL` | no | defaults to `https://assets.kadamproduction.in` |
| `ADMIN_AUTH_SECRET` | production | signs admin session tokens (32+ chars) |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | first run | seed credentials |

`config` reads lazily and `assertConfig()` throws only when a route that needs R2 runs,
so a build without secrets still compiles.

## Error handling

- Expected failures return `{ error }` with an explicit status.
- Unexpected throws go through `handleRoute(name, fn)` in `src/lib/api.ts`: one
  structured log line, generic 500 body, no stack traces or secrets.
- `src/lib/logger.ts` redacts keys matching pass/token/secret/key/auth/cookie.
- Client code surfaces the API's `error` text; it does not invent messages.

Migrate remaining route handlers to `handleRoute` when they are touched; do not add
new raw `try/catch` blocks.

## API map

| Route | Auth | Purpose |
| --- | --- | --- |
| `GET /api/public/data` | public | all site content + settings |
| `POST /api/auth/login` | public | password login, sets cookie |
| `POST /api/auth/reset-request` / `reset-confirm` | public | password reset |
| `POST /api/auth/recovery-reset` | public | recovery-key reset |
| `POST /api/admin/save` | admin | persist content + cleanup R2 |
| `POST /api/admin/credentials` | admin | read credentials metadata |
| `POST /api/admin/change-credentials` | admin + OTP | rotate username/password |
| `POST /api/admin/send-otp` | admin | email a 6-digit OTP |
| `POST /api/admin/test-smtp` | public | send a test email |
| `POST /api/upload` | admin | R2 upload, image/video compression |

## Known hotspot and staged refactor

`features/admin/AdminDashboard.tsx` is ~2.2k lines. Types and HTTP calls are extracted;
the next safe steps are:

1. Move each tab body (`gallery`, `videos`, `services`, `vibrants`, `signature`, `about`,
   `settings`) into `features/admin/sections/*` receiving typed props.
2. Move the content state + load/save into `features/admin/useAdminContent.ts`.
3. Replace remaining `any` and `alert()` calls with typed results and inline errors.

Until then: keep new logic out of the dashboard — add it to `features/admin` modules.
