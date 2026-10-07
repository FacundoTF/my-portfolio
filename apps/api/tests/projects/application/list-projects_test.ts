import { assert, assertEquals, assertRejects } from "@std/assert";
import { ListProjects } from "../../../src/projects/application/list-projects.ts";
import type {
  CachedRepositories,
  ProjectCache,
  ProjectSource,
} from "../../../src/projects/application/ports.ts";
import type { ProjectOverrides, RepositorySnapshot } from "../../../src/projects/domain/project.ts";
import { AppError } from "../../../src/shared/errors.ts";

const TTL_SECONDS = 60;

function repo(name: string, stars = 0): RepositorySnapshot {
  return {
    name,
    description: `${name} description`,
    url: `https://github.com/owner/${name}`,
    homepageUrl: null,
    languages: [],
    topics: ["portfolio"],
    stars,
    updatedAt: "2026-01-01T00:00:00Z",
  };
}

function setup(
  options: {
    cached?: CachedRepositories | null;
    fetched?: RepositorySnapshot[];
    sourceError?: Error;
    overrides?: ProjectOverrides;
    cacheReadError?: Error;
    cacheWriteError?: Error;
  } = {},
) {
  const clock = { now: 1_000_000 };
  let sourceCalls = 0;
  const writes: CachedRepositories[] = [];
  const warnings: string[] = [];
  const source: ProjectSource = {
    fetchRepositories: () => {
      sourceCalls++;
      return options.sourceError
        ? Promise.reject(options.sourceError)
        : Promise.resolve(options.fetched ?? []);
    },
  };
  const cache: ProjectCache = {
    read: () =>
      options.cacheReadError
        ? Promise.reject(options.cacheReadError)
        : Promise.resolve(options.cached ?? null),
    write: (entry) => {
      if (options.cacheWriteError) return Promise.reject(options.cacheWriteError);
      writes.push(entry);
      return Promise.resolve();
    },
  };
  const useCase = new ListProjects({
    source,
    cache,
    overrides: { findAll: () => Promise.resolve(options.overrides ?? {}) },
    logger: { warn: (message) => warnings.push(message) },
    cacheTtlSeconds: TTL_SECONDS,
    hiddenTopic: "Portfolio",
    now: () => clock.now,
  });
  const names = async (locale: "es" | "en" = "en") =>
    (await useCase.execute({ locale })).map((project) => project.name);
  return { useCase, clock, names, writes, warnings, sourceCalls: () => sourceCalls };
}

const upstreamError = () => new AppError("upstream_error", "Projects are temporarily unavailable");

Deno.test("serves a fresh cache entry without calling the source", async () => {
  const cached = { repositories: [repo("cached")], fetchedAt: 1_000_000 - 59_000 };
  const { names, sourceCalls, writes } = setup({ cached, fetched: [repo("fetched")] });

  assertEquals(await names(), ["cached"]);
  assertEquals(sourceCalls(), 0);
  assertEquals(writes, []);
});

Deno.test("fetches and stores the repositories on a cache miss", async () => {
  const { names, sourceCalls, writes } = setup({ fetched: [repo("fetched")] });

  assertEquals(await names(), ["fetched"]);
  assertEquals(sourceCalls(), 1);
  assertEquals(writes, [{ repositories: [repo("fetched")], fetchedAt: 1_000_000 }]);
});

Deno.test("refreshes a stale entry from the source", async () => {
  const cached = { repositories: [repo("old")], fetchedAt: 1_000_000 - 60_000 };
  const { names, sourceCalls, writes, warnings } = setup({ cached, fetched: [repo("new")] });

  assertEquals(await names(), ["new"]);
  assertEquals(sourceCalls(), 1);
  assertEquals(writes.length, 1);
  assertEquals(warnings, []);
});

Deno.test("serves the stale entry and warns when the refresh fails", async () => {
  const cached = { repositories: [repo("old")], fetchedAt: 0 };
  const { names, writes, warnings } = setup({ cached, sourceError: upstreamError() });

  assertEquals(await names(), ["old"]);
  assertEquals(writes, []);
  assertEquals(warnings.length, 1);
});

Deno.test("propagates upstream_error when the source fails with nothing cached", async () => {
  const { useCase } = setup({ sourceError: upstreamError() });

  const error = await assertRejects(() => useCase.execute({ locale: "en" }), AppError);

  assertEquals(error.code, "upstream_error");
});

Deno.test("applies overrides per locale on top of the cached repositories", async () => {
  const cached = { repositories: [repo("alpha"), repo("beta", 5)], fetchedAt: 1_000_000 };
  const { useCase } = setup({
    cached,
    overrides: { alpha: { description: { es: "Hola" }, order: 1 }, beta: { hidden: true } },
  });

  const es = await useCase.execute({ locale: "es" });
  const en = await useCase.execute({ locale: "en" });

  assertEquals(es.map((project) => [project.name, project.description]), [["alpha", "Hola"]]);
  assertEquals(en.map((project) => [project.name, project.description]), [
    ["alpha", "alpha description"],
  ]);
});

Deno.test("treats a failing cache read as a miss", async () => {
  const { names, sourceCalls, warnings } = setup({
    cacheReadError: new Error("kv down"),
    fetched: [repo("fetched")],
  });

  assertEquals(await names(), ["fetched"]);
  assertEquals(sourceCalls(), 1);
  assertEquals(warnings.length, 1);
});

Deno.test("still serves the fetched repositories when the cache write fails", async () => {
  const { names, warnings } = setup({
    cacheWriteError: new Error("kv down"),
    fetched: [repo("fetched")],
  });

  assertEquals(await names(), ["fetched"]);
  assert(warnings[0]!.includes("write"));
});

Deno.test("hides the selection topic from the served projects", async () => {
  const { useCase } = setup({ fetched: [{ ...repo("alpha"), topics: ["portfolio", "deno"] }] });

  const [project] = await useCase.execute({ locale: "en" });

  assertEquals(project!.topics, ["deno"]);
});
