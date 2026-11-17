import { getRequestListener } from "@hono/node-server";
import { composeApp } from "./compose.ts";
import { loadConfig } from "./shared/config/env.ts";

/**
 * Entry point of the Vercel function, bundled by `scripts/build-output.ts`. The app is composed
 * once per instance and reused by warm invocations. A `ConfigError` fails the cold start, and its
 * message (variable names only, never values) shows up in the function logs.
 */
const app = composeApp(loadConfig(process.env));

export default getRequestListener(app.fetch);
