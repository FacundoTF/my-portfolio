import { SITE_META } from "@portfolio/shared";
import { act, render, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { stubBrowserLanguages, visit } from "../test/helpers.ts";
import { useI18n } from "./I18nContext.ts";
import { I18nProvider } from "./I18nProvider.tsx";
import { dictionaries } from "./dictionaries/index.ts";

const wrapper = ({ children }: { children: ReactNode }) => <I18nProvider>{children}</I18nProvider>;

function metaDescription(): string | null | undefined {
  return document.head.querySelector<HTMLMetaElement>('meta[name="description"]')?.content;
}

describe("I18nProvider", () => {
  it("takes the locale from the first path segment", () => {
    visit("/es");
    const { result } = renderHook(useI18n, { wrapper });
    expect(result.current.locale).toBe("es");
    expect(result.current.t).toBe(dictionaries.es);
  });

  it("redirects an unknown path to the detected locale, keeping query and hash", () => {
    stubBrowserLanguages(["es-AR", "en"]);
    visit("/nope/deep?x=1#contact");
    const { result } = renderHook(useI18n, { wrapper });
    expect(result.current.locale).toBe("es");
    expect(location.pathname + location.search + location.hash).toBe("/es?x=1#contact");
  });

  it("redirects the root to the default locale when no language is supported", () => {
    stubBrowserLanguages(["fr"]);
    renderHook(useI18n, { wrapper });
    expect(location.pathname).toBe("/en");
  });

  it("switchLocale updates path, hash, <html lang>, title and meta description", () => {
    visit("/es#skills");
    const { result } = renderHook(useI18n, { wrapper });
    expect(document.documentElement.lang).toBe("es");
    expect(document.title).toBe(SITE_META.es.title);

    act(() => result.current.switchLocale("en"));

    expect(result.current.locale).toBe("en");
    expect(location.pathname + location.hash).toBe("/en#skills");
    expect(document.documentElement.lang).toBe("en");
    expect(document.title).toBe(SITE_META.en.title);
    expect(metaDescription()).toBe(SITE_META.en.description);
  });

  it("follows back/forward navigation", async () => {
    visit("/es");
    const { result } = renderHook(useI18n, { wrapper });
    act(() => result.current.switchLocale("en"));
    expect(result.current.locale).toBe("en");

    act(() => history.back());

    await waitFor(() => expect(result.current.locale).toBe("es"));
    expect(location.pathname).toBe("/es");
  });

  it("throws a clear error outside the provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    function Probe() {
      useI18n();
      return null;
    }
    expect(() => render(<Probe />)).toThrow(/I18nProvider/);
  });
});
