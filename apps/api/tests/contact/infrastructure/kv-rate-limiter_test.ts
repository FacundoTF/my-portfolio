import { assertEquals } from "@std/assert";
import { KvRateLimiter } from "../../../src/contact/infrastructure/kv-rate-limiter.ts";

async function withLimiter(
  options: { max: number; windowSeconds: number },
  run: (limiter: KvRateLimiter, clock: { now: number }) => Promise<void>,
) {
  const kv = await Deno.openKv(":memory:");
  const clock = { now: 1_000_000 };
  try {
    await run(
      new KvRateLimiter({
        kv,
        namespace: ["rate_limit", "test"],
        now: () => clock.now,
        ...options,
      }),
      clock,
    );
  } finally {
    kv.close();
  }
}

Deno.test("allows attempts up to the limit and then denies with retryAfterSeconds", async () => {
  await withLimiter({ max: 2, windowSeconds: 60 }, async (limiter, clock) => {
    assertEquals(await limiter.consume("1.1.1.1"), { allowed: true, retryAfterSeconds: 0 });
    clock.now += 10_000;
    assertEquals((await limiter.consume("1.1.1.1")).allowed, true);
    clock.now += 10_000;

    assertEquals(await limiter.consume("1.1.1.1"), { allowed: false, retryAfterSeconds: 40 });
  });
});

Deno.test("a denied attempt does not extend the window", async () => {
  await withLimiter({ max: 1, windowSeconds: 60 }, async (limiter, clock) => {
    await limiter.consume("1.1.1.1");
    clock.now += 30_000;
    await limiter.consume("1.1.1.1");
    clock.now += 29_500;

    assertEquals(await limiter.consume("1.1.1.1"), { allowed: false, retryAfterSeconds: 1 });
  });
});

Deno.test("starts a fresh window once the previous one has ended", async () => {
  await withLimiter({ max: 1, windowSeconds: 60 }, async (limiter, clock) => {
    await limiter.consume("1.1.1.1");
    assertEquals((await limiter.consume("1.1.1.1")).allowed, false);

    clock.now += 60_000;

    assertEquals((await limiter.consume("1.1.1.1")).allowed, true);
    assertEquals((await limiter.consume("1.1.1.1")).allowed, false);
  });
});

Deno.test("keeps a separate budget per key", async () => {
  await withLimiter({ max: 1, windowSeconds: 60 }, async (limiter) => {
    assertEquals((await limiter.consume("1.1.1.1")).allowed, true);
    assertEquals((await limiter.consume("1.1.1.1")).allowed, false);
    assertEquals((await limiter.consume("2.2.2.2")).allowed, true);
  });
});

Deno.test("never allows more than the limit under concurrent attempts", async () => {
  await withLimiter({ max: 5, windowSeconds: 60 }, async (limiter) => {
    const results = await Promise.all(
      Array.from({ length: 10 }, () => limiter.consume("1.1.1.1")),
    );

    assertEquals(results.filter((result) => result.allowed).length, 5);
  });
});
