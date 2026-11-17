import type { RedisClient } from "../../src/shared/redis/redis-client.ts";

interface Entry {
  value: unknown;
  /** Epoch milliseconds, or `null` for no expiry. */
  expiresAt: number | null;
}

/**
 * In-memory stand-in for the Upstash client with a controllable clock. Values round-trip through
 * JSON like Upstash's automatic (de)serialization. `eval` runs a JavaScript model of the scripts
 * the adapters send (identified by the commands they call), so it supports only those.
 */
export class FakeRedis implements RedisClient {
  readonly entries = new Map<string, Entry>();
  now = 1_000_000;
  readonly scripts: string[] = [];

  #live(key: string): Entry | null {
    const entry = this.entries.get(key);
    if (entry === undefined) return null;
    if (entry.expiresAt !== null && entry.expiresAt <= this.now) {
      this.entries.delete(key);
      return null;
    }
    return entry;
  }

  get<TData>(key: string): Promise<TData | null> {
    return Promise.resolve((this.#live(key)?.value ?? null) as TData | null);
  }

  set<TData>(key: string, value: TData, { px }: { px: number }): Promise<"OK"> {
    this.entries.set(key, { value: JSON.parse(JSON.stringify(value)), expiresAt: this.now + px });
    return Promise.resolve("OK");
  }

  /** Model of the rate limiter script: INCR, PEXPIRE on the first hit, then PTTL. */
  eval<TArgs extends unknown[], TData = unknown>(
    script: string,
    keys: string[],
    args: TArgs,
  ): Promise<TData> {
    this.scripts.push(script);
    if (!script.includes("INCR") || !script.includes("PTTL")) {
      return Promise.reject(new Error("FakeRedis only models the rate limiter script"));
    }
    const [key = ""] = keys;
    const windowMs = Number(args[0]);
    const entry = this.#live(key) ?? { value: 0, expiresAt: null };
    entry.value = Number(entry.value) + 1;
    if (entry.value === 1 || entry.expiresAt === null) entry.expiresAt = this.now + windowMs;
    this.entries.set(key, entry);
    return Promise.resolve([entry.value, entry.expiresAt - this.now] as TData);
  }
}
