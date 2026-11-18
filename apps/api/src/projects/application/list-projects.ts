import type { Locale, Project } from "@portfolio/shared";
import type { Logger } from "../../shared/http/logger.ts";
import { buildProjects, type RepositorySnapshot } from "../domain/project.ts";
import type {
  CachedRepositories,
  OverridesRepository,
  ProjectCache,
  ProjectSource,
} from "./ports.ts";

export interface ListProjectsDeps {
  readonly source: ProjectSource;
  readonly cache: ProjectCache;
  readonly overrides: OverridesRepository;
  readonly logger: Pick<Logger, "warn">;
  /** How long a cache entry counts as fresh. */
  readonly cacheTtlSeconds: number;
  /** The topic that selects portfolio repositories; it carries no meaning for visitors. */
  readonly hiddenTopic: string;
  /** Injectable for tests; returns epoch milliseconds. */
  readonly now?: () => number;
}

export interface ListProjectsCommand {
  readonly locale: Locale;
}

/**
 * Serves repositories from the cache while fresh, otherwise refreshes them from the source. When
 * the refresh fails the stale entry is served instead, so a GitHub outage degrades to old data;
 * only a failure with nothing cached surfaces as an error. Cache failures are never fatal.
 */
export class ListProjects {
  readonly #source: ProjectSource;
  readonly #cache: ProjectCache;
  readonly #overrides: OverridesRepository;
  readonly #logger: Pick<Logger, "warn">;
  readonly #hiddenTopic: string;
  readonly #ttlMs: number;
  readonly #now: () => number;

  constructor({
    source,
    cache,
    overrides,
    logger,
    cacheTtlSeconds,
    hiddenTopic,
    now = Date.now,
  }: ListProjectsDeps) {
    this.#source = source;
    this.#cache = cache;
    this.#overrides = overrides;
    this.#logger = logger;
    this.#hiddenTopic = hiddenTopic;
    this.#ttlMs = cacheTtlSeconds * 1000;
    this.#now = now;
  }

  async execute({ locale }: ListProjectsCommand): Promise<Project[]> {
    const repositories = await this.#loadRepositories();
    return buildProjects(repositories, await this.#overrides.findAll(), locale, this.#hiddenTopic);
  }

  async #loadRepositories(): Promise<CachedRepositories["repositories"]> {
    const cached = await this.#readCache();
    if (cached && this.#now() - cached.fetchedAt < this.#ttlMs) return cached.repositories;

    let repositories: RepositorySnapshot[];
    try {
      repositories = await this.#source.fetchRepositories();
    } catch (error) {
      if (!cached) throw error;
      this.#logger.warn("Project source failed; serving stale cached repositories", error);
      return cached.repositories;
    }

    try {
      await this.#cache.write({ repositories, fetchedAt: this.#now() });
    } catch (error) {
      this.#logger.warn("Project cache write failed", error);
    }
    return repositories;
  }

  async #readCache(): Promise<CachedRepositories | null> {
    try {
      return await this.#cache.read();
    } catch (error) {
      this.#logger.warn("Project cache read failed; treating it as a miss", error);
      return null;
    }
  }
}
