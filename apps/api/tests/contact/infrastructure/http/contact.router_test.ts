import type { ApiErrorBody } from "@portfolio/shared";
import { assert, assertEquals } from "@std/assert";
import type {
  MailSender,
  OutgoingMail,
  RateLimiter,
} from "../../../../src/contact/application/ports.ts";
import { SendContactMessage } from "../../../../src/contact/application/send-contact-message.ts";
import { createContactRouter } from "../../../../src/contact/infrastructure/http/contact.router.ts";
import { AppError } from "../../../../src/shared/errors.ts";
import { loadConfig } from "../../../../src/shared/config/env.ts";
import { createApp } from "../../../../src/shared/http/app.ts";

const valid = { name: "Ada Lovelace", email: "ada@example.com", message: "Hello there, friend!" };

function setup(options: { limit?: number; sendError?: Error } = {}) {
  const sent: OutgoingMail[] = [];
  const consumedBy: string[] = [];
  const infoLogs: string[] = [];
  let attempts = 0;
  const mailSender: MailSender = {
    send: (mail) => {
      if (options.sendError) return Promise.reject(options.sendError);
      sent.push(mail);
      return Promise.resolve();
    },
  };
  const rateLimiter: RateLimiter = {
    consume: (key) => {
      consumedBy.push(key);
      attempts++;
      const allowed = attempts <= (options.limit ?? Infinity);
      return Promise.resolve({ allowed, retryAfterSeconds: allowed ? 0 : 120 });
    },
  };
  const sendContactMessage = new SendContactMessage({
    mailSender,
    rateLimiter,
    toEmail: "me@example.com",
    fromEmail: "Portfolio <site@example.com>",
  });
  const app = createApp({
    config: loadConfig({ APP_ENV: "test" }),
    routers: [createContactRouter({
      sendContactMessage,
      logger: { info: (line) => infoLogs.push(line) },
    })],
  });

  async function post(
    body: BodyInit | null,
    headers: Record<string, string> = { "content-type": "application/json" },
    method = "POST",
  ) {
    const request = new Request("http://localhost/api/contact", { method, headers, body });
    const response = await app.handle(request, {
      transport: "tcp",
      hostname: "203.0.113.7",
      port: 1234,
    });
    assert(response);
    return response;
  }
  const postJson = (payload: unknown) => post(JSON.stringify(payload));

  return { post, postJson, sent, consumedBy, infoLogs };
}

async function errorOf(response: Response) {
  return (await response.json() as ApiErrorBody).error;
}

Deno.test("POST /api/contact accepts a valid message and sends the mail", async () => {
  const { postJson, sent, consumedBy } = setup();

  const response = await postJson(valid);

  assertEquals(response.status, 202);
  assertEquals(await response.json(), { status: "accepted" });
  assertEquals(sent.length, 1);
  assertEquals(sent[0]!.replyTo, "ada@example.com");
  assertEquals(consumedBy, ["203.0.113.7"]);
});

Deno.test("returns 400 with issue codes for an invalid body", async () => {
  const { postJson, sent } = setup();

  const response = await postJson({ name: "A", email: "nope", message: "short" });
  const error = await errorOf(response);

  assertEquals(response.status, 400);
  assertEquals(error.code, "validation_error");
  assertEquals(error.details, {
    issues: [
      { path: "name", code: "name_too_short" },
      { path: "email", code: "email_invalid" },
      { path: "message", code: "message_too_short" },
    ],
  });
  assertEquals(sent, []);
});

Deno.test("returns 400 bad_request for malformed JSON", async () => {
  const { post } = setup();

  const response = await post("{not json");

  assertEquals(response.status, 400);
  assertEquals((await errorOf(response)).code, "bad_request");
});

Deno.test("returns 415 unless the content type is JSON", async () => {
  const { post, sent } = setup();

  const unsupported: Array<Record<string, string>> = [{ "content-type": "text/plain" }, {}];
  for (const headers of unsupported) {
    const response = await post(JSON.stringify(valid), headers);
    assertEquals(response.status, 415);
    assertEquals((await errorOf(response)).code, "unsupported_media_type");
  }
  assertEquals(sent, []);
});

Deno.test("accepts a JSON content type with parameters", async () => {
  const { post } = setup();

  const response = await post(JSON.stringify(valid), {
    "content-type": "Application/JSON; charset=utf-8",
  });

  assertEquals(response.status, 202);
});

Deno.test("returns 413 when Content-Length exceeds the limit", async () => {
  const { post, sent } = setup();
  const body = JSON.stringify({ ...valid, message: "x".repeat(17 * 1024) });

  const response = await post(body, {
    "content-type": "application/json",
    "content-length": String(body.length),
  });

  assertEquals(response.status, 413);
  assertEquals((await errorOf(response)).code, "payload_too_large");
  assertEquals(sent, []);
});

Deno.test("returns 413 for a streamed body that outgrows the limit without Content-Length", async () => {
  const { post, sent } = setup();
  const chunk = new TextEncoder().encode("x".repeat(4096));
  let sentChunks = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sentChunks++ < 8) controller.enqueue(chunk);
      else controller.close();
    },
  });

  const response = await post(stream);

  assertEquals(response.status, 413);
  assertEquals(sent, []);
});

Deno.test("answers a honeypot hit exactly like a success without sending or limiting", async () => {
  const { postJson, sent, consumedBy, infoLogs } = setup();

  const response = await postJson({ ...valid, website: "https://spam.example" });

  assertEquals(response.status, 202);
  assertEquals(await response.json(), { status: "accepted" });
  assertEquals(sent, []);
  assertEquals(consumedBy, []);
  assertEquals(infoLogs.length, 1);
  assert(!infoLogs[0]!.includes("Ada") && !infoLogs[0]!.includes("spam.example"));
});

Deno.test("returns 429 with Retry-After once the limit is exceeded", async () => {
  const { postJson, sent } = setup({ limit: 1 });

  assertEquals((await postJson(valid)).status, 202);
  const response = await postJson(valid);
  const error = await errorOf(response);

  assertEquals(response.status, 429);
  assertEquals(response.headers.get("retry-after"), "120");
  assertEquals(error.code, "rate_limited");
  assertEquals(error.details, { retryAfterSeconds: 120 });
  assertEquals(sent.length, 1);
});

Deno.test("returns 502 when the mail provider fails, hiding the cause", async () => {
  const cause = new Error("Resend rejected the request with status 500");
  const { postJson } = setup({
    sendError: new AppError("upstream_error", "The message could not be delivered", { cause }),
  });

  const response = await postJson(valid);
  const text = JSON.stringify(await errorOf(response));

  assertEquals(response.status, 502);
  assert(text.includes("upstream_error"));
  assert(!text.includes("Resend"));
});

Deno.test("GET /api/contact answers 405 with Allow", async () => {
  const { post } = setup();

  const response = await post(null, {}, "GET");

  assertEquals(response.status, 405);
  assertEquals(response.headers.get("allow"), "POST");
  assertEquals((await errorOf(response)).code, "method_not_allowed");
});
