import { expect, test } from "vitest";
import { type ContactMessageInput, contactMessageSchema } from "../mod.ts";

const valid: ContactMessageInput = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  message: "Hello, I would like to talk about a project.",
};

function issueCodes(input: unknown): string[] {
  const result = contactMessageSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

test("accepts a valid message", () => {
  const result = contactMessageSchema.safeParse(valid);
  expect(result.success).toEqual(true);
  expect(result.data).toEqual(valid);
});

test("trims name, email and message", () => {
  const result = contactMessageSchema.safeParse({
    name: "  Ada  ",
    email: "  ada@example.com  ",
    message: "   Hello, I would like to talk.   ",
  });
  expect(result.data).toEqual({
    name: "Ada",
    email: "ada@example.com",
    message: "Hello, I would like to talk.",
  });
});

test("accepts the honeypot field without validating its content", () => {
  expect(contactMessageSchema.safeParse({ ...valid, website: "" }).success).toEqual(true);
  expect(
    contactMessageSchema.safeParse({ ...valid, website: "https://spam.example" }).data?.website,
  ).toEqual("https://spam.example");
});

test("name length boundaries", () => {
  expect(issueCodes({ ...valid, name: "a" })).toEqual(["name_too_short"]);
  expect(issueCodes({ ...valid, name: " a " })).toEqual(["name_too_short"]);
  expect(issueCodes({ ...valid, name: "ab" })).toEqual([]);
  expect(issueCodes({ ...valid, name: "a".repeat(100) })).toEqual([]);
  expect(issueCodes({ ...valid, name: "a".repeat(101) })).toEqual(["name_too_long"]);
});

test("email validity and length boundaries", () => {
  expect(issueCodes({ ...valid, email: "not-an-email" })).toEqual(["email_invalid"]);
  expect(issueCodes({ ...valid, email: "" })).toEqual(["email_invalid"]);
  const local = "a".repeat(64);
  const atLimit = `${local}@${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(57)}.com`;
  expect(atLimit.length).toEqual(254);
  expect(issueCodes({ ...valid, email: atLimit })).toEqual([]);
  expect(issueCodes({ ...valid, email: `x${atLimit}` })).toEqual(["email_too_long"]);
});

test("message length boundaries", () => {
  expect(issueCodes({ ...valid, message: "a".repeat(9) })).toEqual(["message_too_short"]);
  expect(issueCodes({ ...valid, message: "a".repeat(10) })).toEqual([]);
  expect(issueCodes({ ...valid, message: "a".repeat(5000) })).toEqual([]);
  expect(issueCodes({ ...valid, message: "a".repeat(5001) })).toEqual(["message_too_long"]);
});

test("reports a stable code for missing or non-string fields", () => {
  expect(issueCodes({}).sort()).toEqual(["email_invalid", "message_invalid", "name_invalid"]);
  expect(issueCodes({ ...valid, name: 42 })).toEqual(["name_invalid"]);
});
