import { ConfigError, loadConfig } from "./src/shared/config/env.ts";
import { createApp } from "./src/shared/http/app.ts";

function main() {
  let config;
  try {
    config = loadConfig(Deno.env.toObject());
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error(error.message);
      Deno.exit(1);
    }
    throw error;
  }

  const app = createApp({ config });
  app.addEventListener("listen", ({ port }) => {
    console.log(`API listening on http://localhost:${port} (${config.appEnv})`);
  });
  return app.listen({ port: config.port });
}

await main();
