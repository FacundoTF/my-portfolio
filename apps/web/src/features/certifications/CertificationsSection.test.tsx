import { render, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { dictionaries } from "../../i18n/dictionaries/index.ts";
import { I18nProvider } from "../../i18n/index.ts";
import { visit } from "../../test/helpers.ts";
import { CertificationsSection } from "./CertificationsSection.tsx";
import { certificationsContent } from "./content/index.ts";

describe.each(["en", "es"] as const)("CertificationsSection (%s)", (locale) => {
  const t = dictionaries[locale].sections.certifications;

  it("renders every entry with its title and dates", () => {
    visit(`/${locale}`);
    render(
      <I18nProvider>
        <CertificationsSection />
      </I18nProvider>,
    );

    const section = document.getElementById("certifications")!;
    expect(section).toHaveAccessibleName(t.heading);
    const list = within(section).getByRole("list", { name: t.listLabel });
    const { entries } = certificationsContent[locale];
    expect(within(list).getAllByRole("listitem")).toHaveLength(entries.length);
    for (const entry of entries) {
      expect(
        within(list).getByRole("heading", { level: 3, name: entry.title }),
      ).toBeInTheDocument();
      if (entry.end) {
        expect(within(list).getByText(entry.end.label)).toHaveAttribute("datetime", entry.end.iso);
      }
    }
  });
});
