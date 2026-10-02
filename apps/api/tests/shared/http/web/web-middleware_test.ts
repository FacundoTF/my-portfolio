import type { ApiErrorBody } from "@portfolio/shared";
import { SITE_META } from "@portfolio/shared";
import { assert, assertEquals, assertRejects, assertStringIncludes } from "@std/assert";
import { ConfigError, loadConfig } from "../../../../src/shared/config/env.ts";
import { createApp } from "../../../../src/shared/http/app.ts";
import type { Logger } from "../../../../src/shared/http/logger.ts";
import { silentLogger } from "../../../../src/shared/http/logger.ts";
import { loadWebMiddleware } from "../../../../src/shared/http/web/web-middleware.ts";

const SITE_URL = "https://portfolio.deno.dev";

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

/** Fixture build: `<root>/dist` plus a sibling `<root>/secret.txt` that must stay unreachable. */
async function withFixture(
  run: (distDir: string) => Promise<void>,
  extra: Record<string, string> = {},
): Promise<void> {
  const root = await Deno.makeTempDir({ prefix: "web-dist-" });
  try {
    const dist = `${root}/dist`;
    await Deno.mkdir(`${dist}/assets`, { recursive: true });
    await Deno.mkdir(`${dist}/folder`);
    const files: Record<string, string> = {
      "dist/index.html": INDEX_HTML,
      "dist/assets/index-abc123.js": "console.log('app');",
      "dist/assets/style-def456.css": "body{margin:0}",
      "dist/theme-init.js": "// theme",
      "dist/favicon.svg": "<svg xmlns='http://www.w3.org/2000/svg'/>",
      "dist/.env": "TOKEN=leak",
      "dist/folder/data.bin": "x",
      "secret.txt": "top secret",
      ...extra,
    };
    for (const [path, content] of Object.entries(files)) {
      await Deno.writeTextFile(`${root}/${path}`, content);
    }
    await run(dist);
  } finally {
    await Deno.remove(root, { recursive: true });
  }
}

async function appFor(distDir: string, env: Record<string, string> = {}) {
  const config = loadConfig({ APP_ENV: "test", SITE_URL, WEB_DIST_DIR: distDir, ...env });
  const web = await loadWebMiddleware({
    distDir,
    siteUrl: config.siteUrl,
    production: config.appEnv === "production",
    logger: silentLogger,
  });
  return createApp({ config, web, logger: silentLogger });
}

async function request(
  distDir: string,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const response = await (await appFor(distDir)).handle(
    new Request(`http://localhost${path}`, init),
  );
  assert(response);
  return response;
}

function assertSecurityHeaders(response: Response, context: string): void {
  assertStringIncludes(
    response.headers.get("content-security-policy") ?? "",
    "script-src 'self'",
    context,
  );
  assertEquals(response.headers.get("x-content-type-options"), "nosniff", context);
}

Deno.test("GET / redirects by Accept-Language, keeping the query string", async () => {
  await withFixture(async (dist) => {
    const cases: Array<[string | null, string]> = [
      ["es-AR,es;q=0.9", "/es"],
      ["en-US", "/en"],
      ["fr", "/en"],
      [null, "/en"],
      ["en;q=0.4, es;q=0.8", "/es"],
    ];
    for (const [acceptLanguage, location] of cases) {
      const headers: Record<string, string> = acceptLanguage === null
        ? {}
        : { "Accept-Language": acceptLanguage };
      const response = await request(dist, "/", { headers });

      assertEquals(response.status, 302, String(acceptLanguage));
      assertEquals(response.headers.get("location"), location, String(acceptLanguage));
      assertEquals(response.headers.get("vary"), "Accept-Language");
      assertEquals(response.headers.get("cache-control"), "no-store");
      assertSecurityHeaders(response, "redirect");
      await response.body?.cancel();
    }

    const withQuery = await request(dist, "/?utm_source=cv&x=1", {
      headers: { "Accept-Language": "es" },
    });
    assertEquals(withQuery.headers.get("location"), "/es?utm_source=cv&x=1");
    await withQuery.body?.cancel();
  });
});

