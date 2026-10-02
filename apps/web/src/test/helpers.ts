import { vi } from "vitest";

/** jsdom has no `matchMedia`; this stubs the dark-scheme query only. */
export function stubSystemTheme(theme: "light" | "dark"): void {
  vi.stubGlobal(
    "matchMedia",
    (query: string) => ({ matches: theme === "dark" && query.includes("dark"), media: query }),
  );
}

export function stubBrowserLanguages(languages: string[]): void {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);
}

export function visit(url: string): void {
  history.replaceState(null, "", url);
}
