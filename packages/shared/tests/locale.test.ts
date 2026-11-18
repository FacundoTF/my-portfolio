import { expect, test } from "vitest";
import { DEFAULT_LOCALE, isLocale, LOCALES } from "../mod.ts";

test("isLocale accepts every supported locale", () => {
  for (const locale of LOCALES) {
    expect(isLocale(locale)).toEqual(true);
  }
});

test("isLocale rejects unsupported and non-string values", () => {
  for (const value of ["fr", "EN", "", "es-AR", null, undefined, 1, {}]) {
    expect(isLocale(value)).toEqual(false);
  }
});

test("the default locale is supported", () => {
  expect(isLocale(DEFAULT_LOCALE)).toEqual(true);
});
