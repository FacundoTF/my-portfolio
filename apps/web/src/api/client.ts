import type { ApiErrorBody, ApiErrorCode } from "@portfolio/shared";

/** Codes the server never sends: they describe failures that happen before a usable response. */
export type ClientErrorCode = ApiErrorCode | "network_error" | "invalid_response";

/** Any failed request except an abort, which is rethrown untouched (see `isAbortError`). */
export class ApiError extends Error {
  /** HTTP status; `0` when no response arrived. */
  readonly status: number;
  readonly code: ClientErrorCode;
  readonly details?: unknown;
  /** Seconds to wait before retrying a `rate_limited` response, when the server said so. */
  readonly retryAfterSeconds?: number;

  constructor(
    status: number,
    code: ClientErrorCode,
    message: string,
    options: { details?: unknown; retryAfterSeconds?: number; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = options.details;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
}

export function isAbortError(error: unknown): boolean {
  // Checked by name, not `instanceof DOMException`: the abort reason may come from another realm
  // (e.g. jsdom's AbortController under Node), whose DOMException is a different class.
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

interface RequestOptions {
  method?: "GET" | "POST";
  body?: unknown;
  signal?: AbortSignal;
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== "object" || value === null || !("error" in value)) return false;
  const { error } = value;
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string" &&
    "message" in error &&
    typeof error.message === "string"
  );
}

function positiveSeconds(value: unknown): number | undefined {
  const seconds = typeof value === "string" ? Number(value) : value;
  return typeof seconds === "number" && Number.isFinite(seconds) && seconds > 0
    ? seconds
    : undefined;
}

/** The body's `details.retryAfterSeconds` wins over the `Retry-After` header; both are seconds. */
function retryAfterSeconds(details: unknown, header: string | null): number | undefined {
  const fromDetails =
    typeof details === "object" && details !== null && "retryAfterSeconds" in details
      ? positiveSeconds(details.retryAfterSeconds)
      : undefined;
  return fromDetails ?? positiveSeconds(header);
}

async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => undefined);
  if (!isApiErrorBody(body)) {
    return new ApiError(response.status, "invalid_response", `Unexpected ${response.status}`);
  }
  const { code, message, details } = body.error;
  return new ApiError(response.status, code, message, {
    details,
    retryAfterSeconds: retryAfterSeconds(details, response.headers.get("Retry-After")),
  });
}

/** Typed JSON request against the same-origin API. Resolves with the parsed 2xx body. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, signal } = options;
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      signal,
      headers:
        body === undefined
          ? { Accept: "application/json" }
          : { Accept: "application/json", "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new ApiError(0, "network_error", "The request could not be sent", { cause: error });
  }

  if (!response.ok) throw await toApiError(response);

  try {
    return (await response.json()) as T;
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new ApiError(response.status, "invalid_response", "The response was not valid JSON", {
      cause: error,
    });
  }
}
