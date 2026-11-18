import { type Context, Hono } from "hono";
import type { Config } from "../config/env.ts";
import { AppError } from "../errors.ts";
import { errorHandler, errorResponse } from "./error-handler.ts";
import { consoleLogger, type Logger, silentLogger } from "./logger.ts";
import { requestLogger } from "./request-logger.ts";
import { securityHeaders } from "./security-headers.ts";

export interface AppOptions {
  config: Config;
  /** Feature routers (Hono apps with absolute paths), mounted after the health route. */
  routers?: readonly Hono[];
  /** Defaults to the console, or silence when `config.appEnv` is `test`. */
  logger?: Logger;
  /** Answers unmatched paths outside `/api` (e.g. an HTML 404). Defaults to the JSON 404. */
  pageNotFound?: (c: Context) => Response;
}

const isApiPath = (pathname: string) => pathname === "/api" || pathname.startsWith("/api/");

/** Methods registered for exactly `pathname`; Hono answers HEAD for every GET route. */
function allowedMethods(app: Hono, pathname: string): string[] {
  const allowed = new Set(
    app.routes
      .filter((route) => route.method !== "ALL" && route.path === pathname)
      .map((route) => route.method),
  );
  if (allowed.has("GET")) allowed.add("HEAD");
  return [...allowed].sort();
}

export function createApp({ config, routers = [], logger, pageNotFound }: AppOptions): Hono {
  const log = logger ?? (config.appEnv === "test" ? silentLogger : consoleLogger);
  const app = new Hono();

  app.use(requestLogger(log));
  app.use(securityHeaders(config.appEnv));

  app.get("/api/health", (c) => c.json({ status: "ok" }));
  for (const router of routers) app.route("/", router);

  // Reached only when no route handled the request. A path registered for other methods answers
  // 405 with `Allow`; anything else is a 404 (static files that exist never reach this app).
  app.notFound((c) => {
    const allowed = allowedMethods(app, c.req.path);
    if (allowed.length > 0) {
      c.header("Allow", allowed.join(", "));
      return errorResponse(c, new AppError("method_not_allowed", "Method not allowed"), log);
    }
    if (pageNotFound && !isApiPath(c.req.path)) return pageNotFound(c);
    return errorResponse(c, new AppError("not_found", "Resource not found"), log);
  });
  app.onError(errorHandler(log));

  return app;
}
