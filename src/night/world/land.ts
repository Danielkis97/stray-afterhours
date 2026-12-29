// Tools for building the open world by hand: organic shapes instead of rectangles, trails that wind, woods that close,
// and a list of everything that stands in it. world/hub.ts builds the town with them, world/wilds.ts the eight regions.
// Coordinates are tiles (fractions allowed); the same seed always gives the same world, and none of it is part of a run.
import { Rng } from "../core/rng";
import { vn } from "../gfx/noise";
import feet from "../gfx/street/feet.json";
import { District, MAP_H, MAP_W, T, TILE, idx, isSolidTile, type Building, type CityMap, type Deck, type Light, type Prop, type PropKind, type SkateFeatures } from "./map";
import type { RegionId, Spot, SpotKind } from "./places";

export type Pt = [number, number];
export type Baked = { kind: PropKind; variant: number; x: number; y: number };
type Glow = { color: string; radius: number; y: number };
/** What shines by itself, wherever it stands. */
export const GLOW: Record<string, Glow> = {
  w_candles: { color: "#ffb45a", radius: 44, y: -6 }, w_graveLamp: { color: "#a8ffd0", radius: 78, y: -26 }, w_tiki: { color: "#ff9a4a", radius: 74, y: -32 }, w_bug: { color: "#c8ff6a", radius: 78, y: -34 },
  w_cauldron: { color: "#7aff6a", radius: 78, y: -16 }, w_jars: { color: "#b4ff8a", radius: 40, y: -8 }, w_heater: { color: "#ff8a4a", radius: 70, y: -22 }, w_igloo: { color: "#ffc88a", radius: 60, y: -8 }, w_campfire: { color: "#ff9a4a", radius: 110, y: -8 },
  w_tent: { color: "#ffc27a", radius: 62, y: -14 }, w_flood: { color: "#e8f0ff", radius: 130, y: -60 }, w_stonelantern: { color: "#ffc27a", radius: 62, y: -16 }, w_brazier: { color: "#ff8a4a", radius: 76, y: -20 }, w_clock: { color: "#ffe8b0", radius: 60, y: -37 },
  w_stamp: { color: "#ffd27a", radius: 40, y: -26 }, w_cart: { color: "#ffb46a", radius: 66, y: -24 }, w_shroom: { color: "#8af0ff", radius: 30, y: -6 }, w_bigshroom: { color: "#9a8aff", radius: 58, y: -20 }, w_moonflower: { color: "#b8d8ff", radius: 36, y: -10 },
  w_iceshard: { color: "#8ad8ff", radius: 40, y: -14 }, w_standing: { color: "#8affd0", radius: 44, y: -22 }, w_giant: { color: "#ffc46a", radius: 170, y: -60 }, w_icefactory: { color: "#8ac8ff", radius: 150, y: -40 }, w_bathhouse: { color: "#ffb86a", radius: 160, y: -30 },
  w_teahouse: { color: "#ffc27a", radius: 90, y: -20 }, w_eargate: { color: "#ff9a7a", radius: 90, y: -40 }, w_crypt: { color: "#8affb8", radius: 110, y: -18 }, w_chapel: { color: "#ffd88a", radius: 100, y: -40 }, w_skateshop: { color: "#ff8ad0", radius: 110, y: -26 },
  w_barn: { color: "#ffbe6a", radius: 110, y: -20 }, w_farmhouse: { color: "#ffc67a", radius: 100, y: -24 }, w_windmill: { color: "#ffca80", radius: 80, y: -30 }, w_lighthouse: { color: "#fff0b0", radius: 150, y: -150 }, w_wreck: { color: "#ffb45a", radius: 70, y: -30 },
  w_beachbar: { color: "#ffb46a", radius: 110, y: -24 }, w_stilthut: { color: "#ffc46a", radius: 90, y: -34 }, w_witchhut: { color: "#a0ff7a", radius: 110, y: -34 }, w_cabin: { color: "#ffc070", radius: 90, y: -20 }, w_house: { color: "#ffc67a", radius: 84, y: -20 },
  w_pavilion: { color: "#ffd08a", radius: 90, y: -30 }, w_greenhouse: { color: "#b8ff9a", radius: 90, y: -20 }, w_boatmoored: { color: "#ffb46a", radius: 40, y: -10 },
};
const SHROOM = ["#6af0ff", "#b48aff", "#ffc06a", "#7aff9a", "#ff8ad0"];
const FEET = feet as unknown as Record<string, number | [number, number]>;
const TREES = new Set(["w_oak", "w_birch", "w_maple", "w_cherry", "w_willow", "w_bamboo", "w_fir", "w_snowfir", "w_snowtree", "w_dead", "w_palm", "w_mangrove", "w_apple"]);
export const isTree = (kind: string) => TREES.has(kind);

