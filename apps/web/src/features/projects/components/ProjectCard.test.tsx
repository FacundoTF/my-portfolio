import type { Project } from "@portfolio/shared";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { dictionaries } from "../../../i18n/dictionaries/index.ts";
import { ProjectCard } from "./ProjectCard.tsx";

const project: Project = {
  name: "pixel-portfolio",
  description: "A pixel-art portfolio.",
  url: "https://github.com/FacundoTF/pixel-portfolio",
  homepageUrl: "https://pixel.example.dev",
  languages: ["TypeScript", "CSS"],
  topics: ["react"],
  stars: 12,
  updatedAt: "2026-03-05T10:00:00Z",
};

function renderCard(locale: "en" | "es", overrides: Partial<Project> = {}) {
  render(
    <ProjectCard
      project={{ ...project, ...overrides }}
      locale={locale}
      labels={dictionaries[locale].sections.projects.card}
    />,
  );
}

describe.each(["en", "es"] as const)("ProjectCard (%s)", (locale) => {
  const labels = dictionaries[locale].sections.projects.card;

  it("shows name, description, every language then the topics as chips, without a star count", () => {
    renderCard(locale);

    expect(screen.getByRole("heading", { level: 3, name: project.name })).toBeInTheDocument();
    expect(screen.getByText(project.description!)).toBeInTheDocument();
    const chips = screen.getByRole("list", { name: labels.topics });
    expect(
      within(chips)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["TypeScript", "CSS", "react"]);
    expect(screen.queryByText("★")).not.toBeInTheDocument();
    expect(screen.queryByText(/12/)).not.toBeInTheDocument();
  });

  it("does not repeat a topic that matches a language, ignoring case", () => {
    renderCard(locale, {
      languages: ["TypeScript", "HTML"],
      topics: ["typescript", "Deno", "deno"],
    });

    const chips = screen.getByRole("list", { name: labels.topics });
    expect(
      within(chips)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["TypeScript", "HTML", "Deno"]);
  });

  it("falls back to a translated text when there is no description", () => {
    renderCard(locale, { description: null });

    expect(screen.getByText(labels.noDescription)).toBeInTheDocument();
  });

  it("links to the repository and the live site, opening both safely in a new tab", () => {
    renderCard(locale);

    const repo = screen.getByRole("link", {
      name: `${labels.repository}: ${project.name} (${labels.repositoryHint})`,
    });
    expect(repo).toHaveAttribute("href", project.url);
    expect(repo).toHaveAttribute("target", "_blank");
    expect(repo).toHaveAttribute("rel", "noopener noreferrer");

    const site = screen.getByRole("link", {
      name: `${labels.homepage}: ${project.name} (${labels.homepageHint})`,
    });
    expect(site).toHaveAttribute("href", project.homepageUrl);
    expect(site).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("omits the live-site link and the chips when they are missing", () => {
    renderCard(locale, { homepageUrl: null, languages: [], topics: [] });

    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});

describe("ProjectCard date", () => {
  it("formats the update date for each locale inside a time element", () => {
    renderCard("en");
    expect(screen.getByText("Mar 5, 2026")).toHaveAttribute("datetime", project.updatedAt);
  });

  it("uses the Spanish format for es", () => {
    renderCard("es");
    expect(screen.getByText("5 mar 2026")).toHaveAttribute("datetime", project.updatedAt);
  });

  it("shows the UTC day whatever the local time zone", () => {
    renderCard("en", { updatedAt: "2026-03-05T23:59:59Z" });
    expect(screen.getByText("Mar 5, 2026")).toBeInTheDocument();
  });
});
