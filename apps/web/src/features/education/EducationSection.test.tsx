import { render, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { dictionaries } from "../../i18n/dictionaries/index.ts";
import { I18nProvider } from "../../i18n/index.ts";
import { visit } from "../../test/helpers.ts";
import { educationContent } from "./content/index.ts";
import { EducationSection } from "./EducationSection.tsx";

describe.each(["en", "es"] as const)("EducationSection (%s)", (locale) => {
  const t = dictionaries[locale].sections.education;

  it("renders every entry with its title and dates", () => {
    visit(`/${locale}`);
    render(
      <I18nProvider>
        <EducationSection />
      </I18nProvider>,
    );

    const section = document.getElementById("education")!;
    expect(section).toHaveAccessibleName(t.heading);
    const list = within(section).getByRole("list", { name: t.listLabel });
    const { entries } = educationContent[locale];
    expect(within(list).getAllByRole("listitem")).toHaveLength(entries.length);
    for (const entry of entries) {
      expect(
        within(list).getByRole("heading", { level: 3, name: entry.title }),
      ).toBeInTheDocument();
      if (entry.end) {
        expect(within(list).getByText(entry.end.label)).toHaveAttribute("datetime", entry.end.iso);
      } else {
        expect(within(list).getByText(t.present)).toBeInTheDocument();
      }
    }
  });
});
