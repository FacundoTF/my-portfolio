import { LOCALES } from "@portfolio/shared";
import { describe, expect, it } from "vitest";
import { dictionaries } from "./index.ts";

type Leaf = [path: string, value: string];

function leaves(value: object, prefix = ""): Leaf[] {
  return Object.entries(value).flatMap(([key, child]): Leaf[] =>
    typeof child === "string" ? [[`${prefix}${key}`, child]] : leaves(child, `${prefix}${key}.`),
  );
}

describe("dictionaries", () => {
  it("has an entry for every supported locale", () => {
    expect(Object.keys(dictionaries).sort()).toEqual([...LOCALES].sort());
  });

  it("exposes identical keys in every locale (runtime check on top of the type check)", () => {
    const expected = leaves(dictionaries.en)
      .map(([path]) => path)
      .sort();
    for (const locale of LOCALES) {
      expect(
        leaves(dictionaries[locale])
          .map(([path]) => path)
          .sort(),
        locale,
      ).toEqual(expected);
    }
  });

  it("has no empty strings", () => {
    for (const locale of LOCALES) {
      const empty = leaves(dictionaries[locale]).filter(([, value]) => value.trim() === "");
      expect(empty, locale).toEqual([]);
    }
  });
});
