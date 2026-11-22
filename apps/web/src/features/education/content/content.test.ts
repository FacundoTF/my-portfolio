import { describe, expect, it } from "vitest";
import { educationContent } from "./index.ts";

describe("education content", () => {
  it("has the same entries and dates in every locale", () => {
    const shape = (locale: "en" | "es") =>
      educationContent[locale].entries.map((entry) => ({
        id: entry.id,
        start: entry.start?.iso ?? null,
        end: entry.end?.iso ?? null,
      }));
    expect(shape("es")).toEqual(shape("en"));
    expect(educationContent.en.entries.length).toBeGreaterThanOrEqual(1);
  });

  it("uses ISO year-month dates", () => {
    for (const { entries } of Object.values(educationContent)) {
      for (const entry of entries) {
        if (entry.end) expect(entry.end.iso).toMatch(/^\d{4}-\d{2}$/);
        else expect(entry.start).toBeDefined();
        if (entry.start) expect(entry.start.iso).toMatch(/^\d{4}-\d{2}$/);
      }
    }
  });
});
