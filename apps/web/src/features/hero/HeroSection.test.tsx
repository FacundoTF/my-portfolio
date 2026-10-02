import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { dictionaries } from "../../i18n/dictionaries/index.ts";
import { I18nProvider } from "../../i18n/index.ts";
import { visit } from "../../test/helpers.ts";
import { HeroIntro } from "./components/index.ts";
import { PixelAvatar } from "./components/PixelAvatar.tsx";
import { heroContent } from "./content/index.ts";
import { HeroSection } from "./HeroSection.tsx";

describe.each(["en", "es"] as const)("HeroSection (%s)", (locale) => {
  const t = dictionaries[locale];
  const content = heroContent[locale];

  it("renders the only h1, the role, the pitch and both calls to action", () => {
    visit(`/${locale}`);
    render(
      <I18nProvider>
        <HeroSection />
      </I18nProvider>,
    );

    const section = document.getElementById("hero")!;
    expect(section).toHaveAccessibleName(t.sections.hero.heading);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(t.sections.hero.heading);
    expect(within(section).getByText(content.name)).toBeInTheDocument();
    expect(within(section).getByText(content.role)).toBeInTheDocument();
    expect(within(section).getByText(content.pitch)).toBeInTheDocument();
    expect(within(section).getByRole("link", { name: t.sections.hero.actions.projects }))
      .toHaveAttribute("href", "#projects");
    expect(within(section).getByRole("link", { name: t.sections.hero.actions.contact }))
      .toHaveAttribute("href", "#contact");
  });
});

describe("hero components", () => {
  it("renders HeroIntro from props alone", () => {
    render(
      <HeroIntro
        name="Ada"
        role="Engineer"
        pitch="Pitch"
        actions={[{ label: "Go", href: "#go", variant: "primary" }]}
      />,
    );

    expect(screen.getByText("Ada")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go" })).toHaveAttribute("href", "#go");
  });

  it("hides the decorative avatar and cursor from assistive technology", () => {
    const { container } = render(
      <>
        <PixelAvatar />
        <HeroIntro name="Ada" role="Engineer" pitch="Pitch" actions={[]} />
      </>,
    );

    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("shape-rendering", "crispEdges");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.querySelector(".hero-intro__cursor")).toHaveAttribute("aria-hidden", "true");
  });
});
