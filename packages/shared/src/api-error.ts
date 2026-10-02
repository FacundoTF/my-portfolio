export type ApiErrorCode =
  | "validation_error"
  | "spam_detected"
  | "rate_limited"
  | "not_found"
  | "upstream_error"
  | "internal_error";

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    /** Machine-readable context, e.g. validation issues keyed by field. */
    details?: unknown;
  };
}
