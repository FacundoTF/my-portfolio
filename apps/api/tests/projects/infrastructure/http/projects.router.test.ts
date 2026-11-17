import type { ApiErrorBody, Locale, Project } from "@portfolio/shared";
import { expect, test } from "vitest";
import { ListProjects } from "../../../../src/projects/application/list-projects.ts";
import type { ProjectSource } from "../../../../src/projects/application/ports.ts";
import { createProjectsRouter } from "../../../../src/projects/infrastructure/http/projects.router.ts";
import { loadConfig } from "../../../../src/shared/config/env.ts";
import { AppError } from "../../../../src/shared/errors.ts";
import { createApp } from "../../../../src/shared/http/app.ts";

function setup(source?: ProjectSource) {
  const listProjects = new ListProjects({
    source: source ?? {
      fetchRepositories: () =>
        Promise.resolve([
          {
            name: "alpha",
            description: "An alpha project",
            url: "https://github.com/owner/alpha",
            homepageUrl: null,
            languages: ["TypeScript"],
            topics: ["portfolio"],
            stars: 1,
            updatedAt: "2026-01-01T00:00:00Z",
          },
        ]),
    },
    hiddenTopic: "portfolio",
    cache: { read: () => Promise.resolve(null), write: () => Promise.resolve() },
    overrides: {
      findAll: () => Promise.resolve({ alpha: { description: { es: "Un proyecto alfa" } } }),
    },
    logger: { warn: () => {} },
    cacheTtlSeconds: 60,
  });
  const app = createApp({
    config: loadConfig({ APP_ENV: "test" }),
    routers: [createProjectsRouter({ listProjects })],
  });

  return async (path: string, method = "GET") => {
    return await app.request(path, { method });
  };
}

async function projectsOf(response: Response) {
  return ((await response.json()) as { projects: Project[] }).projects;
}

test("GET /api/projects?lang=es answers the localized projects", async () => {
  const get = setup();

  const response = await get("/api/projects?lang=es");

  expect(response.status).toEqual(200);
  expect(response.headers.get("cache-control")).toEqual(
    "public, max-age=300, s-maxage=300, stale-while-revalidate=3600",
  );
  const projects = await projectsOf(response);
  expect(projects.length).toEqual(1);
  expect(projects[0]!.name).toEqual("alpha");
  expect(projects[0]!.description).toEqual("Un proyecto alfa");
});

test("GET /api/projects?lang=en falls back to the GitHub description", async () => {
  const get = setup();

  const projects = await projectsOf(await get("/api/projects?lang=en"));

  expect(projects[0]!.description).toEqual("An alpha project");
});

test("defaults to the default locale when lang is absent", async () => {
  const get = setup();
  const defaultLocale: Locale = "en";

  const withDefault = await projectsOf(await get("/api/projects"));
  const explicit = await projectsOf(await get(`/api/projects?lang=${defaultLocale}`));

  expect(withDefault).toEqual(explicit);
});

test("returns 400 validation_error for an unsupported lang", async () => {
  const get = setup();

  for (const lang of ["xx", "", "ES"]) {
    const response = await get(`/api/projects?lang=${lang}`);
    const { error } = (await response.json()) as ApiErrorBody;

    expect(response.status).toEqual(400);
    expect(error.code).toEqual("validation_error");
    expect(error.details).toEqual({ issues: [{ path: "lang", code: "lang_invalid" }] });
    expect(response.headers.get("cache-control")).toEqual(null);
  }
});

test("returns 502 upstream_error without caching when there is no data", async () => {
  const get = setup({
    fetchRepositories: () => Promise.reject(new AppError("upstream_error", "Projects unavailable")),
  });

  const response = await get("/api/projects");
  const { error } = (await response.json()) as ApiErrorBody;

  expect(response.status).toEqual(502);
  expect(error.code).toEqual("upstream_error");
  expect(response.headers.get("cache-control")).toEqual(null);
});

test("POST /api/projects answers 405 with Allow", async () => {
  const get = setup();

  const response = await get("/api/projects", "POST");
  const { error } = (await response.json()) as ApiErrorBody;

  expect(response.status).toEqual(405);
  expect(response.headers.get("allow")).toEqual("GET, HEAD");
  expect(error.code).toEqual("method_not_allowed");
});