Deno.test("/es and /en/ serve the localized shell", async () => {
  await withFixture(async (dist) => {
    for (const [path, locale] of [["/es", "es"], ["/en/", "en"], ["/es/", "es"]] as const) {
      const response = await request(dist, path);
      const html = await response.text();

      assertEquals(response.status, 200, path);
      assertEquals(response.headers.get("content-type"), "text/html; charset=UTF-8");
      assertEquals(response.headers.get("cache-control"), "no-cache");
      assertEquals(response.headers.get("content-language"), locale);
      assertSecurityHeaders(response, path);
      assertStringIncludes(html, `<html lang="${locale}">`);
      assertStringIncludes(html, `<title>${SITE_META[locale].title}</title>`);
      assertStringIncludes(html, `content="${SITE_META[locale].description}"`);
      assertStringIncludes(html, `<link rel="canonical" href="${SITE_URL}/${locale}" />`);
      assertStringIncludes(html, `hreflang="x-default" href="${SITE_URL}/"`);
      assertStringIncludes(html, `<meta property="og:url" content="${SITE_URL}/${locale}" />`);
      assertStringIncludes(
        html,
        '<script type="module" crossorigin src="/assets/index-abc123.js">',
      );
    }
  });
});

Deno.test("HEAD on a locale page answers with the GET headers", async () => {
  await withFixture(async (dist) => {
    const response = await request(dist, "/es", { method: "HEAD" });

    assertEquals(response.status, 200);
    assertEquals(response.headers.get("content-type"), "text/html; charset=UTF-8");
    assertEquals(response.headers.get("cache-control"), "no-cache");
  });
});

Deno.test("hashed assets are immutable and typed", async () => {
  await withFixture(async (dist) => {
    const js = await request(dist, "/assets/index-abc123.js");
    assertEquals(js.status, 200);
    assertEquals(js.headers.get("cache-control"), "public, max-age=31536000, immutable");
    assertStringIncludes(js.headers.get("content-type") ?? "", "javascript");
    assertSecurityHeaders(js, "asset");
    assertEquals(await js.text(), "console.log('app');");

    const css = await request(dist, "/assets/style-def456.css");
    assertStringIncludes(css.headers.get("content-type") ?? "", "text/css");
    await css.body?.cancel();
  });
});

Deno.test("other static files are cached for an hour", async () => {
  await withFixture(async (dist) => {
    const icon = await request(dist, "/favicon.svg");
    assertEquals(icon.status, 200);
    assertEquals(icon.headers.get("cache-control"), "public, max-age=3600");
    assertStringIncludes(icon.headers.get("content-type") ?? "", "image/svg+xml");
    await icon.body?.cancel();

    const theme = await request(dist, "/theme-init.js");
    assertEquals(theme.headers.get("cache-control"), "public, max-age=3600");
    await theme.body?.cancel();

    const unknownType = await request(dist, "/folder/data.bin");
    assertEquals(unknownType.status, 200);
    assertEquals(unknownType.headers.get("content-type"), "application/octet-stream");
    await unknownType.body?.cancel();
  });
});

Deno.test("HEAD on a static file answers with the GET headers", async () => {
  await withFixture(async (dist) => {
    const response = await request(dist, "/assets/index-abc123.js", { method: "HEAD" });

    assertEquals(response.status, 200);
    assertEquals(response.headers.get("cache-control"), "public, max-age=31536000, immutable");
  });
});

Deno.test("traversal, dotfiles, directories and the raw template are 404", async () => {
  await withFixture(async (dist) => {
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
    ];
    for (const path of paths) {
      const response = await request(dist, path);
      const body = await response.text();

      assertEquals(response.status, 404, path);
      assert(!body.includes("top secret") && !body.includes("TOKEN="), path);
      assert(!body.includes("Default"), `${path} must not leak the raw template`);
    }
  });
});

Deno.test("robots.txt and sitemap.xml are generated from the site URL", async () => {
  await withFixture(async (dist) => {
    const robots = await request(dist, "/robots.txt");
    assertEquals(robots.status, 200);
    assertStringIncludes(robots.headers.get("content-type") ?? "", "text/plain");
    assertEquals(
      await robots.text(),
      `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
    );

    const sitemap = await request(dist, "/sitemap.xml");
    const xml = await sitemap.text();
    assertEquals(sitemap.status, 200);
    assertStringIncludes(sitemap.headers.get("content-type") ?? "", "application/xml");
    assertStringIncludes(xml, `<loc>${SITE_URL}/es</loc>`);
    assertStringIncludes(xml, `<loc>${SITE_URL}/en</loc>`);
    assertEquals(xml.match(/<url>/g)?.length, 2);
    assertStringIncludes(
      xml,
      `<xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}/en"/>`,
    );
    assertStringIncludes(
      xml,
      `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}/"/>`,
    );
  });
});

