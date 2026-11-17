import type { RedisClient } from "../../shared/redis/redis-client.ts";
import type { RateLimiter, RateLimitResult } from "../application/ports.ts";

export interface RedisRateLimiterOptions {
  readonly redis: RedisClient;
  /** Key prefix, e.g. `rate_limit:contact`; the caller's key is appended after a colon. */
  readonly namespace: string;
  readonly max: number;
  readonly windowSeconds: number;
}

/**
 * Counts the attempt and starts the window on the first one, in a single atomic script, then
 * returns the count and the milliseconds left in the window. A key that somehow lost its expiry is
 * given one again, so a window can never become permanent.
 */
const CONSUME_SCRIPT = `
local count = redis.call("INCR", KEYS[1])
if count == 1 then redis.call("PEXPIRE", KEYS[1], ARGV[1]) end
local ttl = redis.call("PTTL", KEYS[1])
if ttl < 0 then
  redis.call("PEXPIRE", KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return { count, ttl }
`;

/**
 * Fixed-window counter per key in Redis. The increment and the expiry run as one Lua script, so
 * concurrent requests cannot both take the last slot and every window expires on its own.
 */
export class RedisRateLimiter implements RateLimiter {
  readonly #redis: RedisClient;
  readonly #namespace: string;
  readonly #max: number;
  readonly #windowMs: number;

  constructor({ redis, namespace, max, windowSeconds }: RedisRateLimiterOptions) {
    this.#redis = redis;
    this.#namespace = namespace;
    this.#max = max;
    this.#windowMs = windowSeconds * 1000;
  }

  async consume(key: string): Promise<RateLimitResult> {
    const [count, ttlMs] = await this.#redis.eval<[number], [number, number]>(
      CONSUME_SCRIPT,
      [`${this.#namespace}:${key}`],
      [this.#windowMs],
    );
    if (count <= this.#max) return { allowed: true, retryAfterSeconds: 0 };
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(ttlMs / 1000)) };
  }
}
