import { getConnInfo } from "@hono/node-server/conninfo";
import type { Context } from "hono";

export const UNKNOWN_CLIENT_IP = "unknown";

/**
 * Returns the caller's IP for rate limiting. Behind Vercel (`trustProxy`) it is `x-real-ip`, which
 * Vercel's edge overwrites on every request, so clients cannot spoof it. Anywhere else forwarded
 * headers are client-controlled and ignored: the socket's remote address is used instead.
 */
export function getClientIp(c: Context, trustProxy: boolean): string {
  if (trustProxy) return c.req.header("x-real-ip")?.trim() || UNKNOWN_CLIENT_IP;
  try {
    return getConnInfo(c).remote.address || UNKNOWN_CLIENT_IP;
  } catch {
    // No Node socket, e.g. `app.request()` in tests.
    return UNKNOWN_CLIENT_IP;
  }
}
