import { expect, test } from "vitest";
import type { OutgoingMail } from "../../../src/contact/application/ports.ts";
import { ResendMailSender } from "../../../src/contact/infrastructure/resend-mail-sender.ts";
import { AppError } from "../../../src/shared/errors.ts";
import { rejectionOf } from "../../support/errors.ts";

const API_KEY = "re_super_secret_key";
const mail: OutgoingMail = {
  to: "me@example.com",
  from: "Portfolio <site@example.com>",
  replyTo: "ada@example.com",
  subject: "[Portfolio] New message from Ada",
  text: "Hello there!",
};

type FetchCall = { url: string; init: RequestInit };

function fakeFetch(respond: (call: FetchCall) => Response | Promise<Response>) {
  const calls: FetchCall[] = [];
  const impl = ((input: string | URL | Request, init: RequestInit = {}) => {
    const call = { url: String(input), init };
    calls.push(call);
    return Promise.resolve(respond(call));
  }) as typeof fetch;
  return { impl, calls };
}

async function failureOf(sender: ResendMailSender): Promise<AppError> {
  return await rejectionOf(() => sender.send(mail), AppError);
}

test("posts the mail to the Resend REST API with bearer auth", async () => {
  const { impl, calls } = fakeFetch(() => Response.json({ id: "abc" }));

  await new ResendMailSender({ apiKey: API_KEY, fetch: impl }).send(mail);

  expect(calls.length).toEqual(1);
  const { url, init } = calls[0]!;
  expect(url).toEqual("https://api.resend.com/emails");
  expect(init.method).toEqual("POST");
  expect(init.headers).toEqual({
    Authorization: `Bearer ${API_KEY}`,
    "Content-Type": "application/json",
  });
  expect(JSON.parse(init.body as string)).toEqual({
    from: "Portfolio <site@example.com>",
    to: ["me@example.com"],
    reply_to: "ada@example.com",
    subject: "[Portfolio] New message from Ada",
    text: "Hello there!",
  });
  expect(init.signal instanceof AbortSignal).toBeTruthy();
});

test("maps a non-2xx response to upstream_error without leaking secrets", async () => {
  const { impl } = fakeFetch(() =>
    Response.json(
      { name: "validation_error", message: "Invalid `from` address" },
      {
        status: 422,
      },
    ),
  );

  const error = await failureOf(new ResendMailSender({ apiKey: API_KEY, fetch: impl }));

  expect(error.code).toEqual("upstream_error");
  expect(error.status).toEqual(502);
  expect(!error.message.includes("from")).toBeTruthy();
  expect(!JSON.stringify(error.details ?? "").includes(API_KEY)).toBeTruthy();
  expect(!String((error.cause as Error).message).includes(API_KEY)).toBeTruthy();
  expect((error.cause as Error).message).toEqual(
    "Resend rejected the request with status 422: validation_error: Invalid `from` address",
  );
});

test("tolerates a non-JSON error body", async () => {
  const { impl } = fakeFetch(() => new Response("<html>bad gateway</html>", { status: 502 }));

  const error = await failureOf(new ResendMailSender({ apiKey: API_KEY, fetch: impl }));

  expect((error.cause as Error).message).toEqual("Resend rejected the request with status 502");
});

test("maps a network failure to upstream_error", async () => {
  const { impl } = fakeFetch(() => {
    throw new TypeError("connection refused");
  });

  const error = await failureOf(new ResendMailSender({ apiKey: API_KEY, fetch: impl }));

  expect(error.code).toEqual("upstream_error");
  expect(error.cause instanceof TypeError).toBeTruthy();
});

test("maps a timeout to upstream_error", async () => {
  const { impl } = fakeFetch(
    ({ init }) =>
      new Promise<Response>((_resolve, reject) => {
        init.signal?.addEventListener("abort", () => reject(init.signal?.reason));
      }),
  );

  const error = await failureOf(
    new ResendMailSender({ apiKey: API_KEY, fetch: impl, timeoutMs: 20 }),
  );

  expect(error.code).toEqual("upstream_error");
  expect((error.cause as Error).name).toEqual("TimeoutError");
});
