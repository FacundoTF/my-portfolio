import type { ApiErrorBody } from "@portfolio/shared";
import { expect, test } from "vitest";
import { loadConfig } from "../../../../src/shared/config/env.ts";
import { createApp } from "../../../../src/shared/http/app.ts";
import { createWebRouter, webNotFound } from "../../../../src/shared/http/web/web-router.ts";

const app = createApp({
  config: loadConfig({ APP_ENV: "test" }),
  routers: [createWebRouter()],
  pageNotFound: webNotFound,
});

test("GET / redirects by Accept-Language, keeping the query string", async () => {
  const cases: Array<[string | null, string]> = [
    ["es-AR,es;q=0.9", "/es"],
    ["en-US", "/en"],
    ["fr", "/en"],
    [null, "/en"],
    ["en;q=0.4, es;q=0.8", "/es"],
  ];
  for (const [acceptLanguage, location] of cases) {
    const headers: Record<string, string> =
      acceptLanguage === null ? {} : { "Accept-Language": acceptLanguage };
    const response = await app.request("/", { headers });

    expect(response.status, String(acceptLanguage)).toEqual(302);
    expect(response.headers.get("location"), String(acceptLanguage)).toEqual(location);
    expect(response.headers.get("vary")).toEqual("Accept-Language");
    expect(response.headers.get("cache-control")).toEqual("no-store");
    expect(response.headers.get("x-content-type-options")).toEqual("nosniff");
  }

  const withQuery = await app.request("/?utm_source=cv&x=1", {
    headers: { "Accept-Language": "es" },
  });
  expect(withQuery.headers.get("location")).toEqual("/es?utm_source=cv&x=1");
});

test("unknown paths get a localized 404 page that links to both locales", async () => {
  const es = await app.request("/nope", { headers: { "Accept-Language": "es" } });
  const html = await es.text();
  expect(es.status).toEqual(404);
  expect(es.headers.get("content-type")).toEqual("text/html; charset=UTF-8");
  expect(es.headers.get("vary")).toEqual("Accept-Language");
  expect(es.headers.get("cache-control")).toEqual("no-store");
  expect(es.headers.get("content-security-policy")).toContain("script-src 'self'");
  expect(html).toContain('<html lang="es">');
  expect(html).toContain("Página no encontrada");
  expect(html).toContain('href="/es"');
  expect(html).toContain('href="/en"');
  expect(html).not.toContain("<script");

  const en = await app.request("/es/nested/path");
  expect(en.status).toEqual(404);
  expect(await en.text()).toContain("Page not found");
});

test("non-GET requests to / are 405 with Allow", async () => {
  const response = await app.request("/", { method: "POST" });
  const body = (await response.json()) as ApiErrorBody;

  expect(response.status).toEqual(405);
  expect(response.headers.get("allow")).toEqual("GET, HEAD");
  expect(body.error.code).toEqual("method_not_allowed");
});

test("/api keeps answering JSON: 404 and health", async () => {
  const unknown = await app.request("/api/unknown");
  expect(unknown.status).toEqual(404);
  expect(((await unknown.json()) as ApiErrorBody).error.code).toEqual("not_found");
  expect(unknown.headers.get("content-type")).toEqual("application/json");

  expect(await (await app.request("/api/health")).json()).toEqual({ status: "ok" });
});
