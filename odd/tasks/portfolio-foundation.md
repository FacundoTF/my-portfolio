# Feature: portfolio-foundation

## Objective

Build a bilingual (es/en) pixel-art personal portfolio: React SPA served by an Oak API on Deno,
deployed as a single Deno Deploy app on a `*.deno.dev` subdomain.

## Problem / Why

The owner needs a portfolio that showcases projects (pulled live from GitHub), skills, experience,
and a working contact form. The codebase itself is part of the showcase, so it follows Hexagonal +
Screaming Architecture on the backend and feature-based structure with atomic design and
container/presentational split on the frontend.

## Scope

- Monorepo with Deno workspaces: `apps/api` (Oak), `apps/web` (Vite + React + TS), `packages/shared`
  (Zod schemas and shared types).
- Sections: hero, projects, skills, experience, contact.
- Contact: `POST /api/contact` sends email through Resend to `facundo.farneda@proton.me`; honeypot
  plus per-IP rate limit in Deno KV; no captcha.
- Projects: `GET /api/projects` reads public repos filtered by a GitHub topic, uses a server-side
  token, caches in Deno KV (~1h TTL), and applies local per-language description overrides.
- i18n: routes `/es` and `/en`; `/` redirects by `Accept-Language`; Oak injects `lang` and meta/OG
  tags into the HTML; custom typed dictionaries.
- Styling: plain CSS, light/dark theme (system default plus persisted toggle), pixel-art look, Press
  Start 2P headings and VT323 body, provisional CSS/SVG art.
- Motion: `motion/react` with stepped transitions, respecting `prefers-reduced-motion`.
- Quality: TypeScript, SEO/OG, tests (deno test, Vitest + Testing Library, Playwright + axe), CI.

## Out of scope

Analytics, captcha, blog, CMS, custom domain.

## Constraints

- Generated artifacts (code, comments, UI copy keys, docs, commits) in English; UI copy in es/en.
- Backend layering: `domain` imports nothing; `application` depends on `domain` and ports;
  `infrastructure` implements ports; `main.ts` is the only composition root (manual DI).
- Secrets only through env vars (`RESEND_API_KEY`, `GITHUB_TOKEN`, ...), validated at startup; never
  committed.
- Conventional commits, no AI attribution.

## TDD

- Mode: **off**. Source: no project or session TDD configuration and no explicit user choice.
  Ordinary functional checks still run per task.
- Runners: `deno test` (api, shared), Vitest via Deno (web), Playwright (e2e).

## Delivery

- Branch: `feat/portfolio-foundation`. No git remote configured yet.
- Forecast: ~3,600 authored changed lines (exceeds the ~400-line delivery budget).
- Strategy: `ask-on-risk` (default). Chain strategy: `feature-branch-chain` (user choice,
  2026-10-02): each slice is a PR into `feat/portfolio-foundation`; one final PR from it into
  `main`.
- Planned slices: S1 = T1+T2 (workspace and API core), S2 = T3 (contact), S3 = T4 (projects), S4 =
  T5 (web scaffold), S5 = T6 (static sections), S6 = T7 (dynamic sections), S7 = T8+T9 (integration,
  e2e, CI, docs). Boundaries get confirmed against real commit sizes.

## Tasks

| ID | Task                                                                                                                                                                      | Route                                            | Status |
| -- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ------ |
| T1 | Workspace scaffold: root `deno.json` (workspace, tasks, fmt/lint), `.gitignore`, `.env.example`, `packages/shared` with Zod contact schema and `Project` type, plus tests | delegated (writer trigger: 2+ non-trivial files) | [x]    |
| T2 | API core: env config validation, Oak app factory, error middleware, security headers, `/api/health`, plus tests                                                           | delegated                                        | [x]    |
| T3 | Contact feature: domain, `SendContactMessage` use case, ports, Resend adapter, KV rate limiter, honeypot, Oak router, plus tests with fakes                               | delegated                                        | [x]    |
| T4 | Projects feature: domain and overrides merge, `ListProjects` use case, GitHub source, KV cache, file overrides repo, Oak router, plus tests                               | delegated                                        | [x]    |
| T5 | Web scaffold: Vite + React + TS on Deno, `/es` and `/en` routing, typed i18n, theme (light/dark), pixel-art base CSS and fonts, Vitest setup, dev proxy to API            | delegated                                        | [x]    |
| T6 | Web static sections: `ui/` atoms, hero, skills, experience with es/en content, stepped motion and reduced motion, plus tests                                              | delegated                                        | [x]    |
| T7 | Web dynamic sections: projects (container hook + presentational list) and contact form (shared Zod validation, honeypot, states), plus tests                              | delegated                                        | [x]    |
| T8 | Integration: Oak serves `web/dist`, `/` language redirect, `lang` and meta/OG injection, production build task, plus tests                                                | delegated                                        | [x]    |
| T9 | E2E (Playwright + axe), GitHub Actions CI (fmt, lint, check, test), README with setup and deploy steps                                                                    | delegated                                        | [x]    |

