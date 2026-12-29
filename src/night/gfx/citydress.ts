// What hangs and leans in the city of a run: paper lanterns over the plazas, things put down against the walls, cables,
// bulbs and washing between the houses. Its places come from the map and a hash of its seed. Dressing only: nothing is
// solid and nothing touches the rules, so replays stay the same.
import { Rng, hash2 } from "../core/rng";
import { District, MAP_H, MAP_W, T, TILE, idx, type Building, type CityMap } from "../world/map";
import type { Breeze } from "./breeze";
import { CLOTHES, NEONS, SIGN, bags, bladeSign, bottles, carpet, cat, cloth, cushion, mat, menuBoard, pallet, potted, steamer, tube, type Piece } from "./cityart";
import { Pix, mix } from "./pixel";
import { atlasFrame, glowOf } from "./streetatlas";

type Ctx = CanvasRenderingContext2D;
type Num = (v: number) => number;
export type Shine = (img: HTMLCanvasElement, x: number, y: number, a?: number) => void;
type List = (y: number, draw: () => void) => void;
type L = { x: number; y: number; r: number; color: string; a?: number };
const INK = "#16121f";

/** How bright a light with a `flicker` burns: it breathes slowly, and one in eight has a loose contact now and then. */
export function breath(f: number, t: number) {
  const k = 0.94 + Math.sin(t * 1.3 + f * 50) * 0.06;
  return Math.floor(f * 997) % 8 === 0 && Math.sin(t * 0.8 + f * 61) > 0.86 && Math.sin(t * 34 + f * 9) > -0.2 ? k * 0.4 : k;
}

// ---- Paper lanterns
type Glowing = { img: HTMLCanvasElement; emit: HTMLCanvasElement };
const RED = ["#5a1220", "#a8281f", "#e8482c", "#ff7a3e", "#ffb45e", "#ffe6a8"], AMBER = ["#5e2a14", "#b0561c", "#ee8f2c", "#ffbb4a", "#ffdb7c", "#fff6cc"];
const lanterns = new Map<string, Glowing>();
/** shape 0: round, 1: long, 2: round with a paw on it. sway: where its foot hangs, -1 to 1. */
function lantern(red: boolean, shape: number, sway: number): Glowing {
  const key = `${red}${shape}${sway}`, hit = lanterns.get(key); if (hit) return hit;
  const W = 23, H = 30, p = new Pix(W, H), e = new Pix(W, H), R = red ? RED : AMBER, long = shape === 1, rx = long ? 5.5 : 8, ry = long ? 8.5 : 7, cx = 11, cy = 5 + ry;
  const at = (y: number) => cx + Math.round((sway * y) / 16);
  for (let y = 0; y < 3; y++) p.set(at(y), y, "#2a2030");
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    const v = (y - cy) / (ry + 0.3), half = long ? rx * Math.min(1, Math.sqrt(1 - Math.min(1, Math.abs(v) ** 5)) + 0.02) : rx * Math.sqrt(Math.max(0, 1 - v * v)), m = at(y);
    for (let x = -Math.round(half); x <= Math.round(half); x++) {
      const u = x / (rx + 0.3), d = Math.hypot(u, v - 0.18), rib = (y - Math.floor(cy - ry)) % 3 === 0, c = Math.max(0, Math.min(5, Math.floor((1.12 - d) * 5.4 + ((x + y) & 1) * 0.4) - (rib ? 1 : 0)));
      p.set(m + x, y, R[c]); e.set(m + x, y, R[c]);
    }
  }
  if (shape === 2) for (const [x, y] of [[-1, 1], [0, 1], [1, 1], [-1, 2], [0, 2], [1, 2], [0, 0], [-3, 0], [-2, -2], [0, -3], [2, -2], [3, 0]]) { p.set(at(cy) + x, Math.round(cy) + y, R[0]); e.set(at(cy) + x, Math.round(cy) + y, R[0]); }
  for (const [y, w] of [[Math.floor(cy - ry) - 1, 3], [Math.ceil(cy + ry), 3]]) { p.hline(at(y) - w, y, w * 2 + 1, "#2a1a20"); p.hline(at(y) - w + 1, y - 1, w * 2 - 1, "#c89a4a"); }
  const f = Math.ceil(cy + ry) + 1; for (let y = 0; y < 5; y++) { p.set(at(f + y), f + y, y < 1 ? "#ffd27a" : R[2]); if (y > 1) { p.set(at(f + y) - 1, f + y, R[1]); p.set(at(f + y) + 1, f + y, R[1]); } }
  p.outline(INK);
  const g = { img: p.canvas(), emit: e.canvas() }; lanterns.set(key, g); return g;
}

