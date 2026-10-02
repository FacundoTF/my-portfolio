import { Application, Router } from "@oak/oak";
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
}

function healthRouter(): Router {
  return new Router().get("/api/health", (ctx) => {
    ctx.response.body = { status: "ok" };
  });
}

export function createApp({ config, routers = [], logger }: AppOptions): Application {
  const log = logger ?? (config.appEnv === "test" ? silentLogger : consoleLogger);
  const app = new Application();

  app.use(requestLogger(log));
  app.use(securityHeaders(config.appEnv));
  app.use(errorMiddleware(log));

  for (const router of [healthRouter(), ...routers]) {
    app.use(router.routes(), router.allowedMethods());
  }

  // Unmatched API paths must answer with JSON, never fall through to the SPA.
  app.use(async (ctx, next) => {
    const { pathname } = ctx.request.url;
    if (pathname === "/api" || pathname.startsWith("/api/")) {
      throw new AppError("not_found", "Resource not found");
    }
    await next();
  });

  // Extension point (T8): static file and SPA fallback middleware is registered here.

  return app;
}
