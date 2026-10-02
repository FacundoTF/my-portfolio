import { describe, expect, it } from "vitest";
import { heroContent } from "./index.ts";

describe("hero content", () => {
  it("has the same fields, all filled, in every locale", () => {
    expect(Object.keys(heroContent.es).sort()).toEqual(Object.keys(heroContent.en).sort());
    for (const content of Object.values(heroContent)) {
      for (const value of Object.values(content)) expect(value.trim()).not.toBe("");
    }
  });
});
