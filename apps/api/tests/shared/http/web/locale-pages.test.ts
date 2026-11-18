import { SITE_META } from "@portfolio/shared";
import { expect, test } from "vitest";
import { escapeHtml } from "../../../../src/shared/http/web/html.ts";
import { assertTemplate, renderLocalePage } from "../../../../src/shared/http/web/locale-pages.ts";
import { thrownBy } from "../../../support/errors.ts";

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

const SITE_URL = "https://portfolio.example.com";

test("escapeHtml escapes markup and quote characters", () => {
  expect(escapeHtml(`<a href="x">Tom & 'Jerry'</a>`)).toEqual(
    "&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;",
  );
  expect(escapeHtml("plain")).toEqual("plain");
});

test("renderLocalePage localizes lang, title and description", () => {
  const html = renderLocalePage(TEMPLATE, "es", SITE_URL);

  expect(html).toContain('<html lang="es">');
  expect(html).toContain(`<title>${escapeHtml(SITE_META.es.title)}</title>`);
  expect(html).toContain(
    `<meta name="description" content="${escapeHtml(SITE_META.es.description)}" />`,
  );
  expect(!html.includes("Default title") && !html.includes("Default description")).toBeTruthy();
  expect(html).toContain('<script src="/theme-init.js"></script>');
});

test("renderLocalePage adds canonical, hreflang, Open Graph and Twitter tags", () => {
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
  for (const tag of expected) expect(html).toContain(tag);
  expect(!html.includes("og:image")).toBeTruthy();
});

test("renderLocalePage points the English page at /en with an es alternate", () => {
  const html = renderLocalePage(TEMPLATE, "en", SITE_URL);

  expect(html).toContain('<html lang="en">');
  expect(html).toContain(`<link rel="canonical" href="${SITE_URL}/en" />`);
  expect(html).toContain('<meta property="og:locale" content="en_US" />');
  expect(html).toContain('<meta property="og:locale:alternate" content="es_ES" />');
});

test("renderLocalePage escapes injected values and never adds scripts", () => {
  const meta = { title: `A <b> & "c"`, description: `It's $& <script>alert(1)</script>` };
  const html = renderLocalePage(TEMPLATE, "en", `${SITE_URL}/?a="1"`, meta);

  expect(html).toContain("<title>A &lt;b&gt; &amp; &quot;c&quot;</title>");
  expect(html).toContain("It&#39;s $&amp; &lt;script&gt;alert(1)&lt;/script&gt;");
  expect(html).toContain("?a=&quot;1&quot;/en");
  expect(!html.includes("<script>alert")).toBeTruthy();
  expect(html.match(/<script/g)?.length, "only the template's own script tag").toEqual(1);
});

test("assertTemplate rejects a shell without the localizable tags", () => {
  assertTemplate(TEMPLATE);
  thrownBy(() => assertTemplate("<html><head></head></html>"), Error, "<html lang>");
  thrownBy(() => assertTemplate(TEMPLATE.replace(/<title>.*<\/title>/, "")), Error, "<title>");
  thrownBy(
    () => assertTemplate(TEMPLATE.replace('name="description"', 'name="other"')),
    Error,
    "description",
  );
});
