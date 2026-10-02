import { Application, type ErrorStatus, type Middleware } from "@oak/oak";
import type { ApiErrorBody } from "@portfolio/shared";
import { contactMessageSchema } from "@portfolio/shared";
import { assert, assertEquals } from "@std/assert";
import { AppError } from "../../../src/shared/errors.ts";
import { errorMiddleware } from "../../../src/shared/http/error-middleware.ts";
import type { Logger } from "../../../src/shared/http/logger.ts";

function recordingLogger() {
  const errors: unknown[] = [];
  const logger: Logger = {
    info: () => {},
    warn: () => {},
    error: (_message, error) => errors.push(error),
  };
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

Deno.test("maps a request-validation AppError to 400 with issue codes", async () => {
  const { response, body } = await respond(() => {
    throw new AppError("validation_error", "Request validation failed", {
      details: { issues: [{ path: "name", code: "name_too_short" }] },
    });
  });

  assertEquals(response.status, 400);
  assertEquals(body.error.code, "validation_error");
  assertEquals(body.error.details, { issues: [{ path: "name", code: "name_too_short" }] });
});

Deno.test("treats a raw ZodError as an internal error and does not leak its paths", async () => {
  const { logger, errors } = recordingLogger();

  const { response, body } = await respond(
    () => {
      contactMessageSchema.parse({ name: "A", email: "nope", message: "short" });
    },
    undefined,
    logger,
  );

  assertEquals(response.status, 500);
  assertEquals(body, { error: { code: "internal_error", message: "Internal server error" } });
  assertEquals(errors.length, 1);
});

Deno.test("adds Retry-After for rate_limited errors", async () => {
  const { response, body } = await respond(() => {
    throw new AppError("rate_limited", "Too many requests", { details: { retryAfterSeconds: 42 } });
  });

  assertEquals(response.status, 429);
  assertEquals(response.headers.get("retry-after"), "42");
  assertEquals(body.error.details, { retryAfterSeconds: 42 });
});

Deno.test("logs 5xx AppErrors with their cause and keeps 4xx silent", async () => {
  const { logger, errors } = recordingLogger();
  const cause = new Error("provider timeout");

  await respond(
    () => {
      throw new AppError("upstream_error", "Mail provider failed", { cause });
    },
    undefined,
    logger,
  );

  assertEquals(errors.length, 1);
  assertEquals((errors[0] as AppError).cause, cause);

  await respond(
    () => {
      throw new AppError("rate_limited", "Too many requests");
    },
    undefined,
    logger,
  );

  assertEquals(errors.length, 1);
});

Deno.test("includes method and path in the failure log line", async () => {
  const messages: string[] = [];
  const logger: Logger = {
    info: () => {},
    warn: () => {},
    error: (message) => messages.push(message),
  };
  const request = new Request("http://localhost/api/boom?x=1", { method: "PUT" });

  await respond(
    () => {
      throw new Error("boom");
    },
    request,
    logger,
  );
  await respond(
    () => {
      throw new AppError("upstream_error", "x");
    },
    request,
    logger,
  );

  assertEquals(messages, [
    "Unhandled error: PUT /api/boom",
    "Request failed: PUT /api/boom",
  ]);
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
  assertEquals(body.error.code, "bad_request");
});

Deno.test("maps Oak HTTP errors to explicit codes", async () => {
  const expected: Array<[ErrorStatus, string]> = [
    [400, "bad_request"],
    [404, "not_found"],
    [405, "method_not_allowed"],
    [413, "payload_too_large"],
    [415, "unsupported_media_type"],
    [418, "bad_request"],
  ];

  for (const [status, code] of expected) {
    const { response, body } = await respond((ctx) => ctx.throw(status));
    assertEquals(response.status, status);
    assertEquals(body.error.code, code, String(status));
  }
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
