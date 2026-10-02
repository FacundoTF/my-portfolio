import { vi } from "vitest";

interface MediaPreferences {
  theme?: "light" | "dark";
  reducedMotion?: boolean;
}

/** jsdom has no `matchMedia`; this answers the colour-scheme and reduced-motion queries only. */
export function stubMediaPreferences({ theme = "light", reducedMotion = false }: MediaPreferences) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: (theme === "dark" && query.includes("dark")) ||
      (reducedMotion && query.includes("reduce")),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

export function stubSystemTheme(theme: "light" | "dark"): void {
  stubMediaPreferences({ theme });
}

export function stubReducedMotion(reducedMotion: boolean): void {
  stubMediaPreferences({ reducedMotion });
}

export function stubBrowserLanguages(languages: string[]): void {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);
}

export function visit(url: string): void {
  history.replaceState(null, "", url);
}
