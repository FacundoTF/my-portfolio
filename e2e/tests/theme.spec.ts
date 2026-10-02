import { expect, test } from "@playwright/test";
import { COPY, openSite } from "../support/site.ts";

test.describe("theme", () => {
  test.use({ colorScheme: "light" });

  test("the toggle switches the theme and the choice survives a reload", async ({ page }) => {
    await openSite(page, "en");
    const html = page.locator("html");
    const toggle = page.getByRole("button", { name: COPY.en.themeToggle });

    await expect(html).toHaveAttribute("data-theme", "light");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");

    await toggle.click();
    await expect(html).toHaveAttribute("data-theme", "dark");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");

    await page.reload();
    await expect(html).toHaveAttribute("data-theme", "dark");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");

    await toggle.click();
    await expect(html).toHaveAttribute("data-theme", "light");
    await page.reload();
    await expect(html).toHaveAttribute("data-theme", "light");
  });

  test("without a saved choice the system preference decides", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await openSite(page, "es");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});
