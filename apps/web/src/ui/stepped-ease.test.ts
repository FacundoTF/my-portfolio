import { describe, expect, it } from "vitest";
import { steppedEase } from "./stepped-ease.ts";

describe("steppedEase", () => {
  it("holds each step flat and reaches 1 at the end", () => {
    const ease = steppedEase(4);
    expect([0, 0.2, 0.25, 0.49, 0.5, 0.9, 1].map(ease)).toEqual([0, 0, 0.25, 0.25, 0.5, 0.75, 1]);
  });
});
