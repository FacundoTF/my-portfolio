import { isHttpError, type Middleware } from "@oak/oak";
import type { ApiErrorBody, ApiErrorCode } from "@portfolio/shared";
import { AppError } from "../errors.ts";
import type { Logger } from "./logger.ts";

interface ErrorResponse {
  status: number;
  body: ApiErrorBody;
  headers?: Record<string, string>;
}

const HTTP_ERROR_CODES: Readonly<Record<number, ApiErrorCode>> = {
  404: "not_found",
  405: "method_not_allowed",
  413: "payload_too_large",
  415: "unsupported_media_type",
};

function build(
  status: number,
  code: ApiErrorCode,
  message: string,
  details?: unknown,
): ErrorResponse {
  return {
    status,
    body: { error: { code, message, ...(details === undefined ? {} : { details }) } },
  };
}

function retryAfterHeader(error: AppError): Record<string, string> | undefined {
  if (error.code !== "rate_limited") return undefined;
  const seconds = (error.details as { retryAfterSeconds?: unknown } | undefined)?.retryAfterSeconds;
  return typeof seconds === "number" ? { "Retry-After": String(seconds) } : undefined;
}

/**
 * Expected failures (`AppError`, Oak 4xx) map to their own status and stay silent. Anything else,
 * including a `ZodError` that escaped without being converted into a request-validation `AppError`,
 * is an internal error: it is logged and the client only sees a generic 500.
 */
function toErrorResponse(error: unknown, request: string, logger: Logger): ErrorResponse {
  if (error instanceof AppError) {
    if (error.status >= 500) logger.error(`Request failed: ${request}`, error);
    return {
      ...build(error.status, error.code, error.message, error.details),
      headers: retryAfterHeader(error),
    };
  }
  // Oak raises HTTP errors itself, e.g. 413 or 415 for bodies it refuses to read.
  if (isHttpError(error) && error.status >= 400 && error.status < 500) {
    const code = HTTP_ERROR_CODES[error.status] ?? "bad_request";
    return build(error.status, code, error.expose ? error.message : "Bad request");
  }
  logger.error(`Unhandled error: ${request}`, error);
  return build(500, "internal_error", "Internal server error");
}

export function errorMiddleware(logger: Logger): Middleware {
  return async (ctx, next) => {
    try {
      await next();
    } catch (error) {
      const request = `${ctx.request.method} ${ctx.request.url.pathname}`;
      const { status, body, headers } = toErrorResponse(error, request, logger);
      for (const [name, value] of Object.entries(headers ?? {})) {
        ctx.response.headers.set(name, value);
      }
      ctx.response.status = status;
      ctx.response.type = "json";
      ctx.response.body = body;
    }
  };
}
