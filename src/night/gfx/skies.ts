// The air of the open world (docs/WORLD.md): one wind that rolls over the whole land and bends whatever grows in it,
// water that moves, and in every region its own weather and its own light. Everything is placed by where it is, not by
// where the camera is: walk out of the rain and you see it falling behind you. Looks only.
import { hash2 } from "../core/rng";
import { District, MAP_H, MAP_W, T, TILE, idx, type CityMap, type Prop } from "../world/map";
import { TOWN } from "../world/places";
import { HOT } from "../world/wilds";
import { mix, Pix, rgba } from "./pixel";
import { CPX, CT, FOAM_N, SWELL, lag, poolJob, poolKind, swell, type Pool } from "./pools";
import { PUFF_N, PUFF_R, RING_N, puffStrip, ringSprite } from "./lifeart";
import type { Sprite } from "./props";
import type { Renderer } from "./renderer";
import { vn } from "./noise";
import { pen } from "./surface";

export { SWELL, swell } from "./pools";
type Ctx = CanvasRenderingContext2D;
/** The nine airs: the town, then the eight regions in the order of their districts. */
export const AIR = { town: 0, frost: 1, springs: 2, graves: 3, woods: 4, heights: 5, meadow: 6, beach: 7, marsh: 8 } as const;
export type Air = keyof typeof AIR;
const N = 9, airOf = (d: number) => (d >= District.Frost ? d - District.Frost + 1 : 0);
// Night light of each region, and how hard the wind blows there.
const NIGHT = ["#4a5288", "#667cba", "#6c5690", "#3e6466", "#3c5f68", "#5e5286", "#5668a4", "#3c7094", "#4a6650"];
const BLOW = [0.6, 0.8, 0.5, 0.4, 0.5, 0.95, 1, 1, 0.35];
const lum = (c: string) => { const v = rgba(c); return (v & 255) * 0.3 + ((v >>> 8) & 255) * 0.55 + ((v >>> 16) & 255) * 0.15; };
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const mod = (v: number, m: number) => ((v % m) + m) % m;

// ---- which air lies where: a coarse field per region, blurred over some ten tiles
const B = 4, FW = MAP_W / B, FH = MAP_H / B, BPX = B * TILE;
function fields(map: CityMap) {
  const F: Float32Array[] = [];
  for (let a = 0; a < N; a++) {
    let f = new Float32Array(FW * FH);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const tx = x * B + 2, ty = y * B + 2, town = tx >= TOWN.x && tx < TOWN.x + TOWN.w && ty >= TOWN.y && ty < TOWN.y + TOWN.h;
      f[y * FW + x] = (town ? 0 : airOf(map.district[idx(tx, ty)])) === a ? 1 : 0;
    }
    for (let n = 0; n < 2; n++) { const g = new Float32Array(FW * FH); for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { let s = 0, k = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= FW || Y >= FH) continue; s += f[Y * FW + X]; k++; } g[y * FW + x] = s / k; } f = g; }
    F.push(f);
  }
  return F;
}
const known = new WeakMap<CityMap, Float32Array[]>();
const fieldsOf = (map: CityMap) => { let f = known.get(map); if (!f) known.set(map, (f = fields(map))); return f; };
function look(f: Float32Array, x: number, y: number) {
  const a = clamp(x / BPX - 0.5, 0, FW - 1.001), b = clamp(y / BPX - 0.5, 0, FH - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, g = j * FW + i;
  return (f[g] * (1 - u) + f[g + 1] * u) * (1 - v) + (f[g + FW] * (1 - u) + f[g + FW + 1] * u) * v;
}
/** The colour of the night at a place (world pixels). `base` is the town's own light by the clock. */
export function ambientAt(map: CityMap, x: number, y: number, base = NIGHT[0]) { return blend(fieldsOf(map).map((f) => look(f, x, y)), base); }
function blend(w: ArrayLike<number>, base: string, tint?: string, k = 0) {
  const day = clamp(lum(base) / lum(NIGHT[0]), 0.9, 1.6); let r = 0, g = 0, b = 0, s = 0;
  for (let a = 0; a < N; a++) { if (w[a] < 0.004) continue; const v = rgba(a ? NIGHT[a] : base), m = a ? day : 1; r += (v & 255) * w[a] * m; g += ((v >>> 8) & 255) * w[a] * m; b += ((v >>> 16) & 255) * w[a] * m; s += w[a]; }
  const h = (v: number) => clamp(Math.round(v / (s || 1) / 3) * 3, 0, 255).toString(16).padStart(2, "0"); // in steps, the light keeps a table of colours
  const c = `#${h(r)}${h(g)}${h(b)}`; return tint && k > 0.01 ? mix(c, tint, Math.round(k * 20) / 20) : c;
}

// ---- patterns that repeat without a seam
function noiseTile(w: number, h: number, sx: number, sy: number, seed: number) {
  const gx = Math.round(w / sx), gy = Math.round(h / sy), at = (i: number, j: number) => hash2(mod(i, gx), mod(j, gy), seed), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = (x / w) * gx, b = (y / h) * gy, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v);
    out[y * w + x] = (at(i, j) * (1 - U) + at(i + 1, j) * U) * (1 - V) + (at(i, j + 1) * (1 - U) + at(i + 1, j + 1) * U) * V;
  }
  return out;
}
function sheet(w: number, h: number, f: (x: number, y: number, i: number) => number): HTMLCanvasElement { const p = new Pix(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) p.data[y * w + x] = f(x, y, y * w + x); return p.canvas(); }
const tone = (hex: string, a: number) => ((Math.round(a * 255) << 24) | (rgba(hex) & 0xffffff)) >>> 0;
/** Mist in three flat steps with torn rims. */
function mistSheet(color: string, seed: number, thick: number) {
  const a = noiseTile(256, 256, 64, 32, seed), b = noiseTile(256, 256, 21, 13, seed + 1), c = noiseTile(256, 256, 8, 4, seed + 2), t = [0.16, 0.28, 0.4].map((q) => tone(color, q * thick));
  return sheet(256, 256, (x, y, i) => { const v = a[i] * 0.6 + b[i] * 0.28 + c[i] * 0.12 + ((x + y) & 1 ? 0.006 : -0.006); return v > 0.64 ? t[2] : v > 0.55 ? t[1] : v > 0.47 ? t[0] : 0; });
}
/** Steam: tall soft tongues in two flat tones. */
function steamSheet(seed: number, k: number) {
  const a = noiseTile(96, 128, 16, 32, seed), b = noiseTile(96, 128, 8, 14.3, seed + 1), hi = tone("#fff4fa", 0.42 * k), lo = tone("#f0dcec", 0.22 * k);
  return sheet(96, 128, (_x, _y, i) => { const v = a[i] * 0.66 + b[i] * 0.34; return v > 0.62 ? hi : v > 0.5 ? lo : 0; });
}
/** Light running over water: thin bent lines where two swells meet. */
function rippleSheet(seed: number, thin: number, a: number) {
  const n = noiseTile(192, 128, 24, 8, seed), m = noiseTile(192, 128, 12, 5.33, seed + 1), gap = noiseTile(192, 128, 16, 5.33, seed + 2), hi = tone("#eaf8ff", a), lo = tone("#9cd0f0", a * 0.55);
  return sheet(192, 128, (_x, _y, i) => { const v = Math.abs(n[i] * 0.66 + m[i] * 0.34 - 0.5); const g = gap[i] - 0.44; return g < 0 ? 0 : v < thin * 0.5 && g > 0.08 ? hi : v < thin ? lo : 0; });
}

