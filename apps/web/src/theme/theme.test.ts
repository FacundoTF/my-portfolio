import { describe, expect, it, vi } from "vitest";
import { stubSystemTheme } from "../test/helpers.ts";
import { applyTheme, readStoredTheme, resolveTheme, storeTheme } from "./theme.ts";

describe("resolveTheme", () => {
  it("defaults to the system preference", () => {
    stubSystemTheme("dark");
    expect(resolveTheme()).toBe("dark");
    stubSystemTheme("light");
    expect(resolveTheme()).toBe("light");
  });

  it("falls back to light when matchMedia is unavailable", () => {
    expect(resolveTheme()).toBe("light");
  });

  it("prefers a stored choice over the system preference", () => {
    stubSystemTheme("dark");
    storeTheme("light");
    expect(resolveTheme()).toBe("light");
  });
});

describe("theme storage", () => {
  it("ignores unknown stored values", () => {
    localStorage.setItem("theme", "sepia");
    expect(readStoredTheme()).toBeNull();
  });

  it("survives a throwing localStorage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readStoredTheme()).toBeNull();
    expect(() => storeTheme("dark")).not.toThrow();
  });
});

describe("applyTheme", () => {
  it("sets data-theme on the root element", () => {
    applyTheme("dark");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  });
});