const HANG = 62; // how high the cable of a lantern row runs
const BULB = ["#ffe6a8", "#ffb45e", "#ffd25c", "#ff8a6a"];
type Row = { x0: number; x1: number; y: number; at: { x: number; f: number; red: boolean; shape: number }[]; wire: Glowing; top: number };
/** A row of lanterns: a pole at each end, a cable from one to the other and garlands of little bulbs between. */
function wireOf(x0: number, x1: number, hang: number[]): Glowing {
  const W = x1 - x0 + 9, H = 72, p = new Pix(W, H), e = new Pix(W, H);
  for (const x of [2, W - 7]) {
    p.rect(x, 4, 3, H - 7, "#5a4434"); p.vline(x, 4, H - 7, "#8a6a4c"); p.vline(x + 2, 4, H - 7, "#3a2a24"); p.rect(x - 1, 2, 5, 3, "#3a3f4c"); p.hline(x - 1, 2, 5, "#7a8296");
    p.rect(x - 1, H - 7, 5, 4, "#4a4e5e"); p.hline(x - 1, H - 7, 5, "#8a90a4"); for (let y = 14; y < H - 10; y += 17) p.hline(x, y, 3, "#c8503a");
  }
  const sag = (x: number) => 7 + Math.round(Math.sin(((x - 3) / (W - 9)) * Math.PI) * 5);
  for (let x = 4; x < W - 5; x++) { p.set(x, sag(x), "#4a4258"); p.set(x, sag(x) + 1, INK); }
  const k = [3, ...hang.map((x) => x - x0 + 4), W - 6];
  for (let i = 0; i + 1 < k.length; i++) {
    const a = k[i], b = k[i + 1], n = b - a; if (n < 24) continue;
    for (let x = a + 1; x < b; x++) { const u = (x - a) / n, y = sag(x) + 1 + Math.round(Math.sin(u * Math.PI) * Math.min(11, n * 0.13)); p.set(x, y, "#2e2638"); }
    for (let q = 1, m = Math.round(n / 13); q < m; q++) { const x = Math.round(a + (n * q) / m), y = sag(x) + 2 + Math.round(Math.sin((q / m) * Math.PI) * Math.min(11, n * 0.13)), c = BULB[(i + q) % 4]; p.hline(x, y - 1, 2, "#2e2638"); p.rect(x, y, 3, 4, c); p.set(x, y + 3, INK); p.rect(x + 1, y + 1, 1, 2, "#fff6df"); e.rect(x, y, 3, 3, c); e.rect(x + 1, y + 1, 1, 2, "#fff6df"); }
  }
  p.outline(INK); return { img: p.canvas(), emit: e.canvas() };
}

