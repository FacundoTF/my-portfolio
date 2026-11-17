import { z } from "zod";

/**
 * Shape of a stored `CachedRepositories` entry. An entry that no longer matches (e.g. one written
 * before `languages` existed) is simply a miss, so the schema alone migrates old entries.
 */
export const cachedRepositoriesSchema = z.object({
  repositories: z.array(
    z.object({
      name: z.string(),
      description: z.string().nullable(),
      url: z.string(),
      homepageUrl: z.string().nullable(),
      languages: z.array(z.string()),
      topics: z.array(z.string()),
      stars: z.number(),
      updatedAt: z.string(),
    }),
  ),
  fetchedAt: z.number(),
});
