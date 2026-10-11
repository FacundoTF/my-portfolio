# Portfolio

Bilingual (Spanish and English) pixel-art portfolio for Facundo Farneda. A React single-page app
served by an Oak API on Deno, deployed as one Deno Deploy app. Projects are pulled live from GitHub
and the contact form sends email through Resend.

## Stack

| Area     | Tools                                                                             |
| -------- | --------------------------------------------------------------------------------- |
| Runtime  | Deno 2.9 workspaces (no `package.json`), Deno KV                                  |
| Backend  | Oak, Zod, Resend (HTTP API), GitHub REST API                                      |
| Frontend | React 19, Vite, TypeScript, plain CSS, `motion` (stepped transitions), typed i18n |
| Quality  | `deno test`, Vitest + Testing Library, Playwright + axe-core, GitHub Actions      |

## Architecture

```
apps/
  api/             Oak server: JSON API, serves the built SPA, injects SEO tags
    main.ts          composition root (the only place adapters are chosen and wired)
    content/         project overrides (see "Editing content")
    src/
      contact/       domain, application, infrastructure (one folder per feature)
      projects/      domain, application, infrastructure
      shared/        config validation, HTTP plumbing, static web serving
  web/             Vite + React app
    src/
      app/           shell: header, nav, language switch, theme toggle
      features/      hero, projects, skills, experience, education, certifications, contact (container + presentational)
      ui/            atoms: Section, PixelButton, PixelCard, Reveal, ...
      i18n/ theme/ api/
packages/shared/   Zod schemas, `Locale`, `Project` and site metadata used by both apps
e2e/               Playwright + axe suite against the real server
```

- **Backend**: hexagonal per feature. `domain` imports nothing, `application` holds use cases and
  ports, `infrastructure` implements them (Resend, GitHub, Deno KV, Oak routers). `main.ts` wires
  everything by hand.
- **Frontend**: feature folders; each feature has a container (hooks, state) and presentational
  components built from the `ui/` atoms.
- **Request flow**: the browser requests `/es` or `/en`; Oak answers with `index.html` rendered once
  at startup with `lang`, title and Open Graph tags (`/` redirects by `Accept-Language`). The SPA
  then calls `GET /api/projects?lang=` (cached in Deno KV) and `POST /api/contact` (honeypot, then a
  per-IP rate limit in KV, then Resend). Both apps validate with the same Zod schemas from
  `packages/shared`.

## Local setup