// ---- What stands at the walls: name, how many versions, how often.
type Stock = [name: string, versions: number, weight: number][];
const WALL: Record<number, Stock> = {
  [District.Market]: [["w_goods", 6, 6], ["w_crate2", 3, 4], ["w_jars", 2, 2], ["potted", 3, 4], ["menu", 3, 3], ["steamer", 2, 3], ["bottles", 3, 2], ["cat", 5, 3], ["bags", 6, 2], ["w_candles", 4, 2], ["roof_garden", 3, 2], ["w_bikes", 2, 1], ["w_bucket", 2, 1]],
  [District.Neon]: [["bags", 6, 5], ["tube", 4, 5], ["bottles", 3, 4], ["menu", 3, 4], ["roof_ac", 3, 2], ["w_spraycans", 1, 2], ["w_boombox", 1, 1], ["cat", 5, 3], ["w_bikes", 2, 1], ["potted", 3, 2]],
  [District.Park]: [["potted", 3, 4], ["w_flowers", 6, 5], ["cat", 5, 3], ["w_bucket", 2, 1]],
  [District.Spillway]: [["pallet", 5, 4], ["w_tyres", 2, 2], ["bags", 6, 3], ["w_churn", 1, 1], ["w_bucket", 2, 2], ["cat", 5, 3], ["roof_ac", 3, 2], ["bottles", 3, 2], ["potted", 3, 2], ["w_candles", 4, 1]],
  [District.TrainYard]: [["w_candles", 4, 4], ["pallet", 5, 3], ["bags", 6, 3], ["w_tyres", 2, 3], ["bottles", 3, 2], ["w_spraycans", 1, 2], ["cat", 5, 2], ["w_boombox", 1, 1], ["d_bed", 3, 2]],
};
const OWN: Record<string, (v: number) => Piece> = { bags, menu: menuBoard, steamer, bottles, potted, pallet, tube, carpet, cushion, mat };
type Thing = { name: string; v: number; x: number; y: number; seed: number; flip: boolean; light?: [r: number, color: string, a: number, up: number] };
/** A rope between two walls. What hangs on it: nothing, bulbs, paper flags or washing. */
type Rope = { x0: number; y0: number; x1: number; y1: number; sag: number; kind: 0 | 1 | 2 | 3; d: number; seed: number; art?: { img: HTMLCanvasElement; emit: [HTMLCanvasElement, HTMLCanvasElement] | null; x: number; y: number }; wash?: { k: number; col: number; u: number }[] };
const LIGHTS: Record<number, string[]> = { [District.Market]: ["#ffe6a8", "#ffb45e", "#ffd25c", "#ff8a6a"], [District.Neon]: ["#ff8ad0", "#8af4ff", "#c8a4ff", "#8af4ff"], [District.Spillway]: ["#b4ffe0", "#ffe6a8", "#8ae8d0", "#ffe6a8"] };
const FLAGS = ["#c85a52", "#d8a84a", "#5a9a86", "#5a78b0", "#d8d0bc"];
const ropeY = (r: Rope, u: number) => r.y0 + (r.y1 - r.y0) * u + Math.sin(u * Math.PI) * r.sag;
function ropeArt(r: Rope) {
  if (r.art) return r.art; const lo = Math.min(r.x0, r.x1) - 6, top = Math.min(r.y0, r.y1) - 4, W = Math.abs(r.x1 - r.x0) + 13, H = Math.abs(r.y1 - r.y0) + r.sag + 20, p = new Pix(W, H), e = [new Pix(W, H), new Pix(W, H)], C = LIGHTS[r.d] ?? LIGHTS[0];
  const len = Math.hypot(r.x1 - r.x0, r.y1 - r.y0), n = Math.ceil(len * 1.4); let ox = NaN, oy = 0;
  for (let i = 0; i <= n; i++) { const x = Math.round(r.x0 + ((r.x1 - r.x0) * i) / n) - lo, y = Math.round(ropeY(r, i / n)) - top; if (x === ox && y === oy) continue; p.set(x, y, "#4c4660"); ox = x; oy = y; }
  if (r.kind === 1 || r.kind === 2) for (let q = 1, m = Math.round(len / (r.kind === 1 ? 13 : 10)); q < m; q++) {
    const x = Math.round(r.x0 + ((r.x1 - r.x0) * q) / m) - lo, y = Math.round(ropeY(r, q / m)) - top;
    if (r.kind === 1) { const c = C[(q + r.seed) % 4], l = mix(c, "#ffffff", 0.7), g = e[q & 1]; p.rect(x - 1, y + 1, 3, 1, "#2e2638");
      if (r.d === District.Market && (q + r.seed) % 3 === 0) { const d = mix(c, "#a02828", 0.35); for (const w of [p, g]) { w.rect(x - 3, y + 3, 7, 5, c); w.rect(x - 2, y + 2, 5, 7, c); w.vline(x - 3, y + 4, 3, d); w.vline(x + 3, y + 4, 3, d); w.rect(x - 1, y + 4, 3, 3, l); w.hline(x - 2, y + 8, 5, d); } p.rect(x - 1, y + 9, 3, 1, "#2e2638"); p.set(x, y + 10, "#c8503c"); }
      else for (const w of [p, g]) { w.rect(x - 1, y + 2, 3, 4, c); w.set(x, y + 6, c); w.rect(x - 1, y + 3, 2, 2, l); } }
    else { const c = FLAGS[(q + r.seed) % 5]; p.rect(x - 2, y + 1, 5, 2, c); p.rect(x - 1, y + 3, 3, 2, c); p.set(x, y + 5, c); p.hline(x - 2, y + 1, 5, mix(c, "#ffffff", 0.35)); }
  }
  p.outline(INK); return (r.art = { img: p.canvas(), emit: r.kind === 1 ? [e[0].canvas(), e[1].canvas()] : null, x: lo, y: top });
}

/** The signal lamps of the yard change one after another. */
const signal = (seed: number, t: number) => ((t * 0.07 + seed * 0.37) % 1 < 0.6 ? "#ff5a4a" : "#5affa8");
const small = new Map<string, HTMLCanvasElement>();
function lamp3(c: string) { let s = small.get(c); if (!s) { const p = new Pix(5, 5); p.rect(0, 1, 5, 3, c); p.rect(1, 0, 3, 5, c); p.rect(1, 1, 2, 2, mix(c, "#ffffff", 0.75)); small.set(c, (s = p.canvas())); } return s; }
let pole: Piece | null = null;
function mast(_seed: number): Piece {
  if (pole) return pole; const p = new Pix(30, 74); p.rect(12, 4, 3, 66, "#4e5468"); p.vline(12, 4, 66, "#828aa2"); p.vline(14, 4, 66, "#343a4c"); p.rect(10, 68, 7, 4, "#5e6478"); p.hline(10, 68, 7, "#8e96ac"); for (let y = 16; y < 64; y += 9) p.hline(12, y, 3, "#2a2e3e");
  p.rect(4, 7, 20, 2, "#5e6478"); p.hline(4, 7, 20, "#8e96ac"); p.line(13, 18, 22, 9, "#4e5468"); p.line(13, 18, 5, 9, "#4e5468"); for (const x of [5, 13, 22]) { p.rect(x, 9, 2, 3, "#9a5a4a"); p.set(x, 9, "#d8907a"); } p.rect(15, 31, 8, 9, "#20222e"); p.hline(15, 31, 8, "#5e6478"); p.outline(INK);
  return (pole = { img: p.canvas(), ax: 13, ay: 70 });
}

