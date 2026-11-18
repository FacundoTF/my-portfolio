import { expect, test } from "vitest";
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
    languages: ["TypeScript"],
    topics: ["portfolio"],
    stars: 0,
    updatedAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

const TOPIC = "portfolio";

const names = (projects: { name: string }[]) => projects.map((project) => project.name);

test("maps a repository to a project without overrides", () => {
  const [project] = buildProjects(
    [
      repo("alpha", {
        homepageUrl: "https://alpha.dev",
        stars: 3,
        topics: ["portfolio", "deno"],
        languages: ["TypeScript", "CSS"],
      }),
    ],
    {},
    "en",
    "portfolio",
  );

  expect(project).toEqual({
    name: "alpha",
    description: "alpha description",
    url: "https://github.com/owner/alpha",
    homepageUrl: "https://alpha.dev",
    languages: ["TypeScript", "CSS"],
    topics: ["deno"],
    stars: 3,
    updatedAt: "2026-01-01T00:00:00Z",
  });
});

test("uses the override description for the requested locale only", () => {
  const overrides: ProjectOverrides = { alpha: { description: { es: "Hola", en: "Hello" } } };

  expect(buildProjects([repo("alpha")], overrides, "es", TOPIC)[0]!.description).toEqual("Hola");
  expect(buildProjects([repo("alpha")], overrides, "en", TOPIC)[0]!.description).toEqual("Hello");
});

test("falls back to the GitHub description for a locale without an override", () => {
  const overrides: ProjectOverrides = { alpha: { description: { es: "Hola" } } };

  expect(buildProjects([repo("alpha")], overrides, "en", TOPIC)[0]!.description).toEqual(
    "alpha description",
  );
});

test("has a null description when neither the override nor GitHub provide one", () => {
  const overrides: ProjectOverrides = { alpha: { description: { es: "Hola" } } };

  expect(
    buildProjects([repo("alpha", { description: null })], overrides, "en", TOPIC)[0]!.description,
  ).toEqual(null);
});

test("overrides the homepage, and null removes it", () => {
  const repos = [
    repo("alpha", { homepageUrl: "https://github-homepage.dev" }),
    repo("beta", { homepageUrl: "https://github-homepage.dev", stars: -1 }),
    repo("gamma", { homepageUrl: "https://github-homepage.dev", stars: -2 }),
  ];
  const overrides: ProjectOverrides = {
    alpha: { homepageUrl: "https://custom.dev" },
    beta: { homepageUrl: null },
  };

  const homepages = buildProjects(repos, overrides, "en", TOPIC).map(
    (project) => project.homepageUrl,
  );

  expect(homepages).toEqual(["https://custom.dev", null, "https://github-homepage.dev"]);
});

test("removes hidden projects and keeps the rest", () => {
  const projects = buildProjects(
    [repo("alpha"), repo("beta", { stars: 1 })],
    { alpha: { hidden: true }, beta: { hidden: false } },
    "en",
    TOPIC,
  );

  expect(names(projects)).toEqual(["beta"]);
});

test("sorts by order, then stars, then recency, then name", () => {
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

  expect(names(buildProjects(repos, overrides, "en", TOPIC))).toEqual([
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

test("does not match inherited object properties as overrides", () => {
  const projects = buildProjects([repo("constructor"), repo("toString")], {}, "en", TOPIC);

  expect(names(projects)).toEqual(["constructor", "toString"]);
  expect(projects[0]!.description).toEqual("constructor description");
});

test("does not mutate its inputs", () => {
  const repos = [repo("b", { stars: 1 }), repo("a", { stars: 2 })];

  buildProjects(repos, {}, "en", TOPIC);

  expect(names(repos)).toEqual(["b", "a"]);
});

test("hides the selection topic case-insensitively and keeps the other topics", () => {
  const projects = buildProjects(
    [
      repo("lower", { topics: ["portfolio", "deno"] }),
      repo("mixed", { topics: ["react", "Portfolio"], stars: -1 }),
    ],
    {},
    "en",
    "PORTFOLIO",
  );

  expect(projects.map((project) => project.topics)).toEqual([["deno"], ["react"]]);
});
