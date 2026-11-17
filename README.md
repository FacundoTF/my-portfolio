# Portfolio

Bilingual (Spanish and English) pixel-art portfolio for Facundo Farneda. A React single-page app
with a Hono API on Node.js, deployed to Vercel: the pages are static files on the CDN and the API runs
as one serverless function. Projects are pulled live from GitHub and the contact form sends email
through Resend.

## Stack

| Area     | Tools                                                                             |
| -------- | --------------------------------------------------------------------------------- |
| Runtime  | Node.js 22, npm workspaces, Vercel (Build Output API), Upstash Redis              |
| Backend  | Hono, Zod, Resend (HTTP API), GitHub REST API                                     |
| Frontend | React 19, Vite, TypeScript, plain CSS, `motion` (stepped transitions), typed i18n |
| Quality  | Biome, `tsc`, Vitest + Testing Library, Playwright + axe-core, GitHub Actions     |

## Architecture

```
apps/
  api/             Hono API (one Vercel function) and the SEO page rendering used at build time
    content/         project overrides (see "Editing content")
    src/
      compose.ts     composition root (the only place adapters are chosen and wired)
      vercel.ts      Vercel function entry point; dev.ts is the local server
      contact/       domain, application, infrastructure (one folder per feature)
      projects/      domain, application, infrastructure
      shared/        config validation, HTTP plumbing, Redis client, SEO page rendering
  web/             Vite + React app
    src/
      app/           shell: header, nav, language switch, theme toggle
      features/      hero, projects, skills, experience, education, certifications, contact (container + presentational)
      ui/            atoms: Section, PixelButton, PixelCard, Reveal, ...
      i18n/ theme/ api/
packages/shared/   Zod schemas, `Locale`, `Project` and site metadata used by both apps
scripts/           build-output.ts (Vercel Build Output) and serve-output.ts (local Vercel routing)
e2e/               Playwright + axe suite against the real build
```

- **Backend**: hexagonal per feature. `domain` imports nothing, `application` holds use cases and
  ports, `infrastructure` implements them (Resend, GitHub, Redis or in-memory, Hono routers).
  `compose.ts` wires everything by hand.
- **Frontend**: feature folders; each feature has a container (hooks, state) and presentational
  components built from the `ui/` atoms.
- **Request flow**: `npm run build` renders `/es` and `/en` from Vite's `index.html` with `lang`,
  title, canonical, hreflang and Open Graph tags, plus `robots.txt` and `sitemap.xml`, all served by
  the CDN. The function answers `/` (redirect by `Accept-Language`), `/api/*` and any path without
  a file (localized 404). The SPA calls `GET /api/projects?lang=` (cached in Redis, and for 5 minutes
  on the CDN) and `POST /api/contact` (honeypot, then a per-IP rate limit in Redis, then Resend).
  Both apps validate with the same Zod schemas from `packages/shared`.

## Local setup