Deno.test("a robots.txt shipped in the build wins over the generated one", async () => {
  await withFixture(async (dist) => {
    const response = await request(dist, "/robots.txt");
    assertEquals(await response.text(), "User-agent: *\nDisallow: /\n");
  }, { "dist/robots.txt": "User-agent: *\nDisallow: /\n" });
});

Deno.test("unknown paths get a localized 404 page that links to both locales", async () => {
  await withFixture(async (dist) => {
    const es = await request(dist, "/nope", { headers: { "Accept-Language": "es" } });
    const html = await es.text();
    assertEquals(es.status, 404);
    assertEquals(es.headers.get("content-type"), "text/html; charset=UTF-8");
    assertEquals(es.headers.get("vary"), "Accept-Language");
    assertSecurityHeaders(es, "404 page");
    assertStringIncludes(html, '<html lang="es">');
    assertStringIncludes(html, "Página no encontrada");
    assertStringIncludes(html, 'href="/es"');
    assertStringIncludes(html, 'href="/en"');
    assert(!html.includes("<script"));

    const en = await request(dist, "/es/nested/path");
    assertEquals(en.status, 404);
    assertStringIncludes(await en.text(), "Page not found");
  });
});

Deno.test("non-GET requests outside /api are 405 with Allow", async () => {
  await withFixture(async (dist) => {
    for (const path of ["/", "/es", "/robots.txt", "/nope"]) {
      const response = await request(dist, path, { method: "POST" });
      const body = await response.json() as ApiErrorBody;

      assertEquals(response.status, 405, path);
      assertEquals(response.headers.get("allow"), "GET, HEAD", path);
      assertEquals(body.error.code, "method_not_allowed", path);
    }
  });
});

Deno.test("/api behaviour is unchanged: JSON 404 and health", async () => {
  await withFixture(async (dist) => {
    const unknown = await request(dist, "/api/unknown");
    const body = await unknown.json() as ApiErrorBody;
    assertEquals(unknown.status, 404);
    assertEquals(body.error.code, "not_found");
    assertEquals(unknown.headers.get("content-type"), "application/json; charset=UTF-8");

    const health = await request(dist, "/api/health");
    assertEquals(await health.json(), { status: "ok" });
  });
});

Deno.test("production adds HSTS to HTML and static responses", async () => {
  await withFixture(async (dist) => {
    const app = await appFor(dist, {
      APP_ENV: "production",
      RESEND_API_KEY: "re_dummy",
      GITHUB_USERNAME: "octocat",
    });
    for (const path of ["/es", "/favicon.svg", "/nope"]) {
      const response = await app.handle(new Request(`http://localhost${path}`));
      assert(response);
      assertStringIncludes(response.headers.get("strict-transport-security") ?? "", "max-age=");
      await response.body?.cancel();
    }
  });
});

Deno.test("a missing build in development keeps the API up and explains the 404", async () => {
  const missing = `${await Deno.makeTempDir({ prefix: "web-missing-" })}/dist`;
  const warnings: string[] = [];
  const logger: Logger = { ...silentLogger, warn: (message) => warnings.push(message) };
  try {
    const config = loadConfig({ APP_ENV: "development", WEB_DIST_DIR: missing });
    const web = await loadWebMiddleware({
      distDir: missing,
      siteUrl: config.siteUrl,
      production: false,
      logger,
    });
    const app = createApp({ config, web, logger: silentLogger });

    const health = await app.handle(new Request("http://localhost/api/health"));
    assert(health);
    assertEquals(health.status, 200);
    await health.body?.cancel();

    const page = await app.handle(new Request("http://localhost/es"));
    assert(page);
    assertEquals(page.status, 404);
    assertStringIncludes(await page.text(), "deno task build");

    assertEquals(warnings.length, 1);
    assertStringIncludes(warnings[0] ?? "", "index.html");
  } finally {
    await Deno.remove(missing.replace(/\/dist$/, ""), { recursive: true });
  }
});

Deno.test("a missing or unusable build in production fails fast with a ConfigError", async () => {
  const options = { siteUrl: SITE_URL, production: true, logger: silentLogger };

  const missing = await assertRejects(
    () => loadWebMiddleware({ ...options, distDir: "/nonexistent/dist" }),
    ConfigError,
  );
  assertEquals(missing.variables, ["WEB_DIST_DIR"]);
  assertStringIncludes(missing.message, "deno task build");

  await withFixture(async (dist) => {
    const unusable = await assertRejects(
      () => loadWebMiddleware({ ...options, distDir: dist }),
      ConfigError,
    );
    assertStringIncludes(unusable.message, "to localize");
  }, { "dist/index.html": "<html lang='en'><head></head></html>" });
});
