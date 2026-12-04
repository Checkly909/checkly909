# Checkly — International Check Ordering Platform

Checkly lets customers order Personal Single, Business, Cashier's and Bill Pay
checks through a simple form with a live informational preview, tracked delivery
to the USA / Canada / UK, USD prices converted to NGN at checkout, and payment
through Flutterwave. Orders are fulfilled from the admin dashboard at `/admin`.

**Stack:** Next.js 16 (App Router, TypeScript) · Tailwind CSS v4 · Supabase
(Auth + PostgreSQL + Row Level Security) · Flutterwave v3 · Lucide icons.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command         | Purpose                         |
| --------------- | ------------------------------- |
| `npm test`      | Unit tests (Vitest)             |
| `npm run lint`  | ESLint                          |
| `npm run build` | Type-check + production build   |
| `npm start`     | Serve the production build      |

## Environment

Copy `.env.example` to **`.env.local`** — the name must be exactly that (Windows
Notepad saves as `.env.local.txt`, which Next.js ignores). Never commit it.

| Variable                        | Required for                                      |
| ------------------------------- | ------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Sign-in, database, orders                         |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sign-in, database, orders                         |
| `SUPABASE_SERVICE_ROLE_KEY`     | Orders, payments, admin (server only)             |
| `FLW_PUBLIC_KEY`                | Flutterwave checkout                              |
| `FLW_SECRET_KEY`                | Flutterwave checkout + verification (server only) |
| `FLW_SECRET_HASH`               | Flutterwave webhooks (server only)                |
| `NEXT_PUBLIC_APP_URL`           | Payment return URL (`http://localhost:3000` locally) |
| `RESEND_API_KEY`, `EMAIL_FROM`  | Optional — email alerts (in-app notifications work without them) |

## Database

Run these in the Supabase SQL Editor, in order:

1. [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql) — tables, Row Level Security
2. [`supabase/migrations/0002_seed_initial_data.sql`](supabase/migrations/0002_seed_initial_data.sql) — products, delivery options, starting exchange rate
3. [`supabase/migrations/0003_table_grants.sql`](supabase/migrations/0003_table_grants.sql) — table privileges for the API roles
4. [`supabase/migrations/0004_quantity_defaults.sql`](supabase/migrations/0004_quantity_defaults.sql) — Personal Single and Business checks orderable from 1 check (data only; safe to re-run)

Migration 0003 is required in projects that do not grant the `anon` /
`authenticated` / `service_role` roles access automatically. Without it the
storefront shows "Products are temporarily unavailable" and checkout reports that
currency conversion is unavailable.

Migration 0004 adds no tables or columns. It changes the default quantity list and
updates only the two seeded rows that still carry the old `2–6` default, so it never
overwrites a quantity rule an administrator has already changed.

## Storefront settings (no deploy needed)

These are stored in the database and read on every request, so saving them in
`/admin` changes the live site immediately:

| Setting | Where | What customers see |
| --- | --- | --- |
| Quantity rule per check type (range such as 1–6, or specific quantities) | `/admin/products` → *Quantity rule* | The quantity chips and their label, e.g. "Quantity (1–6 checks)". Orders with any other quantity are rejected by the API. |
| Delivery option names, estimated times, prices and descriptions | `/admin/delivery` → *Edit* | The delivery choices at checkout |
| Additional delivery information | `/admin/delivery` → *Additional delivery information* | A note under the delivery choices at checkout |

**Quick health check:** open `http://localhost:3000/api/health`. The `database`
section reports whether each API role can read the tables, and `integrations`
lists any missing environment variables.

## First admin account

1. Register at `/auth/register` and confirm the email.
2. Grant the admin role:
   ```bash
   node scripts/make-admin.mjs you@example.com
   ```
   (`--remove` revokes it. The script reads `.env.local`; keys are never printed.)
3. Sign in and open `/admin`.

## Deploy to Netlify

The repo ships a `netlify.toml` (build `npm run build`, publish `.next`, Node 24).
Netlify detects Next.js and installs its Next.js runtime automatically.

1. Netlify → **Add new site → Import an existing project** → pick the GitHub repository.
2. **Site configuration → Environment variables** — add every required key (values
   live only in Netlify, never in the repository):

   | Variable | Scope | Notes |
   | --- | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Builds, Functions | |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Builds, Functions | Baked into the browser bundle at build time |
   | `SUPABASE_SERVICE_ROLE_KEY` | Functions | Server only — never expose |
   | `FLW_PUBLIC_KEY` | Functions | |
   | `FLW_SECRET_KEY` | Functions | Server only — never expose |
   | `FLW_SECRET_HASH` | Functions | Must match the Flutterwave webhook secret |
   | `NEXT_PUBLIC_APP_URL` | Builds, Functions | Your production URL, e.g. `https://checkly.example.com`. Leave unset to use Netlify's site URL. |
   | `RESEND_API_KEY`, `EMAIL_FROM` | Functions | Optional |

   `NEXT_PUBLIC_*` values are compiled into the site during the build, so changing
   one requires a new deploy.
3. Supabase → Authentication → URL Configuration: add
   `https://<your-site>/auth/callback` (and the local URL for development).
4. Flutterwave → Webhooks: `https://<your-site>/api/payments/flutterwave/webhook`.
5. **Check after deploy:** `https://<your-site>/api/health` shows every integration
   and whether each database role can read the tables.

To reproduce the Netlify build on your own machine, run the build engine Netlify uses
(no Netlify login or linked site needed):

```bash
NETLIFY=true CONTEXT=production npx --yes @netlify/build
```

It installs the Next.js runtime declared in `netlify.toml`, runs `npm run build` and
packages everything into `.netlify/`. Netlify builds on Linux. On Windows the final
packaging step for the `proxy.ts` function fails inside Netlify's own loader, which
does not handle drive-letter paths; deployments are not affected.

## Going live

- Set `NEXT_PUBLIC_APP_URL` to the production URL.
- Add the environment variables to the hosting provider (never to source control).
- Flutterwave → Webhooks: `https://<your-domain>/api/payments/flutterwave/webhook`,
  with the secret hash matching `FLW_SECRET_HASH`.
- Supabase → Authentication → URL Configuration: add `https://<your-domain>/auth/callback`.
- Use Flutterwave **test** keys until you are ready to take real payments.

## Where things live

| Path                                | Contents                                             |
| ----------------------------------- | ---------------------------------------------------- |
| `src/app/`                          | Pages and API routes                                 |
| `src/app/api/payments/flutterwave/` | `initialize`, `verify`, `webhook`                    |
| `src/app/api/admin/`                | Server-verified admin endpoints                      |
| `src/lib/payments/`                 | Flutterwave client + payment confirmation service    |
| `src/lib/supabase/`                 | Browser / server / admin clients, auth, DB status    |
| `src/lib/data/store.ts`             | Catalog, delivery options and exchange-rate reads    |
| `src/lib/currency/converter.ts`     | USD totals and USD → NGN conversion                  |
| `src/lib/catalog/quantity.ts`       | Quantity rules: cleaning, labelling and validation   |
| `src/lib/catalog/settings.ts`       | Admin-written delivery information (server only)     |
| `src/components/preview/`           | Live informational check preview                     |
| `src/components/illustrations/`     | Hand-drawn SVG illustrations and decorative shapes   |
| `src/components/checkout/`          | 3-step checkout                                      |
| `src/proxy.ts`                      | Session refresh + route protection                   |

The live preview is an informational representation of submitted details — it is
not a printable or negotiable instrument and contains no bank credentials.
