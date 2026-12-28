import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
const path = (s: string) =>
  fileURLToPath(new URL("../../" + s, import.meta.url));
export default defineConfig({
  resolve: {
    alias: {
      "@": path("src"),
      "server-only": path("tests/unit/server-only.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["scripts/scale/*.lab.ts"],
    testTimeout: 1200000,
  },
});