export class CityDress {
  private rows: Row[] = [];
  private things: Thing[] = [];
  private flat: Thing[] = [];
  private ropes: Rope[] = [];
  /** Masts of the overhead line in the train yard: x, foot, seed. */
  private masts: { x: number; y: number; seed: number; next: number }[] = [];
  /** `keep`: what needs room around it (landmarks, objectives, machines). */
  constructor(readonly map: CityMap, private keep: { x: number; y: number }[] = []) {
    this.lanterns(); const rng = new Rng((map.seed ^ 0x51c0de) >>> 0); this.walls(rng); this.stalls(rng); this.overhead(rng); this.yard(rng); this.green(rng); this.keep = [];
  }
  private lanterns() {
    const { map } = this;
    for (const p of map.plazas) for (const y of [(p.y + 2) * TILE, (p.y + p.h - 2) * TILE]) {
      const at = map.lights.filter((l) => l.flicker !== undefined && l.r === 40 && l.y === y && l.x > p.x * TILE && l.x < (p.x + p.w) * TILE).sort((a, b) => a.x - b.x)
        .map((l, i) => ({ x: l.x, f: l.flicker!, red: l.color === "#ff9f7a", shape: i % 2 ? 1 : hash2(l.x, l.y, map.seed | 0) < 0.4 ? 2 : 0 }));
      if (!at.length) continue;
      const x0 = p.x * TILE - 3, x1 = (p.x + p.w) * TILE + 3; this.rows.push({ x0, x1, y, at, wire: wireOf(x0, x1, at.map((a) => a.x)), top: y - HANG - 6 });
    }
  }
  private tile(tx: number, ty: number) { return tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H ? T.Void : this.map.tiles[idx(tx, ty)]; }
  private room(x: number, y: number, w: number, h: number) { return !this.map.props.some((p) => Math.abs(p.x - x) < w + (p.w ?? p.r * 2) / 2 && Math.abs(p.y - y) < h) && !this.keep.some((q) => Math.hypot(q.x - x, q.y - y) < 64); }
  private put(to: Thing[], rng: Rng, name: string, v: number, x: number, y: number) {
    const c = NEONS[v % 4], light: Thing["light"] = name === "w_candles" ? [44, "#ffb060", 0.6, 6] : name === "tube" ? [46, c, 0.55, 12] : name === "blade" ? [54, c, 0.6, 40] : name === "w_boombox" ? [26, "#ff9a6a", 0.4, 8] : name === "w_shroom" ? [34, "#8ae0ff", 0.4, 6] : name === "w_moonflower" ? [30, "#a8b8ff", 0.4, 10] : undefined;
    to.push({ name, v, x: Math.round(x), y: Math.round(y), seed: rng.next() * 9, flip: rng.chance(0.5), light });
  }
  private pick(d: number, rng: Rng) { const S = WALL[d] ?? WALL[0]; let n = 0; for (const q of S) n += q[2]; n *= rng.next(); for (const q of S) if ((n -= q[2]) < 0) return q; return S[0]; }
  /** Along the fronts, close to the wall; and boxes and bags in the gaps between two houses. */
  private walls(rng: Rng) {
    for (const b of this.map.buildings) {
      const fy = b.y + b.h, wide = b.w * TILE, x0 = b.x * TILE; if (fy >= MAP_H - 8 || b.y < 1) continue;
      for (let x = x0 + 12 + rng.int(26); x < x0 + wide - 12; x += 30 + rng.int(62)) {
        const t = this.tile(x >> 4, fy); if (t !== T.Alley && t !== T.Sidewalk && t !== T.Quay && t !== T.Yard) continue; const y = fy * TILE + 5 + rng.int(3); if (!this.room(x, y, 24, 30)) continue;
        const [name, n] = this.pick(b.district, rng); this.put(this.things, rng, name, rng.int(n), x, y);
        if (rng.chance(0.3)) this.put(this.flat, rng, "mat", rng.int(3), x + (rng.chance(0.5) ? 26 : -26), fy * TILE + 2);
      }
      if (b.sign && b.wall > 2 && rng.chance(b.district === District.Neon ? 0.85 : 0.5)) this.put(this.things, rng, "blade", rng.int(4) + 4 * rng.int(SIGN.length), x0 + (rng.chance(0.5) ? 8 : wide - 30), fy * TILE + 1);
      for (const side of [-1, 1]) for (let y = b.y + 2; y < fy - 1; y += 3 + rng.int(6)) { // the gaps
        const tx = side < 0 ? b.x - 1 : b.x + b.w; if (this.tile(tx, y) !== T.Alley || this.tile(tx, y + 1) !== T.Alley) continue; const x = tx * TILE + (side < 0 ? 8 : 9), py = y * TILE + 12; if (!this.room(x, py, 18, 26)) continue;
        const k = rng.next(); this.put(this.things, rng, k < 0.45 ? "bags" : k < 0.65 ? "bottles" : k < 0.8 ? "cat" : "w_bucket", rng.int(k < 0.45 ? 2 : 2), x, py);
      }
    }
  }
  /** Every stall has its boxes beside it, a carpet to sit on and cushions. */
  private stalls(rng: Rng) {
    for (const s of this.map.props) {
      if (s.kind !== "stall" && s.kind !== "merchant") continue; const spawn = this.map.spawn;
      for (const d of [-1, 1]) if (rng.chance(0.75)) { const n = rng.next(); this.put(this.things, rng, n < 0.5 ? "w_goods" : n < 0.75 ? "w_crate2" : n < 0.9 ? "steamer" : "w_jars", rng.int(n < 0.5 ? 6 : n < 0.75 ? 3 : 2), s.x + d * (30 + rng.int(4)), s.y - 1); }
      const d = rng.chance(0.5) ? -1 : 1, x = s.x + d * (70 + rng.int(14)), y = s.y + 6 + rng.int(18), plain = [-28, 0, 28].every((q) => this.tile((x + q) >> 4, (y - 12) >> 4) === T.Plaza && this.tile((x + q) >> 4, (y + 12) >> 4) === T.Plaza);
      if (plain && this.room(x, y, 34, 26) && Math.hypot(x - spawn.x, y - spawn.y) > 70) { this.put(this.flat, rng, "carpet", rng.int(4), x, y); for (let q = 0; q < 3; q++) this.put(this.flat, rng, "cushion", rng.int(6), x - 18 + q * 17 + rng.int(4), y + (q % 2 ? 6 : -5) + rng.int(3)); if (rng.chance(0.6)) this.put(this.things, rng, "cat", rng.int(5), x + 12, y + 8); }
    }
  }
  /** Ropes from house to house: over the gaps, the back alleys and the streets. */
  private overhead(rng: Rng) {
    const B = this.map.buildings, roof = (b: Building) => b.y + b.h - b.wall, bulbs = (d: number) => !!LIGHTS[d];
    const open = (x0: number, y0: number, x1: number, y1: number) => { for (let q = 1; q < 12; q++) if (this.tile(Math.floor((x0 + ((x1 - x0) * q) / 12) / TILE), Math.floor((y0 + ((y1 - y0) * q) / 12) / TILE)) === T.Building && Math.abs(q - 6) < 5) return false; return true; };
    const rope = (x0: number, y0: number, x1: number, y1: number, sag: number, kind: Rope["kind"], d: number) => { if (!open(x0, y0 + (y1 - y0 > 40 ? 28 : 0), x1, y1)) return; const r: Rope = { x0, y0, x1, y1, sag, kind, d, seed: rng.int(97) }; if (kind === 3) { const n = Math.max(1, Math.floor((x1 - x0) / 22)); r.wash = Array.from({ length: n }, (_, i) => ({ k: rng.int(CLOTHES), col: rng.int(7), u: (i + 0.5 + rng.range(-0.1, 0.1)) / n })); } this.ropes.push(r); };
    for (const a of B) {
      if (a.y < 10 || a.x < 10 || a.district === District.Park) continue;
      for (const b of B) {
        if (b === a) continue; const gx = b.x - a.x - a.w, gy = b.y - a.y - a.h;
        const y0 = Math.max(a.y, b.y) + 1, y1 = Math.min(roof(a), roof(b)) - 1, x0 = Math.max(a.x, b.x) + 1, x1 = Math.min(a.x + a.w, b.x + b.w) - 1;
        if (gx === 2 && y1 > y0) for (let y = y0 + rng.int(3); y < y1; y += 4 + rng.int(4)) rope((a.x + a.w) * TILE - 3, y * TILE, b.x * TILE + 3, y * TILE + rng.int(9) - 4, 5, rng.chance(0.62) ? 3 : 0, a.district);
        else if (gx >= 6 && gx <= 10 && y1 > y0) for (let y = y0 + rng.int(4); y < y1; y += 9 + rng.int(9)) rope((a.x + a.w) * TILE - 4, y * TILE, b.x * TILE + 4, y * TILE + rng.int(31) - 15, 15, bulbs(a.district) && rng.chance(0.62) ? 1 : a.district === District.Market && rng.chance(0.6) ? 2 : 0, a.district);
        if (x1 <= x0) continue; const front = (a.y + a.h) * TILE - 27, top = b.y * TILE + 3, lean = () => rng.int(41) - 20;
        if (gy >= 2 && gy <= 5) for (let x = x0 + rng.int(4); x < x1; x += 7 + rng.int(8)) { // now and then a garland that goes to and fro
          const far = bulbs(a.district) && rng.chance(0.78), kind = far ? 1 : 0; let from = x * TILE, up = true;
          for (let n = far ? 1 + rng.int(3) : 1; n > 0; n--) { const to = from + (far ? 56 + rng.int(40) : lean() * 2); if (to > x1 * TILE || to < x0 * TILE) break; if (up) rope(from, front, to, top, 6, kind, a.district); else rope(to, front, from, top, 6, kind, a.district); from = to; up = !up; }
          if (from > x * TILE) x = Math.ceil(from / TILE);
        }
        else if (gy >= 6 && gy <= 10) for (let x = x0 + rng.int(6); x < x1; x += 13 + rng.int(12)) rope(x * TILE, front, x * TILE + lean() * 3, top, 13, bulbs(a.district) && rng.chance(0.7) ? 1 : a.district === District.Market ? 2 : 0, a.district);
      }
    }
  }
  /** The train yard: an overhead line with signal lamps, and whoever sleeps beside the containers. */
  private yard(rng: Rng) {
    for (const p of this.map.props) if ((p.kind === "wagon" || p.kind === "container") && rng.chance(p.kind === "wagon" ? 0.35 : 0.8)) {
      const q = this.pick(District.TrainYard, rng), x = p.x + (rng.chance(0.5) ? -1 : 1) * ((p.w ?? 40) / 2 - 12), y = p.y + 4, t = this.tile(Math.floor(x) >> 4, (y + 6) >> 4); if (t === T.Building || this.keep.some((k) => Math.hypot(k.x - x, k.y - y) < 60)) continue; this.put(this.things, rng, q[0], rng.int(q[1]), x, y);
    }
    if (this.map.plan) { // the tracks lie elsewhere every night: a mast every fifteen tiles along each of them
      for (let ty = 12; ty < MAP_H - 12; ty++) for (let tx = 12, l: number[] = []; tx < MAP_W - 10; tx++) {
        const on = this.tile(tx, ty) === T.Rail && this.tile(tx, ty - 1) !== T.Rail; if (on && (!l.length || tx * TILE - l[l.length - 1] >= (15 + rng.int(5)) * TILE) && this.tile(tx + 3, ty) === T.Rail && this.room(tx * TILE, ty * TILE, 12, 10)) l.push(tx * TILE);
        if (!on && l.length) { l.forEach((x, i) => this.masts.push({ x, y: ty * TILE - 1, seed: rng.int(99), next: l[i + 1] ?? 0 })); l = []; }
      }
      return;
    }
    for (let ty = 201; ty < MAP_H - 12; ty++) if (this.tile(80, ty) === T.Rail && this.tile(80, ty - 1) !== T.Rail) { const l: number[] = []; for (let x = 72 + rng.int(8); x < 244; x += 15 + rng.int(5)) if (this.room(x * TILE, ty * TILE, 12, 10)) l.push(x * TILE); l.forEach((x, i) => this.masts.push({ x, y: ty * TILE - 1, seed: rng.int(99), next: l[i + 1] ?? 0 })); }
  }
  /** The park and the water: more of what grows, some of it glowing. */
  private green(rng: Rng) {
    for (let ty = 10; ty < MAP_H - 10; ty++) for (let tx = 10; tx < MAP_W - 10; tx++) {
      const t = this.tile(tx, ty); if (t === T.Water) {
        const rim = [[-1, 0], [1, 0], [0, 1]].some(([i, j]) => { const q = this.tile(tx + i, ty + j); return q === T.Path || q === T.Grass; }), h = hash2(tx, ty, (this.map.seed | 0) + 41); if (this.map.plan ? this.map.district[idx(tx, ty)] !== District.Park : tx > 66) continue;
        if (rim ? h < 0.5 : h < 0.05 && this.tile(tx, ty - 1) === T.Water) this.put(rim && this.tile(tx, ty - 1) === T.Water ? this.things : this.flat, rng, rim ? "w_reed" : "w_lily", rng.int(rim ? 4 : 5), tx * TILE + 8 + rng.int(7) - 3, ty * TILE + 10); continue;
      }
      if (t !== T.Grass) continue; const h = hash2(tx, ty, (this.map.seed | 0) + 43), patch = hash2(tx >> 3, ty >> 3, (this.map.seed | 0) + 45); if (h > 0.03 + (patch > 0.55 ? 0.17 : 0)) continue; const x = tx * TILE + 8 + rng.int(9) - 4, y = ty * TILE + 12; if (!this.room(x, y, 14, 12)) continue;
      const k = rng.next(), glow = patch > 0.86; this.put(this.things, rng, glow && k < 0.4 ? "w_shroom" : glow && k < 0.55 ? "w_moonflower" : k < 0.45 ? "w_flowers" : k < 0.75 ? "w_fern" : "w_grassclump", patch > 0.55 && k < 0.45 && !glow ? Math.floor(patch * 60) % 6 : rng.int(4), x, y);
    }
  }
  private art(q: Thing, t: number, near: boolean): Piece | null {
    if (q.name === "cat") return cat(q.v, Math.sin(t * 1.7 + q.seed) > 0 ? 1 : 0, near, q.flip); if (q.name === "blade") return bladeSign(SIGN[q.v >> 2], q.v & 3);
    const own = OWN[q.name]; if (own) return own(q.v); const f = atlasFrame(q.name, q.v); return f && { img: f.img, ax: f.ax, ay: f.ay, emit: glowOf(f.img) ?? undefined };
  }
  /** What lies flat, under everybody's feet. */
  ground(c: Ctx, X: Num, Y: Num, t: number, w: number, h: number) { for (const q of this.flat) { const x = X(q.x), y = Y(q.y); if (x < -40 || y < -30 || x > w + 40 || y > h + 40) continue; const f = this.art(q, t, false); if (f) c.drawImage(f.img, x - f.ax, y - f.ay); } }
  lights(out: L[], t: number, on: (x: number, y: number, m: number) => boolean, lit: number) {
    for (const q of this.things) if (q.light && on(q.x, q.y, 60)) { const [r, color, a, up] = q.light, fire = q.name === "w_candles"; if (!lit && !fire) continue; out.push({ x: q.x + (q.name === "blade" ? 12 : 0), y: q.y - up, r: r + (fire ? Math.sin(t * 9 + q.seed) * 2 : 0), color, a: a * (fire ? 0.9 + Math.sin(t * 13 + q.seed * 3) * 0.1 : 1) }); }
    if (lit) for (const r of this.ropes) if (r.kind === 1) { const m = (r.x0 + r.x1) / 2, y = ropeY(r, 0.5); if (!on(m, y, 110)) continue; const C = LIGHTS[r.d], far = Math.hypot(r.x1 - r.x0, r.y1 - r.y0) > 80; for (const u of far ? [0.3, 0.7] : [0.5]) out.push({ x: r.x0 + (r.x1 - r.x0) * u, y: ropeY(r, u) + 16, r: 56, color: C[(r.seed + Math.round(u * 9)) % 4], a: 0.34 }); }
    if (lit) for (const m of this.masts) if (on(m.x, m.y - 40, 60)) out.push({ x: m.x + 5, y: m.y - 34, r: 50, color: signal(m.seed, t), a: 0.5 });
  }

