import type { Context } from "@oak/oak";
import { extname, join } from "node:path";

const HASHED_ASSETS_PREFIX = "/assets/";
const IMMUTABLE = "public, max-age=31536000, immutable";
const SHORT_LIVED = "public, max-age=3600";

/**
 * Maps a URL path to a file path under `root`, or `null` when the path must never be served:
 * empty segments (trailing or double slashes), dotfiles and dot segments, encoded separators, NUL
 * bytes and the raw `index.html` template (which has no per-locale tags). Segments are decoded one
 * by one, so `%2e%2e` and `..%2f` cannot climb out of `root`.
 */
export function resolveStaticPath(root: string, pathname: string): string | null {
  const segments: string[] = [];
  for (const raw of pathname.split("/").slice(1)) {
    let segment: string;
    try {
      segment = decodeURIComponent(raw);
    } catch {
      return null;
    }
    if (segment === "" || segment.startsWith(".") || /[/\\\0]/.test(segment)) return null;
    segments.push(segment);
  }
  if (segments.length === 0 || segments.join("/") === "index.html") return null;
  return join(root, ...segments);
}

/**
 * Serves a regular file from `root` and returns `true`, or returns `false` when there is none
 * (missing, directory or refused path) so the caller can fall through. Hashed build output under
 * `/assets/` is immutable; everything else is revalidated hourly.
 */
export async function serveStaticFile(
  { response }: Context,
  root: string,
  pathname: string,
): Promise<boolean> {
  const filePath = resolveStaticPath(root, pathname);
  if (filePath === null) return false;
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    if (!(await Deno.stat(filePath)).isFile) return false;
    bytes = await Deno.readFile(filePath);
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) return false;
    throw error;
  }
  response.type = extname(filePath);
  response.headers.set(
    "Cache-Control",
    pathname.startsWith(HASHED_ASSETS_PREFIX) ? IMMUTABLE : SHORT_LIVED,
  );
  response.body = bytes;
  return true;
}
