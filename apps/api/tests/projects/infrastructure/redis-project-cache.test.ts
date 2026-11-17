import { expect, test } from "vitest";
import type { RepositorySnapshot } from "../../../src/projects/domain/project.ts";
import { RedisProjectCache } from "../../../src/projects/infrastructure/redis-project-cache.ts";
import { FakeRedis } from "../../support/fake-redis.ts";

const snapshot: RepositorySnapshot = {
  name: "alpha",
  description: null,
  url: "https://github.com/owner/alpha",
  homepageUrl: null,
  languages: ["TypeScript", "CSS"],
  topics: ["portfolio"],
  stars: 2,
  updatedAt: "2026-01-01T00:00:00Z",
};

const KEY = "projects:repositories:owner:portfolio";

test("returns null when nothing has been written", async () => {
  const cache = new RedisProjectCache({
    redis: new FakeRedis(),
    username: "owner",
    topic: "portfolio",
  });

  expect(await cache.read()).toEqual(null);
});

test("reads back what was written", async () => {
  const cache = new RedisProjectCache({
    redis: new FakeRedis(),
    username: "Owner",
    topic: "Portfolio",
  });
  const entry = { repositories: [snapshot], fetchedAt: 1234 };

  await cache.write(entry);

  expect(await cache.read()).toEqual(entry);
});

test("keeps entries for the retention period, far beyond their freshness", async () => {
  const redis = new FakeRedis();
  const cache = new RedisProjectCache({
    redis,
    username: "owner",
    topic: "portfolio",
    retentionSeconds: 60,
  });

  await cache.write({ repositories: [snapshot], fetchedAt: 1 });

  expect(redis.entries.get(KEY)?.expiresAt).toEqual(redis.now + 60_000);
  redis.now += 60_000;
  expect(await cache.read()).toEqual(null);
});

test("keeps separate entries per username and topic", async () => {
  const redis = new FakeRedis();
  const mine = new RedisProjectCache({ redis, username: "owner", topic: "portfolio" });
  const otherTopic = new RedisProjectCache({ redis, username: "owner", topic: "demo" });
  const otherUser = new RedisProjectCache({ redis, username: "someone", topic: "portfolio" });

  await mine.write({ repositories: [snapshot], fetchedAt: 1 });

  expect(await otherTopic.read()).toEqual(null);
  expect(await otherUser.read()).toEqual(null);
});

test("treats an entry with an unexpected shape as a miss", async () => {
  const redis = new FakeRedis();
  const cache = new RedisProjectCache({ redis, username: "owner", topic: "portfolio" });
  await redis.set(KEY, { repositories: "nope" }, { px: 60_000 });

  expect(await cache.read()).toEqual(null);
});

test("treats an entry written before `languages` existed as a miss", async () => {
  const redis = new FakeRedis();
  const cache = new RedisProjectCache({ redis, username: "owner", topic: "portfolio" });
  const { languages: _languages, ...legacy } = snapshot;
  await redis.set(
    KEY,
    { repositories: [{ ...legacy, primaryLanguage: "TypeScript" }], fetchedAt: 1234 },
    { px: 60_000 },
  );

  expect(await cache.read()).toEqual(null);
});
