import type { Locale } from "@portfolio/shared";
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { dictionaries } from "./dictionaries/index.ts";
import { applyDocumentLocale } from "./document-meta.ts";
import { I18nContext } from "./I18nContext.ts";
import { detectLocale, localeFromPath, pathForLocale } from "./locale-path.ts";

function currentPathname(): string {
  return globalThis.location.pathname;
}

function currentLocale(): Locale {
  return localeFromPath(currentPathname()) ?? detectLocale(navigator.languages);
}

/** Sends an unsupported or missing locale segment to the detected locale, keeping query and hash. */
function normaliseUrl(): void {
  const { pathname, search, hash } = globalThis.location;
  if (localeFromPath(pathname) !== null) return;
  const path = pathForLocale(pathname, detectLocale(navigator.languages));
  history.replaceState(history.state, "", `${path}${search}${hash}`);
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(currentLocale);

  useEffect(() => {
    normaliseUrl();
    // Back/forward navigation changes the path without going through `switchLocale`.
    const onPopState = () => {
      normaliseUrl();
      setLocale(currentLocale());
    };
    globalThis.addEventListener("popstate", onPopState);
    return () => globalThis.removeEventListener("popstate", onPopState);
  }, []);

  const t = dictionaries[locale];

  useEffect(() => applyDocumentLocale(locale, t.meta), [locale, t]);

  const switchLocale = useCallback((next: Locale) => {
    const { pathname, search, hash } = globalThis.location;
    history.pushState(history.state, "", `${pathForLocale(pathname, next)}${search}${hash}`);
    setLocale(next);
  }, []);

  const value = useMemo(() => ({ locale, t, switchLocale }), [locale, t, switchLocale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