type Bit = { x: number; y: number; r: number; q: number };
const bits = (n: number, seed: number): Bit[] => Array.from({ length: n }, (_, i) => ({ x: hash2(i, 1, seed) * 4096, y: hash2(i, 2, seed) * 4096, r: hash2(i, 3, seed), q: hash2(i, 4, seed) }));
type Loose = { kind: "leaf" | "petal" | "needle" | "paper" | "feather" | "drop" | "dust" | "snow" | "spark"; x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; c: string; p: number };
type Tree = { x: number; y: number; top: number; r: number; leaf: string[]; kind: Loose["kind"]; next: number };
const LEAF: [RegExp, string[], Loose["kind"], number][] = [
  [/cherry|blossom/, ["#ffc4dc", "#f8a4c8", "#ffe4ee"], "petal", 58], [/maple/, ["#e8743c", "#c84c38", "#f0a04a"], "leaf", 54], [/birch/, ["#d8c858", "#a8b850", "#e8dc7c"], "leaf", 56],
  [/fir/, ["#5a7c5c", "#7a6a4a"], "needle", 60], [/willow/, ["#8aa85c", "#a8bc6c"], "leaf", 48], [/oak|apple|^tree$/, ["#7ca04c", "#c09a40", "#a8703c"], "leaf", 56],
];
const SWAY = /^(tree|bush)$|^w_(oak|birch|maple|cherry|willow|bamboo|fir|snowfir|palm|apple|blossom|mangrove|fern|shrub|grassclump|flowers|reed|vine|sunflower|moonflower|wheat|corn|flowerbed)/;
/** Where the cloth hangs in the picture of `w_washing`: left, right, top, bottom. */
const CLOTH = [6, 54, 11, 31];
const SOFT = /^w_(reed|wheat|grassclump|flowers|fern|moonflower|blossom|corn|sunflower)/; // gives way when one walks through

export class Skies {
  /** What the air is made of where you stand (sums to 1), soft in space and in time. */
  readonly w = new Float32Array(N);
  /** How hard it rains in the town, 0.2 to 1; it comes and goes over minutes. */
  rain = 0.6;
  t = 0;
  /** 0 to 1: the northern lights over the frozen lake. game/life says how long they dance (seconds); they stay behind when one leaves the Cold Store. */
  aurora = 0; dance = 0;
  low = false;
  private F: Float32Array[]; private blow: Float32Array;
  private pools = new Map<number, Pool>(); private job: { key: number; it: Generator<void, Pool, void> } | null = null;
  private trees: Tree[] = []; private near: Tree[] = []; private nearAt = -1; private hot: [number, number][] = []; private bubbles: [number, number, number][] = [];
  private loose: Loose[] = [];
  private rings: { x: number; y: number; t: number; big: number; c: number }[] = [];
  private drops = bits(150, 11); private flakes = bits(150, 13); private petals = bits(34, 17); private motes = bits(30, 19); private grains = bits(26, 23);
  private wcv = document.createElement("canvas"); private wc = this.wcv.getContext("2d")!;
  private fcv = document.createElement("canvas"); private fc = this.fcv.getContext("2d")!;
  private pat = new Map<string, CanvasPattern>(); private sheets = new Map<string, HTMLCanvasElement>();
  private star: { x: number; y: number; t: number; dx: number } | null = null; private started = false;
  px = 0; py = 0; private trail: [number, number][] = [];

  constructor(readonly map: CityMap) {
    for (const c of [this.wcv, this.fcv]) c.addEventListener("contextrestored", () => this.pat.clear());
    this.F = fieldsOf(map); this.blow = new Float32Array(FW * FH);
    for (let i = 0; i < this.blow.length; i++) for (let a = 0; a < N; a++) this.blow[i] += this.F[a][i] * BLOW[a];
    for (const p of map.props) { const k = LEAF.find((q) => q[0].test(p.kind)); if (k && p.kind !== "w_snowfir") this.trees.push({ x: p.x, y: p.y, top: k[3], r: 20, leaf: k[1], kind: k[2], next: hash2(p.x, p.y, 3) * 14 }); }
  }
  /** How much of a region's air is at a point, 0 to 1. */
  at(a: Air, x: number, y: number) { return look(this.F[AIR[a]], x, y); }
  /** The strongest air here. */
  get place(): Air { let b = 0; for (let a = 1; a < N; a++) if (this.w[a] > this.w[b]) b = a; return (Object.keys(AIR) as Air[])[b]; }

