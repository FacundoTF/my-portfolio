import { expect } from "vitest";

// biome-ignore lint/suspicious/noExplicitAny: matches any error class constructor.
type ErrorClass<E> = abstract new (...args: any[]) => E;

function check<E extends Error>(caught: unknown, type: ErrorClass<E>, includes?: string): E {
  expect(caught).toBeInstanceOf(type);
  if (includes !== undefined) expect((caught as E).message).toContain(includes);
  return caught as E;
}

/** Calls `fn`, expects it to throw a `type` (whose message contains `includes`) and returns it. */
export function thrownBy<E extends Error>(
  fn: () => unknown,
  type: ErrorClass<E>,
  includes?: string,
): E {
  try {
    fn();
  } catch (error) {
    return check(error, type, includes);
  }
  throw new Error(`expected a ${type.name} to be thrown`);
}

/** Awaits `fn`, expects it to reject with a `type` (message containing `includes`), returns it. */
export async function rejectionOf<E extends Error>(
  fn: () => Promise<unknown>,
  type: ErrorClass<E>,
  includes?: string,
): Promise<E> {
  try {
    await fn();
  } catch (error) {
    return check(error, type, includes);
  }
  throw new Error(`expected a rejection with ${type.name}`);
}
