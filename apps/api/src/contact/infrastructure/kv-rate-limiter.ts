import type { RateLimiter, RateLimitResult } from "../application/ports.ts";

export interface KvRateLimiterOptions {
  readonly kv: Deno.Kv;
  /** Key prefix, e.g. `["rate_limit", "contact"]`; the caller's key is appended. */
  readonly namespace: Deno.KvKey;
  readonly max: number;
  readonly windowSeconds: number;
  /** Injectable for tests; returns epoch milliseconds. */
  readonly now?: () => number;
}

interface WindowState {
  count: number;
  /** Epoch milliseconds at which the window ends. */
  resetAt: number;
}

/** Each attempt retries after losing a race; every lost race means another caller progressed. */
const MAX_ATTEMPTS = 10;

/**
 * Fixed-window counter per key. The read-modify-write is guarded by a versionstamp check, so
 * concurrent requests cannot both consume the last slot. Entries expire with their window.
 *
 * If contention outlasts `MAX_ATTEMPTS` the attempt is denied: failing closed keeps a flood from
 * one key from exceeding the limit.
 */
export class KvRateLimiter implements RateLimiter {
  readonly #kv: Deno.Kv;
  readonly #namespace: Deno.KvKey;
  readonly #max: number;
  readonly #windowMs: number;
  readonly #now: () => number;

  constructor({ kv, namespace, max, windowSeconds, now = Date.now }: KvRateLimiterOptions) {
    this.#kv = kv;
    this.#namespace = namespace;
    this.#max = max;
    this.#windowMs = windowSeconds * 1000;
    this.#now = now;
  }

  async consume(key: string): Promise<RateLimitResult> {
    const kvKey = [...this.#namespace, key];

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const now = this.#now();
      const entry = await this.#kv.get<WindowState>(kvKey);
      const current = entry.value;
      const active = current !== null && current.resetAt > now ? current : null;

      if (active !== null && active.count >= this.#max) {
        return { allowed: false, retryAfterSeconds: secondsUntil(active.resetAt, now) };
      }

      const next: WindowState = active
        ? { count: active.count + 1, resetAt: active.resetAt }
        : { count: 1, resetAt: now + this.#windowMs };
      const committed = await this.#kv.atomic()
        .check(entry)
        .set(kvKey, next, { expireIn: next.resetAt - now })
        .commit();

      if (committed.ok) return { allowed: true, retryAfterSeconds: 0 };
    }

    return { allowed: false, retryAfterSeconds: 1 };
  }
}

function secondsUntil(resetAt: number, now: number): number {
  return Math.max(1, Math.ceil((resetAt - now) / 1000));
}
