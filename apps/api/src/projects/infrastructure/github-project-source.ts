import { z } from "zod";
import { AppError } from "../../shared/errors.ts";
import type { ProjectSource } from "../application/ports.ts";
import type { RepositorySnapshot } from "../domain/project.ts";

const GITHUB_API_URL = "https://api.github.com";
const DEFAULT_TIMEOUT_MS = 10_000;
/** GitHub requires a User-Agent on every request. */
const USER_AGENT = "portfolio-api";
/** A single page is requested; a portfolio owner with more than 100 repositories is not expected. */
const PAGE_SIZE = 100;

/** Only the fields the snapshot needs; GitHub's other fields are ignored. */
const repositorySchema = z.object({
  name: z.string(),
  description: z.string().nullish(),
  html_url: z.string(),
  homepage: z.string().nullish(),
  language: z.string().nullish(),
  owner: z.object({ login: z.string() }).optional(),
  topics: z.array(z.string()).default([]),
  stargazers_count: z.number().int().nonnegative(),
  archived: z.boolean(),
  pushed_at: z.string().nullish(),
  updated_at: z.string(),
});

const responseSchema = z.array(repositorySchema);

/** Language name to bytes of code, as returned by `GET /repos/{owner}/{repo}/languages`. */
const languagesSchema = z.record(z.string(), z.number().nonnegative());

type GithubRepository = z.infer<typeof repositorySchema>;

export interface GithubProjectSourceOptions {
  readonly username: string;
  /** Only repositories carrying this topic are returned. */
  readonly topic: string;
  /** Optional; raises GitHub's rate limit. Sent only as a header, never logged or reported. */
  readonly token?: string | null;
  readonly fetch?: typeof fetch;
  readonly timeoutMs?: number;
}

const sourceFailed = (cause: unknown) =>
  new AppError("upstream_error", "Projects are temporarily unavailable", { cause });

/** GitHub's `homepage` is free text: empty or non-http(s) values are dropped. */
function toHomepageUrl(homepage: string | null | undefined): string | null {
  const value = homepage?.trim();
  if (!value) return null;
  try {
    const { protocol } = new URL(value);
    return protocol === "https:" || protocol === "http:" ? value : null;
  } catch {
    return null;
  }
}

/** Largest language first; equal sizes fall back to the name so the order is deterministic. */
function sortLanguages(bytesByLanguage: Record<string, number>, fallback: string | null): string[] {
  const languages = Object.entries(bytesByLanguage)
    .sort(([nameA, bytesA], [nameB, bytesB]) => bytesB - bytesA || nameA.localeCompare(nameB))
    .map(([name]) => name);
  // An empty breakdown (e.g. a repository GitHub could not classify) keeps the primary language.
  return languages.length === 0 && fallback ? [fallback] : languages;
}

function toSnapshot(repository: GithubRepository, languages: string[]): RepositorySnapshot {
  return {
    name: repository.name,
    description: repository.description ?? null,
    url: repository.html_url,
    homepageUrl: toHomepageUrl(repository.homepage),
    languages,
    topics: repository.topics,
    stars: repository.stargazers_count,
    // `pushed_at` tracks code activity; `updated_at` also moves on stars or settings changes, so it
    // is only the fallback for repositories that were never pushed to.
    updatedAt: repository.pushed_at ?? repository.updated_at,
  };
}

/** Lists the owner's public repositories and their languages through the GitHub REST API, without any SDK. */
export class GithubProjectSource implements ProjectSource {
  readonly #username: string;
  readonly #topic: string;
  readonly #token: string | null;
  readonly #fetch: typeof fetch;
  readonly #timeoutMs: number;

  constructor({
    username,
    topic,
    token = null,
    fetch = globalThis.fetch,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  }: GithubProjectSourceOptions) {
    this.#username = username;
    this.#topic = topic.toLowerCase();
    this.#token = token;
    this.#fetch = fetch;
    this.#timeoutMs = timeoutMs;
  }

  async fetchRepositories(): Promise<RepositorySnapshot[]> {
    const repositories = await this.#get(
      `/users/${encodeURIComponent(
        this.#username,
      )}/repos?per_page=${PAGE_SIZE}&type=owner&sort=updated`,
      responseSchema,
    );

    // Forks are kept: the topic is an explicit opt-in, so a fork the owner tagged (e.g. one of an
    // organization's repository they contribute to) belongs in the portfolio like any other.
    const selected = repositories.filter(
      (repository) =>
        !repository.archived &&
        repository.topics.some((topic) => topic.toLowerCase() === this.#topic),
    );

    // One request per selected repository; a portfolio has few, and the projects cache absorbs repeats.
    return await Promise.all(
      selected.map(async (repository) => {
        const owner = repository.owner?.login ?? this.#username;
        const bytesByLanguage = await this.#get(
          `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository.name)}/languages`,
          languagesSchema,
        );
        return toSnapshot(repository, sortLanguages(bytesByLanguage, repository.language ?? null));
      }),
    );
  }

  /** GETs one GitHub path and validates the JSON body; every failure becomes `upstream_error`. */
  async #get<T>(path: string, schema: z.ZodType<T>): Promise<T> {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": USER_AGENT,
    };
    if (this.#token) headers.Authorization = `Bearer ${this.#token}`;

    let response: Response;
    try {
      response = await this.#fetch(`${GITHUB_API_URL}${path}`, {
        headers,
        signal: AbortSignal.timeout(this.#timeoutMs),
      });
    } catch (error) {
      throw sourceFailed(error);
    }

    if (!response.ok) {
      await response.body?.cancel();
      throw sourceFailed(new Error(`GitHub responded with status ${response.status}`));
    }

    try {
      return schema.parse(await response.json());
    } catch (error) {
      throw sourceFailed(error);
    }
  }
}
