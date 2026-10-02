import type { Locale } from "@portfolio/shared";
import type { Dictionary } from "./dictionaries/index.ts";

/** Mirrors the active locale into the document; the server injects the same values in production. */
export function applyDocumentLocale(locale: Locale, meta: Dictionary["meta"]): void {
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
