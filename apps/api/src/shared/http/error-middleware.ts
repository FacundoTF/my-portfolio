import { isHttpError, type Middleware } from "@oak/oak";
import type { ApiErrorBody, ApiErrorCode } from "@portfolio/shared";
import { ZodError } from "zod";
import { AppError } from "../errors.ts";
import type { Logger } from "./logger.ts";

interface ErrorResponse {
  status: number;
  body: ApiErrorBody;
}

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

/**
 * Shared schemas use stable codes as their messages, so each issue's `message` is the code the
 * client translates; `path` identifies the field.
 */
function fromZodError(error: ZodError): ErrorResponse {
  const issues = error.issues.map((issue) => ({
    path: issue.path.join("."),
    code: issue.message,
  }));
  return build(400, "validation_error", "Request validation failed", { issues });
}

function toErrorResponse(error: unknown, logger: Logger): ErrorResponse {
  if (error instanceof AppError) {
    return build(error.status, error.code, error.message, error.details);
  }
  if (error instanceof ZodError) return fromZodError(error);
  // Oak raises HTTP errors itself, e.g. 400 for a malformed JSON body or 413 for an oversized one.
  if (isHttpError(error) && error.status >= 400 && error.status < 500) {
    const code: ApiErrorCode = error.status === 404 ? "not_found" : "validation_error";
    return build(error.status, code, error.expose ? error.message : "Bad request");
  }
  logger.error("Unhandled error", error);
  return build(500, "internal_error", "Internal server error");
}

export function errorMiddleware(logger: Logger): Middleware {
  return async (ctx, next) => {
    try {
      await next();
    } catch (error) {
      const { status, body } = toErrorResponse(error, logger);
      ctx.response.status = status;
      ctx.response.type = "json";
      ctx.response.body = body;
    }
  };
}
