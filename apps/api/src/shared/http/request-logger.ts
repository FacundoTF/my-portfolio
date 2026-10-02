import type { Middleware } from "@oak/oak";
import type { Logger } from "./logger.ts";

export function requestLogger(logger: Logger): Middleware {
  return async (ctx, next) => {
    const start = performance.now();
    try {
      await next();
    } finally {
      const ms = Math.round(performance.now() - start);
      logger.info(
        `${ctx.request.method} ${ctx.request.url.pathname} ${ctx.response.status} ${ms}ms`,
      );
    }
  };
}
