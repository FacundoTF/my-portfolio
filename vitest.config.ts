import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      "apps/web",
      {
        test: {
          name: "node",
          environment: "node",
          include: [
            "apps/api/tests/**/*.test.ts",
            "packages/shared/tests/**/*.test.ts",
            "scripts/tests/**/*.test.ts",
          ],
          restoreMocks: true,
          unstubGlobals: true,
          unstubEnvs: true,
        },
      },
    ],
  },
});
