import { defineConfig } from "vite";
export default defineConfig({
  server: { host: "127.0.0.1", port: 3140, strictPort: true },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 2500,
    rollupOptions: {
      // Night Shift is the main page; the earlier prototype stays reachable at /legacy.html.
      input: { index: "index.html", legacy: "legacy.html" },
      output: {
        manualChunks: (id: string) =>
          id.includes("@dimforge/rapier3d")
            ? "physics"
            : id.includes("/three/")
              ? "renderer"
              : undefined,
      },
    },
  },
});
