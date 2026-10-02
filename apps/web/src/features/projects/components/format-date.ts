import type { Locale } from "@portfolio/shared";

/** UTC keeps the shown day equal to the `dateTime` attribute whatever the visitor's time zone. */
export function formatProjectDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(iso),
  );
}
