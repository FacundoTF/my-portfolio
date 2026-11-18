import { serve } from "@hono/node-server";
import { composeApp } from "./compose.ts";
import { type Config, ConfigError, loadConfig } from "./shared/config/env.ts";

/** Local API server for development (`npm run dev:api`); Vite proxies `/api` to it. */
let config: Config;
try {
  config = loadConfig(process.env);
} catch (error) {
  if (error instanceof ConfigError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}

const { appEnv, port } = config;
serve({ fetch: composeApp(config).fetch, port }, ({ port }) => {
  console.log(`API listening on http://localhost:${port} (${appEnv})`);
});
