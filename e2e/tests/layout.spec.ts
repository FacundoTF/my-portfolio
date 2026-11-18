import { expect, test } from "@playwright/test";
import { effectiveOpacity, type Locale, openSite } from "../support/site.ts";

test.describe("responsive layout", () => {
  for (const locale of ["es", "en"] as const satisfies readonly Locale[]) {
    test(`the page does not scroll horizontally (${locale})`, async ({ page }) => {
      await openSite(page, locale);
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });
  }
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("revealed content is visible without scrolling it into view", async ({ page }) => {
    await openSite(page, "en");
    // The last quest sits far below the fold and would still be hidden if it waited for a scroll.
    const lastQuest = page.locator(".quest-log__item").last().locator(".quest");
    await expect(lastQuest).toBeAttached();
    expect(await page.evaluate(() => globalThis.scrollY)).toBe(0);
    expect(await effectiveOpacity(lastQuest)).toBe(1);
  });
});

test.describe("regular motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("content below the fold starts hidden and appears once scrolled into view", async ({
    page,
  }) => {
    await openSite(page, "en");
    const lastQuest = page.locator(".quest-log__item").last().locator(".quest");
    expect(await effectiveOpacity(lastQuest)).toBeLessThan(1);

    await lastQuest.scrollIntoViewIfNeeded();
    await expect.poll(() => effectiveOpacity(lastQuest)).toBe(1);
  });
});
