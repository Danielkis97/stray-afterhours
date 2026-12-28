import { createServer, type ViteDevServer } from "vite";

// The game's own modules without a browser: vite reads them (pictures become plain addresses), and a night is played in
// this process, many times faster than in a page. Nothing is drawn.
let server: Promise<ViteDevServer> | null = null;
/** A server that shows nothing; `mode` is what a build would be made with ("store": core/edition). */
export const serve = (mode?: string) => createServer({ configFile: false, mode, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
export const bare = () => (server ??= serve());
export const load = async <T>(path: string): Promise<T> => (await (await bare()).ssrLoadModule(`/src/night/${path}.ts`)) as T;
export const shut = async () => { const s = server; server = null; await (await s)?.close(); };
/** What a test needs is laid out once by `setup` (a script that may call `load`) on globalThis; `evaluate` then works as on a page. */
export async function room(setup: string) {
  (globalThis as { load?: unknown }).load = load; await (0, eval)(setup);
  return { evaluate: async <A, R>(f: (a: A) => R, a?: A): Promise<Awaited<R>> => await f(a as A) };
}
