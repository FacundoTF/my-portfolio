import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { dictionaries } from "../../i18n/dictionaries/index.ts";
import { I18nProvider } from "../../i18n/index.ts";
import { visit } from "../../test/helpers.ts";
import { SkillInventory } from "./components/index.ts";
import { skillsContent } from "./content/index.ts";
import { SkillsSection } from "./SkillsSection.tsx";

describe.each(["en", "es"] as const)("SkillsSection (%s)", (locale) => {
  const t = dictionaries[locale];

  it("renders every group as a headed list of skills", () => {
    visit(`/${locale}`);
    render(
      <I18nProvider>
        <SkillsSection />
      </I18nProvider>,
    );

    const section = document.getElementById("skills")!;
    expect(section).toHaveAccessibleName(t.sections.skills.heading);
    expect(
      within(section).getByRole("group", { name: t.sections.skills.inventoryLabel }),
    ).toBeInTheDocument();
    for (const group of skillsContent[locale].groups) {
      expect(
        within(section).getByRole("heading", { level: 3, name: group.title }),
      ).toBeInTheDocument();
      const list = within(section).getByRole("list", { name: group.title });
      expect(
        within(list)
          .getAllByRole("listitem")
          .map((item) => item.textContent),
      ).toEqual(group.skills);
    }
  });
});

describe("SkillInventory", () => {
  it("renders from props alone and shows no level indicators", () => {
    render(
      <SkillInventory
        label="Inventory"
        groups={[{ id: "a", title: "Group A", skills: ["One", "Two"] }]}
      />,
    );

    expect(screen.getByRole("group", { name: "Inventory" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Group A" })).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.queryByRole("meter")).not.toBeInTheDocument();
  });
});
