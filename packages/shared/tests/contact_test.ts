import { assertEquals } from "@std/assert";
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

Deno.test("accepts a valid message", () => {
  const result = contactMessageSchema.safeParse(valid);
  assertEquals(result.success, true);
  assertEquals(result.data, valid);
});

Deno.test("trims name, email and message", () => {
  const result = contactMessageSchema.safeParse({
    name: "  Ada  ",
    email: "  ada@example.com  ",
    message: "   Hello, I would like to talk.   ",
  });
  assertEquals(result.data, {
    name: "Ada",
    email: "ada@example.com",
    message: "Hello, I would like to talk.",
  });
});

Deno.test("accepts the honeypot field without validating its content", () => {
  assertEquals(contactMessageSchema.safeParse({ ...valid, website: "" }).success, true);
  assertEquals(
    contactMessageSchema.safeParse({ ...valid, website: "https://spam.example" }).data?.website,
    "https://spam.example",
  );
});

Deno.test("name length boundaries", () => {
  assertEquals(issueCodes({ ...valid, name: "a" }), ["name_too_short"]);
  assertEquals(issueCodes({ ...valid, name: " a " }), ["name_too_short"]);
  assertEquals(issueCodes({ ...valid, name: "ab" }), []);
  assertEquals(issueCodes({ ...valid, name: "a".repeat(100) }), []);
  assertEquals(issueCodes({ ...valid, name: "a".repeat(101) }), ["name_too_long"]);
});

Deno.test("email validity and length boundaries", () => {
  assertEquals(issueCodes({ ...valid, email: "not-an-email" }), ["email_invalid"]);
  assertEquals(issueCodes({ ...valid, email: "" }), ["email_invalid"]);
  const local = "a".repeat(64);
  const atLimit = `${local}@${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(57)}.com`;
  assertEquals(atLimit.length, 254);
  assertEquals(issueCodes({ ...valid, email: atLimit }), []);
  assertEquals(issueCodes({ ...valid, email: `x${atLimit}` }), ["email_too_long"]);
});

Deno.test("message length boundaries", () => {
  assertEquals(issueCodes({ ...valid, message: "a".repeat(9) }), ["message_too_short"]);
  assertEquals(issueCodes({ ...valid, message: "a".repeat(10) }), []);
  assertEquals(issueCodes({ ...valid, message: "a".repeat(5000) }), []);
  assertEquals(issueCodes({ ...valid, message: "a".repeat(5001) }), ["message_too_long"]);
});

Deno.test("reports a stable code for missing or non-string fields", () => {
  assertEquals(issueCodes({}).sort(), ["email_invalid", "message_invalid", "name_invalid"]);
  assertEquals(issueCodes({ ...valid, name: 42 }), ["name_invalid"]);
});
