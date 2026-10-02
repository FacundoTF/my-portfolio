import { assert, assertEquals } from "@std/assert";
import { ConsoleMailSender } from "../../../src/contact/infrastructure/console-mail-sender.ts";

Deno.test("logs the mail instead of sending it", async () => {
  const lines: string[] = [];

  await new ConsoleMailSender({ info: (line) => lines.push(line) }).send({
    to: "me@example.com",
    from: "Portfolio <site@example.com>",
    replyTo: "ada@example.com",
    subject: "Hi",
    text: "Hello there!",
  });

  assertEquals(lines.length, 1);
  for (const expected of ["To: me@example.com", "Reply-To: ada@example.com", "Subject: Hi"]) {
    assert(lines[0]!.includes(expected), expected);
  }
  assert(lines[0]!.endsWith("Hello there!"));
});
