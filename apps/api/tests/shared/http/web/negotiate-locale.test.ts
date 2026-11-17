import { expect, test } from "vitest";
import { negotiateLocale } from "../../../../src/shared/http/web/negotiate-locale.ts";

test("negotiateLocale matches the primary subtag", () => {
  expect(negotiateLocale("es-AR,es;q=0.9")).toEqual("es");
  expect(negotiateLocale("en-US")).toEqual("en");
  expect(negotiateLocale("ES-ar")).toEqual("es");
});

test("negotiateLocale honours q-values over header order", () => {
  expect(negotiateLocale("en;q=0.5, es;q=0.8")).toEqual("es");
  expect(negotiateLocale("fr, es;q=0.4, en;q=0.2")).toEqual("es");
  expect(negotiateLocale("es;q=0.8, en")).toEqual("en");
});

test("negotiateLocale keeps header order for equal weights", () => {
  expect(negotiateLocale("es, en")).toEqual("es");
  expect(negotiateLocale("en, es")).toEqual("en");
});

test("negotiateLocale falls back to the default locale", () => {
  for (const header of [null, "", "fr", "fr-CA, de;q=0.8", "*", "es;q=0", "es;q=oops"]) {
    expect(negotiateLocale(header), String(header)).toEqual("en");
  }
});