### T2 review follow-ups (advisory, handled in T3)

- F1 (R4): log `AppError`s with status >= 500 including `cause`; keep 4xx silent.
- F2 (R3/R2): wrong method on an existing `/api` route must answer 405 with `Allow`, not 404; pin it
  with a test.
- F3 (R3): only request-validation Zod errors map to 400; any other `ZodError` is logged and
  returns 500.
- F4 (R2): stop labelling every Oak 4xx as `validation_error`; map 405/413/415 to explicit codes.
- F5 (R4): include method and path in the unhandled-error log line.
- F6 (R2/R3): rename the misleading logger test and test the env-based default logger; derive the
  dev `siteUrl` default from `PORT`.

## Acceptance criteria

- [x] `deno task check`, `deno task test` and `deno task build` succeed from the repo root.
- [x] `/` redirects to `/es` or `/en`; both render all five sections with the correct `lang` and
      meta tags.
- [ ] The contact form validates on the client and server, rejects honeypot submissions, rate-limits
      per IP, and sends through Resend. Verified: client validation and a valid submission (E2E,
      console mail), server validation, honeypot and rate limit (Deno tests and T3 harness). Not
      verified: real delivery through Resend (needs the API key and the account-owner address).
- [ ] Projects show only repos with the configured topic, with per-language descriptions. Verified
      by Deno tests and the empty state in E2E; no repository carries the topic yet, so a populated
      list was not seen in a browser.
- [x] Theme toggle persists; motion is disabled under `prefers-reduced-motion`; axe reports no
      serious violations.

## Progress / Evidence

- T1: workspace scaffold and `@portfolio/shared` done. Verification: `deno task fmt` + `fmt:check`
  ok (10 files), `deno task lint` ok (7 files), `deno task check` ok, `deno task test` ok (10
  passed, 0 failed). Zod import: `npm:zod@^4.6.5` mapped as `zod` in `packages/shared/deno.json`.
  Commit `86785c5` (403 authored lines; author rewritten from `4ff2bbb` to the GitHub email). Parent
  spot check: `deno task test` ok (10 passed). Review: assessed medium (`.env.example` config
  change, slice budget reached); consent declined by user for this candidate; medium tier closed by
  writer self-verification plus parent spot check. Next review base: `86785c5`. Local
  `.git/info/exclude` ignores the untracked `.atl/` tooling dir.
- T2: API core done (`apps/api`, `@portfolio/api`). Verification: `deno task fmt` + `fmt:check` ok
  (25 files), `deno task lint` ok (21 files), `deno task check` ok, `deno task test` ok (35 passed,
  0 failed). Runtime harness with `APP_ENV=development` and no `.env`: `GET /api/health` returned
  200 `{"status":"ok"}` with CSP, nosniff, referrer, permissions and COOP headers and no HSTS;
  `GET /api/nope` returned 404 JSON `not_found`; `APP_ENV=production` with no variables exited 1
  listing the three missing names. Deno KV enabled through root `"unstable": ["kv"]` (verified with
  `Deno.openKv(":memory:")`). `deno test` needs no permission flags yet. `--env-file` with a missing
  `.env` only warns, so `dev:api` uses it safely. Known gap: a wrong method on an existing API path
  answers 404, not 405. Commit `353c54d` (876 changed lines incl. 71 lock + 17 doc). Parent spot
  check: `deno task test` ok (35 passed). Review: assessed high (security hot path
  `security-headers.ts`); consent granted; native 4-lens review **approved** and acknowledged
  (lineage `review-a3ca3e5b91babdbb`, authority burned). No blockers. Non-blocking advisory findings
  folded into T3 as follow-ups F1–F6. Next review base: `353c54d`.
