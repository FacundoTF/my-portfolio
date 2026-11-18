import { expect, test } from "@playwright/test";
import { COPY, type Locale, openSite, SECTIONS } from "../support/site.ts";

const GITHUB_PROFILE = "https://github.com/FacundoTF";

for (const locale of ["es", "en"] as const satisfies readonly Locale[]) {
  test.describe(`sections (${locale})`, () => {
    test("renders every section with its heading", async ({ page }) => {
      await openSite(page, locale);
      for (const id of SECTIONS) {
        const section = page.locator(`section#${id}`);
        await expect(section).toHaveCount(1);
        await expect(
          section.getByRole("heading", { name: COPY[locale].headings[id] }),
        ).toBeVisible();
      }
    });

    test("nav anchors jump to their section", async ({ page }) => {
      await openSite(page, locale);
      const nav = page.getByRole("navigation").first();

      await nav.getByRole("link", { name: COPY[locale].nav.contact }).click();
      await expect(page).toHaveURL(/#contact$/);
      await expect(page.locator("section#contact")).toBeInViewport();

      await nav.getByRole("link", { name: COPY[locale].nav.projects }).click();
      await expect(page).toHaveURL(/#projects$/);
      await expect(page.locator("section#projects")).toBeInViewport();
    });

    test("projects show the empty state linking to GitHub", async ({ page }) => {
      await openSite(page, locale);
      const link = page.locator("section#projects").getByRole("link", {
        name: new RegExp(COPY[locale].emptyProjects),
      });
      await expect(link).toHaveAttribute("href", GITHUB_PROFILE);
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noopener/);
    });
  });
}
