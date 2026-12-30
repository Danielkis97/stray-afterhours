// What a night does to the street stays there: where something went off the ground is cracked and black, the cracks glow and
// cool down, rime melts, slime dries, and of a broken crate the boards are left. Drawing only: the simulation never asks.
import { hash2 } from "../core/rng";
import { vn } from "./noise";
import { TILE } from "../world/map";
import { Pix } from "./pixel";
import { pen, surface } from "./surface";

type Kind = "fire" | "toxic" | "frost" | "dust";
type Mark = { img: HTMLCanvasElement; hot: HTMLCanvasElement | null };
type Scar = { x: number; y: number; r: number; v: number; kind: Kind; t: number; /** its own picture where a wall or water takes a piece of it */ own?: Mark };
/** Seconds a scar stays whole, and how long it takes to go. */
const STAY: Record<Kind, number> = { fire: 100, toxic: 45, frost: 16, dust: 100 }, GO = 8, HOT = 7, MOST = 64;
const SOOT: Record<Kind, [string, string] | null> = { fire: ["#07050c9c", "#07050c56"], toxic: ["#1c3a10a0", "#1c3a1058"], frost: ["#cfe8ff5c", "#a8ccff34"], dust: null };
const EMBER: Record<Kind, string[] | null> = { fire: ["#fff0b0", "#ffb03a", "#ff6a26"], toxic: ["#e0ffc0", "#8cf05a", "#4ab83a"], frost: null, dust: null };

const made = new Map<string, { img: HTMLCanvasElement; hot: HTMLCanvasElement | null }>();
function paint(kind: Kind, R: number, v: number) {
  const key = `${kind}:${R}:${v}`, old = made.get(key); if (old) return old;
  const w = R * 2 + 8, h = Math.ceil(R * 1.4) + 8, cx = w >> 1, cy = h >> 1, p = new Pix(w, h), g = EMBER[kind] ? new Pix(w, h) : null, soot = SOOT[kind], seed = R * 31 + v * 7;
  if (soot) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (x + 0.5 - cx) / R, dy = (y + 0.5 - cy) / (R * 0.7), d = Math.hypot(dx, dy), edge = 0.42 + vn(x + seed * 9, y * 1.4, 9, seed) * 0.42 + vn(x, y * 1.4 + seed * 5, 4, seed + 1) * 0.16;
    if (d < edge * 0.62) p.set(x, y, soot[0]); else if (d < edge) p.set(x, y, soot[1]);
  }
  // Cracks: a few arms that wander outward and fork once, dark, with the broken edge catching a little light below it.
  const cut: [number, number, number][] = [], arms = kind === "frost" ? 0 : 5 + v;
  const walk = (x: number, y: number, a: number, len: number, k: number, fork: boolean) => {
    for (let i = 0; i < len; i++) {
      const n = hash2(Math.round(x * 3), Math.round(y * 3) + i, seed + k); if (i % 4 === 0) a += (n - 0.5) * 1.1;
      x += Math.cos(a); y += Math.sin(a) * 0.7; const d = Math.hypot((x - cx) / R, (y - cy) / (R * 0.7)); if (d > 1.04) return; cut.push([Math.round(x), Math.round(y), d]);
      if (fork && i > len * 0.3 && n > 0.86) { fork = false; walk(x, y, a + (n > 0.93 ? 0.8 : -0.8), len * 0.45, k + 20, false); }
    }
  };
  for (let i = 0; i < arms; i++) walk(cx, cy, (i / arms) * Math.PI * 2 + hash2(i, seed, 5) * 0.9, R * (0.62 + hash2(i, seed, 6) * 0.5), i, true);
  const ink = new Set(cut.map(([x, y]) => y * w + x)); for (const [x, y] of cut) if (!ink.has((y + 1) * w + x)) p.set(x, y + 1, "#d8d0f02e");
  for (const [x, y, d] of cut) { p.set(x, y, "#06040bd8"); if (d < 0.22) p.set(x + 1, y, "#06040bd8"); if (g && d < 0.8) { const c = EMBER[kind]!; g.set(x, y, c[d < 0.2 ? 0 : d < 0.48 ? 1 : 2]); } }
  if (kind === "dust") for (let i = 0; i < 7; i++) { const a = hash2(i, seed, 8) * Math.PI * 2, d = R * (0.35 + hash2(i, seed, 9) * 0.5), x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d * 0.7); p.rect(x, y, 2, 1, "#8c84a0"); p.rect(x, y + 1, 2, 1, "#2a2438"); } // chips of the pavement
  const out = { img: p.canvas(), hot: g ? g.canvas() : null }; made.set(key, out); return out;
}

const boards = new Map<string, HTMLCanvasElement>();
/** What is left of something that was broken: flat on the ground, one dark line round every piece. */
export function wreck(kind: string, v: number): HTMLCanvasElement | null {
  const tone = kind === "barrel" ? ["#e07a4a", "#a84a30", "#5e2624"] : kind === "crate" ? ["#c89a68", "#8e6844", "#503828"] : kind === "trash" ? ["#8a94a8", "#5a6278", "#343a4c"] : null; if (!tone) return null;
  const key = `${kind}${v}`, old = boards.get(key); if (old) return old;
  const p = new Pix(34, 22), n = kind === "trash" ? 3 : 5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + hash2(i, v, 61), d = 5 + hash2(i, v, 62) * 6, x = 17 + Math.cos(a) * d, y = 11 + Math.sin(a) * d * 0.6, q = hash2(i, v, 63) * Math.PI, l = 3 + hash2(i, v, 64) * 3, ux = Math.cos(q) * l, uy = Math.sin(q) * l * 0.6;
    p.line(Math.round(x - ux), Math.round(y - uy) + 1, Math.round(x + ux), Math.round(y + uy) + 1, tone[2]); p.line(Math.round(x - ux), Math.round(y - uy), Math.round(x + ux), Math.round(y + uy), tone[i % 3 === 1 ? 1 : 0]);
  }
  if (kind === "barrel") for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; if (i % 11 > 1) p.set(Math.round(17 + Math.cos(a) * 6), Math.round(11 + Math.sin(a) * 3), i > 11 ? "#c8ccd8" : "#6a7088"); } // its hoop
  p.outline("#0b0812", false); const c = p.canvas(); boards.set(key, c); return c;
}