- T3: contact feature done, in two work-unit commits: `fix(api)` for the T2 follow-ups F1-F6 and
  `feat(contact)` for the endpoint (`apps/api/src/contact/{domain,application,infrastructure}`,
  `src/shared/http/json-body.ts`, wiring in `main.ts`). Verification: `deno task fmt` + `fmt:check`
  ok (39 files), `deno task lint` ok (39 files), `deno task check` ok, `deno task test` ok (74
  passed, 0 failed). Runtime harness (`APP_ENV=development`, no `RESEND_API_KEY`,
  `CONTACT_RATE_LIMIT_MAX=2`, only `--allow-net --allow-env`): valid POST 202 and the console mail
  was logged; invalid body 400 with issue codes; honeypot 202 with no mail and an info log; third
  valid POST 429 with `Retry-After: 3600`; `GET /api/contact` 405 with `Allow: POST`; wrong content
  type 415. Server stopped, no process left. Deno KV needs no extra permission flags and its local
  database lives under `DENO_DIR` (outside the repo), so dev rate-limit state survives restarts.
  Follow-ups: F1 5xx `AppError`s logged with `cause`; F2 405 plus `Allow` from a single fallback
  middleware (Oak's `allowedMethods()` dropped because it runs after the 404 fallback has thrown);
  F3 raw `ZodError` is now a logged 500, routers convert their own validation failures; F4 new codes
  `bad_request`, `method_not_allowed`, `payload_too_large`, `unsupported_media_type`; F5 method and
  path in failure logs; F6 logger tests fixed and `siteUrl` default derived from `PORT`. Commits
  `b18bf23` (240 lines) and `21f6c8b` (1032 lines incl. ~46 doc). Parent spot check:
  `deno task test` ok (74 passed). Review: slice `353c54d..21f6c8b` assessed medium (executable
  change in `apps/api/main.ts`); consent declined by user for this candidate; closed by writer
  self-verification plus parent spot check. Next review base: `21f6c8b`.
- T4: projects feature done (`apps/api/src/projects/{domain,application,infrastructure}`,
  `apps/api/content/{project-overrides.json,README.md}`, wiring in `main.ts`). `Logger` gained
  `warn` for stale-on-error. Verification: `deno task fmt` + `fmt:check` ok (55 files),
  `deno task
  lint` ok (49 files), `deno task check` ok, `deno task test` ok (114 passed, 0
  failed). Runtime harness (`APP_ENV=development GITHUB_USERNAME=FacundoTF`, no token, only
  `--allow-net
  --allow-env`): real GitHub call 200 in ~550 ms, then cached; `?lang=es`, `?lang=en`
  and no `lang` returned 200 `{"projects":[]}` with `Cache-Control: public, max-age=300` (0
  projects: none of the 5 repos of `FacundoTF` carries the `portfolio` topic yet); `?lang=xx` 400
  `validation_error`; `POST` 405 with `Allow: GET, HEAD`. Without `GITHUB_USERNAME`: one info log,
  200 `{"projects":[]}`. Servers stopped, dev KV key cleared. Notes: Deno's local KV does not expire
  `expireIn` entries promptly, so the retention expiry is not unit-tested; `updatedAt` uses
  `pushed_at` with `updated_at` as fallback; GitHub `homepage` values that are not http(s) URLs are
  dropped. Commit `f88781a` (1248 lines). Parent spot check: `deno task test` ok (114 passed).
  Review: assessed medium (`.env.example` config change); consent declined by user for this
  candidate; closed by writer self-verification plus parent spot check. Next review base: `f88781a`.
  Note: no repo of `FacundoTF` carries the `portfolio` topic yet, so the frontend must render an
  empty state.
- T5: web scaffold done (`apps/web`, `@portfolio/web`): Vite 8 + React 19 + TS, Vitest 5 + Testing
  Library + jsdom, all run through Deno (`npm:` specifiers; no `package.json`). Root `deno.json` has
  `"nodeModulesDir": "auto"` (ignored in member configs) and `apps/web` in the workspace. Vite and
  Vitest resolve like Node, so `@portfolio/shared` is aliased to `packages/shared/mod.ts` in
  `vite.config.ts`; `deno check` resolves it through the member import map. `cacheDir` is pinned to
  the repo `node_modules/.vite` (a stray `~/package.json` made Vite cache under `~/node_modules`).
  Root tasks: `dev:web`, `build:web`, `test:web`; `test` chains `test:deno` (`deno test`, web
  excluded) and `test:web` (Vitest). `fmt`, `lint`, `check` cover the web app natively (TSX, CSS and
  `*.css` imports type-check without extra config). Verification: `deno task fmt` + `fmt:check` ok
  (101 files), `deno task lint` ok (84 files), `deno task check` ok, `deno task test` ok (114 Deno
  passed + 38 Vitest passed in 6 files), `deno task build:web` ok (`apps/web/dist`: JS 304 kB / 93
  kB gzip incl. zod via the shared barrel, CSS 5 kB, 4 self-hosted font files 6-18 kB, no inline
  script, no `data:` URIs: `assetsInlineLimit: 0` keeps fonts under `font-src 'self'`). A missing
  key in `es.ts` is a TS2741 type error (checked by hand). Runtime harness: `deno task dev:web`
  served the shell at `/es` (HTML with `theme-init.js` in `<head>`) and `/api/health` through the
  proxy returned the API's 200 `{"status":"ok"}` with its CSP; both processes stopped. Not verified:
  real-browser rendering at 320 px (no browser installed; Playwright + axe arrive in T9). Dev `/`
  redirect is client-side (`navigator.languages`), `/<unknown>` too; the theme flash is avoided by
  `public/theme-init.js`. Commit `13e6bfc` (1235 authored lines excl. lockfile). Parent spot check:
  `deno task test` ok (114 Deno + 38 Vitest). Review: assessed medium (`apps/web/deno.json` config
  change); consent declined by user for this candidate; closed by writer self-verification plus
  parent spot check. Next review base: `13e6bfc`.
- T6: static sections done (`apps/web/src/features/{hero,skills,experience}`, new `ui/` atoms
  `Reveal`, `PixelCard`, `PixelTagList`, `PixelLink`, `steppedEase`, `usePrefersReducedMotion`; the
  shell now renders the three containers and keeps placeholders for projects and contact).
  Provisional content lives in `features/<feature>/content/{en,es}.ts` (typed by `types.ts`, header
  comment marks it as sample copy). New UI labels are in the dictionaries (`sections.hero.actions`,
  `sections.skills.inventoryLabel`, `sections.experience.{logLabel,present,techLabel}`).
  Verification: `deno task fmt` + `fmt:check` ok (146 files), `deno task lint` ok (122 files),
  `deno task check` ok, `deno task test` ok (114 Deno passed + 61 Vitest passed in 16 files),
  `deno task build:web` ok (JS 390 kB / 123 kB gzip, CSS 7.6 kB, no inline script, no `data:` URIs
  in CSS or fonts). Runtime harness: `deno task dev:web` served `/es`, `/en` and the new feature
  modules with 200; process stopped. Not verified: real-browser rendering at 320 px, contrast and
  motion by eye (no browser installed; Playwright + axe arrive in T9). Notes: `motion@^13.4.6`
  (14.0.0 is blocked by Deno's minimum dependency age); `Reveal` uses `LazyMotion` + `m` with
  `domAnimation` (full `motion` cost +43 kB gzip, this +29 kB) and its own live
  `prefers-reduced-motion` hook because motion's `useReducedMotion` reads the query once per page
  and never updates; the reduced path renders a plain element with no transform or opacity; Vitest
  setup stubs `IntersectionObserver` (motion's `whileInView` throws without it). Commit `ce04b11`
  (1243 authored lines excl. lockfile). Parent spot check: `deno task test` ok (114 Deno + 61
  Vitest). Review: assessed medium (`apps/web/deno.json` config change); consent declined by user
  for this candidate; closed by writer self-verification plus parent spot check. Next review base:
  `ce04b11`.
- T7: dynamic sections done, in two work-unit commits: `feat(web)` projects section (typed API
  client `apps/web/src/api/client.ts`,
  `features/projects/{useProjects.ts,ProjectsSection.tsx,components}`) and `feat(web)` contact form
  (`features/contact/{validation.ts,useContactForm.ts,ContactSection.tsx,components}`); the shell no
  longer has placeholders and the `sections.placeholder` key is gone. Client: `request<T>` parses
  `ApiErrorBody` into `ApiError` (`status`, `code`, `details`, `retryAfterSeconds` from the body,
  falling back to `Retry-After`), maps network failures to `network_error` (status 0), bad bodies to
  `invalid_response`, and rethrows aborts untouched (`isAbortError`). `useProjects(locale)` aborts
  the previous request on locale change or retry and ignores a response whose request was aborted
  (pinned by a test that resolves the stale promise last). Projects states: busy skeleton (static
  under reduced motion), `role="alert"` error with retry, empty state with a GitHub link (the real
  state today). Contact: `useContactForm` validates with the shared `contactMessageSchema` (codes
  stored, translated at render so a language switch re-translates), validates on submit and on blur
  after the first attempt, clears an error as soon as it is fixed, moves focus to the first invalid
  field (client or server issues), keeps one polite `role="status"` region for success and failure
  (focused on success because the form unmounts), disables only the submit button while sending, and
  posts the trimmed fields plus `website` only when the honeypot is filled. 429 shows minutes from
  `retryAfterSeconds` (rounded up); 413, 5xx and network failures share one generic message.
  Honeypot: unlabelled `input[name=website]` in an `aria-hidden` wrapper moved off-screen with CSS
  (not `display: none`, so naive bots still see it), `tabIndex={-1}`, `autoComplete="off"`.
  Verification: `deno task fmt` + `fmt:check` ok (174 files), `deno task lint` ok (144 files),
  `deno task check` ok, `deno task test` ok (114 Deno passed + 111 Vitest passed in 21 files),
  `deno task build:web` ok (JS 403 kB / 127 kB gzip, CSS 10 kB, fonts unchanged, no inline script,
  no `data:` URIs in CSS). Runtime harness (API with
  `APP_ENV=development GITHUB_USERNAME=FacundoTF` + `deno task dev:web`): through the Vite proxy
  `GET /api/projects?lang=es` returned 200 `{"projects":[]}` and a valid `POST /api/contact`
  returned 202 with the console mail logged; both processes stopped, ports free. Not verified:
  real-browser rendering at 320 px, focus outlines and motion by eye (no browser installed); axe on
  the unlabelled honeypot input (aria-hidden ancestor; if axe flags the `label` rule in T9, add an
  `aria-label` to it). Notes: field-error limits ("2 characters", "100") are written in the
  dictionaries and pinned to the shared constants by a test; the card date is UTC
  `Intl.DateTimeFormat` with `dateStyle: "medium"`. Commits: projects 834 authored lines, contact
  ~900 (incl. tests). Review: assessment and consent are the parent's. Next review base: pending the
  parent's decision. Commits `3a03252` (834 lines) and `cdb52f6` (945 lines). Parent spot check:
  `deno task test` ok (114 Deno + 111 Vitest). Review: slice `ce04b11..cdb52f6` assessed medium
  (executable change in `apps/web/src/api/client.test.ts`); consent declined by user for this
  candidate; closed by writer self-verification plus parent spot check. Next review base: `cdb52f6`.
- T8: integration done, in two work-unit commits: `refactor(shared)` moves the localized title and
  description to `SITE_META` (and `SITE_NAME`) in `packages/shared/src/site-meta.ts`; the web
  dictionaries lost their `meta` key and `document-meta.ts` reads `SITE_META`, so server and client
  share one source. `feat(api)` adds `apps/api/src/shared/http/web/` (`negotiate-locale`, `html`,
  `locale-pages`, `static-files`, `site-files`, `not-found-page`, `web-middleware`), the optional
  `web` middleware in `createApp` (mounted after the `/api` fallback), `WEB_DIST_DIR` in config and
  `.env.example` (default resolved from `import.meta.url`, not the cwd) and the wiring in `main.ts`.
  Behaviour: `/` answers 302 to `/es` or `/en` (q-values, query kept, `Vary: Accept-Language`,
  `no-store`); `/es` and `/en` (optional trailing slash) serve `index.html` rendered once at startup
  with `lang`, title, description, canonical, hreflang (es, en, x-default -> `/`), Open Graph and
  Twitter `summary` tags, all escaped and no scripts; static files with `/assets/*` immutable and
  the rest `max-age=3600`; `robots.txt` and `sitemap.xml` generated unless the build ships them;
  anything else is a localized 404 HTML page; non-GET/HEAD outside `/api` is 405 with `Allow`. Path
  safety: segments are decoded one by one and empty, dot-prefixed, separator-bearing, NUL or
  undecodable segments plus the raw `index.html` are refused. A missing or unusable build is a
  `ConfigError` (`WEB_DIST_DIR`) in production and a warning plus a plain 404 text in development.
  Root tasks: `build` (= `build:web`), `start`
  (`deno run --allow-net --allow-env
  --allow-read=apps/web/dist apps/api/main.ts`, verified with a
  scoped read, KV needs no flag), `dev` (`deno task dev:api & deno task dev:web`, stopped cleanly on
  SIGINT with no orphans); `dev:api` gained `--allow-read=apps/web/dist`; `test:deno` now passes
  `--allow-read
  --allow-write` (fixture dist in a temp dir). Verification: `deno task fmt` +
  `fmt:check` ok (187 files), `deno task lint` ok (157 files), `deno task check` ok,
  `deno task test` ok (145 Deno passed + 111 Vitest passed in 21 files), `deno task build` ok.
  Runtime harness (`APP_ENV=production`, dummy `RESEND_API_KEY`, `GITHUB_USERNAME=FacundoTF`,
  `SITE_URL=https://example.deno.dev`, `deno task start`): `/` with `Accept-Language: es` -> 302
  `/es?a=1`; `/es` -> 200 with the injected tags; `/assets/index-*.js` -> 200 + immutable;
  `/robots.txt` and `/sitemap.xml` ok; `/nope` -> 404 HTML; `/api/health` -> 200; HSTS and CSP on
  every response; HEAD returns headers with an empty body on the real server (Oak's `handle()` in
  tests does not strip it); traversal, `.env`, `/assets/` and `/index.html` -> 404; server stopped.
  Production start with an unreadable `WEB_DIST_DIR` exits 1 with the `ConfigError`. Deno Deploy
  facts (docs): runtime runs with `--allow-all` and accepts no custom flags; `deno.json` may carry a
  `deploy` key (`install`, `build`, `runtime.entrypoint`); T9 owns the config. Follow-ups: og:image
  and `twitter:image` (switch the card to `summary_large_image`) once a share image asset exists;
  confirm KV works on Deploy without `--unstable-kv`; confirm the listen port Deploy expects. Not
  verified: real-browser rendering from the Oak-served SPA (Playwright arrives in T9). Commits
  `832a4e2` (63 lines) and `fa5e3a1` (982 lines). Parent spot check: `deno task test` ok (145 Deno +
  111 Vitest). Review: slice `cdb52f6..fa5e3a1` assessed medium (`.env.example` config change);
  consent declined by user for this candidate; closed by writer self-verification plus parent spot
  check. Next review base: `fa5e3a1`.
- T9: E2E, CI, Deploy config and README done, in two work-unit commits: `test(e2e)` (suite plus the
  `e2e` and `e2e:install` tasks, `e2e` added to the workspace) and `ci` (workflow, `deploy` key,
  README, content README). E2E lives in `e2e/` and runs through Deno
  (`deno run -A npm:playwright test`; the runner, workers and `@axe-core/playwright` all work under
  Deno 2.9.7, so no `package.json` or Node is needed). The `webServer` runs
  `deno task build && deno task start` on port 8787 with `APP_ENV=development`, empty
  `RESEND_API_KEY`, `GITHUB_USERNAME` and `GITHUB_TOKEN` (empty counts as unset, so shell variables
  cannot leak in) and `CONTACT_RATE_LIMIT_MAX=100000`. Projects: `desktop` and `mobile-320` (Desktop
  Chrome at 320x640). Browser: Playwright's bundled Chrome headless shell downloaded and ran fine on
  CachyOS (no system Chromium needed). Verification: `deno task fmt` + `fmt:check` ok (198 files),
  `deno task lint` ok (165 files), `deno task check` ok, `deno task test` ok (145 Deno passed
  - 111 Vitest passed in 21 files), `deno task build` ok, `deno task e2e` 54 passed, 0 failed (27
    per project: locale redirect es-AR/en-US with `lang` and title, server-injected `lang` and
    title, language switch, five sections and nav anchors in both languages, projects empty state
    with the GitHub link, theme toggle persistence and system default, empty and valid contact
    submission (202, focused success status), honeypot outside the tab order, no horizontal scroll,
    reduced motion versus regular motion reveal, axe on `/es` and `/en` in light and dark themes
    with zero serious or critical WCAG A/AA violations, plus a self-check that axe flags an injected
    unnamed button). Also run with `CI=1` (one retry, HTML report written to
    `e2e/playwright-report`, which the workflow uploads on failure). No app bugs were found by E2E,
    and axe needed no fix or rule exclusion; the T7 note about the honeypot input and the `label`
    rule did not materialise. The only failures were test expectations (an empty field yields
    `*_too_short`, not `*_invalid`). CI (`.github/workflows/ci.yml`): push and pull_request,
    `contents: read`, concurrency with cancel-in-progress, `actions/checkout@v6`,
    `denoland/setup-deno@v2` pinned to `v2.9.x` with dependency cache, then fmt:check, lint, check,
    test, build, `e2e:install --with-deps`, e2e and an `actions/upload-artifact@v4` of the report on
    failure; YAML parses (PyYAML). Not verified: the workflow itself on GitHub (no remote). Deno
    Deploy (docs.deno.com): the root `deno.json` `deploy` key (`install`, `build`,
    `runtime.type: "dynamic"`, `runtime.entrypoint`) is the documented source configuration; Deploy
    runs with `--allow-all` and accepts no custom flags; `Deno.openKv()` needs no flags there but a
    KV database must be provisioned and assigned to the app; the docs do not mention `PORT`, but
    locally `DENO_SERVE_ADDRESS` overrides the port passed to Oak (confirmed: with `PORT=8555` and
    `DENO_SERVE_ADDRESS=tcp:127.0.0.1:9123` the server answered on 9123), which is the mechanism
    Deploy relies on, so no `PORT` handling is needed. Not verified: a real deployment and real
    Resend delivery. No server process left running, ports free. Commits: `test(e2e)` 436 added and
    2 deleted lines (399 excl. lockfile), `ci` listed in the report. Commits `2c7b606` (438 lines)
    and `ff7caf4` (294 lines). Parent spot check: `deno task e2e` ok (54 passed, desktop +
    mobile-320). Review: slice `fa5e3a1..ff7caf4` assessed high (shell in
    `.github/workflows/ci.yml`); consent declined by user for this candidate; high tier closed by
    writer self-verification plus an independent read-only verifier: PASS_WITH_NOTES (no blockers or
    warnings; fmt:check, lint, check, test re-run green; workflow least-privilege, no injection
    path, deploy key matches Deno Deploy docs).

### Open follow-ups (non-blocking)

- og:image plus `summary_large_image` once a share image exists.
- Replace provisional hero/skills/experience content and avatar.
- CI builds twice (explicit `Build` step plus the Playwright `webServer`); keep or drop the step.
- Playwright `webServer.env` does not pin `WEB_DIST_DIR`, `CONTACT_*`, `GITHUB_TOPIC`; a developer's
  shell values can leak into local e2e runs (CI unaffected).
- Newer majors exist for `actions/checkout` and `actions/upload-artifact` (v7); optionally bump or
  pin by SHA.
- Confirm on first deploy that Deno Deploy routes traffic correctly (`/api/health`) and KV is
  assigned.

## Engram mirror

Pending: the Engram MCP server is unavailable in this session (executable not found). Resync to
topic `odd/portfolio-foundation/tasks` when available.

## Next step

Push the branch to a GitHub remote and open the slice PRs per the `feature-branch-chain` strategy
(S1..S7 into `feat/portfolio-foundation`, then one final PR into `main`). Then, as user actions:
configure Deno Deploy (link the repo, provision and assign a KV database, set `APP_ENV`, `SITE_URL`,
`RESEND_API_KEY`, `GITHUB_USERNAME`) and Resend (account with the destination address, or a verified
domain), and tag at least one repository with the `portfolio` topic.