  /** What hangs overhead: after everybody has been drawn, pale where the own Stray walks beneath. */
  over(c: Ctx, shine: Shine, X: Num, Y: Num, t: number, px: number, py: number, w: number, h: number, lit: number) {
    for (const r of this.ropes) {
      const lo = X(Math.min(r.x0, r.x1)), hi = X(Math.max(r.x0, r.x1)), top = Y(Math.min(r.y0, r.y1)), low = Y(Math.max(r.y0, r.y1)) + r.sag + 24; if (hi < -10 || lo > w + 10 || low < 0 || top > h) continue;
      const u = Math.max(0, Math.min(1, ((px - r.x0) * (r.x1 - r.x0) + (py - 22 - r.y0) * (r.y1 - r.y0)) / ((r.x1 - r.x0) ** 2 + (r.y1 - r.y0) ** 2))), d = Math.hypot(r.x0 + (r.x1 - r.x0) * u - px, ropeY(r, u) + 8 - (py - 22)), a = 0.32 + 0.68 * Math.max(0, Math.min(1, (d - 26) / 26)), A = ropeArt(r);
      c.globalAlpha = a; c.drawImage(A.img, X(A.x), Y(A.y));
      if (r.wash) for (const q of r.wash) { const wind = Math.sin(t * 1.3 + r.seed + q.u * 2) + Math.sin(t * 2.9 + r.seed) * 0.4, f = cloth(q.k, q.col, wind > 0.6 ? 1 : wind < -0.6 ? -1 : 0); c.drawImage(f.img, X(r.x0 + (r.x1 - r.x0) * q.u) - 12, Y(ropeY(r, q.u)) - 1); }
      if (lit && A.emit) for (const q of [0, 1]) shine(A.emit[q], X(A.x), Y(A.y), a * (0.8 + Math.sin(t * 1.6 + r.seed + q * 3.1) * 0.2));
    }
    c.globalAlpha = 1;
  }

