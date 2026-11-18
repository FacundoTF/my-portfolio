import { expect, test } from "vitest";
import { RedisRateLimiter } from "../../../src/contact/infrastructure/redis-rate-limiter.ts";
import { FakeRedis } from "../../support/fake-redis.ts";

function setup(options: { max: number; windowSeconds: number }) {
  const redis = new FakeRedis();
  const limiter = new RedisRateLimiter({ redis, namespace: "rate_limit:test", ...options });
  return { redis, limiter };
}

test("allows attempts up to the limit and then denies with retryAfterSeconds", async () => {
  const { redis, limiter } = setup({ max: 2, windowSeconds: 60 });

  expect(await limiter.consume("1.1.1.1")).toEqual({ allowed: true, retryAfterSeconds: 0 });
  redis.now += 10_000;
  expect((await limiter.consume("1.1.1.1")).allowed).toBe(true);
  redis.now += 10_000;

  expect(await limiter.consume("1.1.1.1")).toEqual({ allowed: false, retryAfterSeconds: 40 });
});

test("a denied attempt does not extend the window", async () => {
  const { redis, limiter } = setup({ max: 1, windowSeconds: 60 });

  await limiter.consume("1.1.1.1");
  redis.now += 30_000;
  await limiter.consume("1.1.1.1");
  redis.now += 29_500;

  expect(await limiter.consume("1.1.1.1")).toEqual({ allowed: false, retryAfterSeconds: 1 });
});

test("starts a fresh window once the previous one has ended", async () => {
  const { redis, limiter } = setup({ max: 1, windowSeconds: 60 });

  await limiter.consume("1.1.1.1");
  expect((await limiter.consume("1.1.1.1")).allowed).toBe(false);

  redis.now += 60_000;

  expect((await limiter.consume("1.1.1.1")).allowed).toBe(true);
  expect((await limiter.consume("1.1.1.1")).allowed).toBe(false);
});

test("keeps a separate budget per key under the namespace", async () => {
  const { redis, limiter } = setup({ max: 1, windowSeconds: 60 });

  expect((await limiter.consume("1.1.1.1")).allowed).toBe(true);
  expect((await limiter.consume("1.1.1.1")).allowed).toBe(false);
  expect((await limiter.consume("2.2.2.2")).allowed).toBe(true);
  expect([...redis.entries.keys()].sort()).toEqual([
    "rate_limit:test:1.1.1.1",
    "rate_limit:test:2.2.2.2",
  ]);
});

test("counts and expires in one script that re-arms a lost expiry", async () => {
  const { redis, limiter } = setup({ max: 1, windowSeconds: 60 });

  await limiter.consume("1.1.1.1");

  const [script = ""] = redis.scripts;
  expect(script).toContain('redis.call("INCR", KEYS[1])');
  expect(script).toContain('redis.call("PEXPIRE", KEYS[1], ARGV[1])');
  expect(script).toMatch(/if ttl < 0 then/);
});
