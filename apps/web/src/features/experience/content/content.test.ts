import { describe, expect, it } from "vitest";
import { experienceContent } from "./index.ts";

describe("experience content", () => {
  it("has the same entries, dates and list lengths in every locale", () => {
    const shape = (locale: "en" | "es") =>
      experienceContent[locale].entries.map((entry) => ({
        id: entry.id,
        start: entry.start.iso,
        end: entry.end?.iso ?? null,
        highlights: entry.highlights.length,
        tech: entry.tech,
      }));
    expect(shape("es")).toEqual(shape("en"));
    expect(experienceContent.en.entries.length).toBeGreaterThanOrEqual(1);
  });

  it("uses ISO year-month dates and lists entries newest first", () => {
    for (const { entries } of Object.values(experienceContent)) {
      const starts = entries.map((entry) => entry.start.iso);
      for (const iso of starts) expect(iso).toMatch(/^\d{4}-\d{2}$/);
      expect(starts).toEqual([...starts].sort().reverse());
    }
  });
});
