import type { ApiErrorBody } from "@portfolio/shared";
import { Hono } from "hono";
import { expect, test } from "vitest";
import { type Config, loadConfig } from "../../../src/shared/config/env.ts";
import { createApp } from "../../../src/shared/http/app.ts";
import type { Logger } from "../../../src/shared/http/logger.ts";

const config: Config = loadConfig({ APP_ENV: "test" });

async function get(path: string, routers: Hono[] = []) {
  return await createApp({ config, routers }).request(path);
}

test("GET /api/health returns ok with security headers", async () => {
  const response = await get("/api/health");

  expect(response.status).toEqual(200);
  expect(await response.json()).toEqual({ status: "ok" });
  expect(response.headers.get("x-content-type-options")).toEqual("nosniff");
});

test("unknown /api paths return a JSON not_found", async () => {
  for (const path of ["/api/nope", "/api/health/extra", "/api"]) {
    const response = await get(path);
    const body = (await response.json()) as ApiErrorBody;

    expect(response.status, path).toEqual(404);
    expect(body.error.code, path).toEqual("not_found");
    expect(response.headers.get("x-content-type-options"), path).toEqual("nosniff");
  }
});

test("answers 405 with Allow when the path exists for another method", async () => {
  const router = new Hono().post("/api/echo", (c) => c.json({ ok: true }));
  const app = createApp({ config, routers: [router] });

  const cases: Array<[string, string, string]> = [
    ["POST", "/api/health", "GET, HEAD"],
    ["GET", "/api/echo", "POST"],
    ["DELETE", "/api/echo", "POST"],
  ];
  for (const [method, path, allow] of cases) {
    const response = await app.request(path, { method });
    const body = (await response.json()) as ApiErrorBody;

    expect(response.status, `${method} ${path}`).toEqual(405);
    expect(response.headers.get("allow"), `${method} ${path}`).toEqual(allow);
    expect(body.error.code).toEqual("method_not_allowed");
  }
});

test("mounts feature routers", async () => {
  const router = new Hono().get("/api/ping", (c) => c.json({ pong: true }));

  const response = await get("/api/ping", [router]);

  expect(response.status).toEqual(200);
  expect(await response.json()).toEqual({ pong: true });
});

test("router failures go through the error middleware", async () => {
  const router = new Hono().get("/api/boom", () => {
    throw new Error("secret internals");
  });

  const response = await get("/api/boom", [router]);

  expect(response.status).toEqual(500);
  expect(await response.json()).toEqual({
    error: { code: "internal_error", message: "Internal server error" },
  });
});

test("logs each request through the provided logger", async () => {
  const lines: string[] = [];
  const logger: Logger = { info: (line) => lines.push(line), warn: () => {}, error: () => {} };
  const app = createApp({ config, logger });

  await app.request("/api/health");

  expect(lines.length).toEqual(1);
  expect(lines[0]).toMatch(/^GET \/api\/health 200 \d+ms$/);
});

async function capturedConsoleLines(appEnv: "development" | "test"): Promise<string[]> {
  const lines: string[] = [];
  const original = console.log;
  console.log = (line: string) => void lines.push(line);
  try {
    const app = createApp({ config: loadConfig({ APP_ENV: appEnv }) });
    await app.request("/api/health");
  } finally {
    console.log = original;
  }
  return lines;
}

test("defaults to the console logger outside test and to silence in test", async () => {
  expect((await capturedConsoleLines("development")).length).toEqual(1);
  expect(await capturedConsoleLines("test")).toEqual([]);
});
