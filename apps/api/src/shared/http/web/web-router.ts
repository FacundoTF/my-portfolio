import { LOCALES, type Locale } from "@portfolio/shared";
import { type Context, Hono } from "hono";
import { negotiateLocale } from "./negotiate-locale.ts";
import { renderNotFoundPage } from "./not-found-page.ts";

/**
 * The only page requests that need code: `/` redirects to the best locale for `Accept-Language`.
 * Everything else (`/es`, `/en`, assets, `robots.txt`, `sitemap.xml`) is static build output served
 * by the CDN, see `scripts/build-output.ts`.
 */
export function createWebRouter(): Hono {
  return new Hono().get("/", (c) => {
    const preferred = negotiateLocale(c.req.header("Accept-Language") ?? null);
    const search = new URL(c.req.url).search;
    c.header("Vary", "Accept-Language");
    c.header("Cache-Control", "no-store");
    return c.redirect(`/${preferred}${search}`, 302);
  });
}

const notFoundPages = Object.fromEntries(
  LOCALES.map((locale) => [locale, renderNotFoundPage(locale)]),
) as Record<Locale, string>;

/** Localized HTML 404 for paths the CDN has no file for (Vercel routes those misses here). */
export function webNotFound(c: Context): Response {
  const preferred = negotiateLocale(c.req.header("Accept-Language") ?? null);
  c.header("Vary", "Accept-Language");
  c.header("Cache-Control", "no-store");
  return c.html(notFoundPages[preferred], 404);
}
