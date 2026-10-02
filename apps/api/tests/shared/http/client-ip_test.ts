import { Application } from "@oak/oak";
import { assertEquals } from "@std/assert";
import { getClientIp, UNKNOWN_CLIENT_IP } from "../../../src/shared/http/client-ip.ts";

async function ipFor(request: Request, remoteHostname?: string) {
  let ip = "";
  const app = new Application();
  app.use((ctx) => {
    ip = getClientIp(ctx);
    ctx.response.body = "ok";
  });
  const remoteAddr = remoteHostname
    ? { transport: "tcp" as const, hostname: remoteHostname, port: 1234 }
    : undefined;
  await app.handle(request, remoteAddr);
  return ip;
}

Deno.test("getClientIp returns the connection's remote address", async () => {
  assertEquals(await ipFor(new Request("http://localhost/"), "203.0.113.7"), "203.0.113.7");
});

Deno.test("getClientIp ignores spoofable forwarded headers", async () => {
  const request = new Request("http://localhost/", { headers: { "x-forwarded-for": "1.2.3.4" } });

  assertEquals(await ipFor(request, "203.0.113.7"), "203.0.113.7");
});

Deno.test("getClientIp falls back to a stable placeholder without a remote address", async () => {
  assertEquals(await ipFor(new Request("http://localhost/")), UNKNOWN_CLIENT_IP);
});
