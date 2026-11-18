import type { RedisClient } from "../../shared/redis/redis-client.ts";
import type { CachedRepositories, ProjectCache } from "../application/ports.ts";
import { cachedRepositoriesSchema } from "./cached-repositories-schema.ts";

/** Entries far outlive their freshness so they remain available when GitHub is unreachable. */
const DEFAULT_RETENTION_SECONDS = 7 * 24 * 60 * 60;

export interface RedisProjectCacheOptions {
  readonly redis: RedisClient;
  readonly username: string;
  readonly topic: string;
  readonly retentionSeconds?: number;
}

/**
 * Stores the repositories of one username and topic in a single Redis key. The entry is
 * locale-independent and holds no overrides, so editing overrides never needs a cache flush.
 */
export class RedisProjectCache implements ProjectCache {
  readonly #redis: RedisClient;
  readonly #key: string;
  readonly #retentionMs: number;

  constructor({
    redis,
    username,
    topic,
    retentionSeconds = DEFAULT_RETENTION_SECONDS,
  }: RedisProjectCacheOptions) {
    this.#redis = redis;
    this.#key = `projects:repositories:${username.toLowerCase()}:${topic.toLowerCase()}`;
    this.#retentionMs = retentionSeconds * 1000;
  }

  async read(): Promise<CachedRepositories | null> {
    // The Upstash client deserializes JSON values; the schema rejects anything unexpected.
    const parsed = cachedRepositoriesSchema.safeParse(await this.#redis.get(this.#key));
    return parsed.success ? parsed.data : null;
  }

  async write(entry: CachedRepositories): Promise<void> {
    await this.#redis.set(this.#key, entry, { px: this.#retentionMs });
  }
}
