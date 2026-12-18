import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    testTimeout: 30000,
    hookTimeout: 60000,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: "",
      PGLITE_DIR: "memory://",
      SESSION_SECRET: "test-secret-test-secret-test-secret",
      OPS_USERNAME: "manager",
      OPS_PASSWORD: "afternotes2026",
      OPS_ROUTE_SLUG: "floor-test-slug",
    },
    fileParallelism: false,
  },
});