  /** What stands or hangs in the world, sorted by its foot like everybody else. `lit`: 0 while the city has no power. */
  breeze: Breeze | null = null;
  objects(list: List, shine: Shine, c: Ctx, X: Num, Y: Num, t: number, px: number, py: number, w: number, h: number, lit: number) {
    for (const q of this.things) {
      const x = X(q.x), y = Y(q.y); if (x < -60 || y < -10 || x > w + 40 || y > h + 60) continue; const still = this.art(q, t, Math.hypot(q.x - px, q.y - py) < 52); if (!still) continue; const f = this.breeze?.bend(q.name, q.x, q.y, still) ?? still;
      list(q.y, () => {
        c.drawImage(f.img, x - f.ax, y - f.ay);
        if (q.name === "steamer") for (let i = 0; i < 4; i++) { const k = (t * 0.5 + i / 4 + q.seed) % 1, s = 2 + Math.round(k * 4); c.globalAlpha = 0.3 * Math.sin(k * Math.PI); c.fillStyle = "#e8e4f0"; c.fillRect(Math.round(x + Math.sin(k * 5 + i * 2) * 3 - s / 2), Math.round(y - 20 - k * 22), s, s); } c.globalAlpha = 1;
      });
      if (f.emit && (lit || q.name === "w_candles")) shine(f.emit, x - f.ax, y - f.ay);
    }
    for (const m of this.masts) {
      const x = X(m.x), y = Y(m.y), to = m.next ? X(m.next) : x; if (to < -40 || x > w + 40 || y < -10 || y > h + 80) continue; const g = mast(m.seed);
      list(m.y, () => { c.drawImage(g.img, x - g.ax, y - g.ay); if (m.next) for (const [dy, sag] of [[-62, 7], [-50, 3]]) { c.fillStyle = "#3a3650"; for (let q = 0, n = to - x; q < n; q += 4) c.fillRect(x + q, y + dy + Math.round(Math.sin((q / n) * Math.PI) * sag), 4, 1); } });
      if (lit) { const k = signal(m.seed, t); shine(lamp3(k), x + 3, y - 38); }
    }
    for (const r of this.rows) {
      if (X(r.x1) < -20 || X(r.x0) > w + 20 || Y(r.y) < -10 || Y(r.top) > h) continue;
      const near = Math.max(0, Math.min(1, py > r.y + 2 ? 0 : (py - r.y + 84) / 16)), clear = (x: number) => 1 - 0.62 * near * Math.max(0, Math.min(1, (70 - Math.abs(x - px)) / 26)); // whoever stands behind it stays visible
      const W = r.wire.img.width, left = r.x0 - 4, hung: [Glowing, number, number, number, number][] = [];
      for (const q of r.at) {
        if (X(q.x) < -20 || X(q.x) > w + 20) continue;
        const wind = Math.sin(t * 1.1 + q.x * 0.011) + Math.sin(t * 2.3 + q.f * 40) * 0.45 + (this.breeze?.at(q.x, r.y) ?? 0), g = lantern(q.red, q.shape, wind > 0.7 ? 1 : wind < -0.7 ? -1 : 0), y = r.top + 8 + Math.round(Math.sin(((q.x - r.x0) / (r.x1 - r.x0)) * Math.PI) * 5);
        hung.push([g, X(q.x) - 11, Y(y), clear(q.x), breath(q.f, t)]);
      }
      const y = Y(r.top);
      list(r.y, () => {
        for (let x = 0; x < W; x += 48) { const n = Math.min(48, W - x), dx = X(left + x); if (dx > w || dx + n < 0) continue; c.globalAlpha = clear(left + x + n / 2); c.drawImage(r.wire.img, x, 0, n, 72, dx, y, n, 72); }
        for (const [g, gx, gy, a] of hung) { c.globalAlpha = a; c.drawImage(g.img, gx, gy); } c.globalAlpha = 1;
      });
      if (lit <= 0) continue;
      shine(r.wire.emit, X(left), y, lit * (near ? 1 - near * 0.4 : 1));
      for (const [g, gx, gy, a, k] of hung) shine(g.emit, gx, gy, a * k * lit);
    }
  }
}
