import { describe, expect, it } from "vitest";
import { skillsContent } from "./index.ts";

describe("skills content", () => {
  it("has the same groups and the same number of skills per group in every locale", () => {
    const shape = (locale: "en" | "es") =>
      skillsContent[locale].groups.map(({ id, skills }) => [id, skills.length]);
    expect(shape("es")).toEqual(shape("en"));
    expect(skillsContent.en.groups.length).toBeGreaterThan(0);
  });

  it("has no empty titles or skills", () => {
    for (const { groups } of Object.values(skillsContent)) {
      for (const { title, skills } of groups) {
        expect(title.trim()).not.toBe("");
        expect(skills.every((skill) => skill.trim() !== "")).toBe(true);
      }
    }
  });
});
