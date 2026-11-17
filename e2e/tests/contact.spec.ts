import { expect, test } from "@playwright/test";
import { COPY, type Locale, openSite } from "../support/site.ts";

for (const locale of ["es", "en"] as const satisfies readonly Locale[]) {
  const copy = COPY[locale];

  test.describe(`contact (${locale})`, () => {
    test("submitting an empty form shows field errors and focuses the first one", async ({
      page,
    }) => {
      await openSite(page, locale);
      const contact = page.locator("section#contact");

      await contact.getByRole("button", { name: copy.submit }).click();

      await expect(contact.getByText(copy.nameTooShort)).toBeVisible();
      await expect(contact.getByText(copy.emailInvalid)).toBeVisible();
      await expect(contact.getByText(copy.messageTooShort)).toBeVisible();
      await expect(contact.getByRole("status")).toHaveText(copy.invalid);
      await expect(contact.getByLabel(copy.fields.name)).toBeFocused();
      await expect(contact.getByLabel(copy.fields.name)).toHaveAttribute("aria-invalid", "true");
    });

    test("a valid submission reaches the API and shows the success status", async ({ page }) => {
      await openSite(page, locale);
      const contact = page.locator("section#contact");
      await contact.getByLabel(copy.fields.name).fill("Ada Lovelace");
      await contact.getByLabel(copy.fields.email).fill("ada@example.com");
      await contact.getByLabel(copy.fields.message).fill("Hello, this is an end-to-end test.");

      const [response] = await Promise.all([
        page.waitForResponse((r) => r.url().endsWith("/api/contact")),
        contact.getByRole("button", { name: copy.submit }).click(),
      ]);

      expect(response.status()).toBe(202);
      await expect(contact.getByRole("status")).toHaveText(copy.success);
      await expect(contact.getByRole("status")).toBeFocused();
      await expect(contact.getByLabel(copy.fields.name)).toHaveCount(0);
    });

    test("the honeypot is not reachable with the keyboard", async ({ page }) => {
      await openSite(page, locale);
      const contact = page.locator("section#contact");
      const honeypot = contact.locator('input[name="website"]');
      await expect(honeypot).toHaveAttribute("tabindex", "-1");

      // Walk the tab order from the first field to the submit button.
      await contact.getByLabel(copy.fields.name).focus();
      const visited: string[] = [];
      for (let step = 0; step < 4; step++) {
        await page.keyboard.press("Tab");
        visited.push(
          await page.evaluate(() => {
            const active = document.activeElement;
            return active?.getAttribute("name") ?? active?.tagName.toLowerCase() ?? "";
          }),
        );
      }
      expect(visited).toContain("button");
      expect(visited).not.toContain("website");
      await expect(honeypot).not.toBeFocused();
    });
  });
}
