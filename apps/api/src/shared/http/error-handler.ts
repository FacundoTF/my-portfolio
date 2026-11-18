import type { ApiErrorBody, ApiErrorCode } from "@portfolio/shared";
import type { Context, ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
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
 * Expected failures (`AppError`, Hono 4xx) map to their own status and stay silent. Anything else,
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
  // Hono middleware raises HTTP exceptions itself, e.g. 413 from a body limit.
  if (error instanceof HTTPException && error.status >= 400 && error.status < 500) {
    const code = HTTP_ERROR_CODES[error.status] ?? "bad_request";
    return build(error.status, code, error.message || "Bad request");
  }
  logger.error(`Unhandled error: ${request}`, error);
  return build(500, "internal_error", "Internal server error");
}

/** Renders any error as an `ApiErrorBody` JSON response. */
export function errorResponse(c: Context, error: unknown, logger: Logger): Response {
  const request = `${c.req.method} ${c.req.path}`;
  const { status, body, headers } = toErrorResponse(error, request, logger);
  for (const [name, value] of Object.entries(headers ?? {})) c.header(name, value);
  return c.json(body, status as ContentfulStatusCode);
}

export function errorHandler(logger: Logger): ErrorHandler {
  return (error, c) => errorResponse(c, error, logger);
}
