import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { afterEach, expect, test } from "vitest";
import { getClientIp, UNKNOWN_CLIENT_IP } from "../../../src/shared/http/client-ip.ts";

const servers: Array<{ close(): void }> = [];
afterEach(() => {
  for (const server of servers.splice(0)) server.close();
});

function appFor(trustProxy: boolean) {
  return new Hono().get("/", (c) => c.text(getClientIp(c, trustProxy)));
}

/** Serves the app on a real socket, so the remote address is the loopback interface. */
async function ipOverSocket(trustProxy: boolean, headers: Record<string, string> = {}) {
  const port = await new Promise<number>((resolve) => {
    const server = serve(
      { fetch: appFor(trustProxy).fetch, port: 0, hostname: "127.0.0.1" },
      (info) => resolve(info.port),
    );
    servers.push(server);
  });
  return await (await fetch(`http://127.0.0.1:${port}/`, { headers })).text();
}

test("getClientIp returns the socket's remote address outside Vercel", async () => {
  expect(await ipOverSocket(false)).toEqual("127.0.0.1");
});

test("getClientIp ignores spoofable forwarded headers outside Vercel", async () => {
  const headers = { "x-forwarded-for": "1.2.3.4", "x-real-ip": "1.2.3.4" };

  expect(await ipOverSocket(false, headers)).toEqual("127.0.0.1");
});

test("getClientIp reads x-real-ip, which Vercel's edge sets, behind Vercel", async () => {
  const response = await appFor(true).request("/", { headers: { "x-real-ip": " 203.0.113.7 " } });

  expect(await response.text()).toEqual("203.0.113.7");
});

test("getClientIp falls back to a stable placeholder without an address", async () => {
  expect(await (await appFor(false).request("/")).text()).toEqual(UNKNOWN_CLIENT_IP);
  expect(await (await appFor(true).request("/")).text()).toEqual(UNKNOWN_CLIENT_IP);
});
