import type { MiddlewareHandler } from "hono";
import type { Logger } from "./logger.ts";

export function requestLogger(logger: Logger): MiddlewareHandler {
  return async (c, next) => {
    const start = performance.now();
    try {
      await next();
    } finally {
      const ms = Math.round(performance.now() - start);
      logger.info(`${c.req.method} ${c.req.path} ${c.res.status} ${ms}ms`);
    }
  };
}
