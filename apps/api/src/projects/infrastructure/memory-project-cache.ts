import type { CachedRepositories, ProjectCache } from "../application/ports.ts";

/**
 * Keeps the last fetched repositories in process memory, for local development and tests where no
 * Redis is configured. A warm serverless instance would reuse it, but production uses Redis so the
 * cache is shared and survives cold starts.
 */
export class MemoryProjectCache implements ProjectCache {
  #entry: CachedRepositories | null = null;

  read(): Promise<CachedRepositories | null> {
    return Promise.resolve(this.#entry);
  }

  write(entry: CachedRepositories): Promise<void> {
    this.#entry = entry;
    return Promise.resolve();
  }
}
