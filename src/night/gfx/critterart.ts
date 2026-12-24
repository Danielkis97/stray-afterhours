// Portraits of the animals for the passport: one good picture of each, or its shadow while nobody has introduced you.
import type { CritterId } from "../data/critters";
import { beastOf, fishSprite, wispSprite } from "./lifeart";
import { Pix } from "./pixel";

const POSE: Partial<Record<CritterId, [string, string, number]>> = {
  cat: ["cat1", "sit", 0], bather: ["cat3", "curl", 0], sparrow: ["sparrow", "idle", 0], pigeon: ["pigeon", "idle", 0], hedgehog: ["hedgehog", "walk", 0], fox: ["fox", "look", 0], crow: ["crow", "idle", 0], ghost: ["ghost1", "float", 0], owl: ["owl", "idle", 0],
  squirrel: ["squirrel", "idle", 0], bat: ["bat", "fly", 0], rabbit: ["rabbit", "alert", 0], moth: ["moth", "fly", 0], crab: ["crab", "idle", 0], gull: ["gull", "idle", 0], frog: ["frog", "idle", 0],
};
/** What swims under the pier, small enough for a page: a long back, two fins, a slow tail, and the lights along it. */
function deep(): HTMLCanvasElement {
  const p = new Pix(38, 17), half = (u: number) => (u < 0.08 ? 2 + u * 30 : u < 0.55 ? 4 + Math.sin(((u - 0.08) / 0.47) * Math.PI) * 1.6 : 4 * (1 - (u - 0.55) / 0.45) + 0.6);
  for (let x = 0; x < 30; x++) { const h = half(x / 30); for (let y = 0; y < 17; y++) { const d = Math.abs(y - 8); if (d <= h) p.set(36 - x, y, d > h - 1 ? "#5af0ff" : d < 1 ? "#2a9ad0" : x % 5 === 2 && d < 3 ? "#8afff0" : "#14406a"); } }
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { p.set(26 - i, 8 + s * (4 + Math.min(4, i)), "#3ac0e8"); if (i < 5) p.set(25 - i, 8 + s * (4 + Math.min(4, i)), "#14406a"); p.set(6 - i + 1, 8 + s * i, "#5af0ff"); if (i > 1) p.set(7 - i + 1, 8 + s * (i - 1), "#2a9ad0"); }
  p.set(33, 6, "#fffbe0"); return p.canvas();
}
function ducks(): HTMLCanvasElement {
  const d = beastOf("hen").a.swim.r[0], k = beastOf("duckling").a.swim.r[0], c = document.createElement("canvas"); c.width = d.width + k.width + 2; c.height = d.height; const g = c.getContext("2d")!; g.drawImage(k, 0, d.height - k.height); g.drawImage(d, k.width + 2, 0); return c;
}
const paint = (id: CritterId): HTMLCanvasElement => { const q = POSE[id]; if (q) { const a = beastOf(q[0]).a; return (a[q[1]] ?? Object.values(a)[0]).r[q[2]]; } return id === "koi" ? fishSprite(0, 1, 2) : id === "wisp" ? wispSprite(0) : id === "duck" ? ducks() : deep(); };

const cache = new Map<string, HTMLCanvasElement>();
/** Cut to what is painted; `known` false: only its outline, filled with one colour. */
export function critterPortrait(id: CritterId, known: boolean, ink = "#6e5a3e"): HTMLCanvasElement {
  const key = `${id}:${known}:${ink}`, hit = cache.get(key); if (hit) return hit; const s = paint(id), g0 = document.createElement("canvas"); g0.width = s.width; g0.height = s.height; const q = g0.getContext("2d", { willReadFrequently: true })!; q.drawImage(s, 0, 0);
  const d = q.getImageData(0, 0, s.width, s.height).data; let x0 = s.width, y0 = s.height, x1 = 0, y1 = 0; for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) if (d[(y * s.width + x) * 4 + 3] > 90) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const out = document.createElement("canvas"); out.width = Math.max(1, x1 - x0 + 1); out.height = Math.max(1, y1 - y0 + 1); const g = out.getContext("2d")!; g.drawImage(s, -x0, -y0); if (!known) { g.globalCompositeOperation = "source-in"; g.fillStyle = ink; g.fillRect(0, 0, out.width, out.height); }
  cache.set(key, out); return out;
}
