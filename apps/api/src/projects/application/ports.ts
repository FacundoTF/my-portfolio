import type { ProjectOverrides, RepositorySnapshot } from "../domain/project.ts";

export interface ProjectSource {
  /** Rejects with an `AppError("upstream_error")` when the repositories cannot be fetched. */
  fetchRepositories(): Promise<RepositorySnapshot[]>;
}

export interface CachedRepositories {
  readonly repositories: readonly RepositorySnapshot[];
  /** Epoch milliseconds at which the repositories were fetched. */
  readonly fetchedAt: number;
}

/**
 * Holds the last fetched repositories. Entries outlive their freshness so they can still be
 * served when the source is down; the use case decides whether an entry is fresh.
 */
export interface ProjectCache {
  read(): Promise<CachedRepositories | null>;
  write(entry: CachedRepositories): Promise<void>;
}

export interface OverridesRepository {
  findAll(): Promise<ProjectOverrides>;
}
