import { assertEquals } from "@std/assert";
import {
  buildProjects,
  type ProjectOverrides,
  type RepositorySnapshot,
} from "../../../src/projects/domain/project.ts";

function repo(name: string, overrides: Partial<RepositorySnapshot> = {}): RepositorySnapshot {
  return {
    name,
    description: `${name} description`,
    url: `https://github.com/owner/${name}`,
    homepageUrl: null,
    primaryLanguage: "TypeScript",
    topics: ["portfolio"],
    stars: 0,
    updatedAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

const names = (projects: { name: string }[]) => projects.map((project) => project.name);

Deno.test("maps a repository to a project without overrides", () => {
  const [project] = buildProjects(
    [repo("alpha", { homepageUrl: "https://alpha.dev", stars: 3, topics: ["portfolio", "deno"] })],
    {},
    "en",
  );

  assertEquals(project, {
    name: "alpha",
    description: "alpha description",
    url: "https://github.com/owner/alpha",
    homepageUrl: "https://alpha.dev",
    primaryLanguage: "TypeScript",
    topics: ["portfolio", "deno"],
    stars: 3,
    updatedAt: "2026-01-01T00:00:00Z",
  });
});

Deno.test("uses the override description for the requested locale only", () => {
  const overrides: ProjectOverrides = { alpha: { description: { es: "Hola", en: "Hello" } } };

  assertEquals(buildProjects([repo("alpha")], overrides, "es")[0]!.description, "Hola");
  assertEquals(buildProjects([repo("alpha")], overrides, "en")[0]!.description, "Hello");
});

Deno.test("falls back to the GitHub description for a locale without an override", () => {
  const overrides: ProjectOverrides = { alpha: { description: { es: "Hola" } } };

  assertEquals(
    buildProjects([repo("alpha")], overrides, "en")[0]!.description,
    "alpha description",
  );
});

Deno.test("has a null description when neither the override nor GitHub provide one", () => {
  const overrides: ProjectOverrides = { alpha: { description: { es: "Hola" } } };

  assertEquals(
    buildProjects([repo("alpha", { description: null })], overrides, "en")[0]!.description,
    null,
  );
});

Deno.test("overrides the homepage, and null removes it", () => {
  const repos = [
    repo("alpha", { homepageUrl: "https://github-homepage.dev" }),
    repo("beta", { homepageUrl: "https://github-homepage.dev", stars: -1 }),
    repo("gamma", { homepageUrl: "https://github-homepage.dev", stars: -2 }),
  ];
  const overrides: ProjectOverrides = {
    alpha: { homepageUrl: "https://custom.dev" },
    beta: { homepageUrl: null },
  };

  const homepages = buildProjects(repos, overrides, "en").map((project) => project.homepageUrl);

  assertEquals(homepages, ["https://custom.dev", null, "https://github-homepage.dev"]);
});

Deno.test("removes hidden projects and keeps the rest", () => {
  const projects = buildProjects(
    [repo("alpha"), repo("beta", { stars: 1 })],
    { alpha: { hidden: true }, beta: { hidden: false } },
    "en",
  );

  assertEquals(names(projects), ["beta"]);
});

Deno.test("sorts by order, then stars, then recency, then name", () => {
  const repos = [
    repo("stars-low", { stars: 1 }),
    repo("ordered-2", { stars: 0 }),
    repo("stars-high", { stars: 9 }),
    repo("recent", { stars: 5, updatedAt: "2026-06-01T00:00:00Z" }),
    repo("old", { stars: 5, updatedAt: "2025-06-01T00:00:00Z" }),
    repo("ordered-1", { stars: 0 }),
    repo("tie-b", { stars: 2 }),
    repo("tie-a", { stars: 2 }),
  ];
  const overrides: ProjectOverrides = { "ordered-2": { order: 2 }, "ordered-1": { order: 1 } };

  assertEquals(names(buildProjects(repos, overrides, "en")), [
    "ordered-1",
    "ordered-2",
    "stars-high",
    "recent",
    "old",
    "tie-a",
    "tie-b",
    "stars-low",
  ]);
});

Deno.test("does not match inherited object properties as overrides", () => {
  const projects = buildProjects([repo("constructor"), repo("toString")], {}, "en");

  assertEquals(names(projects), ["constructor", "toString"]);
  assertEquals(projects[0]!.description, "constructor description");
});

Deno.test("does not mutate its inputs", () => {
  const repos = [repo("b", { stars: 1 }), repo("a", { stars: 2 })];

  buildProjects(repos, {}, "en");

  assertEquals(names(repos), ["b", "a"]);
});
