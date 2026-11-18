import { describe, expect, it } from "vitest";
import { jsonResponse, stubFetch } from "../test/helpers.ts";
import { ApiError, isAbortError, request } from "./client.ts";

describe("request", () => {
  it("returns the parsed body of a successful response", async () => {
    const fetchMock = stubFetch(() => jsonResponse({ projects: [] }));

    await expect(request("/api/projects?lang=en")).resolves.toEqual({ projects: [] });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/projects?lang=en");
    expect(init).toMatchObject({ method: "GET", body: undefined });
  });

  it("sends a JSON body with its content type", async () => {
    const fetchMock = stubFetch(() => jsonResponse({ status: "accepted" }, { status: 202 }));

    await expect(
      request("/api/contact", { method: "POST", body: { name: "Ada" } }),
    ).resolves.toEqual({ status: "accepted" });

    const [, init] = fetchMock.mock.calls[0]!;
    expect(init?.method).toBe("POST");
    expect(init?.body).toBe('{"name":"Ada"}');
    expect(init?.headers).toMatchObject({ "Content-Type": "application/json" });
  });

  it("turns an error body into an ApiError with status, code and details", async () => {
    const details = { issues: [{ path: "email", code: "email_invalid" }] };
    stubFetch(() =>
      jsonResponse(
        { error: { code: "validation_error", message: "Request validation failed", details } },
        { status: 400 },
      ),
    );

    const error = await request("/api/contact").catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: "validation_error",
      message: "Request validation failed",
      details,
      retryAfterSeconds: undefined,
    });
  });

  it("reads retryAfterSeconds from the body, falling back to the Retry-After header", async () => {
    const rateLimited = (details?: unknown) =>
      jsonResponse(
        { error: { code: "rate_limited", message: "Slow down", details } },
        { status: 429, headers: { "Retry-After": "120" } },
      );

    stubFetch(() => rateLimited({ retryAfterSeconds: 3600 }));
    await expect(request("/api/contact")).rejects.toMatchObject({ retryAfterSeconds: 3600 });

    stubFetch(() => rateLimited());
    await expect(request("/api/contact")).rejects.toMatchObject({ retryAfterSeconds: 120 });
  });

  it("reports a non-API error body as invalid_response", async () => {
    stubFetch(() => new Response("<html>Bad gateway</html>", { status: 502 }));

    await expect(request("/api/projects")).rejects.toMatchObject({
      status: 502,
      code: "invalid_response",
    });
  });

  it("reports an unparsable success body as invalid_response", async () => {
    stubFetch(() => new Response("not json", { status: 200 }));

    await expect(request("/api/projects")).rejects.toMatchObject({
      status: 200,
      code: "invalid_response",
    });
  });

  it("wraps a network failure in an ApiError with status 0", async () => {
    const cause = new TypeError("Failed to fetch");
    stubFetch(() => Promise.reject(cause) as unknown as Response);

    const error = await request("/api/projects").catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 0, code: "network_error", cause });
  });

  it("lets an abort through untouched and forwards the signal", async () => {
    const controller = new AbortController();
    const fetchMock = stubFetch(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        }) as unknown as Response,
    );

    const pending = request("/api/projects", { signal: controller.signal });
    controller.abort();

    const error = await pending.catch((caught: unknown) => caught);
    expect(isAbortError(error)).toBe(true);
    expect(error).not.toBeInstanceOf(ApiError);
    expect(fetchMock.mock.calls[0]![1]?.signal).toBe(controller.signal);
  });
});
