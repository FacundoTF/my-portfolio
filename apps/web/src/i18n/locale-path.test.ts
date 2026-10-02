import { describe, expect, it } from "vitest";
import { detectLocale, localeFromPath, pathForLocale } from "./locale-path.ts";

describe("localeFromPath", () => {
  it.each([
    ["/es", "es"],
    ["/en/", "en"],
    ["/es/projects", "es"],
  ])("reads %s as %s", (path, expected) => {
    expect(localeFromPath(path)).toBe(expected);
  });

  it.each(["/", "", "/fr", "/ES", "/projects/es"])("returns null for %j", (path) => {
    expect(localeFromPath(path)).toBeNull();
  });
});

describe("detectLocale", () => {
  it("matches the primary subtag", () => {
    expect(detectLocale(["es-AR", "en-US"])).toBe("es");
  });

  it("honours preference order and skips unsupported languages", () => {
    expect(detectLocale(["fr-FR", "en-GB", "es"])).toBe("en");
  });

  it("falls back to the default locale", () => {
    expect(detectLocale(["fr", "de"])).toBe("en");
    expect(detectLocale([])).toBe("en");
  });
});

describe("pathForLocale", () => {
  it("swaps a supported first segment and keeps the rest", () => {
    expect(pathForLocale("/es", "en")).toBe("/en");
    expect(pathForLocale("/es/a/b", "en")).toBe("/en/a/b");
  });

  it("collapses a missing or unsupported segment to the locale root", () => {
    expect(pathForLocale("/", "es")).toBe("/es");
    expect(pathForLocale("/fr/about", "es")).toBe("/es");
  });
});
