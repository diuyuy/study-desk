import { config } from "dotenv";
import path from "node:path";
import { defineConfig } from "vitest/config";

config({ path: ".env.test" });

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
  test: {
    globalSetup: ["./test/apply-migrations.ts"],
    fileParallelism: false,
    include: ["test/integrations/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["test/units/**/*.ts"],
  },
});
