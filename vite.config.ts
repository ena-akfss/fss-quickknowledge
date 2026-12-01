import { defineConfig } from "vitest/config";
import preact from "@preact/preset-vite";

// Relative base + hash routing: the build works under any GitHub Pages project subpath.
export default defineConfig({
  base: "./",
  plugins: [preact()],
  define: {
    __QK_BUILD__: JSON.stringify(process.env.QK_BUILD === "preview" ? "preview" : "public"),
  },
  build: { target: "es2020", chunkSizeWarningLimit: 1200 },
  test: { include: ["tests/unit/**/*.test.ts"] },
});
