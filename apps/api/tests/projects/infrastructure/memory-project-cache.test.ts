import { expect, test } from "vitest";
import { MemoryProjectCache } from "../../../src/projects/infrastructure/memory-project-cache.ts";

test("returns null until something is written, then the last entry", async () => {
  const cache = new MemoryProjectCache();
  expect(await cache.read()).toEqual(null);

  await cache.write({ repositories: [], fetchedAt: 1 });
  await cache.write({ repositories: [], fetchedAt: 2 });

  expect(await cache.read()).toEqual({ repositories: [], fetchedAt: 2 });
});
