import { expect, test } from "vitest";
import { LOCALES, SITE_META } from "../mod.ts";

test("every locale has a non-empty title and description", () => {
  for (const locale of LOCALES) {
    const { title, description } = SITE_META[locale];
    expect(title.trim().length > 0, `${locale} title`).toBeTruthy();
    expect(description.trim().length > 0, `${locale} description`).toBeTruthy();
  }
});
