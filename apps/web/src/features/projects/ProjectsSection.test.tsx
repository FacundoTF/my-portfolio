import type { Project } from "@portfolio/shared";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { dictionaries } from "../../i18n/dictionaries/index.ts";
import { I18nProvider, useI18n } from "../../i18n/index.ts";
import { jsonResponse, stubFetch, stubReducedMotion, visit } from "../../test/helpers.ts";
import { GITHUB_PROFILE_URL } from "./github.ts";
import { ProjectsSection } from "./ProjectsSection.tsx";

const project = (name: string, overrides: Partial<Project> = {}): Project => ({
  name,
  description: `${name} description`,
  url: `https://github.com/FacundoTF/${name}`,
  homepageUrl: null,
  languages: ["TypeScript"],
  topics: ["portfolio"],
  stars: 1,
  updatedAt: "2026-03-05T10:00:00Z",
  ...overrides,
});

function renderSection(locale: "en" | "es" = "en") {
  stubReducedMotion(true);
  visit(`/${locale}`);
  render(
    <I18nProvider>
      <ProjectsSection />
    </I18nProvider>,
  );
}

function SwitchToSpanish() {
  const { switchLocale } = useI18n();
  return (
    <button type="button" onClick={() => switchLocale("es")}>
      es
    </button>
  );
}

function renderWithSwitch() {
  render(
    <I18nProvider>
      <SwitchToSpanish />
      <ProjectsSection />
    </I18nProvider>,
  );
}

describe("ProjectsSection", () => {
  const t = dictionaries.en.sections.projects;

  it("shows a busy skeleton, then the project list", async () => {
    let respond!: (response: Response) => void;
    const fetchMock = stubFetch(
      () => new Promise<Response>((resolve) => (respond = resolve)) as never,
    );
    renderSection();

    expect(screen.getByRole("status")).toHaveTextContent(t.loading);
    expect(document.querySelector("[aria-busy='true']")).not.toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/projects?lang=en",
      expect.objectContaining({ method: "GET" }),
    );

    await act(() =>
      Promise.resolve(respond(jsonResponse({ projects: [project("alpha"), project("beta")] }))),
    );

    const list = await screen.findByRole("list", { name: t.listLabel });
    expect(
      within(list)
        .getAllByRole("heading", { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(["alpha", "beta"]);
    expect(document.querySelector("[aria-busy='true']")).toBeNull();
  });

  it("shows a friendly empty state with a link to the GitHub profile", async () => {
    stubFetch(() => jsonResponse({ projects: [] }));
    renderSection();

    expect(await screen.findByText(t.empty.message)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: `${t.empty.link} (${t.empty.linkHint})` });
    expect(link).toHaveAttribute("href", GITHUB_PROFILE_URL);
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("announces an error and refetches when retry is pressed", async () => {
    const outcomes = [
      () => jsonResponse({ error: { code: "upstream_error", message: "Bad" } }, { status: 502 }),
      () => jsonResponse({ projects: [project("alpha")] }),
    ];
    const fetchMock = stubFetch(() => outcomes.shift()!());
    renderSection();

    expect(await screen.findByRole("alert")).toHaveTextContent(t.error.message);
    await userEvent.click(screen.getByRole("button", { name: t.error.retry }));

    expect(await screen.findByRole("heading", { name: "alpha" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("treats a network failure as an error state", async () => {
    stubFetch(() => Promise.reject(new TypeError("offline")) as never);
    renderSection();

    expect(await screen.findByRole("alert")).toHaveTextContent(t.error.message);
  });

  it("refetches with the new language when the locale changes", async () => {
    const fetchMock = stubFetch((url) =>
      jsonResponse({ projects: [project(url.endsWith("es") ? "proyecto" : "project")] }),
    );
    stubReducedMotion(true);
    visit("/en");
    renderWithSwitch();
    expect(await screen.findByRole("heading", { name: "project" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "es" }));

    expect(await screen.findByRole("heading", { name: "proyecto" })).toBeInTheDocument();
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "/api/projects?lang=en",
      "/api/projects?lang=es",
    ]);
    expect(
      screen.getByRole("list", { name: dictionaries.es.sections.projects.listLabel }),
    ).toBeInTheDocument();
  });

  it("ignores a stale response that resolves after the locale changed", async () => {
    const pending: Record<string, (response: Response) => void> = {};
    stubFetch(
      (url) => new Promise<Response>((resolve) => (pending[url.slice(-2)] = resolve)) as never,
    );
    stubReducedMotion(true);
    visit("/en");
    renderWithSwitch();
    await userEvent.click(screen.getByRole("button", { name: "es" }));
    await waitFor(() => expect(pending.es).toBeDefined());

    // The English request was aborted, but its promise still resolves, and last.
    await act(() => Promise.resolve(pending.es!(jsonResponse({ projects: [project("fresh")] }))));
    await act(() => Promise.resolve(pending.en!(jsonResponse({ projects: [project("stale")] }))));

    expect(screen.getByRole("heading", { name: "fresh" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "stale" })).not.toBeInTheDocument();
  });
});
