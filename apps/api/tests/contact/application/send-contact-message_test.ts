import { assert, assertEquals, assertRejects } from "@std/assert";
import type {
  MailSender,
  OutgoingMail,
  RateLimiter,
  RateLimitResult,
} from "../../../src/contact/application/ports.ts";
import { SendContactMessage } from "../../../src/contact/application/send-contact-message.ts";
import { AppError } from "../../../src/shared/errors.ts";

const submission = { name: "Ada Lovelace", email: "ada@example.com", message: "Hello there!" };

function setup(options: { limit?: RateLimitResult; sendError?: Error } = {}) {
  const sent: OutgoingMail[] = [];
  const consumed: string[] = [];
  const mailSender: MailSender = {
    send: (mail) => {
      if (options.sendError) return Promise.reject(options.sendError);
      sent.push(mail);
      return Promise.resolve();
    },
  };
  const rateLimiter: RateLimiter = {
    consume: (key) => {
      consumed.push(key);
      return Promise.resolve(options.limit ?? { allowed: true, retryAfterSeconds: 0 });
    },
  };
  const useCase = new SendContactMessage({
    mailSender,
    rateLimiter,
    toEmail: "me@example.com",
    fromEmail: "Portfolio <site@example.com>",
    clock: () => new Date("2026-01-02T03:04:05Z"),
  });
  return { useCase, sent, consumed };
}

Deno.test("sends the composed mail and counts the attempt for the client IP", async () => {
  const { useCase, sent, consumed } = setup();

  const outcome = await useCase.execute({ submission, clientIp: "203.0.113.7" });

  assertEquals(outcome, "sent");
  assertEquals(consumed, ["203.0.113.7"]);
  assertEquals(sent, [{
    to: "me@example.com",
    from: "Portfolio <site@example.com>",
    replyTo: "ada@example.com",
    subject: "[Portfolio] New message from Ada Lovelace",
    text: [
      "Name: Ada Lovelace",
      "Email: ada@example.com",
      "Received: 2026-01-02T03:04:05.000Z",
      "",
      "Hello there!",
    ].join("\n"),
  }]);
});

Deno.test("a honeypot hit sends nothing and consumes no rate limit", async () => {
  const { useCase, sent, consumed } = setup();

  const outcome = await useCase.execute({
    submission: { ...submission, website: "https://spam.example" },
    clientIp: "203.0.113.7",
  });

  assertEquals(outcome, "ignored");
  assertEquals(sent, []);
  assertEquals(consumed, []);
});

Deno.test("rejects with rate_limited and retryAfterSeconds without sending", async () => {
  const { useCase, sent } = setup({ limit: { allowed: false, retryAfterSeconds: 90 } });

  const error = await assertRejects(
    () => useCase.execute({ submission, clientIp: "203.0.113.7" }),
    AppError,
  );

  assertEquals(error.code, "rate_limited");
  assertEquals(error.status, 429);
  assertEquals(error.details, { retryAfterSeconds: 90 });
  assertEquals(sent, []);
});

Deno.test("propagates a mail provider failure as upstream_error", async () => {
  const failure = new AppError("upstream_error", "The message could not be delivered");
  const { useCase } = setup({ sendError: failure });

  const error = await assertRejects(
    () => useCase.execute({ submission, clientIp: "203.0.113.7" }),
    AppError,
  );

  assertEquals(error.code, "upstream_error");
  assertEquals(error.status, 502);
});

Deno.test("strips line breaks from the subject, sender name and reply-to", async () => {
  const { useCase, sent } = setup();

  await useCase.execute({
    submission: {
      name: "Eve\r\nBcc: victim@example.com",
      email: "eve@example.com\r\nBcc: victim@example.com",
      message: "first line\nsecond line",
    },
    clientIp: "203.0.113.7",
  });

  const mail = sent[0];
  assert(mail);
  for (const header of [mail.subject, mail.replyTo]) assert(!/[\r\n]/.test(header), header);
  assertEquals(mail.subject, "[Portfolio] New message from Eve Bcc: victim@example.com");
  assert(mail.text.endsWith("first line\nsecond line"));
});
