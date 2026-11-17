import { cp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";
import { LOCALES } from "@portfolio/shared";
import { build } from "esbuild";
import { ConfigError, loadConfig } from "../apps/api/src/shared/config/env.ts";
import { securityHeaderValues } from "../apps/api/src/shared/http/security-headers.ts";
import { assertTemplate, renderLocalePage } from "../apps/api/src/shared/http/web/locale-pages.ts";
import { renderRobotsTxt, renderSitemapXml } from "../apps/api/src/shared/http/web/site-files.ts";
import {
  FUNCTION_PATH,
  OUTPUT_DIR,
  type OutputConfig,
  type Route,
  STATIC_DIR,
} from "./vercel-output.ts";

/**
 * Turns the Vite build into a Vercel Build Output API v3 directory (`.vercel/output`), which Vercel
 * deploys as is: the CDN serves the static pages and assets, and one Node function answers `/`,
 * `/api/*` and paths with no file (localized 404). Run after `vite build` (`npm run build`).
 */

const WEB_DIST = "apps/web/dist";
const FUNCTION_DIR = `${OUTPUT_DIR}/functions${FUNCTION_PATH}.func`;
const NODE_RUNTIME = "nodejs22.x";

const IMMUTABLE = "public, max-age=31536000, immutable";
const SHORT_LIVED = "public, max-age=3600";
const LOCALE_GROUP = LOCALES.join("|");

async function exists(path: string): Promise<boolean> {
  return stat(path).then(
    () => true,
    () => false,
  );
}

export function outputRoutes(production: boolean): Route[] {
  const appEnv = production ? "production" : "development";
  return [
    // Headers for every response, then cache rules for known static files only: other files keep
    // Vercel's default (revalidate with ETag) and function responses set their own.
    { src: "^/.*$", headers: securityHeaderValues(appEnv), continue: true },
    { src: "^/assets/.+$", headers: { "Cache-Control": IMMUTABLE }, continue: true },
    {
      src: "^/(?:robots\\.txt|sitemap\\.xml)$",
      headers: { "Cache-Control": SHORT_LIVED },
      continue: true,
    },
    ...LOCALES.map(
      (locale): Route => ({
        src: `^/${locale}$`,
        headers: { "Cache-Control": "no-cache", "Content-Language": locale },
        continue: true,
      }),
    ),
    { src: `^/(${LOCALE_GROUP})/$`, status: 308, headers: { Location: "/$1" } },
    // The raw template has no per-locale tags and must never be served.
    { src: "^/index\\.html$", dest: FUNCTION_PATH },
    { src: "^/(?:api(?:/.*)?)?$", dest: FUNCTION_PATH },
    { handle: "filesystem" },
    { src: "^/.*$", dest: FUNCTION_PATH },
  ];
}

/**
 * Copies the Vite build into `staticDir` without dotfiles or the raw `index.html` template (it has
 * no per-locale tags), adds one localized
 * page per locale (`es.html`, served at `/es` through `overrides`) and generates `robots.txt` and
 * `sitemap.xml` unless the build ships its own.
 */
export async function writeStatic(
  distDir: string,
  staticDir: string,
  siteUrl: string,
): Promise<void> {
  const template = await readFile(join(distDir, "index.html"), "utf8").catch(() => {
    throw new Error(`no web build found in ${distDir} (run \`npm run build\`)`);
  });
  assertTemplate(template);

  await mkdir(staticDir, { recursive: true });
  await cp(distDir, staticDir, {
    recursive: true,
    filter: (source) => source !== join(distDir, "index.html") && !basename(source).startsWith("."),
  });
  for (const locale of LOCALES) {
    await writeFile(join(staticDir, `${locale}.html`), renderLocalePage(template, locale, siteUrl));
  }
  const generated = {
    "robots.txt": renderRobotsTxt(siteUrl),
    "sitemap.xml": renderSitemapXml(siteUrl),
  };
  for (const [name, body] of Object.entries(generated)) {
    const path = join(staticDir, name);
    if (!(await exists(path))) await writeFile(path, body);
  }
}

export function outputConfig(production: boolean): OutputConfig {
  return {
    version: 3,
    routes: outputRoutes(production),
    overrides: Object.fromEntries(
      LOCALES.map((locale) => [
        `${locale}.html`,
        { path: locale, contentType: "text/html; charset=utf-8" },
      ]),
    ),
  };
}

async function writeFunction(): Promise<void> {
  await build({
    entryPoints: ["apps/api/src/vercel.ts"],
    outfile: join(FUNCTION_DIR, "index.mjs"),
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node22",
    sourcemap: true,
    logLevel: "warning",
    // Lets bundled CommonJS dependencies `require` Node built-ins from an ES module.
    banner: {
      js: "import { createRequire } from 'node:module';const require = createRequire(import.meta.url);",
    },
  });
  await writeFile(
    join(FUNCTION_DIR, ".vc-config.json"),
    JSON.stringify(
      {
        runtime: NODE_RUNTIME,
        handler: "index.mjs",
        launcherType: "Nodejs",
        shouldAddHelpers: false,
      },
      null,
      2,
    ),
  );
}

async function main(): Promise<void> {
  const config = loadConfig(process.env);
  await rm(OUTPUT_DIR, { recursive: true, force: true });

  await writeStatic(WEB_DIST, STATIC_DIR, config.siteUrl);
  await writeFunction();
  const output = outputConfig(config.appEnv === "production");
  await writeFile(join(OUTPUT_DIR, "config.json"), JSON.stringify(output, null, 2));
  console.log(`Build output written to ${OUTPUT_DIR} (site URL ${config.siteUrl})`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    await main();
  } catch (error) {
    console.error(error instanceof ConfigError || error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
