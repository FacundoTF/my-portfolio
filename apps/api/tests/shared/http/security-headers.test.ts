import { Hono } from "hono";
import { expect, test } from "vitest";
import type { AppEnv } from "../../../src/shared/config/env.ts";
import {
  securityHeaders,
  securityHeaderValues,
} from "../../../src/shared/http/security-headers.ts";

async function headersFor(appEnv: AppEnv, path = "/") {
  const app = new Hono();
  app.use(securityHeaders(appEnv));
  app.get("/", (c) => c.text("ok"));
  app.get("/boom", () => {
    throw new Error("boom");
  });
  return (await app.request(path)).headers;
}

test("sets the baseline security headers", async () => {
  const headers = await headersFor("development");

  expect(headers.get("content-security-policy")).toEqual(
    "default-src 'self'; img-src 'self' data: https://avatars.githubusercontent.com; " +
      "style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; " +
      "font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  );
  expect(headers.get("x-content-type-options")).toEqual("nosniff");
  expect(headers.get("referrer-policy")).toEqual("strict-origin-when-cross-origin");
  expect(headers.get("cross-origin-opener-policy")).toEqual("same-origin");
  expect(headers.get("permissions-policy")?.includes("camera=()")).toBeTruthy();
});

test("sends HSTS only in production", async () => {
  expect((await headersFor("development")).get("strict-transport-security")).toEqual(null);
  expect((await headersFor("test")).get("strict-transport-security")).toEqual(null);
  expect((await headersFor("production")).get("strict-transport-security")).toEqual(
    "max-age=31536000; includeSubDomains",
  );
});

test("applies to error responses too", async () => {
  expect((await headersFor("development", "/boom")).get("x-content-type-options")).toEqual(
    "nosniff",
  );
});

test("exposes the same values for the Vercel routing config", () => {
  expect(securityHeaderValues("production")).toMatchObject({
    "X-Content-Type-Options": "nosniff",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  });
  expect(securityHeaderValues("development")["Strict-Transport-Security"]).toBeUndefined();
});
