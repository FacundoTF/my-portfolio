import { vi } from "vitest";

interface MediaPreferences {
  theme?: "light" | "dark";
  reducedMotion?: boolean;
}

/** jsdom has no `matchMedia`; this answers the colour-scheme and reduced-motion queries only. */
export function stubMediaPreferences({ theme = "light", reducedMotion = false }: MediaPreferences) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches:
      (theme === "dark" && query.includes("dark")) || (reducedMotion && query.includes("reduce")),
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

export function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: { "Content-Type": "application/json", ...init.headers },
  });
}

type FetchHandler = (url: string, init?: RequestInit) => Response | Promise<Response>;

/** Replaces `fetch`; the returned mock records every call as `[url, init]`. */
export function stubFetch(handler: FetchHandler) {
  const mock = vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
    Promise.resolve(handler(String(input), init)),
  );
  vi.stubGlobal("fetch", mock);
  return mock;
}
