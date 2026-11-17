import { EMAIL_MAX_LENGTH, MESSAGE_MAX_LENGTH, NAME_MAX_LENGTH } from "@portfolio/shared";
import { describe, expect, it } from "vitest";
import { dictionaries } from "../../i18n/dictionaries/index.ts";
import {
  codesFromServerDetails,
  EMPTY_VALUES,
  firstInvalidField,
  validateContact,
} from "./validation.ts";

const valid = { ...EMPTY_VALUES, name: "Ada", email: "ada@example.com", message: "Hello there!" };

describe("validateContact", () => {
  it("returns the trimmed body and leaves an empty honeypot out", () => {
    const result = validateContact({ ...valid, name: "  Ada  " });

    expect(result).toEqual({
      ok: true,
      body: { name: "Ada", email: "ada@example.com", message: "Hello there!" },
    });
    expect(result.ok && "website" in result.body && result.body.website !== undefined).toBe(false);
  });

  it("keeps a filled honeypot so the server can drop the submission", () => {
    const result = validateContact({ ...valid, website: "https://spam.example" });

    expect(result).toMatchObject({ ok: true, body: { website: "https://spam.example" } });
  });

  it("reports one stable code per field", () => {
    const result = validateContact({ name: "A", email: "nope", message: "short", website: "" });

    expect(result).toEqual({
      ok: false,
      codes: { name: "name_too_short", email: "email_invalid", message: "message_too_short" },
    });
  });

  it("uses the invalid code for empty values and the too_long codes at the limits", () => {
    expect(validateContact(EMPTY_VALUES)).toMatchObject({
      ok: false,
      codes: { name: "name_too_short", email: "email_invalid", message: "message_too_short" },
    });
    expect(validateContact({ ...valid, name: "a".repeat(NAME_MAX_LENGTH + 1) })).toMatchObject({
      codes: { name: "name_too_long" },
    });
    expect(
      validateContact({ ...valid, message: "a".repeat(MESSAGE_MAX_LENGTH + 1) }),
    ).toMatchObject({ codes: { message: "message_too_long" } });
  });
});

describe("codesFromServerDetails", () => {
  it("maps known fields and ignores anything else", () => {
    expect(
      codesFromServerDetails({
        issues: [
          { path: "email", code: "email_invalid" },
          { path: "email", code: "email_too_long" },
          { path: "website", code: "x" },
          { path: "name" },
          null,
        ],
      }),
    ).toEqual({ email: "email_invalid" });
    expect(codesFromServerDetails(undefined)).toEqual({});
    expect(codesFromServerDetails({ issues: "nope" })).toEqual({});
  });
});

describe("firstInvalidField", () => {
  it("follows the visual order of the form, not the order of the codes", () => {
    expect(firstInvalidField({ message: "a", name: "b" })).toBe("name");
    expect(firstInvalidField({})).toBeUndefined();
  });
});

describe("contact dictionaries", () => {
  it("quote the same limits as the shared schema", () => {
    for (const locale of ["en", "es"] as const) {
      const { errors } = dictionaries[locale].sections.contact;
      expect(errors.name_too_long).toContain(String(NAME_MAX_LENGTH));
      expect(errors.email_too_long).toContain(String(EMAIL_MAX_LENGTH));
      expect(errors.message_too_long).toContain(String(MESSAGE_MAX_LENGTH));
    }
  });
});