export class Land {
  readonly tiles = new Uint8Array(MAP_W * MAP_H).fill(T.Grass);
  readonly district = new Uint8Array(MAP_W * MAP_H).fill(District.Neon);
  /** 1: a way, a clearing or the foot of something. Nothing grows or is scattered there. */
  readonly keep = new Uint8Array(MAP_W * MAP_H);
  readonly buildings: Building[] = []; readonly props: Prop[] = []; readonly lights: Light[] = []; readonly spots: Spot[] = []; readonly baked: Baked[] = [];
  readonly decks: Deck[] = []; readonly under = new Uint8Array(MAP_W * MAP_H);
  readonly skate: SkateFeatures = { rails: [], ramps: [] }; readonly motifs: NonNullable<CityMap["motifs"]> = [];
  constructor(readonly seed: number, readonly rng = new Rng(seed)) {}

  in(x: number, y: number) { return x >= 0 && y >= 0 && x < MAP_W && y < MAP_H; }
  at(x: number, y: number): T { x = Math.floor(x); y = Math.floor(y); return this.in(x, y) ? this.tiles[idx(x, y)] : T.Void; }
  dist(x: number, y: number): District { x = Math.floor(x); y = Math.floor(y); return this.in(x, y) ? this.district[idx(x, y)] : District.Neon; }
  set(x: number, y: number, t: T, d?: District) { if (!this.in(x, y)) return; const i = idx(x, y); this.tiles[i] = t; if (d !== undefined) this.district[i] = d; }
  solid(x: number, y: number) { return isSolidTile(this.at(x, y)); }
  n(x: number, y: number, s: number, k = 0) { return vn(x + 0.5, y + 0.5, s, this.seed + k); }

