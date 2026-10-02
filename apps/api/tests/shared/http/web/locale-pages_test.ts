import { SITE_META } from "@portfolio/shared";
import { assert, assertEquals, assertStringIncludes, assertThrows } from "@std/assert";
import { escapeHtml } from "../../../../src/shared/http/web/html.ts";
import { assertTemplate, renderLocalePage } from "../../../../src/shared/http/web/locale-pages.ts";

const TEMPLATE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Default title</title>
    <meta name="description"
      content="Default description." />
    <script src="/theme-init.js"></script>
  </head>
  <body><div id="root"></div></body>
</html>`;

const SITE_URL = "https://portfolio.deno.dev";

Deno.test("escapeHtml escapes markup and quote characters", () => {
  assertEquals(
    escapeHtml(`<a href="x">Tom & 'Jerry'</a>`),
    "&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;",
  );
  assertEquals(escapeHtml("plain"), "plain");
});

Deno.test("renderLocalePage localizes lang, title and description", () => {
  const html = renderLocalePage(TEMPLATE, "es", SITE_URL);

  assertStringIncludes(html, '<html lang="es">');
  assertStringIncludes(html, `<title>${escapeHtml(SITE_META.es.title)}</title>`);
  assertStringIncludes(
    html,
    `<meta name="description" content="${escapeHtml(SITE_META.es.description)}" />`,
  );
  assert(!html.includes("Default title") && !html.includes("Default description"));
  assertStringIncludes(html, '<script src="/theme-init.js"></script>');
});

Deno.test("renderLocalePage adds canonical, hreflang, Open Graph and Twitter tags", () => {
  const html = renderLocalePage(TEMPLATE, "es", SITE_URL);
  const expected = [
    `<link rel="canonical" href="${SITE_URL}/es" />`,
    `<link rel="alternate" hreflang="es" href="${SITE_URL}/es" />`,
    `<link rel="alternate" hreflang="en" href="${SITE_URL}/en" />`,
    `<link rel="alternate" hreflang="x-default" href="${SITE_URL}/" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="Facundo Farneda" />',
    `<meta property="og:title" content="${escapeHtml(SITE_META.es.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(SITE_META.es.description)}" />`,
    `<meta property="og:url" content="${SITE_URL}/es" />`,
    '<meta property="og:locale" content="es_ES" />',
    '<meta property="og:locale:alternate" content="en_US" />',
    '<meta name="twitter:card" content="summary" />',
    `<meta name="twitter:title" content="${escapeHtml(SITE_META.es.title)}" />`,
  ];
  for (const tag of expected) assertStringIncludes(html, tag);
  assert(!html.includes("og:image"));
});

Deno.test("renderLocalePage points the English page at /en with an es alternate", () => {
  const html = renderLocalePage(TEMPLATE, "en", SITE_URL);

  assertStringIncludes(html, '<html lang="en">');
  assertStringIncludes(html, `<link rel="canonical" href="${SITE_URL}/en" />`);
  assertStringIncludes(html, '<meta property="og:locale" content="en_US" />');
  assertStringIncludes(html, '<meta property="og:locale:alternate" content="es_ES" />');
});

Deno.test("renderLocalePage escapes injected values and never adds scripts", () => {
  const meta = { title: `A <b> & "c"`, description: `It's $& <script>alert(1)</script>` };
  const html = renderLocalePage(TEMPLATE, "en", `${SITE_URL}/?a="1"`, meta);

  assertStringIncludes(html, "<title>A &lt;b&gt; &amp; &quot;c&quot;</title>");
  assertStringIncludes(html, "It&#39;s $&amp; &lt;script&gt;alert(1)&lt;/script&gt;");
  assertStringIncludes(html, "?a=&quot;1&quot;/en");
  assert(!html.includes("<script>alert"));
  assertEquals(html.match(/<script/g)?.length, 1, "only the template's own script tag");
});

Deno.test("assertTemplate rejects a shell without the localizable tags", () => {
  assertTemplate(TEMPLATE);
  assertThrows(() => assertTemplate("<html><head></head></html>"), Error, "<html lang>");
  assertThrows(
    () => assertTemplate(TEMPLATE.replace(/<title>.*<\/title>/, "")),
    Error,
    "<title>",
  );
  assertThrows(
    () => assertTemplate(TEMPLATE.replace('name="description"', 'name="other"')),
    Error,
    "description",
  );
});
