import { readFile, stat } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { FUNCTION_PATH, OUTPUT_DIR, type OutputConfig, STATIC_DIR } from "./vercel-output.ts";

/**
 * Serves `.vercel/output` the way Vercel does, for a production-like local run (`npm start`) and
 * the e2e suite: it interprets the routes in `config.json` (the subset `build-output.ts` emits),
 * serves static files with their overrides and calls the bundled function for `dest` routes.
 */

export type Listener = (req: IncomingMessage, res: ServerResponse) => void;

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".map": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
};

const substitute = (value: string, match: RegExpExecArray) =>
  value.replace(/\$(\d)/g, (_, index: string) => match[Number(index)] ?? "");

async function findFile(
  staticDir: string,
  config: OutputConfig,
  pathname: string,
): Promise<{ path: string; type: string } | null> {
  for (const [file, override] of Object.entries(config.overrides)) {
    if (`/${override.path}` === pathname) {
      return { path: join(staticDir, file), type: override.contentType };
    }
  }
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const root = resolve(staticDir);
  const path = resolve(root, `.${decoded}`);
  if (!path.startsWith(`${root}/`)) return null;
  if (Object.keys(config.overrides).some((file) => path === join(root, file))) return null;
  const isFile = await stat(path).then(
    (s) => s.isFile(),
    () => false,
  );
  if (!isFile) return null;
  return { path, type: CONTENT_TYPES[extname(path)] ?? "application/octet-stream" };
}

/** Request handler for a Build Output directory whose static files live in `staticDir`. */
export function createOutputHandler(staticDir: string, config: OutputConfig, fn: Listener) {
  return async (req: IncomingMessage, res: ServerResponse) => {
    const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
    const headers: Record<string, string> = {};
    const applyHeaders = () => {
      for (const [name, value] of Object.entries(headers)) res.setHeader(name, value);
    };
    const callFunction = () => {
      applyHeaders();
      fn(req, res);
    };

    let afterFilesystem = false;
    for (const route of config.routes) {
      if ("handle" in route) {
        const file = await findFile(staticDir, config, pathname);
        if (file !== null) {
          applyHeaders();
          res.setHeader("Content-Type", file.type);
          res.end(req.method === "HEAD" ? undefined : await readFile(file.path));
          return;
        }
        afterFilesystem = true;
        continue;
      }
      const match = new RegExp(route.src).exec(pathname);
      if (match === null) continue;
      if ("continue" in route) {
        for (const [name, value] of Object.entries(route.headers)) {
          headers[name] = substitute(value, match);
        }
      } else if ("status" in route) {
        applyHeaders();
        for (const [name, value] of Object.entries(route.headers)) {
          res.setHeader(name, substitute(value, match));
        }
        res.statusCode = route.status;
        res.end();
        return;
      } else if (route.dest === FUNCTION_PATH) {
        return callFunction();
      }
    }
    if (!afterFilesystem) throw new Error("config.json has no filesystem handle");
    res.statusCode = 404;
    res.end();
  };
}

async function main(): Promise<void> {
  const raw = await readFile(join(OUTPUT_DIR, "config.json"), "utf8").catch(() => {
    console.error(`No build output in ${OUTPUT_DIR}: run \`npm run build\` first.`);
    process.exit(1);
  });
  const config = JSON.parse(raw) as OutputConfig;
  const entry = pathToFileURL(join(OUTPUT_DIR, `functions${FUNCTION_PATH}.func/index.mjs`));
  const fn = (await import(entry.href)).default as Listener;

  const port = Number(process.env.PORT ?? 8000);
  const handler = createOutputHandler(STATIC_DIR, config, fn);
  createServer((req, res) => {
    handler(req, res).catch((error: unknown) => {
      console.error(error);
      res.statusCode = 500;
      res.end();
    });
  }).listen(port, () => {
    console.log(`Serving ${OUTPUT_DIR} on http://localhost:${port}`);
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
