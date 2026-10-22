import { defineConfig } from "vite";

// Stable playtest build of Night Shift, served separately from the dev server.
export default defineConfig({
  build: {
    target: "es2022",
    outDir: "dist-play",
    emptyOutDir: true,
    rollupOptions: { input: { index: "night.html" } },
  },
  preview: { host: "127.0.0.1", port: 3141, strictPort: true },
});
