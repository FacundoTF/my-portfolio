import { assert, assertEquals, assertRejects } from "@std/assert";
import type { OutgoingMail } from "../../../src/contact/application/ports.ts";
import { ResendMailSender } from "../../../src/contact/infrastructure/resend-mail-sender.ts";
import { AppError } from "../../../src/shared/errors.ts";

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
  return await assertRejects(() => sender.send(mail), AppError);
}

Deno.test("posts the mail to the Resend REST API with bearer auth", async () => {
  const { impl, calls } = fakeFetch(() => Response.json({ id: "abc" }));

  await new ResendMailSender({ apiKey: API_KEY, fetch: impl }).send(mail);

  assertEquals(calls.length, 1);
  const { url, init } = calls[0]!;
  assertEquals(url, "https://api.resend.com/emails");
  assertEquals(init.method, "POST");
  assertEquals(init.headers, {
    Authorization: `Bearer ${API_KEY}`,
    "Content-Type": "application/json",
  });
  assertEquals(JSON.parse(init.body as string), {
    from: "Portfolio <site@example.com>",
    to: ["me@example.com"],
    reply_to: "ada@example.com",
    subject: "[Portfolio] New message from Ada",
    text: "Hello there!",
  });
  assert(init.signal instanceof AbortSignal);
});

Deno.test("maps a non-2xx response to upstream_error without leaking secrets", async () => {
  const { impl } = fakeFetch(() =>
    Response.json({ name: "validation_error", message: "Invalid `from` address" }, {
      status: 422,
    })
  );

  const error = await failureOf(new ResendMailSender({ apiKey: API_KEY, fetch: impl }));

  assertEquals(error.code, "upstream_error");
  assertEquals(error.status, 502);
  assert(!error.message.includes("from"));
  assert(!JSON.stringify(error.details ?? "").includes(API_KEY));
  assert(!String((error.cause as Error).message).includes(API_KEY));
  assertEquals(
    (error.cause as Error).message,
    "Resend rejected the request with status 422: validation_error: Invalid `from` address",
  );
});

Deno.test("tolerates a non-JSON error body", async () => {
  const { impl } = fakeFetch(() => new Response("<html>bad gateway</html>", { status: 502 }));

  const error = await failureOf(new ResendMailSender({ apiKey: API_KEY, fetch: impl }));

  assertEquals((error.cause as Error).message, "Resend rejected the request with status 502");
});

Deno.test("maps a network failure to upstream_error", async () => {
  const { impl } = fakeFetch(() => {
    throw new TypeError("connection refused");
  });

  const error = await failureOf(new ResendMailSender({ apiKey: API_KEY, fetch: impl }));

  assertEquals(error.code, "upstream_error");
  assert(error.cause instanceof TypeError);
});

Deno.test("maps a timeout to upstream_error", async () => {
  const { impl } = fakeFetch(({ init }) =>
    new Promise<Response>((_resolve, reject) => {
      init.signal?.addEventListener("abort", () => reject(init.signal?.reason));
    })
  );

  const error = await failureOf(
    new ResendMailSender({ apiKey: API_KEY, fetch: impl, timeoutMs: 20 }),
  );

  assertEquals(error.code, "upstream_error");
  assertEquals((error.cause as Error).name, "TimeoutError");
});
