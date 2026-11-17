import { expect, test } from "vitest";
import bundledOverrides from "../../../content/project-overrides.json" with { type: "json" };
import {
  parseProjectOverrides,
  StaticOverridesRepository,
} from "../../../src/projects/infrastructure/static-overrides-repository.ts";
import { thrownBy } from "../../support/errors.ts";

test("accepts an empty object and a fully populated file", () => {
  expect(parseProjectOverrides({})).toEqual({});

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
  expect(parseProjectOverrides(full)).toEqual(full);
});

test("rejects invalid content and names the offending paths", () => {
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
    thrownBy(() => parseProjectOverrides(raw), Error, "Invalid project overrides");
  }

  thrownBy(() => parseProjectOverrides({ alpha: { order: "first" } }), Error, "alpha.order");
});

test("the repository loads the bundled file and fails fast on bad input", async () => {
  expect(await new StaticOverridesRepository().findAll()).toEqual(bundledOverrides);
  expect(await new StaticOverridesRepository({ alpha: { hidden: true } }).findAll()).toEqual({
    alpha: { hidden: true },
  });
  thrownBy(() => new StaticOverridesRepository({ alpha: { order: "x" } }), Error);
});