Requirements: [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install
cp .env.example .env   # optional: everything has a development default
npm run dev            # API on :8000 and Vite on :5173 (proxies /api to the API)
```

Open <http://localhost:5173>. Without `RESEND_API_KEY` contact messages are printed to the API
console; without `GITHUB_USERNAME` the projects section is empty; without Redis variables rate
limits and the projects cache live in memory.

| Script                      | What it does                                                               |
| --------------------------- | -------------------------------------------------------------------------- |
| `npm run dev`               | API with watch plus Vite dev server                                        |
| `npm run build`             | Vite build, then the Vercel Build Output in `.vercel/output`               |
| `npm start`                 | Serves `.vercel/output` with Vercel's routing on `PORT` (production-like)  |
| `npm run lint` / `lint:fix` | Biome format and lint check / apply fixes                                  |
| `npm run format`            | Formats the whole workspace with Biome                                     |
| `npm run typecheck`         | Type checks every package with `tsc`                                       |
| `npm test`                  | Vitest: API, shared, build output (Node) and web (jsdom)                   |
| `npm run e2e:install`       | Downloads the Playwright Chromium build (once; add `--with-deps` on Linux) |
| `npm run e2e`               | Playwright + axe suite, see below                                          |

### End-to-end tests

`npm run e2e` runs `npm run build` and `npm start` on port 8787, so it tests the same static pages,
routing and bundled function that Vercel deploys, on desktop Chromium and a 320 px wide viewport.
The build runs in `development` mode with no Resend key, no GitHub username, no Redis and a very
high rate limit, so runs are deterministic and offline. The suite covers
the locale redirect, language switch, sections and nav anchors, theme persistence, the projects
empty state, contact validation and success, the honeypot, reflow at 320 px, reduced motion and axe
(serious and critical WCAG A/AA violations) on both languages and both themes.

## Environment variables

Validated by the build and by the function at cold start; empty values count as unset.
`npm run dev:api` loads `.env`, the other scripts read the process environment. On Vercel, set them
in the project settings: the build needs them too (`SITE_URL` goes into the static pages).

| Variable                            | Production | Default                             | Purpose                                        |
| ----------------------------------- | ---------- | ----------------------------------- | ---------------------------------------------- |
| `APP_ENV`                           | set it     | `development`                       | `development`, `production` or `test`          |
| `SITE_URL`                          | see below  | Vercel domain or `localhost:<PORT>` | Public URL for canonical and Open Graph tags   |
| `RESEND_API_KEY`                    | required   | none (console mail sender)          | Resend API key for the contact form            |
| `GITHUB_USERNAME`                   | required   | none (projects section stays empty) | Account whose repositories are listed          |
| `UPSTASH_REDIS_REST_URL`            | required   | none (in-memory)                    | Upstash Redis REST URL                         |
| `UPSTASH_REDIS_REST_TOKEN`          | required   | none (in-memory)                    | Upstash Redis REST token                       |
| `PORT`                              | optional   | `8000`                              | Local server port (unused on Vercel)           |
| `CONTACT_TO_EMAIL`                  | optional   | `facundo.farneda@proton.me`         | Inbox that receives messages                   |
| `CONTACT_FROM_EMAIL`                | optional   | `Portfolio <onboarding@resend.dev>` | Sender shown on outgoing email                 |
| `CONTACT_RATE_LIMIT_MAX`            | optional   | `5`                                 | Submissions per IP within the window           |
| `CONTACT_RATE_LIMIT_WINDOW_SECONDS` | optional   | `3600`                              | Rate limit window                              |
| `GITHUB_TOKEN`                      | optional   | none                                | Read-only token that raises GitHub rate limits |
| `GITHUB_TOPIC`                      | optional   | `portfolio`                         | Only repositories with this topic are listed   |
| `PROJECTS_CACHE_TTL_SECONDS`        | optional   | `3600`                              | Cache lifetime of the projects response        |

Production (`APP_ENV=production`) refuses to build or start without `RESEND_API_KEY`,
`GITHUB_USERNAME` and the Redis URL and token (`KV_REST_API_URL` / `KV_REST_API_TOKEN`, as the Vercel
integration may name them, are accepted too), and lists the offending names. `SITE_URL` falls back
to the project's production domain (`VERCEL_PROJECT_PRODUCTION_URL`) on Vercel; set it for a custom
domain. Secrets live only in the environment, never in the
repository.

## Editing content

- **Hero, skills and experience** are provisional sample copy in typed files, one per language:
  `apps/web/src/features/hero/content/{en,es}.ts`, `.../skills/content/{en,es}.ts` and
  `.../experience/content/{en,es}.ts`. Replace the text; the types in `types.ts` keep both languages
  in sync. UI labels live in `apps/web/src/i18n/dictionaries/{en,es}.ts`.
- **Projects** come from your public GitHub repositories tagged with the `portfolio` topic (add it
  in the repository's About settings). The list is empty until at least one repository has it.
- **Per-project overrides** (per-language descriptions, homepage, order, hidden) go in
  `apps/api/content/project-overrides.json`; see `apps/api/content/README.md`.
- **Site title and description** per language: `packages/shared/src/site-meta.ts`.

## Contact email with Resend

Messages are sent with `CONTACT_FROM_EMAIL` as sender. The default `onboarding@resend.dev` sandbox
sender only delivers to the email address of the Resend account owner. So either create the Resend
account with the destination address (`CONTACT_TO_EMAIL`, `facundo.farneda@proton.me` by default),
or verify a domain in Resend and set `CONTACT_FROM_EMAIL` to an address on it.

## Deploying to Vercel

`npm run build` writes a [Build Output API](https://vercel.com/docs/build-output-api/v3) directory,
`.vercel/output`, which Vercel deploys as is: `static/` for the CDN, one Node.js 22 function
(`functions/api.func`, bundled with esbuild from `apps/api/src/vercel.ts`) and `config.json` with the
routes and headers (security headers, immutable `/assets`, `/es/` to `/es`, function fallbacks).
`npm start` interprets the same `config.json` locally, so the e2e suite exercises it.

1. In the [Vercel dashboard](https://vercel.com/new) import the GitHub repository. Keep the root
   directory at the repository root and the framework preset on "Other"; the build command is
   `npm run build` (from `package.json`) and no output directory needs to be set.
2. Add Upstash Redis from the Vercel Marketplace (Storage tab) and connect it to the project. It
   sets the Redis variables for every environment.
3. Add the environment variables: `APP_ENV=production`, `RESEND_API_KEY` and `GITHUB_USERNAME`;
   optionally `GITHUB_TOKEN`, `SITE_URL` (custom domain) and the contact and cache settings. Set
   them for Preview too if previews should build with production checks; previews then share the
   Redis database and send real email.
4. Deploy. Pushes to `main` deploy to production and pull requests get preview deployments.
   Check `/api/health` after the first deploy.

## Known follow-ups

- Share image: add an `og:image` / `twitter:image` asset and switch the card to
  `summary_large_image`.
- Replace the provisional hero, skills and experience copy and the CSS/SVG art with real content.
- Tag at least one GitHub repository with `portfolio` so the projects section is not empty.
