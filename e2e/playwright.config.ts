import { defineConfig, devices } from "@playwright/test";

const PORT = 8787;
const BASE_URL = `http://127.0.0.1:${PORT}`;

/**
 * The suite drives the real build: `npm run build` produces the Vercel Build Output and
 * `npm start` serves it with the same routing as Vercel (static pages plus the bundled function).
 * The environment is pinned so reruns are deterministic:
 * - development mode and no `RESEND_API_KEY`: the contact form uses the console mail sender;
 * - no `GITHUB_USERNAME`: the projects section shows its empty state, which is the real current
 *   state and needs no network;
 * - no Redis and a very high rate limit, so state stays in memory and runs never hit 429.
 * Empty values count as unset, so a developer's shell variables cannot leak into the run.
 * Production-mode headers and config are covered by the Vitest suites.
 */
export default defineConfig({
  testDir: "./tests",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]]
    : [["list"]],
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      // 320 px is the narrowest width WCAG 1.4.10 (reflow) asks for.
      name: "mobile-320",
      use: { ...devices["Desktop Chrome"], viewport: { width: 320, height: 640 } },
    },
  ],
  webServer: {
    command: "npm run build && npm start",
    cwd: "..",
    url: `${BASE_URL}/api/health`,
    timeout: 180_000,
    reuseExistingServer: false,
    stdout: "ignore",
    stderr: "pipe",
    env: {
      APP_ENV: "development",
      PORT: String(PORT),
      SITE_URL: BASE_URL,
      RESEND_API_KEY: "",
      GITHUB_USERNAME: "",
      GITHUB_TOKEN: "",
      CONTACT_RATE_LIMIT_MAX: "100000",
      UPSTASH_REDIS_REST_URL: "",
      UPSTASH_REDIS_REST_TOKEN: "",
      KV_REST_API_URL: "",
      KV_REST_API_TOKEN: "",
    },
  },
});
