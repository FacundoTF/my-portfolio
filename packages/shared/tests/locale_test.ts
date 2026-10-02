import { assertEquals } from "@std/assert";
import { DEFAULT_LOCALE, isLocale, LOCALES } from "../mod.ts";

Deno.test("isLocale accepts every supported locale", () => {
  for (const locale of LOCALES) {
    assertEquals(isLocale(locale), true);
  }
});

Deno.test("isLocale rejects unsupported and non-string values", () => {
  for (const value of ["fr", "EN", "", "es-AR", null, undefined, 1, {}]) {
    assertEquals(isLocale(value), false);
  }
});

Deno.test("the default locale is supported", () => {
  assertEquals(isLocale(DEFAULT_LOCALE), true);
});
