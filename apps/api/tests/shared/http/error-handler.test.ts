import type { ApiErrorBody } from "@portfolio/shared";
import { contactMessageSchema } from "@portfolio/shared";
import { type Handler, Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { expect, test } from "vitest";
import { AppError } from "../../../src/shared/errors.ts";
import { errorHandler } from "../../../src/shared/http/error-handler.ts";
import { readJsonBody } from "../../../src/shared/http/json-body.ts";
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
  handler: Handler,
  request: Request = new Request("http://localhost/boom"),
  logger: Logger = recordingLogger().logger,
) {
  const app = new Hono();
  app.all("*", handler);
  app.onError(errorHandler(logger));
  const response = await app.request(request);
  return { response, body: (await response.json()) as ApiErrorBody };
}

test("maps AppError to its status and body", async () => {
  const { response, body } = await respond(() => {
    throw new AppError("rate_limited", "Too many requests", { details: { retryAfter: 30 } });
  });

  expect(response.status).toEqual(429);
  expect(response.headers.get("content-type")).toEqual("application/json");
  expect(body).toEqual({
    error: { code: "rate_limited", message: "Too many requests", details: { retryAfter: 30 } },
  });
});

test("AppError honours an explicit status and omits absent details", async () => {
  const { response, body } = await respond(() => {
    throw new AppError("upstream_error", "GitHub unavailable", { status: 503 });
  });

  expect(response.status).toEqual(503);
  expect(body).toEqual({ error: { code: "upstream_error", message: "GitHub unavailable" } });
});

test("maps a request-validation AppError to 400 with issue codes", async () => {
  const { response, body } = await respond(() => {
    throw new AppError("validation_error", "Request validation failed", {
      details: { issues: [{ path: "name", code: "name_too_short" }] },
    });
  });

  expect(response.status).toEqual(400);
  expect(body.error.code).toEqual("validation_error");
  expect(body.error.details).toEqual({ issues: [{ path: "name", code: "name_too_short" }] });
});

test("treats a raw ZodError as an internal error and does not leak its paths", async () => {
  const { logger, errors } = recordingLogger();

  const { response, body } = await respond(
    () => {
      contactMessageSchema.parse({ name: "A", email: "nope", message: "short" });
    },
    undefined,
    logger,
  );

  expect(response.status).toEqual(500);
  expect(body).toEqual({ error: { code: "internal_error", message: "Internal server error" } });
  expect(errors.length).toEqual(1);
});

test("adds Retry-After for rate_limited errors", async () => {
  const { response, body } = await respond(() => {
    throw new AppError("rate_limited", "Too many requests", { details: { retryAfterSeconds: 42 } });
  });

  expect(response.status).toEqual(429);
  expect(response.headers.get("retry-after")).toEqual("42");
  expect(body.error.details).toEqual({ retryAfterSeconds: 42 });
});

test("logs 5xx AppErrors with their cause and keeps 4xx silent", async () => {
  const { logger, errors } = recordingLogger();
  const cause = new Error("provider timeout");

  await respond(
    () => {
      throw new AppError("upstream_error", "Mail provider failed", { cause });
    },
    undefined,
    logger,
  );

  expect(errors.length).toEqual(1);
  expect((errors[0] as AppError).cause).toEqual(cause);

  await respond(
    () => {
      throw new AppError("rate_limited", "Too many requests");
    },
    undefined,
    logger,
  );

  expect(errors.length).toEqual(1);
});

test("includes method and path in the failure log line", async () => {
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

  expect(messages).toEqual(["Unhandled error: PUT /api/boom", "Request failed: PUT /api/boom"]);
});

test("maps malformed JSON bodies to 400", async () => {
  const request = new Request("http://localhost/contact", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{not json",
  });

  const { response, body } = await respond(async (c) => {
    await readJsonBody(c.req.raw);
    return c.body(null);
  }, request);

  expect(response.status).toEqual(400);
  expect(body.error.code).toEqual("bad_request");
});

test("maps Hono HTTP exceptions to explicit codes", async () => {
  const expected: Array<[ContentfulStatusCode, string]> = [
    [400, "bad_request"],
    [404, "not_found"],
    [405, "method_not_allowed"],
    [413, "payload_too_large"],
    [415, "unsupported_media_type"],
    [418, "bad_request"],
  ];

  for (const [status, code] of expected) {
    const { response, body } = await respond(() => {
      throw new HTTPException(status);
    });
    expect(response.status).toEqual(status);
    expect(body.error.code, String(status)).toEqual(code);
  }
});

test("maps unknown errors to a generic 500 and logs the original", async () => {
  const { logger, errors } = recordingLogger();
  const secret = new Error("connect ECONNREFUSED db.internal:5432 password=hunter2");

  const { response, body } = await respond(
    () => {
      throw secret;
    },
    undefined,
    logger,
  );

  expect(response.status).toEqual(500);
  expect(body).toEqual({ error: { code: "internal_error", message: "Internal server error" } });
  expect(!JSON.stringify(body).includes("hunter2")).toBeTruthy();
  expect(errors).toEqual([secret]);
});

test("does not log expected errors", async () => {
  const { logger, errors } = recordingLogger();

  await respond(
    () => {
      throw new AppError("not_found", "Missing");
    },
    undefined,
    logger,
  );

  expect(errors).toEqual([]);
});
