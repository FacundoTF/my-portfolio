import { expect, test } from "@playwright/test";
import { blockingViolations, type Locale, openSite } from "../support/site.ts";

for (const locale of ["es", "en"] as const satisfies readonly Locale[]) {
  for (const theme of ["light", "dark"] as const) {
    test.describe(`axe on /${locale} (${theme} theme)`, () => {
      test.use({ colorScheme: theme, reducedMotion: "reduce" });

      test("has no serious or critical WCAG A/AA violations", async ({ page }) => {
        await openSite(page, locale);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        // Reduced motion renders every section in its final state, so axe sees real contrast.
        expect(await blockingViolations(page)).toEqual([]);
      });
    });
  }
}

test("the scan reports a violation when one exists", async ({ page }) => {
  await openSite(page, "en");
  await page.evaluate(() => document.body.append(document.createElement("button")));
  const violations = await blockingViolations(page);
  expect(violations.map((violation) => violation.id)).toContain("button-name");
});
