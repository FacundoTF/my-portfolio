import { LOCALES } from "@portfolio/shared";
import { escapeHtml } from "./html.ts";

/** `robots.txt`: everything is crawlable and the sitemap is advertised. */
export function renderRobotsTxt(siteUrl: string): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
}

/** One `<url>` per locale page, each listing every alternate (and `x-default`) as `xhtml:link`. */
export function renderSitemapXml(siteUrl: string): string {
  const alternates = [
    ...LOCALES.map((l) => ({ hreflang: l, href: `${siteUrl}/${l}` })),
    { hreflang: "x-default", href: `${siteUrl}/` },
  ]
    .map(
      ({ hreflang, href }) =>
        `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${escapeHtml(href)}"/>`,
    )
    .join("\n");
  const urls = LOCALES.map(
    (locale) =>
      `  <url>\n    <loc>${escapeHtml(`${siteUrl}/${locale}`)}</loc>\n${alternates}\n  </url>`,
  ).join("\n");
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" ` +
    `xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`
  );
}
