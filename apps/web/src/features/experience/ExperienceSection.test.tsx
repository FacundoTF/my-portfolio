import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { dictionaries } from "../../i18n/dictionaries/index.ts";
import { I18nProvider } from "../../i18n/index.ts";
import { visit } from "../../test/helpers.ts";
import { QuestLog } from "./components/index.ts";
import { experienceContent } from "./content/index.ts";
import { ExperienceSection } from "./ExperienceSection.tsx";

describe.each(["en", "es"] as const)("ExperienceSection (%s)", (locale) => {
  const t = dictionaries[locale].sections.experience;

  it("renders an ordered quest log with role, organisation, period, highlights and tech", () => {
    visit(`/${locale}`);
    render(
      <I18nProvider>
        <ExperienceSection />
      </I18nProvider>,
    );

    const section = document.getElementById("experience")!;
    expect(section).toHaveAccessibleName(t.heading);
    const log = within(section).getByRole("list", { name: t.logLabel });
    expect(log.tagName).toBe("OL");

    const { entries } = experienceContent[locale];
    const items = within(log)
      .getAllByRole("listitem", { hidden: false })
      .filter((item) => item.parentElement === log);
    expect(items).toHaveLength(entries.length);

    entries.forEach((entry, index) => {
      const item = within(items[index]!);
      expect(item.getByRole("heading", { level: 3, name: entry.role })).toBeInTheDocument();
      expect(item.getByText(entry.organisation)).toBeInTheDocument();
      expect(item.getByText(entry.start.label)).toHaveAttribute("datetime", entry.start.iso);
      expect(item.getAllByRole("list", { name: t.techLabel })).toHaveLength(1);
      for (const highlight of entry.highlights) {
        expect(item.getByText(highlight)).toBeInTheDocument();
      }
      for (const tech of entry.tech) expect(item.getByText(tech)).toBeInTheDocument();
    });
  });
});

describe("QuestLog", () => {
  it("renders from props alone, with time elements for dated ends", () => {
    render(
      <QuestLog
        label="Log"
        presentLabel="Now"
        techLabel="Tech"
        entries={[
          {
            id: "e",
            role: "Dev",
            organisation: "Org",
            start: { iso: "2020-01", label: "Jan 2020" },
            end: { iso: "2021-02", label: "Feb 2021" },
            summary: "Summary",
            highlights: ["Did a thing"],
            tech: ["TS"],
          },
        ]}
      />,
    );

    expect(screen.getByText("Jan 2020")).toHaveAttribute("datetime", "2020-01");
    expect(screen.getByText("Feb 2021")).toHaveAttribute("datetime", "2021-02");
    expect(screen.queryByText("Now")).not.toBeInTheDocument();
  });

  it("labels an open-ended position with the present label, not a date", () => {
    render(
      <QuestLog
        label="Log"
        presentLabel="Now"
        techLabel="Tech"
        entries={[
          {
            id: "e",
            role: "Dev",
            organisation: "Org",
            start: { iso: "2020-01", label: "Jan 2020" },
            end: null,
            summary: "Summary",
            highlights: [],
            tech: [],
          },
        ]}
      />,
    );

    expect(screen.getByText("Now").closest("time")).toBeNull();
  });
});
