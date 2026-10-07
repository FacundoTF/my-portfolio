import { assertEquals } from "@std/assert";
import type { RepositorySnapshot } from "../../../src/projects/domain/project.ts";
import { KvProjectCache } from "../../../src/projects/infrastructure/kv-project-cache.ts";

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

async function withKv(run: (kv: Deno.Kv) => Promise<void>) {
  const kv = await Deno.openKv(":memory:");
  try {
    await run(kv);
  } finally {
    kv.close();
  }
}

Deno.test("returns null when nothing has been written", async () => {
  await withKv(async (kv) => {
    const cache = new KvProjectCache({ kv, username: "owner", topic: "portfolio" });

    assertEquals(await cache.read(), null);
  });
});

Deno.test("reads back what was written", async () => {
  await withKv(async (kv) => {
    const cache = new KvProjectCache({ kv, username: "owner", topic: "portfolio" });
    const entry = { repositories: [snapshot], fetchedAt: 1234 };

    await cache.write(entry);

    assertEquals(await cache.read(), entry);
  });
});

Deno.test("keeps separate entries per username and topic", async () => {
  await withKv(async (kv) => {
    const mine = new KvProjectCache({ kv, username: "owner", topic: "portfolio" });
    const otherTopic = new KvProjectCache({ kv, username: "owner", topic: "demo" });
    const otherUser = new KvProjectCache({ kv, username: "someone", topic: "portfolio" });

    await mine.write({ repositories: [snapshot], fetchedAt: 1 });

    assertEquals(await otherTopic.read(), null);
    assertEquals(await otherUser.read(), null);
  });
});

Deno.test("treats an entry with an unexpected shape as a miss", async () => {
  await withKv(async (kv) => {
    const cache = new KvProjectCache({ kv, username: "owner", topic: "portfolio" });
    await kv.set(["projects", "repositories", "owner", "portfolio"], { repositories: "nope" });

    assertEquals(await cache.read(), null);
  });
});

Deno.test("treats an entry written before `languages` existed as a miss", async () => {
  await withKv(async (kv) => {
    const cache = new KvProjectCache({ kv, username: "owner", topic: "portfolio" });
    const { languages: _languages, ...legacy } = snapshot;
    await kv.set(["projects", "repositories", "owner", "portfolio"], {
      repositories: [{ ...legacy, primaryLanguage: "TypeScript" }],
      fetchedAt: 1234,
    });

    assertEquals(await cache.read(), null);
  });
});
