import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/*/src/**/*.test.ts", "apps/*/src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      // Business logic only. Screens are covered by the end-to-end tests.
      include: ["packages/*/src/**/*.ts", "apps/api/src/**/*.ts", "apps/web/src/**/*.ts"],
      exclude: [
        "**/*.test.ts",
        "apps/api/src/server.ts",
        "apps/api/src/dev.ts",
        "apps/api/src/cli.ts",
        "apps/web/src/mirror/capture.ts",
        "apps/web/src/mirror/styles.ts",
        "apps/web/src/desk/small-photo.ts",
        "**/*.d.ts",
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        "packages/fit-engine/src/**": { lines: 100, functions: 100, branches: 95 },
        "packages/body-vision/src/**": { lines: 95, functions: 100, branches: 85 },
      },
    },
  },
});
