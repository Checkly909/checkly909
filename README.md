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

| Command             | Purpose                                                          |
| ------------------- | ---------------------------------------------------------------- |
| `npm test`          | Unit tests (Vitest)                                              |
| `npm run lint`      | ESLint                                                           |
| `npm run build`     | Type-check + production build                                    |
| `npm start`         | Serve the production build                                       |
| `npm run preview`   | Build and serve as a Cloudflare Worker on http://localhost:8787  |
| `npm run deploy`    | Build and deploy to Cloudflare Workers (needs `wrangler login`)  |
| `npm run cf-typegen`| Regenerate the Cloudflare binding types (`cloudflare-env.d.ts`)   |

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

## Deploy to Cloudflare Workers

The same repository also runs as a Cloudflare Worker through
[OpenNext](https://opennext.js.org/cloudflare). The Netlify configuration above keeps
working unchanged.

| File                   | Contents                                                                 |
| ---------------------- | ------------------------------------------------------------------------ |
| `wrangler.jsonc`       | Worker `checkly`, entry point `.open-next/worker.js`, static assets, observability |
| `open-next.config.ts`  | OpenNext settings — no KV, R2 bucket or queue is needed                   |
| `scripts/opennext/`    | Build-time patches that make Next.js 16.5 run in the Workers runtime (below) |
| `public/_headers`      | Long-lived caching for `/_next/static/*`                                  |
| `.dev.vars.example`    | Settings for the local Worker preview — copy to `.dev.vars` to use        |

### Why the build applies two patches

`@opennextjs/cloudflare` 1.20.19 was published before Next.js 16.5.0 and does not handle two
changes in it. Without the patches the deployed Worker answers HTTP 500 on every request:

1. Next.js loads its proxy configuration with `require(path.join(…))`. A Worker is bundled as an
   ES module, where a `require()` with a computed path cannot work, so it fails with
   `Dynamic require of "/.next/server/functions-config-manifest.json" is not supported`.
   `patch-next-server.mjs` switches that one read to `loadManifest()`, which the adapter inlines
   at build time.
2. Next.js's Turbopack runtime gained a function named `requireChunk` — the same name the adapter
   gives its own helper — so the adapter's helper replaced it and chunk loads stopped returning a
   Promise (`….then is not a function`). `patch-turbopack-runtime.mjs` renames Next.js's function
   in the build output before the adapter reads it.

Both run on every `opennextjs-cloudflare build` (they are OpenNext's `buildCommand` in
`open-next.config.ts`). Remove them once the adapter supports Next.js 16.5.

### Deploy

1. Cloudflare dashboard → **Workers & Pages → Create → Import a repository** → pick this
   repository (the Worker is named `checkly`). Build settings: **Build command**
   `npx opennextjs-cloudflare build`, **Deploy command**
   `npx opennextjs-cloudflare deploy -- --keep-vars`.
2. **Settings → Variables and Secrets** — add every variable from the table above. None of them
   live in `wrangler.jsonc`, so deploys need `--keep-vars` (already part of `npm run deploy`),
   otherwise Wrangler removes plain-text variables that are set only in the dashboard.
3. **Settings → Build → Variables and secrets** — add `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` as build variables as well: `next build` inlines them into the
   browser bundle.
4. Set `NEXT_PUBLIC_APP_URL` to the Worker URL (for example `https://checkly.example.workers.dev`).
   Netlify's `URL` fallback does not exist on Workers, so without it payment return links would
   point at localhost.
5. Supabase → Authentication → URL Configuration and Flutterwave → Webhooks: add the Worker URL
   the same way as for Netlify.
6. **Check after deploy:** `https://<worker-url>/api/health`.

The build copies the values of the project's `.env*` files into the Worker bundle, where they
act as fallbacks for variables missing in the dashboard. Deploy through Workers Builds, where no
`.env` files exist, and keep real values in the dashboard only. If you must deploy from your own
machine, move `.env.local` out of the project first — otherwise its keys, including the
service-role and Flutterwave secret keys, end up inside the Worker.

To try the exact Worker locally, run `npm run preview` and open http://localhost:8787. It serves
on port 8787, so set `NEXT_PUBLIC_APP_URL=http://localhost:8787` while testing payment return links.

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
