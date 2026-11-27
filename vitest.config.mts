import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.spec.ts"],
    alias: { "server-only": new URL("./src/test/server-only.ts", import.meta.url).pathname },
  },
});
