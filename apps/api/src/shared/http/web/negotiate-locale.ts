import { DEFAULT_LOCALE, isLocale, type Locale } from "@portfolio/shared";

/**
 * Best supported locale for an `Accept-Language` header. Entries are ranked by their q-value
 * (ties keep header order), matched on the primary subtag (`es-AR` -> `es`), and `q=0` or
 * malformed weights are ignored. Falls back to `DEFAULT_LOCALE`.
 */
export function negotiateLocale(header: string | null): Locale {
  const ranked = (header ?? "")
    .split(",")
    .map((entry, index) => {
      const [tag = "", ...params] = entry.split(";").map((part) => part.trim());
      const weight = params.find((param) => param.toLowerCase().startsWith("q="));
      const q = weight === undefined ? 1 : Number(weight.slice(2));
      return { primary: tag.toLowerCase().split("-")[0], q, index };
    })
    .filter(({ primary, q }) => isLocale(primary) && q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  const best = ranked[0]?.primary;
  return isLocale(best) ? best : DEFAULT_LOCALE;
}
