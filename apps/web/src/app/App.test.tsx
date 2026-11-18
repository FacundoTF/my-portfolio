import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { dictionaries } from "../i18n/dictionaries/index.ts";
import { jsonResponse, stubFetch, stubSystemTheme, visit } from "../test/helpers.ts";
import { App } from "./App.tsx";
import { SECTION_IDS } from "./sections.ts";

// The projects section fetches on mount; no test here is about its data.
beforeEach(() => {
  stubFetch(() => jsonResponse({ projects: [] }));
});

describe.each(["es", "en"] as const)("App shell (%s)", (locale) => {
  const t = dictionaries[locale];

  it("renders every section with its translated heading", () => {
    visit(`/${locale}`);
    render(<App />);

    for (const id of SECTION_IDS) {
      const section = document.getElementById(id);
      expect(section, id).not.toBeNull();
      expect(
        within(section!).getByRole("heading", { name: t.sections[id].heading }),
      ).toBeInTheDocument();
    }
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(t.sections.hero.heading);
    expect(document.documentElement.lang).toBe(locale);
  });

  it("exposes a skip link and anchor navigation to every section", () => {
    visit(`/${locale}`);
    render(<App />);

    expect(screen.getByRole("link", { name: t.skipLink })).toHaveAttribute("href", "#main");
    const nav = screen.getByRole("navigation", { name: t.nav.label });
    for (const id of SECTION_IDS) {
      expect(within(nav).getByRole("link", { name: t.sections[id].nav })).toHaveAttribute(
        "href",
        `#${id}`,
      );
    }
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });
});

describe("App controls", () => {
  it("switches language from the header and keeps the current hash", async () => {
    visit("/es#projects");
    render(<App />);

    await userEvent.click(screen.getByRole("button", { name: "English" }));

    expect(location.pathname + location.hash).toBe("/en#projects");
    expect(
      screen.getByRole("heading", { name: dictionaries.en.sections.skills.heading }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "English" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: "Español" })).not.toHaveAttribute("aria-current");
  });

  it("exposes the theme toggle as a pressed-state button", async () => {
    stubSystemTheme("light");
    visit("/en");
    render(<App />);

    const toggle = screen.getByRole("button", { name: dictionaries.en.theme.toggle });
    expect(toggle).toHaveAttribute("aria-pressed", "false");

    await userEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  });
});
