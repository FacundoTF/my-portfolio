export type ApiErrorCode =
  | "validation_error"
  | "bad_request"
  | "method_not_allowed"
  | "payload_too_large"
  | "unsupported_media_type"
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
