import { assert, assertEquals } from "@std/assert";
import {
  createContactMessage,
  isHoneypotTriggered,
  toSingleLine,
} from "../../../src/contact/domain/contact-message.ts";

const submission = { name: "Ada Lovelace", email: "ada@example.com", message: "Hello there!" };

Deno.test("isHoneypotTriggered is false when the honeypot is absent or blank", () => {
  assertEquals(isHoneypotTriggered(submission), false);
  assertEquals(isHoneypotTriggered({ ...submission, website: "" }), false);
  assertEquals(isHoneypotTriggered({ ...submission, website: "   " }), false);
});

Deno.test("isHoneypotTriggered is true when the honeypot has content", () => {
  assert(isHoneypotTriggered({ ...submission, website: "https://spam.example" }));
});

Deno.test("toSingleLine collapses CR and LF runs into one space", () => {
  assertEquals(toSingleLine("a\r\nb\nc\rd"), "a b c d");
  assertEquals(toSingleLine("  padded\n"), "padded");
});

Deno.test("createContactMessage normalises single-line fields and keeps the body intact", () => {
  const receivedAt = new Date("2026-01-02T03:04:05Z");

  const message = createContactMessage(
    { name: "Eve\r\nBcc: x@y.z", email: "eve@example.com\n", message: "line one\nline two" },
    receivedAt,
  );

  assertEquals(message, {
    name: "Eve Bcc: x@y.z",
    email: "eve@example.com",
    message: "line one\nline two",
    receivedAt,
  });
});
