# Kadam Production — Main Site + Admin

Public marketing site and admin panel for Kadam Production (event production, Surat).
Built with Next.js App Router, React 19 and Tailwind CSS 4. Content and media are stored
in Cloudflare R2, so the site deploys to Vercel without a database server.

- Public site: `/`, `/about`, `/services`, `/gallery`, `/contact`, `/fast`
- Admin panel: `/admin` (login at `/admin/login`)

## Quick start

```bash
cp .env.example .env.local     # fill in R2 credentials + ADMIN_AUTH_SECRET
npm ci
npm run dev                    # http://localhost:3000
```

The admin signs in with the credentials seeded in the content store; configure SMTP under
Admin → Settings to enable OTP/test email.

## Environment

| Key | Required | Notes |
| --- | --- | --- |
| `R2_ACCOUNT_ID` | yes | Cloudflare R2 endpoint |
| `R2_ACCESS_KEY_ID` | yes | R2 token |
| `R2_SECRET_ACCESS_KEY` | yes | R2 token |
| `R2_BUCKET_NAME` | no | defaults to `kadam-assets` |
| `R2_PUBLIC_URL` | no | defaults to `https://assets.kadamproduction.in` |
| `ADMIN_AUTH_SECRET` | production | signs the admin session cookie (32+ chars) |

All access goes through [`src/lib/config.ts`](src/lib/config.ts). Never commit `.env.local`.

## Project structure

```
src/app/               routes: public pages, /admin, /api
src/features/admin/    admin dashboard, typed API client, domain types
src/components/        public-site components
src/context/           admin session + site settings provider
src/lib/               config, API/error helpers, logger, admin token
src/utils/             R2 content store, S3 client, hashing
```

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for layers, request flows, the API map
and the admin refactor plan. [docs/CONVENTIONS.md](docs/CONVENTIONS.md) covers naming and
code style.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | local development |
| `npm run build` | production build |
| `npm run start` | serve the production build |
| `npm run lint` | ESLint |

## Deployment

Deploys to Vercel from `main`. Add the environment variables above to the project before
the first deploy; media uploads require the R2 token to include object read/write for the
bucket. The admin session cookie is HttpOnly and signed with `ADMIN_AUTH_SECRET`.