  each(x0: number, y0: number, x1: number, y1: number, f: (x: number, y: number) => void) {
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(MAP_H - 1, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(MAP_W - 1, Math.ceil(x1)); x++) f(x, y);
  }
  fill(x: number, y: number, w: number, h: number, t: T, d?: District) { this.each(x, y, x + w - 1, y + h - 1, (i, j) => this.set(i, j, t, d)); }
  /** A rectangle with worn corners and a rim that wavers a little. */
  slab(x: number, y: number, w: number, h: number, t: T, d?: District, round = 4, rough = 1.4) {
    this.each(x - 2, y - 2, x + w + 1, y + h + 1, (i, j) => {
      const u = Math.max(x + round - i - 0.5, i + 0.5 - (x + w - round), 0), v = Math.max(y + round - j - 0.5, j + 0.5 - (y + h - round), 0);
      if (Math.hypot(u, v) - round + (this.n(i, j, 5, 11) - 0.5) * 2 * rough < 0) this.set(i, j, t, d);
    });
  }
  /** An ellipse with a natural rim. `f` may refuse a tile. */
  blob(cx: number, cy: number, rx: number, ry: number, t: T | ((x: number, y: number, k: number) => T | null), o: { d?: District; rough?: number; keep?: boolean; k?: number } = {}) {
    const R = o.rough ?? 0.22;
    this.each(cx - rx * 1.5, cy - ry * 1.5, cx + rx * 1.5, cy + ry * 1.5, (x, y) => {
      const k = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry) + (this.n(x, y, Math.max(4, Math.min(rx, ry) * 0.7), 21 + (o.k ?? 0)) - 0.5) * 2 * R + (this.n(x, y, 3, 23) - 0.5) * R * 0.6;
      if (k >= 1) return; const q = typeof t === "function" ? t(x, y, k) : t; if (q === null) return; this.set(x, y, q, o.d); if (o.keep) this.keep[idx(x, y)] = 1;
    });
  }
  /** A smooth way through the points. The surface may depend on where it runs. */
  trail(pts: Pt[], width: number, t: T | ((x: number, y: number) => T | null), o: { margin?: number; rough?: number } = {}) {
    const way = this.curve(pts), m = o.margin ?? 1.6, R = width / 2; let rough = o.rough ?? 0.9;
    // Where the way becomes planks it follows the line exactly, and what was there before stays visible below it.
    let run: Pt[] = []; const end = () => { if (run.length > 1) { const lay = (a: Pt, b: Pt): Pt => { const u = a[0] - b[0], v = a[1] - b[1], l = Math.hypot(u, v) || 1; return [a[0] + (u / l) * 0.7, a[1] + (v / l) * 0.7]; }, k = Math.min(3, run.length - 1); run = [lay(run[0], run[k]), ...run, lay(run[run.length - 1], run[run.length - 1 - k])]; const xs = run.map((q) => q[0] * TILE), ys = run.map((q) => q[1] * TILE); this.decks.push({ pts: run.map(([x, y]) => [x * TILE, y * TILE] as Pt), w: width * TILE, x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }); } run = []; };
    const plank = (x: number, y: number) => (typeof t === "function" ? t(x, y) : t) === T.Bridge;
    for (const q of way) { if (plank(q[0], q[1]) || this.at(q[0], q[1]) === T.Bridge && run.length) run.push(q); else end(); } end();
    for (const [px, py] of way) this.each(px - R - m - 1, py - R - m - 1, px + R + m + 1, py + R + m + 1, (x, y) => {
      const q = typeof t === "function" ? t(x, y) : t, d = Math.hypot(x + 0.5 - px, y + 0.5 - py) + (q === T.Bridge ? 0 : (this.n(x, y, 4, 31) - 0.5) * 2 * rough);
      if (d < R && q !== null) { const i = this.in(x, y) ? idx(x, y) : -1; if (i >= 0 && q === T.Bridge && this.tiles[i] !== T.Bridge) this.under[i] = this.tiles[i]; this.set(x, y, q); }
      if (d < R + m) this.keep[idx(x, y)] = 1;
    });
    return way;
  }
  curve(pts: Pt[], step = 0.5): Pt[] {
    const out: Pt[] = [], P = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
      for (let q = 0; q < n; q++) { const u = q / n, u2 = u * u, u3 = u2 * u; const f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u3); out.push([f(0), f(1)]); }
    }
    out.push(pts[pts.length - 1]); return out;
  }
  hold(x: number, y: number, w: number, h: number) { this.each(x, y, x + w - 1, y + h - 1, (i, j) => { this.keep[idx(i, j)] = 1; }); }

  /** Something stands at tile (x, y), with its feet at the lower edge of that spot. */
  put(kind: PropKind, x: number, y: number, variant?: number, o: Partial<Prop> = {}): Prop {
    const f = FEET[kind] ?? 0, tree = TREES.has(kind), v = variant ?? this.rng.int(12), px = Math.round(x * TILE), py = Math.round(y * TILE);
    const g = GLOW[kind], p: Prop = { kind, x: px, y: py, r: Array.isArray(f) ? 0 : tree ? 4 : f, variant: v, ...(Array.isArray(f) ? { w: f[0], h: f[1] } : {}), ...o };
    if (g && !o.light) p.light = kind === "w_shroom" ? { ...g, color: SHROOM[v % 5] } : kind === "w_bigshroom" ? { ...g, color: SHROOM[(v + 1) % 4] } : { ...g };
    if ((kind === "w_stonelantern" && v % 2 === 0) || (kind === "w_boatmoored" && v % 3 !== 2)) delete p.light;
    if (!tree && kind.startsWith("w_")) { const w = p.w ?? p.r * 2, h = p.h ?? p.r; this.hold(Math.floor(x - w / 32), Math.floor(y - h / 16 - 0.2), Math.max(1, Math.ceil(w / 16)), Math.max(1, Math.ceil(h / 16))); }
    this.props.push(p); return p;
  }
  many(kind: PropKind, at: Pt[], v?: number | ((i: number) => number), o?: Partial<Prop>) { at.forEach(([x, y], i) => this.put(kind, x, y, typeof v === "function" ? v(i) : v, o)); }
  spot(kind: SpotKind, region: RegionId, x: number, y: number, name: string, use: string, hint: string, o: Partial<Spot> = {}) {
    const s: Spot = { id: `${region}-${kind}-${this.spots.length}`, kind, region, x: Math.round(x * TILE), y: Math.round(y * TILE), name, use, hint, ...o }; this.spots.push(s); return s;
  }
  /** Fence pieces: 0 lies left to right (32 px), 1 runs away from the viewer (16 px), 2 is a post. */
  fence(kind: PropKind, pts: Pt[], gaps: Pt[] = []) {
    const open = (x: number, y: number) => gaps.some(([gx, gy]) => Math.hypot(gx - x, gy - y) < 1.7);
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      if (y0 === y1) for (let x = Math.min(x0, x1); x < Math.max(x0, x1); x += 2) { if (!open(x + 1, y0)) this.put(kind, x + 1, y0, 0, { w: 32, h: 5, r: 0 }); }
      else for (let y = Math.min(y0, y1); y < Math.max(y0, y1); y++) if (!open(x0, y + 0.5)) this.put(kind, x0, y + 1, 1, { w: 5, h: 16, r: 0 });
    }
    for (const [x, y] of pts) this.put(kind, x, y, 2, { r: 3 });
  }
  /** Free ground for something small: natural, not on a way, not beside a wall. */
  free(x: number, y: number) { return this.in(x, y) && !this.keep[idx(x, y)] && !this.solid(x, y) && this.at(x, y) !== T.Bridge && !this.solid(x, y + 1); }
  /** Sows things over a region: `one` in how many tiles, thicker where the noise is high. */
  sow(box: [number, number, number, number], kinds: [PropKind, number][], per: number, where: (x: number, y: number) => boolean, clump = 9, k = 0) {
    const sum = kinds.reduce((a, q) => a + q[1], 0);
    this.each(box[0], box[1], box[2], box[3], (x, y) => {
      if (!this.free(x, y) || !where(x, y)) return; const n = this.n(x, y, clump, 41 + k);
      if (this.rng.next() > per * (n < 0.35 ? 0.15 : n * 1.8)) return;
      let r = this.rng.next() * sum, kind = kinds[0][0]; for (const q of kinds) { r -= q[1]; if (r <= 0) { kind = q[0]; break; } }
      this.put(kind, x + 0.2 + this.rng.next() * 0.6, y + 0.5 + this.rng.next() * 0.45);
    });
  }

  /** Trees for every closed piece of wood. Those one can stand behind are real, the rest is painted into the ground. */
  grow(pick: (x: number, y: number) => PropKind | null) {
    const list: { kind: PropKind; v: number; x: number; y: number; live: boolean }[] = [];
    for (let y = 1; y < MAP_H; y += 1.5) for (let x = (Math.round(y / 1.5) & 1) * 1.1; x < MAP_W; x += 2.2) {
      const X = x + (this.rng.next() - 0.5) * 1.1, Y = y + (this.rng.next() - 0.5) * 0.9; if (this.at(X, Y - 0.2) !== T.Canopy) continue;
      const kind = pick(X, Y); if (!kind) continue;
      let live = false; for (let v = -6; v <= 0 && !live; v++) for (let u = -3; u <= 3; u++) if (!this.solid(X + u, Y + v)) { live = true; break; }
      // Neighbours are of one age and one colour; it changes over some way, not from tree to tree.
      const n = this.n(X, Y, 24, 83) * 0.8 + this.n(X, Y, 9, 84) * 0.2, v = Math.max(0, Math.min(5, Math.floor((n - 0.2) * 10 + (this.rng.next() - 0.5) * 0.9)));
      list.push({ kind, v, x: Math.round(X * TILE), y: Math.round(Y * TILE), live });
    }
    const front = list.filter((t) => t.live);
    for (const t of list) if (!t.live && front.some((q) => q.y < t.y && t.y - q.y < 70 && Math.abs(q.x - t.x) < 44)) this.props.push({ kind: t.kind, x: t.x, y: t.y, r: 0, variant: t.v }); else if (!t.live) this.baked.push({ kind: t.kind, variant: t.v, x: t.x, y: t.y });
    for (const t of front) this.props.push({ kind: t.kind, x: t.x, y: t.y, r: 0, variant: t.v });
  }
  /** Which open tiles one can reach from here. */
  reach(x: number, y: number) {
    const seen = new Uint8Array(MAP_W * MAP_H), q = [idx(Math.floor(x), Math.floor(y))]; seen[q[0]] = 1;
    while (q.length) { const i = q.pop()!, X = i % MAP_W, Y = (i / MAP_W) | 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = X + u, b = Y + v; if (!this.in(a, b) || this.solid(a, b)) continue; const j = idx(a, b); if (!seen[j]) { seen[j] = 1; q.push(j); } } }
    return seen;
  }
  /** Whatever can be used has to be in reach: a spot that ended up in the water or a thicket moves to the closest open tile. */
  within(x: number, y: number) {
    const ok = this.reach(x, y), blocked = new Set<number>(); for (const p of this.props) { const w = p.w ?? (p.r > 5 ? p.r * 2 : 0), h = p.h ?? (p.r > 5 ? p.r : 0); if (w && h) this.each((p.x - w / 2) / TILE, (p.y - h) / TILE, (p.x + w / 2) / TILE - 0.6, p.y / TILE - 0.6, (a, b) => { blocked.add(idx(a, b)); }); }
    const good = (a: number, b: number) => this.in(a, b) && ok[idx(a, b)] === 1 && !blocked.has(idx(a, b));
    for (const s of this.spots) {
      const tx = Math.floor(s.x / TILE), ty = Math.floor((s.y - 1) / TILE); let near = false; for (let v = -1; v <= 1 && !near; v++) for (let u = -1; u <= 1; u++) if (good(tx + u, ty + v)) { near = true; break; } if (near && s.kind !== "bottle" && s.kind !== "toy" || good(tx, ty)) continue;
      let best = 99, bx = tx, by = ty; for (let v = -9; v <= 9; v++) for (let u = -9; u <= 9; u++) { const d = Math.hypot(u, v); if (d < best && good(tx + u, ty + v)) { best = d; bx = tx + u; by = ty + v; } }
      const X = bx * TILE + 8, Y = by * TILE + 12; for (const p of this.props) if (p.x === s.x && p.y === s.y && p.r === 0) { p.x = X; p.y = Y; } s.x = X; s.y = Y;
    }
  }
  map(spawn: { x: number; y: number }): CityMap {
    for (const p of this.props) if (p.light) this.lights.push({ x: p.x, y: p.y + p.light.y, h: -p.light.y, r: p.light.radius, color: p.light.color });
    return { seed: this.seed, tiles: this.tiles, district: this.district, buildings: this.buildings, props: this.props, lights: this.lights, spawn, plazas: [], lots: [], roadsV: [], roadsH: [], baked: this.baked, skate: this.skate, decks: this.decks, under: this.under };
  }
}
