import { expect, test } from "vitest";
import { MemoryRateLimiter } from "../../../src/contact/infrastructure/memory-rate-limiter.ts";

function setup(options: { max: number; windowSeconds: number }) {
  const clock = { now: 1_000_000 };
  return { clock, limiter: new MemoryRateLimiter({ ...options, now: () => clock.now }) };
}

test("allows attempts up to the limit and then denies with retryAfterSeconds", async () => {
  const { clock, limiter } = setup({ max: 2, windowSeconds: 60 });

  expect(await limiter.consume("1.1.1.1")).toEqual({ allowed: true, retryAfterSeconds: 0 });
  clock.now += 10_000;
  expect((await limiter.consume("1.1.1.1")).allowed).toBe(true);
  clock.now += 10_000;

  expect(await limiter.consume("1.1.1.1")).toEqual({ allowed: false, retryAfterSeconds: 40 });
});

test("starts a fresh window once the previous one has ended", async () => {
  const { clock, limiter } = setup({ max: 1, windowSeconds: 60 });

  await limiter.consume("1.1.1.1");
  expect((await limiter.consume("1.1.1.1")).allowed).toBe(false);

  clock.now += 60_000;

  expect((await limiter.consume("1.1.1.1")).allowed).toBe(true);
});

test("keeps a separate budget per key", async () => {
  const { limiter } = setup({ max: 1, windowSeconds: 60 });

  expect((await limiter.consume("1.1.1.1")).allowed).toBe(true);
  expect((await limiter.consume("1.1.1.1")).allowed).toBe(false);
  expect((await limiter.consume("2.2.2.2")).allowed).toBe(true);
});

test("never allows more than the limit under concurrent attempts", async () => {
  const { limiter } = setup({ max: 5, windowSeconds: 60 });

  const results = await Promise.all(Array.from({ length: 10 }, () => limiter.consume("1.1.1.1")));

  expect(results.filter((result) => result.allowed)).toHaveLength(5);
});
