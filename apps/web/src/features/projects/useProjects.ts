import type { Locale, Project, ProjectsResponse } from "@portfolio/shared";
import { useCallback, useEffect, useState } from "react";
import { isAbortError, request } from "../../api/index.ts";

export type ProjectsStatus = "loading" | "error" | "success";

interface ProjectsState {
  status: ProjectsStatus;
  projects: Project[];
}

const LOADING: ProjectsState = { status: "loading", projects: [] };

/**
 * Loads the projects for `locale`. A locale change or a retry aborts the request in flight, and a
 * response that belongs to an aborted request is never applied, even if its promise still resolves.
 */
export function useProjects(locale: Locale) {
  const [state, setState] = useState<ProjectsState>(LOADING);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState(LOADING);
    request<ProjectsResponse>(`/api/projects?lang=${locale}`, { signal: controller.signal })
      .then(({ projects }) => {
        if (!controller.signal.aborted) setState({ status: "success", projects });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) return;
        setState({ status: "error", projects: [] });
      });
    return () => controller.abort();
  }, [locale, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  return { ...state, retry };
}
