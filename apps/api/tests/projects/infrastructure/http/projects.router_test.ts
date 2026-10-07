import type { ApiErrorBody, Locale, Project } from "@portfolio/shared";
import { assert, assertEquals } from "@std/assert";
import { ListProjects } from "../../../../src/projects/application/list-projects.ts";
import type { ProjectSource } from "../../../../src/projects/application/ports.ts";
import { createProjectsRouter } from "../../../../src/projects/infrastructure/http/projects.router.ts";
import { AppError } from "../../../../src/shared/errors.ts";
import { loadConfig } from "../../../../src/shared/config/env.ts";
import { createApp } from "../../../../src/shared/http/app.ts";

function setup(source?: ProjectSource) {
  const listProjects = new ListProjects({
    source: source ?? {
      fetchRepositories: () =>
        Promise.resolve([{
          name: "alpha",
          description: "An alpha project",
          url: "https://github.com/owner/alpha",
          homepageUrl: null,
          languages: ["TypeScript"],
          topics: ["portfolio"],
          stars: 1,
          updatedAt: "2026-01-01T00:00:00Z",
        }]),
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
    const response = await app.handle(new Request(`http://localhost${path}`, { method }));
    assert(response);
    return response;
  };
}

async function projectsOf(response: Response) {
  return (await response.json() as { projects: Project[] }).projects;
}

Deno.test("GET /api/projects?lang=es answers the localized projects", async () => {
  const get = setup();

  const response = await get("/api/projects?lang=es");

  assertEquals(response.status, 200);
  assertEquals(response.headers.get("cache-control"), "public, max-age=300");
  const projects = await projectsOf(response);
  assertEquals(projects.length, 1);
  assertEquals(projects[0]!.name, "alpha");
  assertEquals(projects[0]!.description, "Un proyecto alfa");
});

Deno.test("GET /api/projects?lang=en falls back to the GitHub description", async () => {
  const get = setup();

  const projects = await projectsOf(await get("/api/projects?lang=en"));

  assertEquals(projects[0]!.description, "An alpha project");
});

Deno.test("defaults to the default locale when lang is absent", async () => {
  const get = setup();
  const defaultLocale: Locale = "en";

  const withDefault = await projectsOf(await get("/api/projects"));
  const explicit = await projectsOf(await get(`/api/projects?lang=${defaultLocale}`));

  assertEquals(withDefault, explicit);
});

Deno.test("returns 400 validation_error for an unsupported lang", async () => {
  const get = setup();

  for (const lang of ["xx", "", "ES"]) {
    const response = await get(`/api/projects?lang=${lang}`);
    const { error } = await response.json() as ApiErrorBody;

    assertEquals(response.status, 400);
    assertEquals(error.code, "validation_error");
    assertEquals(error.details, { issues: [{ path: "lang", code: "lang_invalid" }] });
    assertEquals(response.headers.get("cache-control"), null);
  }
});

Deno.test("returns 502 upstream_error without caching when there is no data", async () => {
  const get = setup({
    fetchRepositories: () => Promise.reject(new AppError("upstream_error", "Projects unavailable")),
  });

  const response = await get("/api/projects");
  const { error } = await response.json() as ApiErrorBody;

  assertEquals(response.status, 502);
  assertEquals(error.code, "upstream_error");
  assertEquals(response.headers.get("cache-control"), null);
});

Deno.test("POST /api/projects answers 405 with Allow", async () => {
  const get = setup();

  const response = await get("/api/projects", "POST");
  const { error } = await response.json() as ApiErrorBody;

  assertEquals(response.status, 405);
  assertEquals(response.headers.get("allow"), "GET, HEAD");
  assertEquals(error.code, "method_not_allowed");
});
