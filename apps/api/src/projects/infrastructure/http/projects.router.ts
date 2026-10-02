import { Router } from "@oak/oak";
import { DEFAULT_LOCALE, isLocale, type ProjectsResponse } from "@portfolio/shared";
import { AppError } from "../../../shared/errors.ts";
import type { ListProjects } from "../../application/list-projects.ts";

export interface ProjectsRouterDeps {
  readonly listProjects: Pick<ListProjects, "execute">;
}

/** Browsers and CDNs may reuse a response for 5 minutes; the server cache has its own TTL. */
const CACHE_CONTROL = "public, max-age=300";

export function createProjectsRouter({ listProjects }: ProjectsRouterDeps): Router {
  return new Router().get("/api/projects", async (ctx) => {
    const lang = ctx.request.url.searchParams.get("lang");
    if (lang !== null && !isLocale(lang)) {
      throw new AppError("validation_error", "Request validation failed", {
        details: { issues: [{ path: "lang", code: "lang_invalid" }] },
      });
    }

    const projects = await listProjects.execute({ locale: lang ?? DEFAULT_LOCALE });

    ctx.response.headers.set("Cache-Control", CACHE_CONTROL);
    ctx.response.body = { projects } satisfies ProjectsResponse;
  });
}
