import { expect, test } from "vitest";
import { GithubProjectSource } from "../../../src/projects/infrastructure/github-project-source.ts";
import { AppError } from "../../../src/shared/errors.ts";
import { rejectionOf } from "../../support/errors.ts";

function githubRepo(overrides: Record<string, unknown> = {}) {
  return {
    name: "alpha",
    description: "An alpha project",
    html_url: "https://github.com/FacundoTF/alpha",
    homepage: "https://alpha.dev",
    language: "TypeScript",
    topics: ["portfolio", "deno"],
    stargazers_count: 4,
    fork: false,
    archived: false,
    pushed_at: "2026-05-01T10:00:00Z",
    updated_at: "2026-05-02T10:00:00Z",
    // Fields the source must ignore.
    id: 1,
    owner: { login: "FacundoTF" },
    ...overrides,
  };
}

interface Call {
  url: string;
  headers: Headers;
  signal: AbortSignal | null | undefined;
}

function fakeFetch(respond: (url: string) => Response | Promise<Response>) {
  const calls: Call[] = [];
  const fetch = ((input: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(input), headers: new Headers(init?.headers), signal: init?.signal });
    return Promise.resolve(respond(String(input)));
  }) as typeof globalThis.fetch;
  return { fetch, calls };
}

const json = (body: unknown, init?: ResponseInit) => new Response(JSON.stringify(body), init);

/** Serves the repositories list and, per repository name, its languages payload (or response). */
function githubFetch(repositories: unknown[], languages: Record<string, unknown> = {}) {
  return fakeFetch((url) => {
    const match = /\/repos\/[^/]+\/([^/]+)\/languages$/.exec(url);
    if (!match) return json(repositories);
    const payload = languages[decodeURIComponent(match[1]!)] ?? { TypeScript: 100 };
    return payload instanceof Response ? payload : json(payload);
  });
}

function source(
  fetch: typeof globalThis.fetch,
  options: { token?: string | null; topic?: string } = {},
) {
  return new GithubProjectSource({ username: "FacundoTF", topic: "portfolio", fetch, ...options });
}

test("requests the owner's repositories with the documented headers", async () => {
  const { fetch, calls } = fakeFetch(() => json([]));

  await source(fetch).fetchRepositories();

  expect(calls.length).toEqual(1);
  expect(calls[0]!.url).toEqual(
    "https://api.github.com/users/FacundoTF/repos?per_page=100&type=owner&sort=updated",
  );
  const { headers } = calls[0]!;
  expect(headers.get("accept")).toEqual("application/vnd.github+json");
  expect(headers.get("x-github-api-version")).toEqual("2022-11-28");
  expect(headers.get("user-agent")).toBeTruthy();
  expect(headers.get("authorization")).toEqual(null);
  expect(calls[0]!.signal instanceof AbortSignal).toBeTruthy();
});

test("sends the token as a bearer credential when configured", async () => {
  const { fetch, calls } = fakeFetch(() => json([]));

  await source(fetch, { token: "ghp_secret" }).fetchRepositories();

  expect(calls[0]!.headers.get("authorization")).toEqual("Bearer ghp_secret");
});

test("keeps only non-archived repositories with the topic, forks included", async () => {
  const { fetch } = githubFetch([
    githubRepo({ name: "kept" }),
    githubRepo({ name: "fork", fork: true }),
    githubRepo({ name: "archived", archived: true }),
    githubRepo({ name: "no-topic", topics: ["deno"] }),
    githubRepo({ name: "no-topics", topics: [] }),
    githubRepo({ name: "case-insensitive", topics: ["Portfolio"] }),
  ]);

  const repositories = await source(fetch).fetchRepositories();

  expect(repositories.map((repository) => repository.name)).toEqual([
    "kept",
    "fork",
    "case-insensitive",
  ]);
});

test("maps a repository to a locale-independent snapshot", async () => {
  const { fetch } = githubFetch([githubRepo()], { alpha: { TypeScript: 900, CSS: 100 } });

  expect(await source(fetch).fetchRepositories()).toEqual([
    {
      name: "alpha",
      description: "An alpha project",
      url: "https://github.com/FacundoTF/alpha",
      homepageUrl: "https://alpha.dev",
      languages: ["TypeScript", "CSS"],
      topics: ["portfolio", "deno"],
      stars: 4,
      updatedAt: "2026-05-01T10:00:00Z",
    },
  ]);
});

test("requests the languages of each selected repository only, with the same headers", async () => {
  const { fetch, calls } = githubFetch([
    githubRepo({ name: "first" }),
    githubRepo({ name: "skipped", topics: [] }),
    githubRepo({ name: "needs encoding/x", owner: { login: "Some Owner" } }),
    githubRepo({ name: "no-owner", owner: undefined }),
  ]);

  await source(fetch, { token: "ghp_secret" }).fetchRepositories();

  expect(
    calls
      .slice(1)
      .map((call) => call.url)
      .sort(),
  ).toEqual([
    "https://api.github.com/repos/FacundoTF/first/languages",
    "https://api.github.com/repos/FacundoTF/no-owner/languages",
    "https://api.github.com/repos/Some%20Owner/needs%20encoding%2Fx/languages",
  ]);
  for (const { headers, signal } of calls.slice(1)) {
    expect(headers.get("accept")).toEqual("application/vnd.github+json");
    expect(headers.get("x-github-api-version")).toEqual("2022-11-28");
    expect(headers.get("user-agent")).toBeTruthy();
    expect(headers.get("authorization")).toEqual("Bearer ghp_secret");
    expect(signal instanceof AbortSignal).toBeTruthy();
  }
});

