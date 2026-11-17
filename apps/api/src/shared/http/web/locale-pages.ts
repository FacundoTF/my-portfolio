import { LOCALES, type Locale, SITE_META, SITE_NAME, type SiteMeta } from "@portfolio/shared";
import { escapeHtml } from "./html.ts";

const OPEN_GRAPH_LOCALES: Readonly<Record<Locale, string>> = { es: "es_ES", en: "en_US" };

const HTML_LANG = /<html\s+lang="[^"]*"/;
const TITLE = /<title>[\s\S]*?<\/title>/;
const DESCRIPTION = /<meta\s+name="description"[\s\S]*?\/>/;

const ANCHORS: ReadonlyArray<readonly [name: string, pattern: RegExp]> = [
  ["<html lang>", HTML_LANG],
  ["<title>", TITLE],
  ['<meta name="description">', DESCRIPTION],
];

/** The shell must expose these three anchors; the SEO tags are generated around them. */
export function assertTemplate(template: string): void {
  for (const [name, pattern] of ANCHORS) {
    if (!pattern.test(template)) throw new Error(`index.html has no ${name} tag to localize`);
  }
}

function seoTags(locale: Locale, siteUrl: string, meta: SiteMeta): string {
  const attr = escapeHtml;
  const url = (path: string) => attr(`${siteUrl}${path}`);
  const tags = [
    `<link rel="canonical" href="${url(`/${locale}`)}" />`,
    ...LOCALES.map((l) => `<link rel="alternate" hreflang="${l}" href="${url(`/${l}`)}" />`),
    `<link rel="alternate" hreflang="x-default" href="${url("/")}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${attr(SITE_NAME)}" />`,
    `<meta property="og:title" content="${attr(meta.title)}" />`,
    `<meta property="og:description" content="${attr(meta.description)}" />`,
    `<meta property="og:url" content="${url(`/${locale}`)}" />`,
    `<meta property="og:locale" content="${OPEN_GRAPH_LOCALES[locale]}" />`,
    ...LOCALES.filter((l) => l !== locale).map(
      (l) => `<meta property="og:locale:alternate" content="${OPEN_GRAPH_LOCALES[l]}" />`,
    ),
    '<meta name="twitter:card" content="summary" />',
    `<meta name="twitter:title" content="${attr(meta.title)}" />`,
    `<meta name="twitter:description" content="${attr(meta.description)}" />`,
  ];
  return tags.join("\n    ");
}

/**
 * Localizes the SPA shell: `<html lang>`, title and description are replaced and the canonical,
 * hreflang, Open Graph and Twitter tags are added after the description. Only tags are produced,
 * never scripts, so the CSP (`script-src 'self'`) keeps holding. `meta` is overridable for tests.
 */
export function renderLocalePage(
  template: string,
  locale: Locale,
  siteUrl: string,
  meta: SiteMeta = SITE_META[locale],
): string {
  return template
    .replace(HTML_LANG, () => `<html lang="${locale}"`)
    .replace(TITLE, () => `<title>${escapeHtml(meta.title)}</title>`)
    .replace(
      DESCRIPTION,
      () =>
        `<meta name="description" content="${escapeHtml(meta.description)}" />\n    ${seoTags(
          locale,
          siteUrl,
          meta,
        )}`,
    );
}