  // ---- wind: gusts are patches that travel over the land from right to left
  /** Strength of the wind at a point right now, 0 (still) to 1 (a gust). */
  wind(x: number, y: number) { const n = vn(x + this.t * 74, y * 1.5 + this.t * 9, 210, 3) * 0.75 + vn(x + this.t * 96, y * 1.4, 71, 4) * 0.25; return clamp((n - 0.47) * 4.2) * look(this.blow, x, y) + 0.05; }
  private bends = new WeakMap<HTMLCanvasElement, (HTMLCanvasElement | undefined)[]>();
  private lean(img: HTMLCanvasElement, ay: number, by: number, trunk: boolean) {
    let l = this.bends.get(img); if (!l) this.bends.set(img, (l = [])); const hit = l[by + 8]; if (hit) return hit;
    const c = document.createElement("canvas"); c.width = img.width + 16; c.height = img.height; const x = pen(c); let from = 0, was = 99;
    const off = (r: number) => Math.round(by * Math.pow(clamp((ay - r) / ay), trunk ? 1.9 : 1.4));
    for (let r = 0; r <= img.height; r++) { const o = r < img.height ? off(r) : 98; if (o === was) continue; if (was < 98) x.drawImage(img, 0, from, img.width, r - from, 8 + was, from, img.width, r - from); from = r; was = o; }
    l[by + 8] = c; return c;
  }
  /** Washing on the line: the posts stand, the cloth swings out from under them, its hem furthest. */
  private flutter(img: HTMLCanvasElement, by: number) {
    let l = this.bends.get(img); if (!l) this.bends.set(img, (l = [])); const hit = l[by + 8]; if (hit) return hit;
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const x = pen(c); x.drawImage(img, 0, 0); const [x0, x1, y0, y1] = CLOTH; x.clearRect(x0, y0, x1 - x0, y1 - y0);
    x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0); x.clip(); for (let r = y0; r < y1; r++) x.drawImage(img, x0, r, x1 - x0, 1, x0 + Math.round(by * Math.pow((r - y0) / (y1 - y0), 0.8)), r, x1 - x0, 1);
    l[by + 8] = c; return c;
  }
  /** A plant (or the washing) as the wind, or whoever walks through it, bends it. Everything else comes back as it is. */
  bend(p: Prop, s: Sprite): Sprite {
    if (p.kind === "w_washing") { const g = this.wind(p.x, p.y), b = Math.round(clamp(-(0.6 + g * 3.4) + Math.sin(this.t * 1.9 + p.x) * (0.8 + g * 1.6), -5, 2)); return b ? { ...s, img: this.flutter(s.img, b) } : s; }
    if (!SWAY.test(p.kind)) return s;
    const soft = SOFT.test(p.kind), tree = !soft && s.img.height > 44, g = this.wind(p.x, p.y), ph = p.x * 0.07 + p.y * 0.05;
    let by = -(g * (tree ? 2.6 : 5)) + Math.sin(this.t * (tree ? 1.5 : 2.6) + ph) * (tree ? 0.55 : 0.8) * (0.5 + g);
    if (soft) { const dx = p.x - this.px, dy = (p.y - this.py) * 1.5, d = Math.hypot(dx, dy); if (d < 24) by += (dx >= 0 ? 1 : -1) * (1 - d / 24) * 7; }
    const b = Math.round(clamp(by, -7, 7)); if (!b) return s;
    return { ...s, img: this.lean(s.img, s.ay, b, tree), ax: s.ax + 8, emit: s.emit && this.lean(s.emit, s.ay, b, tree) };
  }

  // ---- things in the air
  throw(kind: Loose["kind"], x: number, y: number, z: number, vx: number, vy: number, vz: number, c: string, life = 6) { if (this.loose.length < (this.low ? 70 : 190)) this.loose.push({ kind, x, y, z, vx, vy, vz, t: 0, life, c, p: Math.random() * 6.28 }); }
  ring(x: number, y: number, big = 1, c = 0) { if (this.rings.length < 60) this.rings.push({ x, y, t: 0, big, c }); }
  splash(x: number, y: number, n = 6, c = "#d8f0ff") { for (let i = 0; i < n; i++) this.throw("drop", x, y, 1, (Math.random() - 0.5) * 46, (Math.random() - 0.5) * 20, 40 + Math.random() * 46, c, 1.2); this.ring(x, y); }
  /** Leaves (petals, needles) shaken out of the nearest tree. */
  shake(x: number, y: number, n = 5) { let b: Tree | null = null, d = 40; for (const t of this.near) { const q = Math.hypot(t.x - x, t.y - y); if (q < d) { d = q; b = t; } } if (b) for (let i = 0; i < n; i++) this.fall(b); }
  private fall(t: Tree) { const c = t.leaf[Math.floor(Math.random() * t.leaf.length)]; this.throw(t.kind, t.x + (Math.random() - 0.5) * t.r * 2, t.y + (Math.random() - 0.5) * 14 + 4, t.top * (0.5 + Math.random() * 0.4), 0, 0, 0, c, 14); }

  step(dt: number, x: number, y: number) {
    this.t += dt; this.px = x; this.py = y;
    const k = this.started ? 1 - Math.exp(-dt / 0.9) : 1; this.started = true;
    for (let a = 0; a < N; a++) this.w[a] += (look(this.F[a], x, y) - this.w[a]) * k;
    this.dance = Math.max(0, this.dance - dt); const want = Math.min(1, this.dance * 0.18) * clamp(this.w[AIR.frost] * 1.6 - 0.4); this.aurora += clamp(want - this.aurora, -dt * 0.35, dt * 0.2);
    this.rain += (clamp(0.2 + (vn(this.t, 5, 70, 31) - 0.3) * 2, 0.15, 1) - this.rain) * Math.min(1, dt * 0.4);
    if (!this.trail.length || Math.hypot(this.trail[0][0] - x, this.trail[0][1] - y) > 13) { this.trail.unshift([x, y]); if (this.trail.length > 7) this.trail.pop(); }
    // Trees around: a leaf now and then, a flurry in every gust.
    const cell = Math.floor(x / 64) * 4096 + Math.floor(y / 64);
    if (cell !== this.nearAt) { this.nearAt = cell; this.near = this.trees.filter((t) => Math.abs(t.x - x) < 420 && Math.abs(t.y - y) < 330); }
    for (const t of this.near) { const g = this.wind(t.x, t.y - 30); t.next -= dt * (0.12 + g * g * 2.6); if (t.next <= 0) { t.next = (t.kind === "petal" ? 0.7 : 2) + Math.random() * 3; this.fall(t); } }
    for (let i = this.loose.length - 1; i >= 0; i--) {
      const q = this.loose[i]; q.t += dt; let gone = q.t > q.life;
      if (q.kind === "drop" || q.kind === "snow" || q.kind === "spark") { q.vz -= (q.kind === "spark" ? 60 : 190) * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.z < 0) gone = true; }
      else if (q.kind === "dust") { q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vx *= 1 - 2 * dt; }
      else if (q.z > 0) { // it floats down on the wind and may be lifted once more
        const g = this.wind(q.x, q.y), sink = q.kind === "paper" ? 9 : q.kind === "feather" ? 8 : q.kind === "needle" ? 26 : 15;
        q.x += (-(12 + g * 62) + Math.sin(q.t * 2.6 + q.p) * (q.kind === "feather" ? 26 : 15) + q.vx) * dt; q.y += (Math.cos(q.t * 1.9 + q.p) * 6 + 3 + q.vy) * dt; q.z -= (sink - g * 13) * dt;
        if (q.z <= 0) { q.z = 0; const s = this.shore(q.x, q.y); if (s > 1) { this.ring(q.x, q.y, 0.5); q.vx = 1; } else q.vx = 0; q.t = 0; q.life = q.vx ? 14 : 5 + Math.random() * 6; }
      } else { const g = this.wind(q.x, q.y); if (q.vx) { q.x -= (3 + g * 8) * dt; if (this.shore(q.x, q.y) < 2) gone = true; } else if (g > 0.7 && Math.random() < dt * 0.5) { q.z = 0.5; q.vx = 0; q.t = 0; q.z = 6 + Math.random() * 14; } }
      if (gone) { this.loose[i] = this.loose[this.loose.length - 1]; this.loose.pop(); }
    }
    for (let i = this.rings.length - 1; i >= 0; i--) if ((this.rings[i].t += dt) > 1.3 + this.rings[i].big * 0.4) this.rings.splice(i, 1);
  }

  // ---- water
  /** Pixels to the shore at a world pixel: positive on the water, negative on land, -100 far inland or not known yet. */
  shore(x: number, y: number) {
    const cx = Math.floor(x / CPX), cy = Math.floor(y / CPX), p = this.pools.get(cy * 1000 + cx); if (!p || !p.far.length) return -100;
    return p.far[(Math.floor(y) - cy * CPX) * CPX + Math.floor(x) - cx * CPX] - 100;
  }
  /** Where the running edge of the wave lies now at a place on the beach, in the same measure. */
  tide(x: number, y: number) { return -swell(this.t / SWELL - lag(x, y)); }
  // The water masks (gfx/pools): the workers paint them where there are any (gfx/crew), else a little per frame here.
  private damp: Uint8Array | null = null; private eyeX = 0; private eyeY = 0; private wants: { key: number; cx: number; cy: number; due: number }[] = [];
  private readonly take = (key: number, p: Pool) => { this.pools.set(key, p); if (this.pools.size > 130) this.forget(); };
  private bake(r: Renderer, ms: number) {
    const W = MAP_W / CT, H = MAP_H / CT; if (!this.damp) { this.damp = new Uint8Array(W * H); for (let i = 0; i < this.damp.length; i++) this.damp[i] = poolKind(this.map, i % W, Math.floor(i / W)); }
    const x0 = Math.floor(r.ox / CPX), y0 = Math.floor(r.oy / CPX), x1 = Math.floor((r.ox + r.w) / CPX), y1 = Math.floor((r.oy + r.h) / CPX), crew = r.crew.on && r.map === this.map, far = crew ? 8 : 1, L = this.wants; L.length = 0; this.eyeX = (x0 + x1) / 2; this.eyeY = (y0 + y1) / 2;
    for (let cy = Math.max(0, y0 - far); cy <= Math.min(H - 1, y1 + far); cy++) for (let cx = Math.max(0, x0 - far); cx <= Math.min(W - 1, x1 + far); cx++) {
      const key = cy * 1000 + cx; if (!this.damp[cy * W + cx] || this.pools.has(key)) continue;
      const due = r.due(cx * CPX, cy * CPX, cx * CPX + CPX, cy * CPX + CPX); if (due < 10 || (cx >= x0 - 1 && cx <= x1 + 1 && cy >= y0 - 1 && cy <= y1 + 1)) L.push({ key, cx, cy, due: due < 1 ? 0.96 : due }); // the ground itself comes first
    }
    if (L.length > 1) L.sort((a, b) => a.due - b.due);
    if (crew) { r.crew.onPool = this.take; r.crew.want("pool", L.slice()); return; }
    for (const t0 = performance.now(); (this.job || L.length) && performance.now() - t0 < ms;) {
      if (!this.job) { const w = L.shift()!; this.job = { key: w.key, it: poolJob(this.map, w.cx, w.cy) }; }
      const s = this.job.it.next(); if (s.done) { const k = this.job.key; this.job = null; this.take(k, s.value); const i = L.findIndex((w) => w.key === k); if (i >= 0) L.splice(i, 1); }
    }
  }
  private forget() { // farther away than anything that is painted ahead
    for (const [k, p] of this.pools) if (Math.abs((k % 1000) - this.eyeX) > 13 || Math.abs(Math.floor(k / 1000) - this.eyeY) > 11) { this.pools.delete(k); if (p.mask instanceof ImageBitmap) p.mask.close(); if (p.foam instanceof ImageBitmap) p.foam.close(); }
  }
  private pools_(r: Renderer, f: (p: Pool, x: number, y: number) => void) {
    for (let cy = Math.floor(r.oy / CPX); cy <= Math.floor((r.oy + r.h) / CPX); cy++) for (let cx = Math.floor(r.ox / CPX); cx <= Math.floor((r.ox + r.w) / CPX); cx++) { const p = this.pools.get(cy * 1000 + cx); if (p) f(p, cx * CPX - r.ox, cy * CPX - r.oy); }
  }
  /** The sheet itself stays in main memory; the pattern is made of a copy on the card. A pattern out of main memory is sent up anew
   *  in every frame, and the water then costs 5 ms instead of 0.5. After a reset of the card the copies are made again. */
  private pattern(c: Ctx, key: string, make: () => HTMLCanvasElement) {
    let p = this.pat.get(key); if (p) return p; let s = this.sheets.get(key); if (!s) this.sheets.set(key, (s = make()));
    const on = document.createElement("canvas"); on.width = s.width; on.height = s.height; on.getContext("2d")!.drawImage(s, 0, 0); p = c.createPattern(on, "repeat")!; this.pat.set(key, p); return p;
  }
  private cover(c: Ctx, key: string, make: () => HTMLCanvasElement, dx: number, dy: number, w: number, h: number, size: [number, number]) { // a pattern over the whole picture, on whole pixels
    const x = Math.round(mod(dx, size[0])), y = Math.round(mod(dy, size[1])); c.fillStyle = this.pattern(c, key, make); c.translate(x, y); c.fillRect(-x, -y, w, h); c.translate(-x, -y);
  }
  /** On the painted ground: the water comes alive. `swim` draws whatever lives below the surface. */
  floor(r: Renderer, swim?: (c: Ctx) => void) {
    this.low = r.low; this.bake(r, 0.45);
    const c = r.ctx, W = this.wc; let any = false;
    this.pools_(r, (p) => { if (p.mask) any = true; });
    if (any) {
      if (this.wcv.width !== r.w || this.wcv.height !== r.h) { this.wcv.width = r.w; this.wcv.height = r.h; }
      W.globalCompositeOperation = "source-over"; W.globalAlpha = 1; W.clearRect(0, 0, r.w, r.h);
      this.pools_(r, (p, x, y) => { if (p.mask) W.drawImage(p.mask, x, y); });
      W.globalCompositeOperation = "source-in"; W.drawImage(r.buf, 0, 0); W.globalCompositeOperation = "source-atop";
      swim?.(W);
      const calm = 1 - 0.55 * (this.w[AIR.marsh] + this.w[AIR.graves] + this.w[AIR.springs]), t = this.t, g = this.wind(r.ox + r.w / 2, r.oy + r.h / 2);
      W.globalAlpha = 0.62 * calm; this.cover(W, "rip1", () => rippleSheet(41, 0.034, 0.5), -r.ox - t * (5 + 3 * calm), -r.oy + Math.sin(t * 0.7) * 2, r.w, r.h, [192, 128]);
      if (!this.low) { W.globalAlpha = 0.42 * calm; this.cover(W, "rip2", () => rippleSheet(47, 0.026, 0.55), -r.ox + t * 7 + 60, -r.oy - t * 2.4, r.w, r.h, [192, 128]); }
      if (g > 0.35) { W.globalAlpha = (g - 0.3) * 0.7; this.cover(W, "rip3", () => rippleSheet(53, 0.07, 0.42), -r.ox - t * 38, -r.oy + t * 4, r.w, r.h, [192, 128]); } // a gust roughens the water
      W.globalAlpha = 1; for (const q of this.rings) this.drawRing(W, r, q);
      c.drawImage(this.wcv, 0, 0);
    }
    const f = Math.floor(mod(this.t / SWELL, 1) * FOAM_N); this.pools_(r, (p, x, y) => { if (p.foam) c.drawImage(p.foam, f * CPX, 0, CPX, CPX, x, y, CPX, CPX); });
    if (!any) for (const q of this.rings) this.drawRing(c, r, q); // puddles
    // What has come to rest.
    for (const q of this.loose) if (q.z <= 0) this.drawLoose(c, r, q);
    c.globalAlpha = 1;
  }
  private drawRing(c: Ctx, r: Renderer, q: { x: number; y: number; t: number; big: number }) { if (!r.onScreen(q.x, q.y, 24)) return; const f = Math.floor((q.t / (1.1 + q.big * 0.4)) * RING_N * Math.min(1, 0.35 + q.big * 0.65)); if (f >= RING_N) return; c.globalAlpha = q.big < 0.4 ? 0.45 : q.big < 0.8 ? 0.7 : 1; c.drawImage(ringSprite(f), Math.round(q.x - r.ox) - 18, Math.round(q.y - r.oy) - 10); c.globalAlpha = 1; }
  private drawLoose(c: Ctx, r: Renderer, q: Loose) {
    const x = Math.round(q.x - r.ox), y = Math.round(q.y - r.oy - q.z); if (x < -12 || y < -12 || x > r.w + 12 || y > r.h + 12) return;
    const left = q.life - q.t, a = q.z <= 0 && left < 1.5 ? left / 1.5 : 1, turn = Math.floor(q.t * (q.kind === "needle" ? 3 : 6) + q.p) % 4; c.globalAlpha = clamp(a);
    switch (q.kind) {
      case "drop": c.fillStyle = q.c; c.fillRect(x, y, 1, 2); break;
      case "snow": c.fillStyle = q.c; c.fillRect(x, y, 2, 2); break;
      case "spark": c.fillStyle = q.c; c.fillRect(x, y, 1, 1); break;
      case "dust": { const s = puffStrip(q.c, 1), f = Math.min(PUFF_N - 1, Math.floor((q.t / q.life) * PUFF_N)); c.globalAlpha = 0.5; c.drawImage(s[f], x - PUFF_R, y - PUFF_R); break; }
      case "needle": c.fillStyle = q.c; if (turn & 1) c.fillRect(x, y, 1, 3); else c.fillRect(x, y, 3, 1); break;
      case "feather": c.fillStyle = q.c; { const l = Math.sin(q.t * 2.6 + q.p) > 0 ? 1 : -1; for (let i = -3; i <= 3; i++) c.fillRect(x + i, y + Math.round((i * i) / 6) * -1 + (i * l > 0 ? 1 : 0), 1, i === -3 || i === 3 ? 1 : 2); c.fillStyle = "#ffffff"; c.fillRect(x - 2, y, 4, 1); } break;
      case "paper": { c.fillStyle = "#05060c"; c.globalAlpha = 0.3; c.fillRect(x - 3, Math.round(q.y - r.oy), 6, 1); c.globalAlpha = clamp(a); c.fillStyle = turn === 1 ? "#b4b0a8" : "#e8e4d8"; const w = [6, 4, 2, 4][turn], h = [4, 5, 5, 3][turn]; c.fillRect(x - (w >> 1), y - h, w, h); c.fillStyle = "#8a867e"; if (w > 3) { c.fillRect(x - (w >> 1) + 1, y - h + 1, w - 2, 1); if (h > 3) c.fillRect(x - (w >> 1) + 1, y - h + 3, w - 3, 1); } break; }
      default: { // leaf and petal turn as they fall: broad, edge on, broad
        c.fillStyle = q.c; const flat = q.z <= 0 ? 0 : turn; if (flat === 0) { c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 2, 1); } else if (flat === 2) { c.fillRect(x - 1, y, 2, 2); } else c.fillRect(x, y - 1, 1, 3);
        if (q.kind === "leaf" && flat === 0) { c.fillStyle = "#3a2a24"; c.fillRect(x + 2, y, 1, 1); } }
    }
  }

  // ---- after the night
  /** The light of this place. */
  ambient(base: string) { return blend(this.w, base, "#2e4a78", this.aurora * 0.72); }
  /** 1 where the ground is wet from the town's rain. */
  wetAt(x: number, y: number) { return look(this.F[0], x, y); }
  /** Falls, drifts and glows over everything. */
  air(r: Renderer, dt: number) {
    const c = r.ctx, t = this.t, W = r.w, H = r.h, ox = r.ox, oy = r.oy, few = this.low ? 0.45 : 1, w = this.w;
    const cx = ox + W / 2, cy = oy + H / 2, seen = (a: Air) => Math.max(this.at(a, cx, cy), this.at(a, ox, oy), this.at(a, ox + W, oy), this.at(a, ox, oy + H), this.at(a, ox + W, oy + H));
    const X = (v: number) => Math.round(v - ox), Y = (v: number) => Math.round(v - oy);
    this.waterLight(r);
    for (const q of this.loose) if (q.z > 0) this.drawLoose(c, r, q);
    c.globalAlpha = 1;
    // The mists, each parted by whoever walks through.
    this.mist(r, w);
    // Town: light rain, slanting with the wind; it splashes on the stones and rings in the water.
    const rainy = seen("town");
    if (rainy > 0.05) {
      const F0 = this.F[0], n = Math.floor(this.drops.length * few * (0.25 + this.rain * 0.75)), slant = 0.2 + this.wind(cx, cy) * 0.25; c.fillStyle = "#b4c8ff";
      for (let i = 0; i < n; i++) {
        const d = this.drops[i], v = 250 + d.r * 170, L = d.r > 0.6 ? 3 : 2; d.y += v * dt; d.x -= v * slant * dt;
        const x = mod(d.x - ox, W), y = mod(d.y - oy, H); if (look(F0, x + ox, y + oy) < 0.08 + d.q * 0.8) continue;
        c.globalAlpha = d.r > 0.6 ? 0.42 : 0.26; const a = Math.round(x), b = Math.round(y); c.fillRect(a, b, 1, L); c.fillRect(a + 1, b - L, 1, L); if (d.r > 0.8) c.fillRect(a + 1, b - L * 2, 1, L);
      }
      for (let i = Math.random(); i < 2.4 * few * this.rain; i++) { const x = ox + Math.random() * W, y = oy + Math.random() * H; if (look(F0, x, y) < Math.random()) continue; const s = this.shore(x, y); if (s > 1) { if (Math.random() < 0.4) this.ring(x, y, 0.2); } else { const q = this.map.tiles[idx(Math.floor(x / TILE), Math.floor(y / TILE))]; if (q !== T.Building && q !== T.Void) this.hits.push({ x, y, t: 0 }); } }
    }
    c.fillStyle = "#d4e2ff";
    for (let i = this.hits.length - 1; i >= 0; i--) { const s = this.hits[i], k = (s.t += dt) / 0.24; if (k > 1) { this.hits[i] = this.hits[this.hits.length - 1]; this.hits.pop(); continue; } const a = X(s.x), b = Y(s.y), q = 1 + Math.round(k * 2); c.globalAlpha = 0.6 * (1 - k); c.fillRect(a - q, b - (k < 0.6 ? 1 : 0), 1, 1); c.fillRect(a + q, b - (k < 0.6 ? 1 : 0), 1, 1); if (k < 0.45) c.fillRect(a, b - 2, 1, 2); }
    // The Cold Store: snow in three depths; it stops while the lights are up.
    const cold = seen("frost") * (1 - this.aurora);
    if (cold > 0.03) {
      const F1 = this.F[1], n = this.flakes.length * few, g = this.wind(cx, cy); c.fillStyle = "#f2f8ff";
      for (let i = 0; i < n; i++) {
        const d = this.flakes[i], L = i % 5 === 0 ? 2 : i % 5 < 3 ? 1 : 0, v = [17, 27, 40][L]; d.y += v * dt; d.x -= (6 + g * 62) * (0.6 + L * 0.35) * dt; const par = 1 + L * 0.14;
        const x = mod(d.x + Math.sin(t * (0.8 + d.r) + d.q * 9) * (5 + L * 3) - ox * par, W), y = mod(d.y - oy * par, H); if (look(F1, x + ox, y + oy) * (1 - this.aurora) < 0.06 + d.q * 0.7) continue;
        const a = Math.round(x), b = Math.round(y); c.globalAlpha = [0.55, 0.8, 1][L];
        if (L === 0) c.fillRect(a, b, 1, 1); else if (L === 1) c.fillRect(a, b, 2, 2); else { c.fillRect(a - 1, b, 3, 1); c.fillRect(a, b - 1, 1, 3); }
      }
    }
    this.twinkles(r, seen);
    // Springs: petals on the wind from every cherry, more in each gust.
    const pink = seen("springs");
    if (pink > 0.05) for (let i = 0; i < this.petals.length * few; i++) {
      const d = this.petals[i], g = this.wind(ox + mod(d.x - ox, W), cy); d.y += (13 + d.r * 9 - g * 6) * dt; d.x -= (10 + g * 60) * dt;
      const x = mod(d.x + Math.sin(t * 1.4 + d.q * 20) * 12 - ox, W), y = mod(d.y + Math.cos(t * 1.1 + d.r * 20) * 5 - oy, H); if (this.at("springs", x + ox, y + oy) < 0.1 + d.q * 0.8) continue;
      const a = Math.round(x), b = Math.round(y), turn = Math.floor(t * 4 + d.q * 40) % 3; c.globalAlpha = 0.95; c.fillStyle = d.r > 0.5 ? "#ffd8e8" : "#ffb0d0"; if (turn === 0) { c.fillRect(a - 1, b, 3, 1); c.fillRect(a, b - 1, 2, 1); } else if (turn === 1) c.fillRect(a, b, 2, 2); else c.fillRect(a, b - 1, 1, 3);
    }
    // Graves: slow green motes come out of the ground.
    c.globalCompositeOperation = "lighter";
    const dead = seen("graves");
    if (dead > 0.05) for (let i = 0; i < 26 * few; i++) {
      const d = this.motes[i], k = mod(t * (0.05 + d.r * 0.04) + d.q, 1), x = mod(d.x + Math.sin(t * 0.7 + d.q * 30) * 9 - ox, W), y = mod(d.y - oy, H); if (this.at("graves", x + ox, y + oy) < 0.15 + d.r * 0.7) continue;
      const a = Math.round(x), b = Math.round(y - k * 46), al = Math.sin(k * Math.PI); c.fillStyle = "#7affc0"; c.globalAlpha = al * 0.22; c.fillRect(a - 1, b, 4, 2); c.fillRect(a, b - 1, 2, 4); c.globalAlpha = al * 0.95; c.fillRect(a, b, 2, 2);
    }
    // Heights: the glow of the town hangs in the haze.
    if (w[5] > 0.02) { c.globalAlpha = 0.1 * w[5]; c.fillStyle = "#8a3a78"; c.fillRect(0, 0, W, H); }
    this.shafts(r, seen("woods"));
    if (this.aurora > 0.01) this.lights(r);
    this.falling(r, dt);
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    // Beach: grains of sand run low over the ground in the breeze.
    const sea = seen("beach");
    if (sea > 0.1) { c.fillStyle = "#f4e4bc"; for (let i = 0; i < this.grains.length * few; i++) { const d = this.grains[i], g = this.wind(cx, oy + mod(d.y - oy, H)); d.x -= (30 + g * 190) * dt; const x = ox + mod(d.x - ox, W), y = oy + mod(d.y - oy + Math.sin(t * 2 + d.q * 9) * 2, H); if (g < 0.3 || this.map.tiles[idx(clamp(Math.floor(x / TILE), 0, MAP_W - 1), clamp(Math.floor(y / TILE), 0, MAP_H - 1))] !== T.Sand) continue; c.globalAlpha = g * 0.6; c.fillRect(X(x), Y(y), 3 + Math.round(g * 5), 1); } c.globalAlpha = 1; }
  }
  private hits: { x: number; y: number; t: number }[] = [];
  /** Moon on the water, lamps in it, the surf that glows, steam over the hot pools, bubbles in the bog. */
  private waterLight(r: Renderer) {
    const c = r.ctx, t = this.t, ox = r.ox, oy = r.oy, few = this.low ? 2 : 1;
    c.globalCompositeOperation = "lighter";
    const f = Math.floor(mod(t / SWELL, 1) * FOAM_N); c.globalAlpha = 0.34; this.pools_(r, (p, x, y) => { if (p.foam) c.drawImage(p.foam, f * CPX, 0, CPX, CPX, x, y, CPX, CPX); });
    for (const l of this.map.lights) { // a lamp by the water stands on its head in it
      if (l.r < 34 || !r.onScreen(l.x, l.y + 40, 60)) continue; let y0 = -1; for (let q = 14; q < 96; q += 6) if (this.shore(l.x, l.y + q) > 0) { y0 = Math.round(l.y + q); break; } if (y0 < 0) continue;
      const len = Math.min(54, l.r * 0.7); c.fillStyle = l.color;
      for (let q = 0; q < len; q += 2) { const y = y0 + q, wob = Math.round(Math.sin(t * 2.4 + q * 0.55 + l.x) * (1 + q * 0.05)), ww = Math.max(1, Math.round((1 - q / len) * 6 + Math.sin(t * 3.1 + q * 1.3) * 1.6)); if (Math.sin(q * 0.9 - t * 2) < -0.55 || this.shore(l.x + wob, y) < 1) continue; c.globalAlpha = 0.6 * (1 - q / len); c.fillRect(Math.round(l.x - ox) + wob - (ww >> 1), y - oy, ww, 1); }
    }
    // Glitter: every glint lives for a moment at its own spot.
    c.fillStyle = "#e4f6ff"; const x0 = Math.floor(ox / 22), y0 = Math.floor(oy / 13), x1 = Math.floor((ox + r.w) / 22), y1 = Math.floor((oy + r.h) / 13);
    for (let j = y0; j <= y1; j += few) for (let i = x0; i <= x1; i++) {
      const tx = (i * 22 + 11) >> 4, ty = (j * 13 + 6) >> 4; if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H || this.map.tiles[idx(tx, ty)] !== T.Water) continue;
      const h = hash2(i, j, 71), u = t * (0.32 + h * 0.4) + h * 17, n = Math.floor(u), k = u - n; if (k > 0.4) continue; const q = hash2(i + n * 7, j, 73); if (q > 0.62) continue;
      const x = i * 22 + Math.floor(hash2(i, j + n * 5, 75) * 22), y = j * 13 + Math.floor(q * 20); if (this.shore(x, y) < 3) continue; const a = Math.sin((k / 0.4) * Math.PI); c.globalAlpha = a * 0.85; const L = a > 0.7 ? 5 : a > 0.35 ? 3 : 1; c.fillRect(Math.round(x - ox) - (L >> 1), y - oy, L, 1);
    }
    c.globalCompositeOperation = "source-over";
    if (this.w[AIR.springs] > 0.05 || this.w[AIR.marsh] > 0.05) {
      this.steam(r);
      for (let ty = Math.max(0, Math.floor(oy / TILE) - 1); ty <= Math.min(MAP_H - 1, Math.floor((oy + r.h) / TILE) + 2); ty++) for (let tx = Math.max(0, Math.floor(ox / TILE)); tx <= Math.min(MAP_W - 1, Math.floor((ox + r.w) / TILE)); tx++) {
        const i = idx(tx, ty), d = this.map.district[i]; if (this.map.tiles[i] !== T.Water || (d !== District.Springs && d !== District.Marsh)) continue; const h = hash2(tx, ty, 77), x = tx * TILE + 8 + (h - 0.5) * 12, y = ty * TILE + 8;
        if (d === District.Springs) continue;
        if (h < 0.09) { const k = mod(t * 0.23 + h * 90, 1); if (k < 0.2 || this.shore(x, y) < 3) { if (k < 0.012) this.ring(x, y, 0.5); continue; } if (k > 0.93) continue; const R = k > 0.9 ? 3 : k > 0.6 ? 2 : 1; c.globalAlpha = 0.8; c.fillStyle = "#8aa86a"; c.fillRect(X_(x, ox) - R, X_(y, oy) - R, R * 2, R + 1); c.fillStyle = "#e4f4b8"; c.fillRect(X_(x, ox) - R, X_(y, oy) - R, R, 1); }
      }
    }
    c.globalAlpha = 1;
  }
  private vcv: HTMLCanvasElement | null = null; private drift: number[] = []; private steamT = 0;
  /** Steam stands over the hot pools like a curtain that somebody keeps pulling up. It rises, and the wind takes it along a
   *  little: the way it has gone is added up, never time times wind (each gust threw the whole curtain sideways, owner 23.12.). */
  private steam(r: Renderer) {
    const v = (this.vcv ??= Object.assign(document.createElement("canvas"), { width: 192, height: 148 })), F = v.getContext("2d")!, t = this.t, dt = clamp(t - this.steamT, 0, 0.1); this.steamT = t;
    for (const [n, [px, py, rx, ry]] of HOT.entries()) {
      const X = px * TILE, Y = py * TILE; if (!r.onScreen(X, Y - 20, 100)) continue; const d = (this.drift[n] = (this.drift[n] ?? 0) + dt * (1 + this.wind(X, Y) * 2.5));
      F.globalCompositeOperation = "source-over"; F.clearRect(0, 0, 192, 148); F.globalAlpha = 1;
      this.cover(F, "steam1", () => steamSheet(71, 1), -X - d, -Y - t * 15, 192, 148, [96, 128]); if (!this.low) this.cover(F, "steam2", () => steamSheet(73, 0.8), -X - d * 1.4 + 40, -Y - t * 24, 192, 148, [96, 128]);
      F.globalCompositeOperation = "destination-in"; const key = `veil${rx}`; let m = this.sheets.get(key); if (!m) this.sheets.set(key, (m = sheet(192, 148, (x, y) => { const dy = y - 92, a = dy > 0 ? 1 : 1 + dy / 170, u = (x - 96) / (rx * 17 * a), w = dy > 0 ? dy / (ry * 15) : dy / 84, d = Math.hypot(u, w) + (hash2(x >> 1, y >> 1, 77) - 0.5) * 0.12; return tone("#ffffff", d < 0.55 ? 1 : d < 0.75 ? 0.66 : d < 0.93 ? 0.33 : 0); }))); F.drawImage(m, 0, 0);
      r.ctx.globalAlpha = 0.8; r.ctx.drawImage(v, Math.round(X - r.ox) - 96, Math.round(Y - r.oy) - 92);
    }
    r.ctx.globalAlpha = 1;
  }
  private mist(r: Renderer, w: Float32Array) {
    const list: [string, string, number, number][] = []; // key, colour, strength, thickness
    if (w[3] > 0.02) list.push(["graves", "#a8e4d0", w[3] * 0.8, 1]); if (w[8] > 0.02) list.push(["marsh", "#a4bc94", w[8], 1.15]); if (w[2] > 0.02) list.push(["springs", "#ffb8dc", w[2] * 0.24, 0.8]); if (w[0] > 0.02) list.push(["town", "#a8b4e4", w[0] * (0.14 + this.rain * 0.2), 0.8]); if (w[4] > 0.02) list.push(["woods", "#8ab8b0", w[4] * 0.34, 0.8]);
    if (!list.length) return; const F = this.fc, t = this.t;
    if (this.fcv.width !== r.w || this.fcv.height !== r.h) { this.fcv.width = r.w; this.fcv.height = r.h; }
    F.globalCompositeOperation = "source-over"; F.clearRect(0, 0, r.w, r.h);
    for (const [key, col, a, thick] of list) {
      F.globalAlpha = a; this.cover(F, key + "1", () => mistSheet(col, 61, thick), -r.ox - t * 9, -r.oy + Math.sin(t * 0.2) * 6, r.w, r.h, [256, 256]);
      if (!this.low && a > 0.2) { F.globalAlpha = a * 0.8; this.cover(F, key + "2", () => mistSheet(col, 67, thick), -r.ox + t * 5 + 99, -r.oy - t * 1.6 + 40, r.w, r.h, [256, 256]); }
    }
    F.globalAlpha = 1; F.globalCompositeOperation = "destination-out"; const hole = this.hole();
    this.trail.forEach(([x, y], i) => { const s = 1 - i * 0.13; F.globalAlpha = s * (i ? 0.6 : 0.9); F.drawImage(hole, Math.round(x - r.ox) - 40, Math.round(y - 6 - r.oy) - 26); });
    F.globalAlpha = 1; r.ctx.globalAlpha = 1; r.ctx.drawImage(this.fcv, 0, 0);
  }
  private holePic: HTMLCanvasElement | null = null;
  private hole() { return (this.holePic ??= sheet(80, 52, (x, y) => { const d = Math.hypot((x - 39.5) / 40, (y - 25.5) / 26) + (hash2(x >> 1, y >> 1, 5) - 0.5) * 0.14; return tone("#ffffff", d < 0.5 ? 0.85 : d < 0.72 ? 0.55 : d < 0.94 ? 0.25 : 0); })); }
  /** Ice dust in the snow, dew like fallen stars on the meadow, spray over the surf. */
  private twinkles(r: Renderer, seen: (a: Air) => number) {
    const snow = seen("frost"), dew = seen("meadow"), sea = seen("beach"); if (snow < 0.1 && dew < 0.1 && sea < 0.1) return;
    const c = r.ctx, t = this.t, ox = r.ox, oy = r.oy; c.globalCompositeOperation = "lighter";
    for (let ty = Math.max(0, Math.floor(oy / TILE)); ty <= Math.min(MAP_H - 1, Math.floor((oy + r.h) / TILE)); ty++) for (let tx = Math.max(0, Math.floor(ox / TILE)); tx <= Math.min(MAP_W - 1, Math.floor((ox + r.w) / TILE)); tx++) {
      const i = idx(tx, ty), q = this.map.tiles[i], d = this.map.district[i], h = hash2(tx, ty, 81), ice = d === District.Frost && (q === T.Snow || q === T.Ice), star = d === District.Meadow && (q === T.Grass || q === T.Water);
      if (!(ice && h < 0.16) && !(star && h < 0.15)) continue; const k = Math.sin(t * (0.9 + h * 7) + h * 200); if (k < (ice ? 0.72 : 0.1)) continue;
      const x = tx * TILE + Math.floor(hash2(tx, ty, 83) * 16) - ox, y = ty * TILE + Math.floor(hash2(tx, ty, 85) * 16) - oy, big = k > 0.9 && h < 0.07; c.fillStyle = ice ? "#d4f0ff" : h < 0.05 ? "#ffe8b8" : "#cfe0ff"; c.globalAlpha = ice ? (k - 0.7) * 3 : 0.35 + k * 0.5;
      c.fillRect(x, y, 1, 1); if (big) { c.globalAlpha *= 0.55; c.fillRect(x - 2, y, 5, 1); c.fillRect(x, y - 2, 1, 5); }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }
  private beam: HTMLCanvasElement | null = null;
  /** Moonlight through the roof of the woods, where there is a gap in it. */
  private shafts(r: Renderer, k: number) {
    if (k < 0.05) return; const c = r.ctx, t = this.t;
    this.beam ??= sheet(120, 150, (x, y) => { const u = x - 84 + y * 0.52, band = Math.floor(u / 7), e = Math.min(u, 41 - u); if (u < 0 || u > 41) return 0; const f = hash2(band, 3, 91), v = y < 20 ? y / 20 : y > 118 ? (150 - y) / 32 : 1; return tone("#b8dcff", (0.07 + f * 0.15) * (e < 5 ? 0.5 : 1) * Math.ceil(v * 4) / 4); });
    for (let gy = Math.floor((r.oy - 40) / 150); gy <= Math.floor((r.oy + r.h + 120) / 150); gy++) for (let gx = Math.floor((r.ox - 60) / 170); gx <= Math.floor((r.ox + r.w + 60) / 170); gx++) {
      const h = hash2(gx, gy, 93); if (h > 0.6) continue; const x = gx * 170 + 30 + hash2(gx, gy, 95) * 110, y = gy * 150 + 30 + hash2(gx, gy, 97) * 90, tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); if (tx < 1 || ty < 1 || tx >= MAP_W - 1 || ty >= MAP_H - 1) continue;
      const q = this.map.tiles[idx(tx, ty)]; if (q === T.Canopy || q === T.Building || q === T.Cliff || q === T.Water) continue; const a = this.at("woods", x, y) * (0.72 + 0.28 * Math.sin(t * 0.4 + h * 40)); if (a < 0.1) continue;
      const X = Math.round(x - r.ox), Y = Math.round(y - r.oy); c.globalAlpha = a; c.drawImage(this.beam, X - 24, Y - 134); c.fillStyle = "#eaf6ff";
      for (let i = 0; i < 7; i++) { const u = mod(t * (0.03 + i * 0.006) + hash2(gx + i, gy, 99), 1), z = u * 110, X2 = X + 6 + z * 0.5 + ((i * 13) % 26) - 13 + Math.round(Math.sin(t * 0.8 + i * 2) * 4); c.globalAlpha = a * Math.sin(u * Math.PI) * (0.5 + 0.5 * Math.sin(t * 2 + i * 3)); c.fillRect(Math.round(X2), Math.round(Y - z), 1, 1); }
    }
    c.globalAlpha = 1;
  }
  /** Curtains of light, seen in the ice: long folds made of single rays, brightest at their hem. */
  private lights(r: Renderer) {
    const c = r.ctx, t = this.t, few = this.low ? 4 : 2; for (let b = 0; b < 3; b++) for (let x = 0; x < r.w; x += few) {
      const wx = x + r.ox, y = r.h * (0.24 + b * 0.27) + Math.sin(wx * 0.011 + t * 0.32 + b * 2) * 34 + Math.sin(wx * 0.031 - t * 0.5 + b) * 12, ray = vn(wx - t * 16, b * 50, 9, 103) * 0.6 + vn(wx + t * 9, b * 70, 31, 107) * 0.7, k = clamp((ray - 0.42) * 2.1); if (k < 0.05) continue;
      const h = 34 + k * 74 + vn(wx + t * 14, b * 90, 27, 101) * 26, a = this.aurora * k * 0.24, Y = Math.round(y), col = b === 1 ? "#6affb8" : b ? "#a07aff" : "#4af0d0";
      c.fillStyle = col; c.globalAlpha = a; c.fillRect(x, Y - Math.round(h * 0.3), few, Math.round(h * 0.3)); c.globalAlpha = a * 0.6; c.fillRect(x, Y - Math.round(h * 0.62), few, Math.round(h * 0.32)); c.fillStyle = b === 2 ? "#5a7aff" : "#7a6aff"; c.globalAlpha = a * 0.4; c.fillRect(x, Y - Math.round(h), few, Math.round(h * 0.38));
      if (k > 0.45) { c.fillStyle = "#e0fff0"; c.globalAlpha = a * 1.1; c.fillRect(x, Y, few, 1 + Math.round(k * 2)); }
    }
  }
  /** One star falls (game/life decides when). */
  fallStar(x: number, y: number) { if (!this.star) this.star = { x, y, t: 0, dx: -1 }; }
  get starLight() { return this.star && this.star.t < 1 ? Math.sin(this.star.t * Math.PI) : 0; }
  private falling(r: Renderer, dt: number) {
    const s = this.star; if (!s) return; s.t += dt; if (s.t > 2.6) { this.star = null; return; } const c = r.ctx, k = Math.min(1, s.t / 0.9), x = s.x - r.ox + (1 - k) * 330, y = s.y - r.oy - (1 - k) * 240;
    if (k < 1) for (let i = 0; i < 46; i++) { c.globalAlpha = (1 - i / 46) * 0.95; c.fillStyle = i < 4 ? "#ffffff" : i < 18 ? "#cfe4ff" : "#7a9aff"; const w = i < 3 ? 3 : i < 14 ? 2 : 1; c.fillRect(Math.round(x + i * 2.4), Math.round(y - i * 1.75), w, w); }
    else { const q = s.t - 0.9; c.fillStyle = "#e4f0ff"; for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, d = 6 + q * (60 + (i % 5) * 14); c.globalAlpha = clamp(1 - q / 1.5); c.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d * 0.5), i % 3 ? 1 : 2, i % 3 ? 1 : 2); } }
  }
}
const X_ = (v: number, o: number) => Math.round(v - o);
