import { assert, assertEquals, assertRejects } from "@std/assert";
import { AppError } from "../../../src/shared/errors.ts";
import { GithubProjectSource } from "../../../src/projects/infrastructure/github-project-source.ts";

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

function fakeFetch(respond: () => Response | Promise<Response>) {
  const calls: Call[] = [];
  const fetch = ((input: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(input), headers: new Headers(init?.headers), signal: init?.signal });
    return Promise.resolve(respond());
  }) as typeof globalThis.fetch;
  return { fetch, calls };
}

const json = (body: unknown, init?: ResponseInit) => new Response(JSON.stringify(body), init);

function source(
  fetch: typeof globalThis.fetch,
  options: { token?: string | null; topic?: string } = {},
) {
  return new GithubProjectSource({ username: "FacundoTF", topic: "portfolio", fetch, ...options });
}

Deno.test("requests the owner's repositories with the documented headers", async () => {
  const { fetch, calls } = fakeFetch(() => json([]));

  await source(fetch).fetchRepositories();

  assertEquals(calls.length, 1);
  assertEquals(
    calls[0]!.url,
    "https://api.github.com/users/FacundoTF/repos?per_page=100&type=owner&sort=updated",
  );
  const { headers } = calls[0]!;
  assertEquals(headers.get("accept"), "application/vnd.github+json");
  assertEquals(headers.get("x-github-api-version"), "2022-11-28");
  assert(headers.get("user-agent"));
  assertEquals(headers.get("authorization"), null);
  assert(calls[0]!.signal instanceof AbortSignal);
});

Deno.test("sends the token as a bearer credential when configured", async () => {
  const { fetch, calls } = fakeFetch(() => json([]));

  await source(fetch, { token: "ghp_secret" }).fetchRepositories();

  assertEquals(calls[0]!.headers.get("authorization"), "Bearer ghp_secret");
});

Deno.test("keeps only non-fork, non-archived repositories with the topic", async () => {
  const { fetch } = fakeFetch(() =>
    json([
      githubRepo({ name: "kept" }),
      githubRepo({ name: "fork", fork: true }),
      githubRepo({ name: "archived", archived: true }),
      githubRepo({ name: "no-topic", topics: ["deno"] }),
      githubRepo({ name: "no-topics", topics: [] }),
      githubRepo({ name: "case-insensitive", topics: ["Portfolio"] }),
    ])
  );

  const repositories = await source(fetch).fetchRepositories();

  assertEquals(repositories.map((repository) => repository.name), ["kept", "case-insensitive"]);
});

Deno.test("maps a repository to a locale-independent snapshot", async () => {
  const { fetch } = fakeFetch(() => json([githubRepo()]));

  assertEquals(await source(fetch).fetchRepositories(), [{
    name: "alpha",
    description: "An alpha project",
    url: "https://github.com/FacundoTF/alpha",
    homepageUrl: "https://alpha.dev",
    primaryLanguage: "TypeScript",
    topics: ["portfolio", "deno"],
    stars: 4,
    updatedAt: "2026-05-01T10:00:00Z",
  }]);
});

Deno.test("normalises empty or unusable homepages to null", async () => {
  const homepages = ["", "   ", null, "javascript:alert(1)", "not a url", "ftp://files.dev"];
  const { fetch } = fakeFetch(() => json(homepages.map((homepage) => githubRepo({ homepage }))));

  const repositories = await source(fetch).fetchRepositories();

  assertEquals(repositories.map((repository) => repository.homepageUrl), homepages.map(() => null));
});

Deno.test("falls back to null fields and to updated_at when the repository was never pushed", async () => {
  const { fetch } = fakeFetch(() =>
    json([githubRepo({ description: null, language: null, pushed_at: null })])
  );

  const [repository] = await source(fetch).fetchRepositories();

  assertEquals(repository!.description, null);
  assertEquals(repository!.primaryLanguage, null);
  assertEquals(repository!.updatedAt, "2026-05-02T10:00:00Z");
});

Deno.test("rejects with upstream_error when the payload does not match the schema", async () => {
  const payloads = [{ message: "not an array" }, [githubRepo({ stargazers_count: "many" })]];
  for (const payload of payloads) {
    const { fetch } = fakeFetch(() => json(payload));

    const error = await assertRejects(() => source(fetch).fetchRepositories(), AppError);

    assertEquals(error.code, "upstream_error");
  }
});

Deno.test("rejects with upstream_error when the body is not JSON", async () => {
  const { fetch } = fakeFetch(() => new Response("<html>oops</html>"));

  const error = await assertRejects(() => source(fetch).fetchRepositories(), AppError);

  assertEquals(error.code, "upstream_error");
});

Deno.test("rejects with upstream_error on a non-2xx response without leaking the token", async () => {
  const { fetch } = fakeFetch(() =>
    json({ message: "Bad credentials ghp_secret" }, { status: 401 })
  );

  const error = await assertRejects(
    () => source(fetch, { token: "ghp_secret" }).fetchRepositories(),
    AppError,
  );

  assertEquals(error.code, "upstream_error");
  assertEquals(error.status, 502);
  assert(!error.message.includes("ghp_secret"));
  assert(!String(error.cause).includes("ghp_secret"));
  assert(String(error.cause).includes("401"));
});

Deno.test("rejects with upstream_error when the request fails", async () => {
  const failure = new TypeError("network down");
  const { fetch } = fakeFetch(() => {
    throw failure;
  });

  const error = await assertRejects(() => source(fetch).fetchRepositories(), AppError);

  assertEquals(error.code, "upstream_error");
  assertEquals(error.cause, failure);
});
