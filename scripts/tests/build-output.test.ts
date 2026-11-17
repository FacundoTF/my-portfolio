import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { getRequestListener } from "@hono/node-server";
import { SITE_META } from "@portfolio/shared";
import { afterAll, beforeAll, expect, test } from "vitest";
import { loadConfig } from "../../apps/api/src/shared/config/env.ts";
import { createApp } from "../../apps/api/src/shared/http/app.ts";
import { silentLogger } from "../../apps/api/src/shared/http/logger.ts";
import { createWebRouter, webNotFound } from "../../apps/api/src/shared/http/web/web-router.ts";
import { outputConfig, writeStatic } from "../build-output.ts";
import { createOutputHandler } from "../serve-output.ts";

/**
 * Builds the static output from a fixture Vite build and serves it through the same routing
 * interpreter `npm start` and the e2e suite use, with the real web router as the function.
 */

const SITE_URL = "https://portfolio.example.com";

const INDEX_HTML = `<!doctype html>
<html lang="en">
  <head>
    <title>Default</title>
    <meta name="description" content="Default." />
    <script src="/theme-init.js"></script>
    <script type="module" crossorigin src="/assets/index-abc123.js"></script>
  </head>
  <body><div id="root"></div></body>
</html>`;

let root: string;
const servers: Record<"development" | "production", { server: Server; url: string }> = {} as never;

async function writeFixture(files: Record<string, string>): Promise<void> {
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), content);
  }
}

async function start(production: boolean): Promise<{ server: Server; url: string }> {
  const app = createApp({
    config: loadConfig({ APP_ENV: "test" }),
    routers: [createWebRouter()],
    logger: silentLogger,
    pageNotFound: webNotFound,
  });
  const handler = createOutputHandler(
    join(root, "static"),
    outputConfig(production),
    getRequestListener(app.fetch),
  );
  const server = createServer((req, res) => void handler(req, res));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
}

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "build-output-"));
  await writeFixture({
    "dist/index.html": INDEX_HTML,
    "dist/assets/index-abc123.js": "console.log('app');",
    "dist/assets/style-def456.css": "body{margin:0}",
    "dist/theme-init.js": "// theme",
    "dist/favicon.svg": "<svg xmlns='http://www.w3.org/2000/svg'/>",
    "dist/.env": "TOKEN=leak",
    "dist/folder/data.bin": "x",
    "secret.txt": "top secret",
  });
  await writeStatic(join(root, "dist"), join(root, "static"), SITE_URL);
  servers.development = await start(false);
  servers.production = await start(true);
});

afterAll(async () => {
  for (const { server } of Object.values(servers)) server.close();
  await rm(root, { recursive: true, force: true });
});

const request = (path: string, init?: RequestInit, env: keyof typeof servers = "development") =>
  fetch(`${servers[env].url}${path}`, { redirect: "manual", ...init });

function expectSecurityHeaders(response: Response, context: string): void {
  expect(response.headers.get("content-security-policy"), context).toContain("script-src 'self'");
  expect(response.headers.get("x-content-type-options"), context).toEqual("nosniff");
}

test("/es and /en serve the localized shell", async () => {
  for (const locale of ["es", "en"] as const) {
    const response = await request(`/${locale}`);
    const html = await response.text();

    expect(response.status, locale).toEqual(200);
    expect(response.headers.get("content-type")).toEqual("text/html; charset=utf-8");
    expect(response.headers.get("cache-control")).toEqual("no-cache");
    expect(response.headers.get("content-language")).toEqual(locale);
    expectSecurityHeaders(response, locale);
    expect(html).toContain(`<html lang="${locale}">`);
    expect(html).toContain(`<title>${SITE_META[locale].title}</title>`);
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}/${locale}" />`);
    expect(html).toContain(`hreflang="x-default" href="${SITE_URL}/"`);
    expect(html).toContain('<script type="module" crossorigin src="/assets/index-abc123.js">');
  }
});

test("a trailing slash on a locale page redirects to the canonical path", async () => {
  const response = await request("/en/");

  expect(response.status).toEqual(308);
  expect(response.headers.get("location")).toEqual("/en");
});

