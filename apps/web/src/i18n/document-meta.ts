import { type Locale, SITE_META } from "@portfolio/shared";

/** Mirrors the active locale into the document; the server injects the same values in production. */
export function applyDocumentLocale(locale: Locale): void {
  const meta = SITE_META[locale];
  document.documentElement.lang = locale;
  document.title = meta.title;
  let description = document.head.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (!description) {
    description = document.createElement("meta");
    description.name = "description";
    document.head.append(description);
  }
  description.content = meta.description;
}
