import type { RateLimiter, RateLimitResult } from "../application/ports.ts";

export interface MemoryRateLimiterOptions {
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

/**
 * Fixed-window counter kept in process memory, for local development and tests where no Redis is
 * configured. Each serverless instance would have its own counters, so production uses Redis.
 */
export class MemoryRateLimiter implements RateLimiter {
  readonly #windows = new Map<string, WindowState>();
  readonly #max: number;
  readonly #windowMs: number;
  readonly #now: () => number;

  constructor({ max, windowSeconds, now = Date.now }: MemoryRateLimiterOptions) {
    this.#max = max;
    this.#windowMs = windowSeconds * 1000;
    this.#now = now;
  }

  consume(key: string): Promise<RateLimitResult> {
    const now = this.#now();
    for (const [k, window] of this.#windows) if (window.resetAt <= now) this.#windows.delete(k);

    const window = this.#windows.get(key) ?? { count: 0, resetAt: now + this.#windowMs };
    if (window.count >= this.#max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((window.resetAt - now) / 1000));
      return Promise.resolve({ allowed: false, retryAfterSeconds });
    }
    window.count += 1;
    this.#windows.set(key, window);
    return Promise.resolve({ allowed: true, retryAfterSeconds: 0 });
  }
}
