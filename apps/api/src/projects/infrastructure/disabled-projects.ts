import type { ProjectCache, ProjectSource } from "../application/ports.ts";

/** Stand-ins used when no GitHub username is configured: the endpoint answers an empty list. */
export const emptyProjectSource: ProjectSource = {
  fetchRepositories: () => Promise.resolve([]),
};

export const noProjectCache: ProjectCache = {
  read: () => Promise.resolve(null),
  write: () => Promise.resolve(),
};
