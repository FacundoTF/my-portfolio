export interface OutgoingMail {
  readonly to: string;
  readonly from: string;
  readonly replyTo: string;
  readonly subject: string;
  readonly text: string;
}

export interface MailSender {
  /** Rejects with an `AppError("upstream_error")` when the mail cannot be delivered. */
  send(mail: OutgoingMail): Promise<void>;
}

export interface RateLimitResult {
  readonly allowed: boolean;
  /** Seconds until the caller may try again; meaningful when `allowed` is false. */
  readonly retryAfterSeconds: number;
}

export interface RateLimiter {
  /** Counts one attempt for `key` and reports whether it fits within the limit. */
  consume(key: string): Promise<RateLimitResult>;
}
