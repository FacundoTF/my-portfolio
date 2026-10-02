import { Application } from "@oak/oak";
import { assert, assertEquals } from "@std/assert";
import type { AppEnv } from "../../../src/shared/config/env.ts";
import { securityHeaders } from "../../../src/shared/http/security-headers.ts";

async function headersFor(appEnv: AppEnv) {
  const app = new Application();
  app.use(securityHeaders(appEnv));
  app.use((ctx) => {
    ctx.response.body = "ok";
  });
  const response = await app.handle(new Request("http://localhost/"));
  assert(response);
  return response.headers;
}

Deno.test("sets the baseline security headers", async () => {
  const headers = await headersFor("development");

  assertEquals(
    headers.get("content-security-policy"),
    "default-src 'self'; img-src 'self' data: https://avatars.githubusercontent.com; " +
      "style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; " +
      "font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  );
  assertEquals(headers.get("x-content-type-options"), "nosniff");
  assertEquals(headers.get("referrer-policy"), "strict-origin-when-cross-origin");
  assertEquals(headers.get("cross-origin-opener-policy"), "same-origin");
  assert(headers.get("permissions-policy")?.includes("camera=()"));
});

Deno.test("sends HSTS only in production", async () => {
  assertEquals((await headersFor("development")).get("strict-transport-security"), null);
  assertEquals((await headersFor("test")).get("strict-transport-security"), null);
  assertEquals(
    (await headersFor("production")).get("strict-transport-security"),
    "max-age=31536000; includeSubDomains",
  );
});
