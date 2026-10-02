import { assertEquals } from "@std/assert";
import { resolveStaticPath } from "../../../../src/shared/http/web/static-files.ts";

const ROOT = "/srv/dist";

Deno.test("resolveStaticPath maps plain paths under the root", () => {
  assertEquals(resolveStaticPath(ROOT, "/favicon.svg"), "/srv/dist/favicon.svg");
  assertEquals(resolveStaticPath(ROOT, "/assets/app-1a2b.js"), "/srv/dist/assets/app-1a2b.js");
  assertEquals(resolveStaticPath(ROOT, "/a%20b.txt"), "/srv/dist/a b.txt");
});

Deno.test("resolveStaticPath refuses traversal, in every spelling", () => {
  for (
    const path of [
      "/..",
      "/../secret",
      "/assets/../../secret",
      "/%2e%2e/secret",
      "/%2E%2E%2Fsecret",
      "/..%2fsecret",
      "/assets/..%5csecret",
      "/assets/%2e%2e/%2e%2e/secret",
    ]
  ) {
    assertEquals(resolveStaticPath(ROOT, path), null, path);
  }
});

Deno.test("resolveStaticPath refuses dotfiles, directories, NUL bytes and bad encoding", () => {
  for (
    const path of [
      "/.env",
      "/assets/.hidden",
      "/.git/config",
      "/%2eenv",
      "/assets/",
      "//favicon.svg",
      "/",
      "/a%00b",
      "/%E0%A4%A",
    ]
  ) {
    assertEquals(resolveStaticPath(ROOT, path), null, path);
  }
});

Deno.test("resolveStaticPath never serves the raw index.html template", () => {
  assertEquals(resolveStaticPath(ROOT, "/index.html"), null);
  assertEquals(resolveStaticPath(ROOT, "/docs/index.html"), "/srv/dist/docs/index.html");
});
