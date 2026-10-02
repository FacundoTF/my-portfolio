import type { Context, Middleware } from "@oak/oak";
import { isLocale, type Locale, LOCALES } from "@portfolio/shared";
import { ConfigError } from "../../config/env.ts";
import { AppError } from "../../errors.ts";
import type { Logger } from "../logger.ts";
import { assertTemplate, renderLocalePage } from "./locale-pages.ts";
import { negotiateLocale } from "./negotiate-locale.ts";
import { renderNotFoundPage } from "./not-found-page.ts";
import { renderRobotsTxt, renderSitemapXml } from "./site-files.ts";
import { serveStaticFile } from "./static-files.ts";

export interface WebOptions {
  /** Directory with the Vite build output. */
  distDir: string;
  /** Public base URL without a trailing slash. */
  siteUrl: string;
  production: boolean;
  logger: Logger;
}

const LOCALE_PAGE = /^\/(es|en)\/?$/;
const SHORT_LIVED = "public, max-age=3600";

function perLocale(render: (locale: Locale) => string): Record<Locale, string> {
  return Object.fromEntries(LOCALES.map((locale) => [locale, render(locale)])) as Record<
    Locale,
    string
  >;
}

function sendHtml(ctx: Context, body: string, cacheControl: string): void {
  ctx.response.type = "html";
  ctx.response.headers.set("Cache-Control", cacheControl);
  ctx.response.body = body;
}

function sendGenerated(ctx: Context, type: string, body: string): void {
  ctx.response.type = type;
  ctx.response.headers.set("Cache-Control", SHORT_LIVED);
  ctx.response.body = body;
}

/**
 * Serves the SPA for everything that is not `/api`: the locale redirect on `/`, the localized
 * HTML shell on `/es` and `/en`, static build output, generated `robots.txt` and `sitemap.xml`
 * (unless the build ships its own) and a localized 404 page. Pages are rendered once, here.
 */
function createWebMiddleware(distDir: string, siteUrl: string, template: string): Middleware {
  const pages = perLocale((locale) => renderLocalePage(template, locale, siteUrl));
  const notFoundPages = perLocale(renderNotFoundPage);
  const generated = new Map([
    ["/robots.txt", { type: "text/plain; charset=UTF-8", body: renderRobotsTxt(siteUrl) }],
    ["/sitemap.xml", { type: "application/xml; charset=UTF-8", body: renderSitemapXml(siteUrl) }],
  ]);

  return async (ctx) => {
    const { method, url, headers } = ctx.request;
    if (method !== "GET" && method !== "HEAD") {
      ctx.response.headers.set("Allow", "GET, HEAD");
      throw new AppError("method_not_allowed", "Method not allowed");
    }
    const { pathname } = url;
    const preferred = negotiateLocale(headers.get("Accept-Language"));

    if (pathname === "/") {
      ctx.response.status = 302;
      ctx.response.headers.set("Location", `/${preferred}${url.search}`);
      ctx.response.headers.set("Vary", "Accept-Language");
      ctx.response.headers.set("Cache-Control", "no-store");
      return;
    }

    const locale = LOCALE_PAGE.exec(pathname)?.[1];
    if (isLocale(locale)) {
      ctx.response.headers.set("Content-Language", locale);
      return sendHtml(ctx, pages[locale], "no-cache");
    }

    if (await serveStaticFile(ctx, distDir, pathname)) return;

    const file = generated.get(pathname);
    if (file) return sendGenerated(ctx, file.type, file.body);

    ctx.response.status = 404;
    ctx.response.headers.set("Vary", "Accept-Language");
    sendHtml(ctx, notFoundPages[preferred], "no-store");
  };
}

/** Answers non-API requests while the web build is absent (development without a build). */
function webUnavailableMiddleware(problem: string): Middleware {
  return (ctx) => {
    ctx.response.status = 404;
    ctx.response.type = "text";
    ctx.response.body = `The web app is not available: ${problem}\n` +
      "Run `deno task build` to serve it from here, or `deno task dev:web` for the Vite dev server.\n";
  };
}

async function loadTemplate(distDir: string): Promise<string> {
  const indexPath = `${distDir}/index.html`;
  let template: string;
  try {
    template = await Deno.readTextFile(indexPath);
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) {
      throw new Error(`no build found: ${indexPath} does not exist (run \`deno task build\`)`);
    }
    throw error;
  }
  assertTemplate(template);
  return template;
}

/**
 * Builds the web middleware from the build output. A missing or unusable build is a fail-fast
 * `ConfigError` in production and only a warning in development, where the API keeps working.
 */
export async function loadWebMiddleware(options: WebOptions): Promise<Middleware> {
  const { distDir, siteUrl, production, logger } = options;
  try {
    return createWebMiddleware(distDir, siteUrl, await loadTemplate(distDir));
  } catch (error) {
    const problem = error instanceof Error ? error.message : String(error);
    if (production) throw new ConfigError(new Map([["WEB_DIST_DIR", problem]]));
    logger.warn(`Web app disabled, serving the API only: ${problem}`);
    return webUnavailableMiddleware(problem);
  }
}
