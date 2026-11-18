import type { Locale, Project } from "@portfolio/shared";

/** Locale-independent view of a GitHub repository, as selected by the project source. */
export interface RepositorySnapshot {
  readonly name: string;
  readonly description: string | null;
  readonly url: string;
  readonly homepageUrl: string | null;
  /** Ordered by amount of code, largest first. */
  readonly languages: readonly string[];
  readonly topics: readonly string[];
  readonly stars: number;
  /** ISO 8601 timestamp of the last push, or of the last repository update when never pushed. */
  readonly updatedAt: string;
}

/** Hand-written adjustments for one repository, kept in the repository and keyed by its name. */
export interface ProjectOverride {
  /** Replaces the GitHub description for the listed locales only. */
  readonly description?: Partial<Record<Locale, string>>;
  /** A string replaces the GitHub homepage; `null` removes it. */
  readonly homepageUrl?: string | null;
  /** Lower values come first; projects without an order come last. */
  readonly order?: number;
  readonly hidden?: boolean;
}

export type ProjectOverrides = Readonly<Record<string, ProjectOverride>>;

function overrideFor(overrides: ProjectOverrides, name: string): ProjectOverride | undefined {
  // `hasOwn` keeps a repository named e.g. "constructor" from matching inherited properties.
  return Object.hasOwn(overrides, name) ? overrides[name] : undefined;
}

function toProject(
  repository: RepositorySnapshot,
  override: ProjectOverride | undefined,
  locale: Locale,
  hiddenTopic: string,
): Project {
  return {
    name: repository.name,
    description: override?.description?.[locale] ?? repository.description,
    url: repository.url,
    homepageUrl:
      override?.homepageUrl !== undefined ? override.homepageUrl : repository.homepageUrl,
    languages: [...repository.languages],
    topics: repository.topics.filter((topic) => topic.toLowerCase() !== hiddenTopic),
    stars: repository.stars,
    updatedAt: repository.updatedAt,
  };
}

/**
 * Applies the overrides and orders the result: explicit `order` ascending (unordered last), then
 * stars descending, then most recently updated, then name so the order is always deterministic.
 * `hiddenTopic` (the selection topic, compared case-insensitively) is removed from every project.
 */
export function buildProjects(
  repositories: readonly RepositorySnapshot[],
  overrides: ProjectOverrides,
  locale: Locale,
  hiddenTopic: string,
): Project[] {
  const hidden = hiddenTopic.toLowerCase();
  return repositories
    .map((repository) => ({ repository, override: overrideFor(overrides, repository.name) }))
    .filter(({ override }) => override?.hidden !== true)
    .sort(
      (a, b) =>
        (a.override?.order ?? Infinity) - (b.override?.order ?? Infinity) ||
        b.repository.stars - a.repository.stars ||
        Date.parse(b.repository.updatedAt) - Date.parse(a.repository.updatedAt) ||
        a.repository.name.localeCompare(b.repository.name),
    )
    .map(({ repository, override }) => toProject(repository, override, locale, hidden));
}
