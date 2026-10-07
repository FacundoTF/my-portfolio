import { z } from "zod";
import type { CachedRepositories, ProjectCache } from "../application/ports.ts";

/** Entries far outlive their freshness so they remain available when GitHub is unreachable. */
const DEFAULT_RETENTION_SECONDS = 7 * 24 * 60 * 60;

const cachedRepositoriesSchema = z.object({
  repositories: z.array(z.object({
    name: z.string(),
    description: z.string().nullable(),
    url: z.string(),
    homepageUrl: z.string().nullable(),
    languages: z.array(z.string()),
    topics: z.array(z.string()),
    stars: z.number(),
    updatedAt: z.string(),
  })),
  fetchedAt: z.number(),
});

export interface KvProjectCacheOptions {
  readonly kv: Deno.Kv;
  readonly username: string;
  readonly topic: string;
  readonly retentionSeconds?: number;
}

/**
 * Stores the repositories of one username and topic in a single KV entry. The entry is
 * locale-independent and holds no overrides, so editing overrides never needs a cache flush.
 */
export class KvProjectCache implements ProjectCache {
  readonly #kv: Deno.Kv;
  readonly #key: Deno.KvKey;
  readonly #retentionMs: number;

  constructor(
    { kv, username, topic, retentionSeconds = DEFAULT_RETENTION_SECONDS }: KvProjectCacheOptions,
  ) {
    this.#kv = kv;
    this.#key = ["projects", "repositories", username.toLowerCase(), topic.toLowerCase()];
    this.#retentionMs = retentionSeconds * 1000;
  }

  async read(): Promise<CachedRepositories | null> {
    const { value } = await this.#kv.get(this.#key);
    // An entry that no longer matches the current shape (e.g. one written before `languages`
    // existed) is simply a miss, so the schema alone migrates old entries: no key version needed.
    const parsed = cachedRepositoriesSchema.safeParse(value);
    return parsed.success ? parsed.data : null;
  }

  async write(entry: CachedRepositories): Promise<void> {
    await this.#kv.set(this.#key, entry, { expireIn: this.#retentionMs });
  }
}
