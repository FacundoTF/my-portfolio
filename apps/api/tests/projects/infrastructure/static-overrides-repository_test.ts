import { assertEquals, assertThrows } from "@std/assert";
import bundledOverrides from "../../../content/project-overrides.json" with { type: "json" };
import {
  parseProjectOverrides,
  StaticOverridesRepository,
} from "../../../src/projects/infrastructure/static-overrides-repository.ts";

Deno.test("accepts an empty object and a fully populated file", () => {
  assertEquals(parseProjectOverrides({}), {});

  const full = {
    alpha: {
      description: { es: "Hola", en: "Hello" },
      homepageUrl: "https://alpha.dev",
      order: 1,
      hidden: false,
    },
    beta: { homepageUrl: null },
    gamma: {},
  };
  assertEquals(parseProjectOverrides(full), full);
});

Deno.test("rejects invalid content and names the offending paths", () => {
  const invalid: unknown[] = [
    [],
    { alpha: { description: { fr: "Bonjour" } } },
    { alpha: { description: { en: "" } } },
    { alpha: { homepageUrl: "javascript:alert(1)" } },
    { alpha: { order: "first" } },
    { alpha: { hidden: "yes" } },
    { alpha: { unknown: true } },
    { alpha: "text" },
  ];
  for (const raw of invalid) {
    assertThrows(() => parseProjectOverrides(raw), Error, "Invalid project overrides");
  }

  assertThrows(
    () => parseProjectOverrides({ alpha: { order: "first" } }),
    Error,
    "alpha.order",
  );
});

Deno.test("the repository loads the bundled file and fails fast on bad input", async () => {
  assertEquals(await new StaticOverridesRepository().findAll(), bundledOverrides);
  assertEquals(
    await new StaticOverridesRepository({ alpha: { hidden: true } }).findAll(),
    { alpha: { hidden: true } },
  );
  assertThrows(() => new StaticOverridesRepository({ alpha: { order: "x" } }), Error);
});
