import { defineConfig } from "vite";

// Single-bundle build for the encrypted private playtest (see tools/protect.mjs).
export default defineConfig({
  build: {
    target: "es2022",
    outDir: "dist-private",
    emptyOutDir: true,
    rollupOptions: { input: { index: "night.html" }, output: { inlineDynamicImports: true } },
  },
});
