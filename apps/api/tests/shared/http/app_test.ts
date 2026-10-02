import { Router } from "@oak/oak";
import type { ApiErrorBody } from "@portfolio/shared";
import { assert, assertEquals } from "@std/assert";
import { type Config, loadConfig } from "../../../src/shared/config/env.ts";
import { createApp } from "../../../src/shared/http/app.ts";
import type { Logger } from "../../../src/shared/http/logger.ts";

const config: Config = loadConfig({ APP_ENV: "test" });

async function get(path: string, routers: Router[] = []) {
  const app = createApp({ config, routers });
  const response = await app.handle(new Request(`http://localhost${path}`));
  assert(response);
  return response;
}

Deno.test("GET /api/health returns ok with security headers", async () => {
  const response = await get("/api/health");

  assertEquals(response.status, 200);
  assertEquals(await response.json(), { status: "ok" });
  assertEquals(response.headers.get("x-content-type-options"), "nosniff");
});

Deno.test("unknown /api paths return a JSON not_found", async () => {
  for (const path of ["/api/nope", "/api/health/extra", "/api"]) {
    const response = await get(path);
    const body = await response.json() as ApiErrorBody;

    assertEquals(response.status, 404, path);
    assertEquals(body.error.code, "not_found", path);
    assertEquals(response.headers.get("x-content-type-options"), "nosniff", path);
  }
});

Deno.test("mounts feature routers", async () => {
  const router = new Router().get("/api/ping", (ctx) => {
    ctx.response.body = { pong: true };
  });

  const response = await get("/api/ping", [router]);

  assertEquals(response.status, 200);
  assertEquals(await response.json(), { pong: true });
});

Deno.test("router failures go through the error middleware", async () => {
  const router = new Router().get("/api/boom", () => {
    throw new Error("secret internals");
  });

  const response = await get("/api/boom", [router]);

  assertEquals(response.status, 500);
  assertEquals(await response.json(), {
    error: { code: "internal_error", message: "Internal server error" },
  });
});

Deno.test("logs requests unless the environment is test", async () => {
  const lines: string[] = [];
  const logger: Logger = { info: (line) => lines.push(line), error: () => {} };
  const app = createApp({ config, logger });

  await app.handle(new Request("http://localhost/api/health"));

  assertEquals(lines.length, 1);
  assert(/^GET \/api\/health 200 \d+ms$/.test(lines[0]!));
});
