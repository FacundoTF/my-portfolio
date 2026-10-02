import type { ApiErrorCode } from "@portfolio/shared";

const DEFAULT_STATUS: Record<ApiErrorCode, number> = {
  validation_error: 400,
  bad_request: 400,
  method_not_allowed: 405,
  payload_too_large: 413,
  unsupported_media_type: 415,
  spam_detected: 400,
  rate_limited: 429,
  not_found: 404,
  upstream_error: 502,
  internal_error: 500,
};

export interface AppErrorOptions {
  /** Overrides the HTTP status implied by the code. */
  status?: number;
  /** Machine-readable context returned to the client. */
  details?: unknown;
  cause?: unknown;
}

/**
 * Framework-free error that application and domain code can throw. The HTTP layer maps it to an
 * `ApiErrorBody`, so `message` and `details` are sent to the client: never put secrets or
 * internals in them.
 */
export class AppError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: ApiErrorCode, message: string, options: AppErrorOptions = {}) {
    super(message, { cause: options.cause });
    this.name = "AppError";
    this.code = code;
    this.status = options.status ?? DEFAULT_STATUS[code];
    this.details = options.details;
  }
}
