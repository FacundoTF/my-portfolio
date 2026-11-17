import { expect, test } from "@playwright/test";
import { COPY, type Locale, openSite } from "../support/site.ts";

test.describe("language", () => {
  for (const [browserLocale, locale] of [
    ["es-AR", "es"],
    ["en-US", "en"],
  ] as const) {
    test.describe(`browser language ${browserLocale}`, () => {
      test.use({ locale: browserLocale });

      test(`/ redirects to /${locale} with matching lang and title`, async ({ page }) => {
        await page.goto("/");
        await expect(page).toHaveURL(new RegExp(`/${locale}$`));
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await expect(page).toHaveTitle(COPY[locale].title);
      });
    });
  }

  test("the server injects lang and title before any script runs", async ({ request }) => {
    for (const locale of ["es", "en"] as const) {
      const html = await (await request.get(`/${locale}`)).text();
      expect(html).toContain(`<html lang="${locale}"`);
      expect(html).toContain(`<title>${COPY[locale].title}</title>`);
    }
  });

  test("the switch updates URL, lang, title and content", async ({ page }) => {
    await openSite(page, "es");

    await page.getByRole("button", { name: "English", exact: true }).click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page).toHaveTitle(COPY.en.title);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(COPY.en.headings.hero);
    await expect(page.getByRole("button", { name: "English", exact: true })).toHaveAttribute(
      "aria-current",
      "true",
    );

    await page.getByRole("button", { name: "Español", exact: true }).click();
    await expect(page).toHaveURL(/\/es$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "es" satisfies Locale);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(COPY.es.headings.hero);
  });
});
