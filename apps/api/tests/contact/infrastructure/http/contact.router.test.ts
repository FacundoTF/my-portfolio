import type { ApiErrorBody } from "@portfolio/shared";
import { expect, test } from "vitest";
import type {
  MailSender,
  OutgoingMail,
  RateLimiter,
} from "../../../../src/contact/application/ports.ts";
import { SendContactMessage } from "../../../../src/contact/application/send-contact-message.ts";
import { createContactRouter } from "../../../../src/contact/infrastructure/http/contact.router.ts";
import { loadConfig } from "../../../../src/shared/config/env.ts";
import { AppError } from "../../../../src/shared/errors.ts";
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
    routers: [
      createContactRouter({
        sendContactMessage,
        logger: { info: (line) => infoLogs.push(line) },
        trustProxy: true,
      }),
    ],
  });

  async function post(
    body: RequestInit["body"],
    headers: Record<string, string> = { "content-type": "application/json" },
    method = "POST",
  ) {
    // Behind Vercel the client IP is the `x-real-ip` header its edge sets.
    const request = new Request("http://localhost/api/contact", {
      method,
      headers: { "x-real-ip": "203.0.113.7", ...headers },
      body,
      // Node requires it for stream bodies; harmless for the others.
      duplex: "half",
    } as RequestInit);
    return await app.request(request);
  }
  const postJson = (payload: unknown) => post(JSON.stringify(payload));

  return { post, postJson, sent, consumedBy, infoLogs };
}

async function errorOf(response: Response) {
  return ((await response.json()) as ApiErrorBody).error;
}

test("POST /api/contact accepts a valid message and sends the mail", async () => {
  const { postJson, sent, consumedBy } = setup();

  const response = await postJson(valid);

  expect(response.status).toEqual(202);
  expect(await response.json()).toEqual({ status: "accepted" });
  expect(sent.length).toEqual(1);
  expect(sent[0]!.replyTo).toEqual("ada@example.com");
  expect(consumedBy).toEqual(["203.0.113.7"]);
});

test("returns 400 with issue codes for an invalid body", async () => {
  const { postJson, sent } = setup();

  const response = await postJson({ name: "A", email: "nope", message: "short" });
  const error = await errorOf(response);

  expect(response.status).toEqual(400);
  expect(error.code).toEqual("validation_error");
  expect(error.details).toEqual({
    issues: [
      { path: "name", code: "name_too_short" },
      { path: "email", code: "email_invalid" },
      { path: "message", code: "message_too_short" },
    ],
  });
  expect(sent).toEqual([]);
});

test("returns 400 bad_request for malformed JSON", async () => {
  const { post } = setup();

  const response = await post("{not json");

  expect(response.status).toEqual(400);
  expect((await errorOf(response)).code).toEqual("bad_request");
});

test("returns 415 unless the content type is JSON", async () => {
  const { post, sent } = setup();

  const unsupported: Array<Record<string, string>> = [{ "content-type": "text/plain" }, {}];
  for (const headers of unsupported) {
    const response = await post(JSON.stringify(valid), headers);
    expect(response.status).toEqual(415);
    expect((await errorOf(response)).code).toEqual("unsupported_media_type");
  }
  expect(sent).toEqual([]);
});

test("accepts a JSON content type with parameters", async () => {
  const { post } = setup();

  const response = await post(JSON.stringify(valid), {
    "content-type": "Application/JSON; charset=utf-8",
  });

  expect(response.status).toEqual(202);
});

test("returns 413 when Content-Length exceeds the limit", async () => {
  const { post, sent } = setup();
  const body = JSON.stringify({ ...valid, message: "x".repeat(17 * 1024) });

  const response = await post(body, {
    "content-type": "application/json",
    "content-length": String(body.length),
  });

  expect(response.status).toEqual(413);
  expect((await errorOf(response)).code).toEqual("payload_too_large");
  expect(sent).toEqual([]);
});

test("returns 413 for a streamed body that outgrows the limit without Content-Length", async () => {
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

  expect(response.status).toEqual(413);
  expect(sent).toEqual([]);
});

test("answers a honeypot hit exactly like a success without sending or limiting", async () => {
  const { postJson, sent, consumedBy, infoLogs } = setup();

  const response = await postJson({ ...valid, website: "https://spam.example" });

  expect(response.status).toEqual(202);
  expect(await response.json()).toEqual({ status: "accepted" });
  expect(sent).toEqual([]);
  expect(consumedBy).toEqual([]);
  expect(infoLogs.length).toEqual(1);
  expect(!infoLogs[0]!.includes("Ada") && !infoLogs[0]!.includes("spam.example")).toBeTruthy();
});

test("returns 429 with Retry-After once the limit is exceeded", async () => {
  const { postJson, sent } = setup({ limit: 1 });

  expect((await postJson(valid)).status).toEqual(202);
  const response = await postJson(valid);
  const error = await errorOf(response);

  expect(response.status).toEqual(429);
  expect(response.headers.get("retry-after")).toEqual("120");
  expect(error.code).toEqual("rate_limited");
  expect(error.details).toEqual({ retryAfterSeconds: 120 });
  expect(sent.length).toEqual(1);
});

test("returns 502 when the mail provider fails, hiding the cause", async () => {
  const cause = new Error("Resend rejected the request with status 500");
  const { postJson } = setup({
    sendError: new AppError("upstream_error", "The message could not be delivered", { cause }),
  });

  const response = await postJson(valid);
  const text = JSON.stringify(await errorOf(response));

  expect(response.status).toEqual(502);
  expect(text.includes("upstream_error")).toBeTruthy();
  expect(!text.includes("Resend")).toBeTruthy();
});

test("GET /api/contact answers 405 with Allow", async () => {
  const { post } = setup();

  const response = await post(null, {}, "GET");

  expect(response.status).toEqual(405);
  expect(response.headers.get("allow")).toEqual("POST");
  expect((await errorOf(response)).code).toEqual("method_not_allowed");
});