test("/ is answered by the function with the locale redirect", async () => {
  const response = await request("/", { headers: { "Accept-Language": "es-AR" } });

  expect(response.status).toEqual(302);
  expect(response.headers.get("location")).toEqual("/es");
});

test("HEAD on a locale page answers with the GET headers", async () => {
  const response = await request("/es", { method: "HEAD" });

  expect(response.status).toEqual(200);
  expect(response.headers.get("cache-control")).toEqual("no-cache");
});

test("hashed assets are immutable and typed", async () => {
  const js = await request("/assets/index-abc123.js");
  expect(js.status).toEqual(200);
  expect(js.headers.get("cache-control")).toEqual("public, max-age=31536000, immutable");
  expect(js.headers.get("content-type")).toContain("javascript");
  expectSecurityHeaders(js, "asset");
  expect(await js.text()).toEqual("console.log('app');");

  const css = await request("/assets/style-def456.css");
  expect(css.headers.get("content-type")).toContain("text/css");
});

test("traversal, dotfiles, directories and the raw template are a 404 page", async () => {
  const paths = [
    "/../secret.txt",
    "/%2e%2e/secret.txt",
    "/%2e%2e%2fsecret.txt",
    "/assets/..%2f..%2fsecret.txt",
    "/assets/%2e%2e/%2e%2e/secret.txt",
    "/.env",
    "/%2eenv",
    "/assets",
    "/assets/",
    "/folder/",
    "/index.html",
    "/es.html",
  ];
  for (const path of paths) {
    const response = await request(path);
    const body = await response.text();

    expect(response.status, path).toEqual(404);
    expect(body, path).not.toMatch(/top secret|TOKEN=|Default/);
  }
});

test("robots.txt and sitemap.xml are generated from the site URL", async () => {
  const robots = await request("/robots.txt");
  expect(robots.headers.get("content-type")).toContain("text/plain");
  expect(robots.headers.get("cache-control")).toEqual("public, max-age=3600");
  expect(await robots.text()).toEqual(
    `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
  );

  const sitemap = await request("/sitemap.xml");
  const xml = await sitemap.text();
  expect(sitemap.headers.get("content-type")).toContain("application/xml");
  expect(xml).toContain(`<loc>${SITE_URL}/es</loc>`);
  expect(xml.match(/<url>/g)).toHaveLength(2);
  expect(xml).toContain(`<xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}/"/>`);
});

test("a robots.txt shipped in the build wins over the generated one", async () => {
  const dir = await mkdtemp(join(tmpdir(), "build-output-robots-"));
  try {
    await mkdir(join(dir, "dist"));
    await writeFile(join(dir, "dist/index.html"), INDEX_HTML);
    await writeFile(join(dir, "dist/robots.txt"), "User-agent: *\nDisallow: /\n");
    await writeStatic(join(dir, "dist"), join(dir, "static"), SITE_URL);

    expect(await readFile(join(dir, "static/robots.txt"), "utf8")).toEqual(
      "User-agent: *\nDisallow: /\n",
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("a build without the localizable tags is rejected", async () => {
  const dir = await mkdtemp(join(tmpdir(), "build-output-bad-"));
  try {
    await mkdir(join(dir, "dist"));
    await writeFile(join(dir, "dist/index.html"), "<html><head></head></html>");

    await expect(writeStatic(join(dir, "dist"), join(dir, "static"), SITE_URL)).rejects.toThrow(
      "<html lang>",
    );
    await expect(writeStatic(join(dir, "missing"), join(dir, "static"), SITE_URL)).rejects.toThrow(
      "no web build found",
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("production adds HSTS to pages, static files and the 404 page", async () => {
  for (const path of ["/es", "/favicon.svg", "/nope"]) {
    const response = await request(path, undefined, "production");
    expect(response.headers.get("strict-transport-security"), path).toContain("max-age=");
  }
  expect((await request("/es")).headers.get("strict-transport-security")).toEqual(null);
});
