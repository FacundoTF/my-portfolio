import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../config/env.ts";

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "img-src 'self' data: https://avatars.githubusercontent.com",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self'",
  "connect-src 'self'",
  "font-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const PERMISSIONS_POLICY = [
  "camera=()",
  "microphone=()",
  "geolocation=()",
  "payment=()",
  "usb=()",
].join(", ");

const ONE_YEAR_SECONDS = 31_536_000;

/**
 * Security headers for every response. Shared by the API middleware and the Vercel routing config
 * (`scripts/build-output.ts`), so static files and API responses carry the same policy.
 */
export function securityHeaderValues(appEnv: AppEnv): Record<string, string> {
  return {
    "Content-Security-Policy": CONTENT_SECURITY_POLICY,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": PERMISSIONS_POLICY,
    "Cross-Origin-Opener-Policy": "same-origin",
    ...(appEnv === "production"
      ? { "Strict-Transport-Security": `max-age=${ONE_YEAR_SECONDS}; includeSubDomains` }
      : {}),
  };
}

/** Applied after `next()`, so responses produced by the error handler carry them too. */
export function securityHeaders(appEnv: AppEnv): MiddlewareHandler {
  const values = Object.entries(securityHeaderValues(appEnv));
  return async (c, next) => {
    await next();
    for (const [name, value] of values) c.res.headers.set(name, value);
  };
}
