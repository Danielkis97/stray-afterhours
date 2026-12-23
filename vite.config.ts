import { defineConfig } from "vite";
export default defineConfig({
  server: { host: "127.0.0.1", port: 3140, strictPort: true },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 2500,
    rollupOptions: {
      // The earlier prototype (legacy.html) only runs in development; it is not part of the published game.
      input: { index: "index.html" },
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
