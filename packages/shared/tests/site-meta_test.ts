import { assert } from "@std/assert";
import { LOCALES, SITE_META } from "../mod.ts";

Deno.test("every locale has a non-empty title and description", () => {
  for (const locale of LOCALES) {
    const { title, description } = SITE_META[locale];
    assert(title.trim().length > 0, `${locale} title`);
    assert(description.trim().length > 0, `${locale} description`);
  }
});
