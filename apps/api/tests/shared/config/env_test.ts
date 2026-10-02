import { fileURLToPath } from "node:url";
import { assert, assertEquals, assertInstanceOf, assertThrows } from "@std/assert";
import { ConfigError, loadConfig } from "../../../src/shared/config/env.ts";

const productionEnv = {
  APP_ENV: "production",
  SITE_URL: "https://portfolio.deno.dev/",
  RESEND_API_KEY: "re_super_secret_key",
  GITHUB_USERNAME: "octocat",
};

function configError(env: Record<string, string | undefined>): ConfigError {
  const error = assertThrows(() => loadConfig(env), ConfigError);
  assertInstanceOf(error, ConfigError);
  return error;
}

Deno.test("loadConfig applies development defaults for an empty environment", () => {
  const config = loadConfig({});

  assertEquals(config, {
    appEnv: "development",
    port: 8000,
    siteUrl: "http://localhost:8000",
    webDistDir: fileURLToPath(new URL("../../../../web/dist", import.meta.url)),
    contact: {
      resendApiKey: null,
      toEmail: "facundo.farneda@proton.me",
      fromEmail: "Portfolio <onboarding@resend.dev>",
      rateLimitMax: 5,
      rateLimitWindowSeconds: 3600,
    },
    github: { token: null, username: null, topic: "portfolio", cacheTtlSeconds: 3600 },
  });
});

Deno.test("loadConfig derives the default siteUrl from PORT", () => {
  assertEquals(loadConfig({ PORT: "9000" }).siteUrl, "http://localhost:9000");
  assertEquals(
    loadConfig({ PORT: "9000", SITE_URL: "https://portfolio.deno.dev" }).siteUrl,
    "https://portfolio.deno.dev",
  );
});

Deno.test("loadConfig returns a deeply frozen config", () => {
  const config = loadConfig({});

  assert(Object.isFrozen(config));
  assert(Object.isFrozen(config.contact));
  assert(Object.isFrozen(config.github));
});

Deno.test("loadConfig treats empty values like an untouched .env.example as unset", () => {
  const config = loadConfig({ SITE_URL: "", RESEND_API_KEY: "  ", PORT: "", GITHUB_TOPIC: "" });

  assertEquals(config.siteUrl, "http://localhost:8000");
  assertEquals(config.contact.resendApiKey, null);
  assertEquals(config.port, 8000);
  assertEquals(config.github.topic, "portfolio");
});

Deno.test("loadConfig reads every supported variable", () => {
  const config = loadConfig({
    ...productionEnv,
    PORT: "9000",
    CONTACT_TO_EMAIL: "me@example.com",
    CONTACT_FROM_EMAIL: "Site <site@example.com>",
    CONTACT_RATE_LIMIT_MAX: "3",
    CONTACT_RATE_LIMIT_WINDOW_SECONDS: "60",
    GITHUB_TOKEN: "ghp_secret",
    GITHUB_TOPIC: "showcase",
    PROJECTS_CACHE_TTL_SECONDS: "120",
  });

  assertEquals(config.appEnv, "production");
  assertEquals(config.port, 9000);
  assertEquals(config.siteUrl, "https://portfolio.deno.dev");
  assertEquals(config.contact, {
    resendApiKey: "re_super_secret_key",
    toEmail: "me@example.com",
    fromEmail: "Site <site@example.com>",
    rateLimitMax: 3,
    rateLimitWindowSeconds: 60,
  });
  assertEquals(config.github, {
    token: "ghp_secret",
    username: "octocat",
    topic: "showcase",
    cacheTtlSeconds: 120,
  });
});

Deno.test("loadConfig requires site URL, Resend key and GitHub username in production", () => {
  const error = configError({ APP_ENV: "production" });

  assertEquals([...error.variables].sort(), ["GITHUB_USERNAME", "RESEND_API_KEY", "SITE_URL"]);
});

Deno.test("loadConfig does not require production variables in test", () => {
  assertEquals(loadConfig({ APP_ENV: "test" }).appEnv, "test");
});

Deno.test("loadConfig lists every invalid variable by name", () => {
  const error = configError({
    APP_ENV: "staging",
    PORT: "70000",
    SITE_URL: "ftp://example.com",
    CONTACT_TO_EMAIL: "not-an-email",
    CONTACT_RATE_LIMIT_MAX: "0",
    CONTACT_RATE_LIMIT_WINDOW_SECONDS: "abc",
    PROJECTS_CACHE_TTL_SECONDS: "-1",
  });

  assertEquals([...error.variables].sort(), [
    "APP_ENV",
    "CONTACT_RATE_LIMIT_MAX",
    "CONTACT_RATE_LIMIT_WINDOW_SECONDS",
    "CONTACT_TO_EMAIL",
    "PORT",
    "PROJECTS_CACHE_TTL_SECONDS",
    "SITE_URL",
  ]);
  for (const name of error.variables) assert(error.message.includes(name));
});

Deno.test("loadConfig errors never echo values, including secrets", () => {
  const error = configError({
    APP_ENV: "production",
    RESEND_API_KEY: "re_super_secret_key",
    GITHUB_TOKEN: "ghp_secret",
    PORT: "not-a-port",
    CONTACT_TO_EMAIL: "leaky-value",
  });

  for (const value of ["re_super_secret_key", "ghp_secret", "not-a-port", "leaky-value"]) {
    assert(!error.message.includes(value), `message leaked ${value}`);
  }
});

Deno.test("loadConfig reports invalid values together with missing production variables", () => {
  const error = configError({ APP_ENV: "production", PORT: "abc" });

  assertEquals([...error.variables].sort(), [
    "GITHUB_USERNAME",
    "PORT",
    "RESEND_API_KEY",
    "SITE_URL",
  ]);
});

Deno.test("loadConfig defaults webDistDir to apps/web/dist and honours WEB_DIST_DIR", () => {
  assert(loadConfig({}).webDistDir.replaceAll("\\", "/").endsWith("/apps/web/dist"));
  assertEquals(loadConfig({ WEB_DIST_DIR: "/srv/web" }).webDistDir, "/srv/web");
  assert(loadConfig({ WEB_DIST_DIR: "  " }).webDistDir.endsWith("dist"), "blank means unset");
});