Requirements: [Deno](https://deno.com) 2.9 or newer.

```sh
cp .env.example .env   # optional: everything has a development default
deno task dev          # API on :8000 and Vite on :5173 (proxies /api to the API)
```

Open <http://localhost:5173>. Without `RESEND_API_KEY` contact messages are printed to the API
console; without `GITHUB_USERNAME` the projects section is empty.

| Task                          | What it does                                                                  |
| ----------------------------- | ----------------------------------------------------------------------------- |
| `deno task dev`               | API with watch plus Vite dev server                                           |
| `deno task build`             | Builds the web app into `apps/web/dist`                                       |
| `deno task start`             | Runs the API, which serves `apps/web/dist` (production-like)                  |
| `deno task fmt` / `fmt:check` | Formats / checks formatting                                                   |
| `deno task lint`              | Lints the whole workspace                                                     |
| `deno task check`             | Type checks the whole workspace                                               |
| `deno task test`              | Deno tests (API, shared) and Vitest (web)                                     |
| `deno task e2e:install`       | Downloads the Playwright Chromium build (once; add `--with-deps` on Linux CI) |
| `deno task e2e`               | Playwright + axe suite, see below                                             |

### End-to-end tests

`deno task e2e` builds the web app, starts the Oak server on port 8787 and runs the suite on desktop
Chromium and a 320 px wide viewport. The server runs in `development` mode with no Resend key, no
GitHub username and a very high rate limit, so runs are deterministic and offline. The suite covers
the locale redirect, language switch, sections and nav anchors, theme persistence, the projects
empty state, contact validation and success, the honeypot, reflow at 320 px, reduced motion and axe
(serious and critical WCAG A/AA violations) on both languages and both themes. Playwright runs under
Deno directly; no Node install is needed.

## Environment variables

Validated at startup; empty values count as unset. `deno task dev:api` loads `.env`, the other tasks
read the process environment.

| Variable                            | Production | Default                             | Purpose                                        |
| ----------------------------------- | ---------- | ----------------------------------- | ---------------------------------------------- |
| `APP_ENV`                           | set it     | `development`                       | `development`, `production` or `test`          |
| `SITE_URL`                          | required   | `http://localhost:<PORT>`           | Public URL for canonical and Open Graph tags   |
| `RESEND_API_KEY`                    | required   | none (console mail sender)          | Resend API key for the contact form            |
| `GITHUB_USERNAME`                   | required   | none (projects section stays empty) | Account whose repositories are listed          |
| `PORT`                              | optional   | `8000`                              | Listen port (see Deno Deploy notes)            |
| `WEB_DIST_DIR`                      | optional   | `apps/web/dist`                     | Built SPA; a missing build stops production    |
| `CONTACT_TO_EMAIL`                  | optional   | `facundo.farneda@proton.me`         | Inbox that receives messages                   |
| `CONTACT_FROM_EMAIL`                | optional   | `Portfolio <onboarding@resend.dev>` | Sender shown on outgoing email                 |
| `CONTACT_RATE_LIMIT_MAX`            | optional   | `5`                                 | Submissions per IP within the window           |
| `CONTACT_RATE_LIMIT_WINDOW_SECONDS` | optional   | `3600`                              | Rate limit window                              |
| `GITHUB_TOKEN`                      | optional   | none                                | Read-only token that raises GitHub rate limits |
| `GITHUB_TOPIC`                      | optional   | `portfolio`                         | Only repositories with this topic are listed   |
| `PROJECTS_CACHE_TTL_SECONDS`        | optional   | `3600`                              | Cache lifetime of the projects response        |

Production (`APP_ENV=production`) refuses to start without `SITE_URL`, `RESEND_API_KEY` and
`GITHUB_USERNAME`, and lists the offending names. Secrets live only in the environment, never in the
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

## Deploying to Deno Deploy

The root `deno.json` carries the Deploy configuration (`deploy` key): install with `deno install`,
build with `deno task build`, and run `apps/api/main.ts` as a dynamic app.

1. In the [Deno Deploy](https://console.deno.com) console create an app and link the GitHub
   repository. The build settings are read from `deno.json`; check they show the values above.
2. Provision a Deno KV database and assign it to the app (Databases tab). `Deno.openKv()` needs no
   flags there; the contact rate limiter and the projects cache use it.
3. Add the environment variables for the Production context: `APP_ENV=production`, `SITE_URL` (the
   final `https://<app>.deno.dev` URL), `RESEND_API_KEY` and `GITHUB_USERNAME`; optionally
   `GITHUB_TOKEN`.
4. Deploy. The app is served on its `*.deno.dev` domain; update `SITE_URL` if the slug differs.

Notes: Deploy runs the app with all permissions and does not accept custom runtime flags, so the
`"unstable": ["kv"]` entry in `deno.json` only matters locally. The Deploy documentation does not
describe the listen port; the runtime sets `DENO_SERVE_ADDRESS`, which `Deno.serve` (and so Oak)
honours over the `PORT` we pass, so no `PORT` variable is needed (checked locally with the same
mechanism). Confirm with `/api/health` after the first deploy.

## Known follow-ups

- Share image: add an `og:image` / `twitter:image` asset and switch the card to
  `summary_large_image`.
- Replace the provisional hero, skills and experience copy and the CSS/SVG art with real content.
- Tag at least one GitHub repository with `portfolio` so the projects section is not empty.
