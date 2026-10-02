import { DEFAULT_LOCALE, isLocale, type Locale } from "@portfolio/shared";

/** Locale encoded in the first path segment, or `null` when absent or unsupported. */
export function localeFromPath(pathname: string): Locale | null {
  const [segment] = pathname.split("/").filter(Boolean);
  return isLocale(segment) ? segment : null;
}

/** First supported language in preference order, matching on the primary subtag (`es-AR` -> `es`). */
export function detectLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const primary = language.toLowerCase().split("-")[0];
    if (isLocale(primary)) return primary;
  }
  return DEFAULT_LOCALE;
}

/**
 * Same path under another locale. A supported first segment is swapped and the rest is kept;
 * anything else collapses to the bare locale root.
 */
export function pathForLocale(pathname: string, locale: Locale): string {
  const segments = pathname.split("/").filter(Boolean);
  if (!localeFromPath(pathname)) return `/${locale}`;
  return `/${[locale, ...segments.slice(1)].join("/")}`;
}
