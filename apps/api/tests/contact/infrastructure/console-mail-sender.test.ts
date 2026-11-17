import { expect, test } from "vitest";
import { ConsoleMailSender } from "../../../src/contact/infrastructure/console-mail-sender.ts";

test("logs the mail instead of sending it", async () => {
  const lines: string[] = [];

  await new ConsoleMailSender({ info: (line) => lines.push(line) }).send({
    to: "me@example.com",
    from: "Portfolio <site@example.com>",
    replyTo: "ada@example.com",
    subject: "Hi",
    text: "Hello there!",
  });

  expect(lines.length).toEqual(1);
  for (const expected of ["To: me@example.com", "Reply-To: ada@example.com", "Subject: Hi"]) {
    expect(lines[0]!.includes(expected), expected).toBeTruthy();
  }
  expect(lines[0]!.endsWith("Hello there!")).toBeTruthy();
});
