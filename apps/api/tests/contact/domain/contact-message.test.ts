import { expect, test } from "vitest";
import {
  createContactMessage,
  isHoneypotTriggered,
  toSingleLine,
} from "../../../src/contact/domain/contact-message.ts";

const submission = { name: "Ada Lovelace", email: "ada@example.com", message: "Hello there!" };

test("isHoneypotTriggered is false when the honeypot is absent or blank", () => {
  expect(isHoneypotTriggered(submission)).toEqual(false);
  expect(isHoneypotTriggered({ ...submission, website: "" })).toEqual(false);
  expect(isHoneypotTriggered({ ...submission, website: "   " })).toEqual(false);
});

test("isHoneypotTriggered is true when the honeypot has content", () => {
  expect(isHoneypotTriggered({ ...submission, website: "https://spam.example" })).toBeTruthy();
});

test("toSingleLine collapses CR and LF runs into one space", () => {
  expect(toSingleLine("a\r\nb\nc\rd")).toEqual("a b c d");
  expect(toSingleLine("  padded\n")).toEqual("padded");
});

test("createContactMessage normalises single-line fields and keeps the body intact", () => {
  const receivedAt = new Date("2026-01-02T03:04:05Z");

  const message = createContactMessage(
    { name: "Eve\r\nBcc: x@y.z", email: "eve@example.com\n", message: "line one\nline two" },
    receivedAt,
  );

  expect(message).toEqual({
    name: "Eve Bcc: x@y.z",
    email: "eve@example.com",
    message: "line one\nline two",
    receivedAt,
  });
});
