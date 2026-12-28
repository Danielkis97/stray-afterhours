import { createServer } from "vite";
const srv = await createServer({ configFile: false, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
const L = await srv.ssrLoadModule("/src/night/gfx/walker_looks.ts"), W = await srv.ssrLoadModule("/src/night/gfx/walker.ts"), P = await srv.ssrLoadModule("/src/night/gfx/walker_parts.ts");
const base = structuredClone(L.LOOKS[0].a), paint = (a) => W.paintWalker(structuredClone(a), "front", "idle", 0).data, diff = (a, b) => { const p = paint(a), q = paint(b); let n = 0; for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) n++; return n; };
const other = { fur: ["#e88a3a", "#5f6678"], hair: ["#e8c070", "#4a8af0"], eyes: ["#f04858", "#3ad070"], skin: ["#f6d4c4", "#8a5a3a"] };
console.log("pixels that change when only this colour changes. columns: fur skin hair eyes");
for (const k of L.KINDS) for (const hair of ["none", "wolfcut", "bob"]) for (const hat of ["none", "cap", "beanie"]) {
  const a = { ...structuredClone(base), archetype: k.id }; a.layers.hair = hair; a.layers.headwear = L.OPTIONS.headwear.some((h) => h.id === hat) ? hat : "none";
  const r = Object.entries(other).map(([c, [x, y]]) => { const one = structuredClone(a), two = structuredClone(a); one.colors[c] = x; two.colors[c] = y; return diff(one, two); });
  if (hat === "none" || hair === "wolfcut") console.log(k.id.padEnd(10), hair.padEnd(8), a.layers.headwear.padEnd(8), r.join(" "));
}
console.log("hats", L.OPTIONS.headwear.map((h) => h.id).join(" "));
const bare = (h) => { const a = structuredClone(base); a.layers.headwear = h; return a; };
console.log("hair colour still seen under each hat:", L.OPTIONS.headwear.map((h) => { const a = bare(h.id), b = bare(h.id); a.colors.hair = "#e8c070"; b.colors.hair = "#4a8af0"; return `${h.id} ${diff(a, b)}`; }).join(", "));
await srv.close(); process.exit(0);
