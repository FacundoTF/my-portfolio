import { LOCALES, type Locale } from "@portfolio/shared";
import { escapeHtml } from "./html.ts";

const COPY: Readonly<Record<Locale, { title: string; message: string; label: string }>> = {
  en: {
    title: "Page not found",
    message: "This page does not exist. Pick a language to go back to the portfolio:",
    label: "English",
  },
  es: {
    title: "Página no encontrada",
    message: "Esta página no existe. Elegí un idioma para volver al portafolio:",
    label: "Español",
  },
};

const STYLE =
  "body{font-family:monospace;max-width:36rem;margin:4rem auto;padding:0 1rem;" +
  "background:#14121f;color:#f4efe4}a{color:inherit;font-size:1.25rem}";

/** Minimal 404 shell: no scripts, only an inline style the CSP already allows. */
export function renderNotFoundPage(locale: Locale): string {
  const { title, message } = COPY[locale];
  const links = LOCALES.map(
    (l) => `<li><a href="/${l}" hreflang="${l}">${COPY[l].label}</a></li>`,
  ).join("");
  return `<!doctype html>
<html lang="${locale}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>${escapeHtml(title)}</title>
    <style>${STYLE}</style>
  </head>
  <body>
    <main>
      <h1>404</h1>
      <p>${escapeHtml(message)}</p>
      <ul>${links}</ul>
    </main>
  </body>
</html>
`;
}
