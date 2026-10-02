import { Application, type Middleware, Router, type RouterContext } from "@oak/oak";
import type { Config } from "../config/env.ts";
import { AppError } from "../errors.ts";
import { errorMiddleware } from "./error-middleware.ts";
import { consoleLogger, type Logger, silentLogger } from "./logger.ts";
import { requestLogger } from "./request-logger.ts";
import { securityHeaders } from "./security-headers.ts";

export interface AppOptions {
  config: Config;
  /** Feature routers, mounted after the health route. */
  routers?: readonly Router[];
  /** Defaults to the console, or silence when `config.appEnv` is `test`. */
  logger?: Logger;
  /** Serves everything outside `/api` (SPA, static files). Without it those paths answer 404. */
  web?: Middleware;
}

function healthRouter(): Router {
  return new Router().get("/api/health", (ctx) => {
    ctx.response.body = { status: "ok" };
  });
}

export function createApp({ config, routers = [], logger, web }: AppOptions): Application {
  const log = logger ?? (config.appEnv === "test" ? silentLogger : consoleLogger);
  const app = new Application();

  app.use(requestLogger(log));
  app.use(securityHeaders(config.appEnv));
  app.use(errorMiddleware(log));

  for (const router of [healthRouter(), ...routers]) {
    app.use(router.routes());
  }

  // Reached only when no route handled the request. `ctx.matched` accumulates the routes whose
  // path matched, so a non-empty set means the path exists but not for this method. Oak's own
  // `allowedMethods()` is not used because it only runs after this fallback has already thrown.
  app.use(async (ctx, next) => {
    const { pathname } = ctx.request.url;
    if (pathname !== "/api" && !pathname.startsWith("/api/")) return await next();
    const allowed = new Set(
      (ctx as RouterContext<string>).matched?.flatMap((route) => route.methods),
    );
    if (allowed.size > 0) {
      ctx.response.headers.set("Allow", [...allowed].sort().join(", "));
      throw new AppError("method_not_allowed", "Method not allowed");
    }
    throw new AppError("not_found", "Resource not found");
  });

  if (web) app.use(web);

  return app;
}
