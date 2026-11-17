/**
 * The subset of Vercel's Build Output API v3 (`.vercel/output/config.json`) this project emits.
 * `scripts/build-output.ts` writes it and `apps/api/src/dev.ts --serve-output` interprets it, so
 * the local production-like server and e2e tests run the same routing as Vercel.
 * See https://vercel.com/docs/build-output-api/v3/configuration
 */
export type Route =
  | { src: string; headers: Record<string, string>; continue: true }
  | { src: string; status: number; headers: Record<string, string> }
  | { src: string; dest: string }
  | { handle: "filesystem" };

export interface OutputConfig {
  version: 3;
  routes: Route[];
  overrides: Record<string, { path: string; contentType: string }>;
}

export const OUTPUT_DIR = ".vercel/output";
export const STATIC_DIR = `${OUTPUT_DIR}/static`;
/** The single function; Vercel serves `functions/api.func` at the path `/api`. */
export const FUNCTION_PATH = "/api";
