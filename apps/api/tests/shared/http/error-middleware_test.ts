import { Application, type Middleware } from "@oak/oak";
import type { ApiErrorBody } from "@portfolio/shared";
import { contactMessageSchema } from "@portfolio/shared";
import { assert, assertEquals } from "@std/assert";
import { AppError } from "../../../src/shared/errors.ts";
import { errorMiddleware } from "../../../src/shared/http/error-middleware.ts";
import type { Logger } from "../../../src/shared/http/logger.ts";

function recordingLogger() {
  const errors: unknown[] = [];
  const logger: Logger = { info: () => {}, error: (_message, error) => errors.push(error) };
  return { logger, errors };
}

async function respond(
  handler: Middleware,
  request: Request = new Request("http://localhost/boom"),
  logger: Logger = recordingLogger().logger,
) {
  const app = new Application();
  app.use(errorMiddleware(logger));
  app.use(handler);
  const response = await app.handle(request);
  assert(response);
  return { response, body: await response.json() as ApiErrorBody };
}

Deno.test("maps AppError to its status and body", async () => {
  const { response, body } = await respond(() => {
    throw new AppError("rate_limited", "Too many requests", { details: { retryAfter: 30 } });
  });

  assertEquals(response.status, 429);
  assertEquals(response.headers.get("content-type"), "application/json; charset=UTF-8");
  assertEquals(body, {
    error: { code: "rate_limited", message: "Too many requests", details: { retryAfter: 30 } },
  });
});

Deno.test("AppError honours an explicit status and omits absent details", async () => {
  const { response, body } = await respond(() => {
    throw new AppError("upstream_error", "GitHub unavailable", { status: 503 });
  });

  assertEquals(response.status, 503);
  assertEquals(body, { error: { code: "upstream_error", message: "GitHub unavailable" } });
});

Deno.test("maps Zod errors to 400 validation_error with issue codes", async () => {
  const { response, body } = await respond(() => {
    contactMessageSchema.parse({ name: "A", email: "nope", message: "short" });
  });

  assertEquals(response.status, 400);
  assertEquals(body.error.code, "validation_error");
  assertEquals(body.error.details, {
    issues: [
      { path: "name", code: "name_too_short" },
      { path: "email", code: "email_invalid" },
      { path: "message", code: "message_too_short" },
    ],
  });
});

Deno.test("maps malformed JSON bodies to 400", async () => {
  const request = new Request("http://localhost/contact", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{not json",
  });

  const { response, body } = await respond(async (ctx) => {
    await ctx.request.body.json();
  }, request);

  assertEquals(response.status, 400);
  assertEquals(body.error.code, "validation_error");
});

Deno.test("maps unknown errors to a generic 500 and logs the original", async () => {
  const { logger, errors } = recordingLogger();
  const secret = new Error("connect ECONNREFUSED db.internal:5432 password=hunter2");

  const { response, body } = await respond(
    () => {
      throw secret;
    },
    undefined,
    logger,
  );

  assertEquals(response.status, 500);
  assertEquals(body, { error: { code: "internal_error", message: "Internal server error" } });
  assert(!JSON.stringify(body).includes("hunter2"));
  assertEquals(errors, [secret]);
});

Deno.test("does not log expected errors", async () => {
  const { logger, errors } = recordingLogger();

  await respond(
    () => {
      throw new AppError("not_found", "Missing");
    },
    undefined,
    logger,
  );

  assertEquals(errors, []);
});