test("orders languages by bytes descending, then by name", async () => {
  const { fetch } = githubFetch([githubRepo()], {
    alpha: { CSS: 50, Zig: 500, HTML: 50, TypeScript: 9000 },
  });

  const [repository] = await source(fetch).fetchRepositories();

  expect(repository!.languages).toEqual(["TypeScript", "Zig", "CSS", "HTML"]);
});

test("falls back to the primary language when the breakdown is empty", async () => {
  const { fetch } = githubFetch(
    [githubRepo({ name: "with", language: "Go" }), githubRepo({ name: "without", language: null })],
    { with: {}, without: {} },
  );

  const repositories = await source(fetch).fetchRepositories();

  expect(repositories.map((repository) => repository.languages)).toEqual([["Go"], []]);
});

test("rejects with upstream_error when a languages request fails", async () => {
  const failures = [
    json({ message: "Bad credentials ghp_secret" }, { status: 403 }),
    json({ TypeScript: "lots" }),
    json(["TypeScript"]),
    new Response("<html>oops</html>"),
  ];
  for (const failure of failures) {
    const { fetch } = githubFetch([githubRepo({ name: "ok" }), githubRepo({ name: "bad" })], {
      bad: failure,
    });

    const error = await rejectionOf(
      () => source(fetch, { token: "ghp_secret" }).fetchRepositories(),
      AppError,
    );

    expect(error.code).toEqual("upstream_error");
    expect(!error.message.includes("ghp_secret")).toBeTruthy();
    expect(!String(error.cause).includes("ghp_secret")).toBeTruthy();
  }
});

test("rejects with upstream_error when a languages request throws", async () => {
  const failure = new TypeError("network down");
  const { fetch } = fakeFetch((url) => {
    if (url.endsWith("/languages")) throw failure;
    return json([githubRepo()]);
  });

  const error = await rejectionOf(() => source(fetch).fetchRepositories(), AppError);

  expect(error.code).toEqual("upstream_error");
  expect(error.cause).toEqual(failure);
});

test("normalises empty or unusable homepages to null", async () => {
  const homepages = ["", "   ", null, "javascript:alert(1)", "not a url", "ftp://files.dev"];
  const { fetch } = githubFetch(homepages.map((homepage) => githubRepo({ homepage })));

  const repositories = await source(fetch).fetchRepositories();

  expect(repositories.map((repository) => repository.homepageUrl)).toEqual(
    homepages.map(() => null),
  );
});

test("falls back to null fields and to updated_at when the repository was never pushed", async () => {
  const { fetch } = githubFetch(
    [githubRepo({ description: null, language: null, pushed_at: null })],
    { alpha: {} },
  );

  const [repository] = await source(fetch).fetchRepositories();

  expect(repository!.description).toEqual(null);
  expect(repository!.languages).toEqual([]);
  expect(repository!.updatedAt).toEqual("2026-05-02T10:00:00Z");
});

test("rejects with upstream_error when the payload does not match the schema", async () => {
  const payloads = [{ message: "not an array" }, [githubRepo({ stargazers_count: "many" })]];
  for (const payload of payloads) {
    const { fetch } = fakeFetch(() => json(payload));

    const error = await rejectionOf(() => source(fetch).fetchRepositories(), AppError);

    expect(error.code).toEqual("upstream_error");
  }
});

test("rejects with upstream_error when the body is not JSON", async () => {
  const { fetch } = fakeFetch(() => new Response("<html>oops</html>"));

  const error = await rejectionOf(() => source(fetch).fetchRepositories(), AppError);

  expect(error.code).toEqual("upstream_error");
});

test("rejects with upstream_error on a non-2xx response without leaking the token", async () => {
  const { fetch } = fakeFetch(() =>
    json({ message: "Bad credentials ghp_secret" }, { status: 401 }),
  );

  const error = await rejectionOf(
    () => source(fetch, { token: "ghp_secret" }).fetchRepositories(),
    AppError,
  );

  expect(error.code).toEqual("upstream_error");
  expect(error.status).toEqual(502);
  expect(!error.message.includes("ghp_secret")).toBeTruthy();
  expect(!String(error.cause).includes("ghp_secret")).toBeTruthy();
  expect(String(error.cause).includes("401")).toBeTruthy();
});

test("rejects with upstream_error when the request fails", async () => {
  const failure = new TypeError("network down");
  const { fetch } = fakeFetch(() => {
    throw failure;
  });

  const error = await rejectionOf(() => source(fetch).fetchRepositories(), AppError);

  expect(error.code).toEqual("upstream_error");
  expect(error.cause).toEqual(failure);
});
