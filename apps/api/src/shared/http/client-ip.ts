import type { Context } from "@oak/oak";

export const UNKNOWN_CLIENT_IP = "unknown";

/**
 * Returns the connection's remote address as seen by Oak. Forwarded headers are deliberately not
 * trusted: they are client-controlled unless a known proxy overwrites them, and callers use this
 * value for rate limiting.
 */
export function getClientIp(ctx: Pick<Context, "request">): string {
  return ctx.request.ip || UNKNOWN_CLIENT_IP;
}
