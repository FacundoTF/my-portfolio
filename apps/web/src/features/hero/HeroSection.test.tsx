import { act, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dictionaries } from "../../i18n/dictionaries/index.ts";
import { I18nProvider } from "../../i18n/index.ts";
import { stubReducedMotion, visit } from "../../test/helpers.ts";
import { AvatarSwap, HeroIntro } from "./components/index.ts";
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
    expect(
      within(section).getByRole("link", { name: t.sections.hero.actions.projects }),
    ).toHaveAttribute("href", "#projects");
    expect(within(section).getByRole("img", { name: content.name })).toHaveAttribute(
      "src",
      "/avatar-irl.jpg",
    );
    expect(
      within(section).getByRole("link", { name: t.sections.hero.actions.contact }),
    ).toHaveAttribute("href", "#contact");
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

  it("hides the decorative cursor from assistive technology", () => {
    const { container } = render(
      <HeroIntro name="Ada" role="Engineer" pitch="Pitch" actions={[]} />,
    );

    expect(container.querySelector(".hero-intro__cursor")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("AvatarSwap", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const visiblePhoto = () => screen.getByRole("img", { name: "Ada" });

  it("shows the first photo, then alternates every 3 seconds behind an accent wipe", () => {
    vi.useFakeTimers();
    const { container } = render(<AvatarSwap sources={["/a.jpg", "/b.jpg"]} alt="Ada" size={10} />);

    expect(visiblePhoto()).toHaveAttribute("src", "/a.jpg");
    expect(container.querySelector(".avatar-swap__wipe")).toBeNull();

    act(() => vi.advanceTimersByTime(3000));
    expect(container.querySelector(".avatar-swap__wipe")).toHaveAttribute("aria-hidden", "true");
    expect(visiblePhoto()).toHaveAttribute("src", "/a.jpg");

    act(() => vi.advanceTimersByTime(400));
    expect(visiblePhoto()).toHaveAttribute("src", "/b.jpg");

    act(() => vi.advanceTimersByTime(3000));
    expect(visiblePhoto()).toHaveAttribute("src", "/a.jpg");
  });

  it("swaps photos in place, without the wipe, when motion is reduced", () => {
    stubReducedMotion(true);
    vi.useFakeTimers();
    const { container } = render(<AvatarSwap sources={["/a.jpg", "/b.jpg"]} alt="Ada" size={10} />);

    act(() => vi.advanceTimersByTime(3000));
    expect(visiblePhoto()).toHaveAttribute("src", "/b.jpg");
    expect(container.querySelector(".avatar-swap__wipe")).toBeNull();
  });
});
