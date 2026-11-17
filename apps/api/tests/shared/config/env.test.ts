import { expect, test } from "vitest";
import { ConfigError, loadConfig } from "../../../src/shared/config/env.ts";
import { thrownBy } from "../../support/errors.ts";

const productionEnv = {
  APP_ENV: "production",
  SITE_URL: "https://portfolio.example.com/",
  RESEND_API_KEY: "re_super_secret_key",
  GITHUB_USERNAME: "octocat",
  UPSTASH_REDIS_REST_URL: "https://redis.example.com",
  UPSTASH_REDIS_REST_TOKEN: "upstash_secret",
};

function configError(env: Record<string, string | undefined>): ConfigError {
  const error = thrownBy(() => loadConfig(env), ConfigError);
  expect(error).toBeInstanceOf(ConfigError);
  return error;
}

test("loadConfig applies development defaults for an empty environment", () => {
  const config = loadConfig({});

  expect(config).toEqual({
    appEnv: "development",
    port: 8000,
    siteUrl: "http://localhost:8000",
    onVercel: false,
    redis: null,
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

test("loadConfig derives the default siteUrl from PORT", () => {
  expect(loadConfig({ PORT: "9000" }).siteUrl).toEqual("http://localhost:9000");
  expect(loadConfig({ PORT: "9000", SITE_URL: "https://portfolio.example.com" }).siteUrl).toEqual(
    "https://portfolio.example.com",
  );
});

test("loadConfig returns a deeply frozen config", () => {
  const config = loadConfig({});

  expect(Object.isFrozen(config)).toBeTruthy();
  expect(Object.isFrozen(config.contact)).toBeTruthy();
  expect(Object.isFrozen(config.github)).toBeTruthy();
  expect(Object.isFrozen(loadConfig(productionEnv).redis)).toBeTruthy();
});

test("loadConfig treats empty values like an untouched .env.example as unset", () => {
  const config = loadConfig({ SITE_URL: "", RESEND_API_KEY: "  ", PORT: "", GITHUB_TOPIC: "" });

  expect(config.siteUrl).toEqual("http://localhost:8000");
  expect(config.contact.resendApiKey).toEqual(null);
  expect(config.port).toEqual(8000);
  expect(config.github.topic).toEqual("portfolio");
});

test("loadConfig reads every supported variable", () => {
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

  expect(config.appEnv).toEqual("production");
  expect(config.port).toEqual(9000);
  expect(config.siteUrl).toEqual("https://portfolio.example.com");
  expect(config.contact).toEqual({
    resendApiKey: "re_super_secret_key",
    toEmail: "me@example.com",
    fromEmail: "Site <site@example.com>",
    rateLimitMax: 3,
    rateLimitWindowSeconds: 60,
  });
  expect(config.github).toEqual({
    token: "ghp_secret",
    username: "octocat",
    topic: "showcase",
    cacheTtlSeconds: 120,
  });
  expect(config.redis).toEqual({ url: "https://redis.example.com", token: "upstash_secret" });
});

test("loadConfig requires site URL, Resend key, GitHub username and Redis in production", () => {
  const error = configError({ APP_ENV: "production" });

  expect([...error.variables].sort()).toEqual([
    "GITHUB_USERNAME",
    "RESEND_API_KEY",
    "SITE_URL",
    "UPSTASH_REDIS_REST_TOKEN",
    "UPSTASH_REDIS_REST_URL",
  ]);
});

test("loadConfig accepts the KV_REST_API_* names the Vercel integration sets for Redis", () => {
  const { UPSTASH_REDIS_REST_URL: _url, UPSTASH_REDIS_REST_TOKEN: _token, ...rest } = productionEnv;
  const config = loadConfig({
    ...rest,
    KV_REST_API_URL: "https://kv.example.com",
    KV_REST_API_TOKEN: "kv_secret",
  });

  expect(config.redis).toEqual({ url: "https://kv.example.com", token: "kv_secret" });
});

test("loadConfig needs both the Redis URL and token to use Redis", () => {
  expect(loadConfig({ UPSTASH_REDIS_REST_URL: "https://redis.example.com" }).redis).toEqual(null);
});

test("loadConfig falls back to the production domain Vercel reports for the site URL", () => {
  const { SITE_URL: _siteUrl, ...rest } = productionEnv;
  const config = loadConfig({
    ...rest,
    VERCEL: "1",
    VERCEL_PROJECT_PRODUCTION_URL: "me.vercel.app",
  });

  expect(config.siteUrl).toEqual("https://me.vercel.app");
  expect(config.onVercel).toEqual(true);
  expect(
    loadConfig({ ...productionEnv, VERCEL_PROJECT_PRODUCTION_URL: "me.vercel.app" }).siteUrl,
  ).toEqual("https://portfolio.example.com");
});

test("loadConfig does not require production variables in test", () => {
  expect(loadConfig({ APP_ENV: "test" }).appEnv).toEqual("test");
});

test("loadConfig lists every invalid variable by name", () => {
  const error = configError({
    APP_ENV: "staging",
    PORT: "70000",
    SITE_URL: "ftp://example.com",
    CONTACT_TO_EMAIL: "not-an-email",
    CONTACT_RATE_LIMIT_MAX: "0",
    CONTACT_RATE_LIMIT_WINDOW_SECONDS: "abc",
    PROJECTS_CACHE_TTL_SECONDS: "-1",
  });

  expect([...error.variables].sort()).toEqual([
    "APP_ENV",
    "CONTACT_RATE_LIMIT_MAX",
    "CONTACT_RATE_LIMIT_WINDOW_SECONDS",
    "CONTACT_TO_EMAIL",
    "PORT",
    "PROJECTS_CACHE_TTL_SECONDS",
    "SITE_URL",
  ]);
  for (const name of error.variables) expect(error.message.includes(name)).toBeTruthy();
});

test("loadConfig errors never echo values, including secrets", () => {
  const error = configError({
    APP_ENV: "production",
    RESEND_API_KEY: "re_super_secret_key",
    GITHUB_TOKEN: "ghp_secret",
    PORT: "not-a-port",
    CONTACT_TO_EMAIL: "leaky-value",
    UPSTASH_REDIS_REST_TOKEN: "upstash_secret",
  });

  for (const value of [
    "re_super_secret_key",
    "ghp_secret",
    "not-a-port",
    "leaky-value",
    "upstash_secret",
  ]) {
    expect(error.message, `message leaked ${value}`).not.toContain(value);
  }
});

test("loadConfig reports invalid values together with missing production variables", () => {
  const error = configError({ APP_ENV: "production", PORT: "abc" });

  expect([...error.variables].sort()).toEqual([
    "GITHUB_USERNAME",
    "PORT",
    "RESEND_API_KEY",
    "SITE_URL",
    "UPSTASH_REDIS_REST_TOKEN",
    "UPSTASH_REDIS_REST_URL",
  ]);
});