export class Scars {
  /** `firm`: whether this place is open ground; without it everything is. */
  constructor(private firm?: (x: number, y: number) => boolean) {}
  private list: Scar[] = []; private seen = new WeakSet<object>();
  get count() { return this.list.length; }
  /** Something went off here. The same spot is not cracked twice: it only heats up again. */
  mark(what: object, x: number, y: number, size: number, el: string | undefined, solid: boolean): boolean {
    if (size < 13 || !solid) return false; if (this.seen.has(what)) return true; this.seen.add(what);
    const kind: Kind = el === "toxic" || el === "frost" || el === "dust" ? el : "fire", r = Math.min(52, Math.max(12, Math.round((size * 0.86) / 4) * 4));
    for (const s of this.list) if (s.kind === kind && Math.hypot(s.x - x, (s.y - y) * 1.4) < Math.max(s.r, r) * 0.6) { if (r <= s.r) s.t = Math.min(s.t, 1.5); else { s.r = r; s.t = 0; s.own = undefined; } return true; }
    if (this.list.length >= MOST) this.list.shift();
    this.list.push({ x: Math.round(x), y: Math.round(y), r, v: Math.floor(hash2(Math.round(x), Math.round(y), 71) * 3), kind, t: 0 }); return true;
  }
  /** The picture of a scar: the common one, or a copy of its own without the tiles that are no ground (house fronts, water). Looked up once per scar. */
  private pic(s: Scar): Mark {
    const q = paint(s.kind, s.r, s.v); if (s.own || !this.firm) return s.own ?? q;
    const w = q.img.width, h = q.img.height, x0 = s.x - (w >> 1), y0 = s.y - (h >> 1), off: [number, number][] = [];
    for (let y = Math.floor(y0 / TILE); y * TILE < y0 + h; y++) for (let x = Math.floor(x0 / TILE); x * TILE < x0 + w; x++) if (!this.firm((x + 0.5) * TILE, (y + 0.5) * TILE)) off.push([x * TILE - x0, y * TILE - y0]);
    const cut = (img: HTMLCanvasElement) => { const o = surface(w, h), c = pen(o); c.drawImage(img, 0, 0); for (const [x, y] of off) c.clearRect(x, y, TILE, TILE); return o; };
    return (s.own = off.length ? { img: cut(q.img), hot: q.hot && cut(q.hot) } : q);
  }
  private wrecks: { x: number; y: number; img: HTMLCanvasElement }[] = [];
  /** Something was broken here: its boards stay until the night is over. */
  broke(p: { x: number; y: number; kind: string }) { if (this.seen.has(p)) return; this.seen.add(p); const img = wreck(p.kind, Math.floor(hash2(p.x, p.y, 73) * 4)); if (img) this.wrecks.push({ x: p.x, y: p.y, img }); }
  /** What still glows gives its light to whoever walks past, at most twelve of them, the freshest first. */
  lights(add: (l: { x: number; y: number; h: number; r: number; color: string; a: number }) => void, on: (x: number, y: number, m: number) => boolean) {
    let n = 0; for (let i = this.list.length - 1; i >= 0 && n < 12; i--) {
      const s = this.list[i], c = EMBER[s.kind]; if (!c || s.t >= HOT || !on(s.x, s.y, s.r * 2)) continue; n++;
      add({ x: s.x, y: s.y, h: 3, r: s.r * 1.9, color: c[2], a: 0.55 * (1 - s.t / HOT) ** 1.5 });
    }
  }
  /** On the ground, before anybody stands on it. `hot` takes what still glows. */
  draw(c: CanvasRenderingContext2D, X: (v: number) => number, Y: (v: number) => number, on: (x: number, y: number, m: number) => boolean, dt: number, hot: ((img: HTMLCanvasElement, x: number, y: number, a: number) => void) | null) {
    let old = false; for (const w of this.wrecks) if (on(w.x, w.y, 20)) c.drawImage(w.img, X(w.x) - 17, Y(w.y) - 12);
    for (const s of this.list) {
      s.t += dt; const left = STAY[s.kind] + GO - s.t; if (left <= 0) { old = true; continue; } if (!on(s.x, s.y, s.r + 6)) continue;
      const q = this.pic(s), x = X(s.x) - (q.img.width >> 1), y = Y(s.y) - (q.img.height >> 1);
      c.globalAlpha = Math.min(1, Math.ceil((left / GO) * 4) / 4) * 0.9; c.drawImage(q.img, x, y);
      if (hot && q.hot && s.t < HOT) hot(q.hot, x, y, Math.ceil((1 - s.t / HOT) ** 1.5 * 6) / 6);
    }
    c.globalAlpha = 1; if (old) this.list = this.list.filter((s) => s.t < STAY[s.kind] + GO);
  }
}
