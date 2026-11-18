import { DEFAULT_LOCALE, isLocale, type ProjectsResponse } from "@portfolio/shared";
import { Hono } from "hono";
import { AppError } from "../../../shared/errors.ts";
import type { ListProjects } from "../../application/list-projects.ts";

export interface ProjectsRouterDeps {
  readonly listProjects: Pick<ListProjects, "execute">;
}

/**
 * Browsers and the Vercel CDN (`s-maxage`, keyed per `lang`) may reuse a response for 5 minutes,
 * and the CDN keeps serving a stale copy while it revalidates; the server cache has its own TTL.
 */
const CACHE_CONTROL = "public, max-age=300, s-maxage=300, stale-while-revalidate=3600";

export function createProjectsRouter({ listProjects }: ProjectsRouterDeps): Hono {
  return new Hono().get("/api/projects", async (c) => {
    const lang = c.req.query("lang") ?? null;
    if (lang !== null && !isLocale(lang)) {
      throw new AppError("validation_error", "Request validation failed", {
        details: { issues: [{ path: "lang", code: "lang_invalid" }] },
      });
    }

    const projects = await listProjects.execute({ locale: lang ?? DEFAULT_LOCALE });

    c.header("Cache-Control", CACHE_CONTROL);
    return c.json({ projects } satisfies ProjectsResponse);
  });
}
