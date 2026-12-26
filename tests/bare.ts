import { createServer, type ViteDevServer } from "vite";

// The game's own modules without a browser: vite reads them (pictures become plain addresses), and a night is played in
// this process, many times faster than in a page. Nothing is drawn.
let server: Promise<ViteDevServer> | null = null;
export const bare = () => (server ??= createServer({ configFile: false, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } }));
export const load = async <T>(path: string): Promise<T> => (await (await bare()).ssrLoadModule(`/src/night/${path}.ts`)) as T;
export const shut = async () => { const s = server; server = null; await (await s)?.close(); };
