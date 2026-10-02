import { defineConfig, devices } from "@playwright/test";

const PORT = 8787;
const BASE_URL = `http://127.0.0.1:${PORT}`;

/**
 * The suite drives the real server: the web app is built and served by the Oak API, the same way
 * `deno task start` runs in production. The environment is pinned so reruns are deterministic:
 * - development mode and no `RESEND_API_KEY`: the contact form uses the console mail sender;
 * - no `GITHUB_USERNAME`: the projects section shows its empty state, which is the real current
 *   state and needs no network;
 * - a very high rate limit so repeated runs never hit 429 (KV state lives outside the repo).
 * Empty values count as unset, so a developer's shell variables cannot leak into the run.
 * Production-mode headers and config are covered by the Deno tests.
 */
export default defineConfig({
  testDir: "./tests",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: !!Deno.env.get("CI"),
  retries: Deno.env.get("CI") ? 1 : 0,
  reporter: Deno.env.get("CI")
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
    command: "deno task build && deno task start",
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
    },
  },
});
