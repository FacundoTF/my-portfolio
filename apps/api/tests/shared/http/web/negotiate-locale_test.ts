import { assertEquals } from "@std/assert";
import { negotiateLocale } from "../../../../src/shared/http/web/negotiate-locale.ts";

Deno.test("negotiateLocale matches the primary subtag", () => {
  assertEquals(negotiateLocale("es-AR,es;q=0.9"), "es");
  assertEquals(negotiateLocale("en-US"), "en");
  assertEquals(negotiateLocale("ES-ar"), "es");
});

Deno.test("negotiateLocale honours q-values over header order", () => {
  assertEquals(negotiateLocale("en;q=0.5, es;q=0.8"), "es");
  assertEquals(negotiateLocale("fr, es;q=0.4, en;q=0.2"), "es");
  assertEquals(negotiateLocale("es;q=0.8, en"), "en");
});

Deno.test("negotiateLocale keeps header order for equal weights", () => {
  assertEquals(negotiateLocale("es, en"), "es");
  assertEquals(negotiateLocale("en, es"), "en");
});

Deno.test("negotiateLocale falls back to the default locale", () => {
  for (const header of [null, "", "fr", "fr-CA, de;q=0.8", "*", "es;q=0", "es;q=oops"]) {
    assertEquals(negotiateLocale(header), "en", String(header));
  }
});
