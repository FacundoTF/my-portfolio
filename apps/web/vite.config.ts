import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Vite resolves modules like Node, so the Deno workspace import is mapped by hand.
const sharedEntry = fileURLToPath(new URL("../../packages/shared/mod.ts", import.meta.url));

export default defineConfig({
  // Without a package.json here Vite would put its cache in an ancestor directory's node_modules.
  cacheDir: fileURLToPath(new URL("../../node_modules/.vite", import.meta.url)),
  plugins: [react()],
  resolve: { alias: { "@portfolio/shared": sharedEntry } },
  build: {
    // The CSP only allows `font-src 'self'`, so small fonts must not be inlined as data: URIs.
    assetsInlineLimit: 0,
  },
  server: { proxy: { "/api": "http://localhost:8000" } },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
    unstubGlobals: true,
  },
});
