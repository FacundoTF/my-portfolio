import { Redis } from "@upstash/redis";

/**
 * The few Redis commands the adapters use, as typed by `@upstash/redis`. Kept narrow so tests can
 * pass a small fake instead of a real connection.
 */
export interface RedisClient {
  eval<TArgs extends unknown[], TData = unknown>(
    script: string,
    keys: string[],
    args: TArgs,
  ): Promise<TData>;
  get<TData>(key: string): Promise<TData | null>;
  set<TData>(key: string, value: TData, options: { px: number }): Promise<unknown>;
}

export interface RedisConnection {
  readonly url: string;
  readonly token: string;
}

/** Upstash's REST client: stateless HTTP, so it suits short-lived serverless functions. */
export function createRedisClient({ url, token }: RedisConnection): RedisClient {
  return new Redis({ url, token }) as unknown as RedisClient;
}
