// Another city every night (rules 4). A layout (world/plans) draws streets, water, parks and yards as lines and shapes;
// everything after that is the same for all of them and happens here: kerbs and quays, blocks, big open squares for the
// fights with a keeper, houses that fit into crooked blocks, bridges to whatever was cut off, lamps, cars and clutter,
// and the places of the five landmarks. It fills the same CityMap as world/map, so nobody else has to know.
import { Rng } from "../core/rng";
import { District, LAMP, MAP_H as H_, MAP_W as W_, SIGNS, T as Ground, TILE as TILE_, type Building, type CityMap, type Light, type Prop, type PropKind } from "./map";
import { LAYOUTS, PLAN_IDS, PLAN_NAMES, STREET_NAMES, type PlanId } from "./plans";

// Copies of its own: these are asked a few million times per city.
const MAP_W = W_, MAP_H = H_, TILE = TILE_, idx = (x: number, y: number) => y * MAP_W + x;
const T = { Void: Ground.Void, Road: Ground.Road, Sidewalk: Ground.Sidewalk, Plaza: Ground.Plaza, Grass: Ground.Grass, Path: Ground.Path, Water: Ground.Water, Bridge: Ground.Bridge, Gravel: Ground.Gravel, Rail: Ground.Rail, Building: Ground.Building, Alley: Ground.Alley, Parking: Ground.Parking, Quay: Ground.Quay, Yard: Ground.Yard } as const;

export type P = [number, number];
export type Street = { name: string; pts: P[]; half: number; lane: boolean };
export type MarkSpot = { x: number; y: number };
export type CityPlan = {
  id: PlanId; name: string; line: string;
  /** Paint on the roads in world pixels, five numbers each: x, y, angle in thousandths, kind (0 a dash, 1 a crossing), width. */
  paint: Int16Array;
  /** Middle of open ground wide enough for a ring of fire (radius 240), one in every part of the city. */
  opens: { x: number; y: number; r: number }[];
  marks: { gong: MarkSpot; deck: MarkSpot; oak: MarkSpot; sluice: MarkSpot; crane: MarkSpot };
  /** Where the water of the sluice comes from, along which axis it runs and how far to either side. */
  flood: { x: number; y: number; along: "x" | "y"; back: number; fore: number };
  streets: { name: string; x: number; y: number; a: number; len: number }[]; // for the map: middle, angle, length in tiles
  quarters: { d: District; x: number; y: number; n: number }[]; // every piece of every district, middle and size in tiles
};

export const LAND = 255, LO = 10, HI = 246;
const N = MAP_W * MAP_H, RING = 15.6; // tiles a ring of 240 px needs free around its middle
const WALK = new Uint8Array(256).fill(1); for (const t of [T.Building, T.Water, T.Void, LAND]) WALK[t] = 0;
const walk = (t: number) => WALK[t] === 1;

/** What a layout draws on. Its own coordinates run from -118 to 118 around the middle; `turn` lays them on the map. */
export class Sketch {
  tiles = new Uint8Array(N).fill(T.Void);
  owner = new Uint8Array(N); // which street a tile belongs to, 255 where two of them meet
  streets: Street[] = [];
  parks: { x: number; y: number; rx: number; ry: number }[] = [];
  yards: { x: number; y: number; w: number; h: number }[] = [];
  seats: { x: number; y: number; like?: District }[] = [];
  /** The way houses and lanes of big blocks are cut, in radians. */
  grain = 0; square: P | null = null;
  private swap: boolean; private fx: number; private fy: number;
  constructor(readonly rng: Rng, turn = true) {
    this.swap = turn && rng.chance(0.5); this.fx = rng.chance(0.5) ? -1 : 1; this.fy = rng.chance(0.5) ? -1 : 1;
    for (let y = LO; y < HI; y++) this.tiles.fill(LAND, idx(LO, y), idx(HI, y));
  }
  to(p: P): P { const x = p[0] * this.fx, y = p[1] * this.fy; return this.swap ? [y + 128, x + 128] : [x + 128, y + 128]; }
  /** Every tile whose middle lies within `half` of the line. */
  brush(pts: P[], half: number, fn: (i: number, x: number, y: number) => void) {
    const h2 = half * half + 0.001;
    for (let s = 0; s + 1 < pts.length || s === 0; s++) {
      const [ax, ay] = pts[s], [bx, by] = pts[Math.min(s + 1, pts.length - 1)], ux = bx - ax, uy = by - ay, l2 = ux * ux + uy * uy || 1;
      const x0 = Math.max(LO, Math.floor(Math.min(ax, bx) - half)), x1 = Math.min(HI - 1, Math.ceil(Math.max(ax, bx) + half)), y0 = Math.max(LO, Math.floor(Math.min(ay, by) - half)), y1 = Math.min(HI - 1, Math.ceil(Math.max(ay, by) + half));
      const lean = Math.abs(uy) > 1 ? ux / uy : 0, wide = Math.abs(uy) > 1 ? (half * Math.sqrt(l2)) / Math.abs(uy) + 2 : 1e9; // of every row only the piece the line can touch
      for (let y = y0; y <= y1; y++) for (let mid = ax + (y + 0.5 - ay) * lean, x = Math.max(x0, Math.floor(mid - wide)), e = Math.min(x1, Math.ceil(mid + wide)); x <= e; x++) {
        const px = x + 0.5 - ax, py = y + 0.5 - ay, k = Math.max(0, Math.min(1, (px * ux + py * uy) / l2)), dx = px - ux * k, dy = py - uy * k;
        if (dx * dx + dy * dy <= h2) fn(y * MAP_W + x, x, y);
      }
      if (pts.length < 2) break;
    }
  }
  /** Straight streets lie on the middle of a tile, so that both kerbs are straight as well. */
  private lay(pts: P[]): P[] {
    const q = pts.map((p) => this.to(p)); const a = q[0], b = q[q.length - 1];
    if (q.every((p) => Math.abs(p[0] - a[0]) < 0.6)) for (const p of q) p[0] = Math.floor(a[0]) + 0.5; else if (q.every((p) => Math.abs(p[1] - a[1]) < 0.6)) for (const p of q) p[1] = Math.floor(a[1]) + 0.5;
    void b; return q;
  }
  /** A street. Over water it becomes a bridge, unless it is told to end at the bank. */
  road(pts: P[], o: { half?: number; lane?: boolean; bridge?: boolean; name?: boolean } = {}) {
    if (pts.length < 2) return; const q = this.lay(pts), half = o.half ?? 2.5, id = Math.min(254, this.streets.length + 1), t = o.lane ? T.Alley : T.Road;
    this.streets.push({ name: o.name === false ? "" : "?", pts: q, half, lane: !!o.lane });
    this.brush(q, half, (i) => {
      const was = this.tiles[i]; if (was === T.Water) { if (o.bridge === false) return; this.tiles[i] = T.Bridge; } else if (was !== T.Bridge && (was !== T.Road || t === T.Road)) this.tiles[i] = t;
      this.owner[i] = this.owner[i] && this.owner[i] !== id ? 255 : id;
    });
  }
  water(pts: P[], half: number) { this.brush(this.lay(pts), half, (i) => { if (this.tiles[i] === LAND) this.tiles[i] = T.Water; }); }
  /** A round or a square piece of something on open land. `n`: 2 round, 8 nearly square. */
  blob(x: number, y: number, rx: number, ry: number, t: number, n = 2, over: number[] = [LAND]) {
    const [cx, cy] = this.to([x, y]), [a, b] = this.swap ? [ry, rx] : [rx, ry];
    for (let ty = Math.max(LO, Math.floor(cy - b)); ty < Math.min(HI, cy + b); ty++) for (let tx = Math.max(LO, Math.floor(cx - a)); tx < Math.min(HI, cx + a); tx++)
      if (Math.abs((tx + 0.5 - cx) / a) ** n + Math.abs((ty + 0.5 - cy) / b) ** n <= 1 && over.includes(this.tiles[idx(tx, ty)])) this.tiles[idx(tx, ty)] = t;
  }
  park(x: number, y: number, rx: number, ry: number) { const [cx, cy] = this.to([x, y]); this.parks.push({ x: cx, y: cy, rx: this.swap ? ry : rx, ry: this.swap ? rx : ry }); }
  yard(x: number, y: number, w: number, h: number) { const [cx, cy] = this.to([x, y]), [a, b] = this.swap ? [h, w] : [w, h]; this.yards.push({ x: Math.round(cx - a / 2), y: Math.round(cy - b / 2), w: Math.round(a), h: Math.round(b) }); }
  seat(x: number, y: number, like?: District) { const [cx, cy] = this.to([x, y]); this.seats.push({ x: cx, y: cy, like }); }
  get upright() { return !this.swap; }
}

type Block = { id: number; x0: number; y0: number; x1: number; y1: number; n: number; cx: number; cy: number; tiles: Int32Array };

/** Everything of one kind that hangs together. `is` says for every kind of ground whether it counts. */
const stack = new Int32Array(N), heap = stack, todo = new Uint8Array(N);
function pieces(tiles: Uint8Array, is: Uint8Array, mark: Int32Array): Block[] {
  const out: Block[] = [], list = new Int32Array(N), b = todo, stack = heap; let id = 0, end = 0; mark.fill(0); for (let i = 0; i < N; i++) b[i] = is[tiles[i]];
  for (let s = b.indexOf(1); s >= 0; s = b.indexOf(1, s + 1)) {
    id++; let top = 0, x0 = MAP_W, y0 = MAP_H, x1 = 0, y1 = 0, cx = 0, cy = 0; const from = end;
    stack[top++] = s; b[s] = 0;
    while (top) {
      const i = stack[--top], x = i & 255, y = i >> 8; list[end++] = i; mark[i] = id; cx += x; cy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && b[i - 1]) { b[i - 1] = 0; stack[top++] = i - 1; } if (x < 255 && b[i + 1]) { b[i + 1] = 0; stack[top++] = i + 1; }
      if (y > 0 && b[i - 256]) { b[i - 256] = 0; stack[top++] = i - 256; } if (y < 255 && b[i + 256]) { b[i + 256] = 0; stack[top++] = i + 256; }
    }
    const n = end - from; out.push({ id, x0, y0, x1, y1, n, cx: cx / n, cy: cy / n, tiles: list.subarray(from, end) });
  }
  return out;
}
const only = (...t: number[]) => { const a = new Uint8Array(256); for (const k of t) a[k] = 1; return a; };

/** The biggest rectangle of one block: squares and lots are rectangles to everybody else. */
function box(b: Block, mark: Int32Array) {
  const W = b.x1 - b.x0 + 1, up = new Int16Array(W + 1), st: number[] = []; let best = { x: b.x0, y: b.y0, w: 1, h: 1 }, most = 0;
  for (let y = b.y0; y <= b.y1; y++) {
    for (let x = 0; x < W; x++) up[x] = mark[idx(b.x0 + x, y)] === b.id ? up[x] + 1 : 0; st.length = 0;
    for (let x = 0; x <= W; x++) {
      const h = x < W ? up[x] : 0;
      while (st.length && up[st[st.length - 1]] >= h) { const hh = up[st.pop()!], l = st.length ? st[st.length - 1] + 1 : 0, w = x - l, a = Math.min(w, hh * 2) * Math.min(hh, w * 2); if (a > most) { most = a; best = { x: b.x0 + l, y: y - hh + 1, w, h: hh }; } }
      st.push(x);
    }
  }
  return best;
}

export function planCity(seed: number, want?: PlanId): CityMap {
  const rng = new Rng(seed ^ 0x4c0de), roll = rng.pick(PLAN_IDS), id = want ?? roll;
  const S = new Sketch(rng, id !== "sidings"); LAYOUTS[id](S, rng);
  const tiles = S.tiles, at = (x: number, y: number) => (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H ? tiles[idx(x, y)] : T.Void);
  const mark = new Int32Array(N), round = [-1, 1, -MAP_W, MAP_W, -MAP_W - 1, -MAP_W + 1, MAP_W - 1, MAP_W + 1];
  const rim = (is: Uint8Array, over: Uint8Array, to: number) => { let n = 0; for (let i = MAP_W; i < N - MAP_W; i++) if (over[tiles[i]] && (is[tiles[i - 1]] || is[tiles[i + 1]] || is[tiles[i - 256]] || is[tiles[i + 256]] || is[tiles[i - 257]] || is[tiles[i - 255]] || is[tiles[i + 255]] || is[tiles[i + 257]])) stack[n++] = i; for (let k = 0; k < n; k++) tiles[stack[k]] = to; };

  // Kerbs along the streets, quays along the water, and a step of pavement behind the quay.
  const kerbs = () => rim(only(T.Road, T.Alley), only(LAND), T.Sidewalk);
  kerbs(); rim(only(T.Water), only(LAND, T.Sidewalk, T.Alley), T.Quay); rim(only(T.Quay), only(LAND), T.Sidewalk);

  // Blocks nobody could walk round in a while are cut through, along the grain of the layout.
  let blocks = pieces(tiles, only(LAND), mark); const ca = Math.cos(S.grain), sa = Math.sin(S.grain);
  for (let turn = 0; turn < 4; turn++) {
    let cut = false;
    for (const b of blocks) {
      if (b.n < 620) continue; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      const all = b.tiles; for (let q = 0; q < all.length; q++) { const i = all[q], x = (i & 255) + 0.5, y = (i >> 8) + 0.5, u = x * ca + y * sa, v = -x * sa + y * ca; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
      const w = u1 - u0, h = v1 - v0; if (Math.max(w, h) < 42) continue; cut = true;
      const k = rng.range(0.42, 0.58), wide = b.n > 1500, half = wide ? 2.5 : 1.6, tall = w > h, m = tall ? u0 + w * k : v0 + h * k, p = (u: number, v: number): P => [u * ca - v * sa, u * sa + v * ca];
      const pts: P[] = tall ? [p(m, v0 - 3), p(m, v1 + 3)] : [p(u0 - 3, m), p(u1 + 3, m)], sid = Math.min(254, S.streets.length + 1); if (!S.grain) for (const q of pts) { if (tall) q[0] = Math.floor(q[0]) + 0.5; else q[1] = Math.floor(q[1]) + 0.5; }
      S.streets.push({ name: "?", pts, half, lane: !wide }); S.brush(pts, half, (i) => { if (mark[i] === b.id || tiles[i] === T.Sidewalk) { if (tiles[i] === LAND || wide) { tiles[i] = wide ? T.Road : T.Alley; S.owner[i] = sid; } } });
    }
    if (!cut) break; kerbs(); blocks = pieces(tiles, only(LAND), mark);
  }

  // Which district a block belongs to: that of the nearest seat. One of the five may be missing tonight, others come twice.
  const deck: District[] = rng.shuffle([District.Market, District.Neon, District.Park, District.Spillway, District.TrainYard]); const missing = rng.chance(0.3) ? rng.pick([District.Market, District.Neon, District.Spillway]) : -1;
  const free = deck.filter((d) => d !== missing && !S.seats.some((s) => s.like === d));
  const seats = rng.shuffle(S.seats.slice()).map((s) => ({ x: s.x + rng.range(-9, 9), y: s.y + rng.range(-9, 9), d: s.like !== undefined && s.like !== missing ? s.like : free.pop() ?? rng.pick([District.Market, District.Market, District.Neon, District.Neon, District.Spillway, District.TrainYard, District.Park].filter((d) => d !== missing)), r: rng.range(0, 22) }));
  const nearTo = (b: Block) => Math.min(999, ...seats.filter((s) => s.d === District.Park || s.d === District.TrainYard).map((s) => Math.hypot(s.x - b.cx, s.y - b.cy)));
  const districtOf = (x: number, y: number, not = -1) => { let d: District = District.Market, m = 1e9; for (const s of seats) { if (s.d === not) continue; const q = Math.sqrt((s.x - x) ** 2 + (s.y - y) ** 2) - s.r; if (q < m) { m = q; d = s.d; } } return d; };
  const own = new Uint8Array(N).fill(255), color = (b: Block, d: District) => { for (const i of b.tiles) own[i] = d; };

  // Parks and yards of the layout.
  const onland = (x: number, y: number) => at(x, y) === LAND;
  for (const p of S.parks) for (let y = Math.floor(p.y - p.ry); y <= p.y + p.ry; y++) for (let x = Math.floor(p.x - p.rx); x <= p.x + p.rx; x++) if (onland(x, y) && Math.hypot((x + 0.5 - p.x) / p.rx, (y + 0.5 - p.y) / p.ry) < 1 + Math.sin(Math.atan2(y - p.y, x - p.x) * 3 + p.x) * 0.08) { tiles[idx(x, y)] = T.Grass; own[idx(x, y)] = District.Park; }
  for (const q of S.yards) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) if (onland(x, y)) { tiles[idx(x, y)] = T.Gravel; own[idx(x, y)] = District.TrainYard; }

  // In every part of the city one place where a keeper can light his ring: as much open ground as there is already, the
  // rest is taken from the blocks around it.
  const calm = new Uint8Array(N), opens: CityPlan["opens"] = [], R = Math.ceil(RING), wet = new Int32Array((MAP_W + 1) * MAP_H), full = new Int32Array((MAP_W + 1) * MAP_H), span = new Int8Array(R * 2 + 1);
  const sums = (y0 = 0, y1 = MAP_H) => { for (let y = y0; y < y1; y++) { let a = 0, b = 0; const o = y * (MAP_W + 1); for (let x = 0; x < MAP_W; x++) { const t = tiles[y * MAP_W + x]; if (t === T.Water || t === T.Void) a++; else if (t === LAND) b++; wet[o + x + 1] = a; full[o + x + 1] = b; } } };
  for (let j = -R; j <= R; j++) span[j + R] = Math.floor(Math.sqrt(Math.max(0, RING * RING - j * j)));
  const shapes: { x: number; y: number; n: number }[] = [], step = (HI - LO) / 3; sums();
  const order = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  for (const s of order) {
    const sx = LO + (s % 3) * step, sy = LO + Math.floor(s / 3) * step; let best = 1e9, bx = -1, by = -1;
    for (let y = Math.max(LO + R, Math.floor(sy)) + rng.int(4); y < Math.min(HI - R, sy + step); y += 4) for (let x = Math.max(LO + R, Math.floor(sx)) + rng.int(4); x < Math.min(HI - R, sx + step); x += 4) {
      let a = 0, b = 0;
      for (let j = -R; j <= R && a < 17; j += 1) { const w = span[j + R], o = (y + j) * (MAP_W + 1); a += wet[o + x + w + 1] - wet[o + x - w]; b += full[o + x + w + 1] - full[o + x - w]; }
      if (a > 16 || opens.some((o) => Math.hypot(o.x / TILE - x, o.y / TILE - y) < 40)) continue; const q = a * 14 + b + rng.next() * 150 + (S.square && Math.hypot(x - S.square[0], y - S.square[1]) < 7 ? -1200 : 0); if (q < best) { best = q; bx = x; by = y; }
    }
    if (bx < 0) continue; const shape = rng.pick([2, 2, 3, 8]); shapes.push({ x: bx, y: by, n: shape }); opens.push({ x: bx * TILE + 8, y: by * TILE + 8, r: 240 });
    const near = districtOf(bx, by), k = rng.next(); let grass = 0, gravel = 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const t = at(bx + i, by + j); if (t === T.Grass) grass++; else if (t === T.Gravel) gravel++; }
    const to = grass > 200 ? T.Grass : gravel > 200 ? T.Gravel : near === District.Park ? T.Grass : near === District.Spillway ? (k < 0.45 ? T.Yard : k < 0.8 ? T.Plaza : T.Parking) : near === District.TrainYard ? (k < 0.6 ? T.Yard : T.Parking) : k < 0.76 ? T.Plaza : T.Parking;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const q = Math.abs(i / RING) ** shape + Math.abs(j / RING) ** shape; if (q > 1 || bx + i < LO || by + j < LO || bx + i >= HI || by + j >= HI) continue; const c = idx(bx + i, by + j); calm[c] = 1; if (tiles[c] === LAND) { tiles[c] = to; own[c] = to === T.Grass ? District.Park : near; } else if (tiles[c] === T.Water && i * i + j * j < 150) tiles[c] = T.Bridge; }
    sums(by - R, by + R + 1);
  }

  // What the rest of the blocks is used for.
  blocks = pieces(tiles, only(LAND), mark); const buildings: Building[] = [], props: Prop[] = [], lights: Light[] = [], bat = new Int16Array(N).fill(-1);
  const all = (b: Block, t: number) => { for (const i of b.tiles) tiles[i] = t; };
  const share = [0, 0]; for (let i = 0; i < N; i++) if (tiles[i] === T.Grass) share[0]++; else if (tiles[i] === T.Gravel) share[1]++;
  for (const b of blocks.sort((p, q) => nearTo(p) - nearTo(q))) {
    if (b.n < 26 || (b.x1 - b.x0 < 4) || (b.y1 - b.y0 < 4)) { all(b, T.Sidewalk); continue; }
    let d = districtOf(b.cx, b.cy); const roll = rng.next(), big = b.n > 150; if (d === District.Park && share[0] > 10500) d = districtOf(b.cx, b.cy, District.Park); color(b, d);
    if (d === District.Park) { all(b, T.Grass); share[0] += b.n; continue; }
    if (d === District.TrainYard && b.n > 380 && b.x1 - b.x0 > 17 && roll < 0.6 && share[1] < 5200) { all(b, T.Gravel); share[1] += b.n; continue; }
    if (big && d === District.Market && roll < 0.12) { all(b, T.Plaza); continue; }
    if (big && roll > 0.91) { all(b, T.Parking); continue; }
    if (big && (d === District.Spillway || d === District.TrainYard) && roll > 0.8) { all(b, T.Yard); continue; }
    houses(b, d); if (b.n < (b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1) * 0.86) houses(b, d, b.y0 + rng.between(3, 6)); // a crooked block has corners left over
  }
  function houses(b: Block, d: District, y = b.y0) {
    const W = b.x1 - b.x0 + 1, lo = new Int16Array(W), hi = new Int16Array(W);
    while (y <= b.y1 - 4) {
      const left = b.y1 - y + 1, rowH = left <= 17 ? left : Math.min(rng.between(8, 14), left - 8);
      for (let c = 0; c < W; c++) { let run = 0, best = 0, end = -1; for (let j = y; j < y + rowH; j++) { if (mark[idx(b.x0 + c, j)] === b.id && tiles[idx(b.x0 + c, j)] === LAND) { run++; if (run > best) { best = run; end = j; } } else run = 0; } lo[c] = end - best + 1; hi[c] = end; if (!best) { lo[c] = 999; hi[c] = -1; } }
      let c = 0;
      while (c + 5 <= W) {
        let a = -1, z = 999; for (let k = c; k < c + 5; k++) { if (lo[k] > a) a = lo[k]; if (hi[k] < z) z = hi[k]; } if (z - a + 1 < 5) { c++; continue; }
        const want = rng.between(7, 15); let w = 5;
        while (c + w < W && w < 16) { const na = Math.max(a, lo[c + w]), nz = Math.min(z, hi[c + w]), h = nz - na + 1; if (h < 5 || h * (w + 1) < (z - a + 1) * w) break; if (w >= want && c + w + 6 < W) break; a = na; z = nz; w++; }
        if (z - a + 1 >= 9) a += rng.int(3); put({ x: b.x0 + c, y: a, w, h: z - a + 1, wall: 2, style: rng.int(6), district: d, seed: rng.int(1e9), sign: d === District.Neon || d === District.Market ? rng.pick(SIGNS[d]) : undefined }); c += w + (rng.chance(0.42) ? 2 : 0);
      }
      y += rowH + 3;
    }
  }
  function put(b: Building) { b.wall = Math.min(4, Math.max(2, Math.floor(b.h / 3))); const n = buildings.push(b) - 1; for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) { tiles[idx(x, y)] = T.Building; bat[idx(x, y)] = n; } }
  const gone = new Set<number>();
  /** A house gives way: as a whole, or by one row or column on the side of (x, y). */
  function drop(n: number) { const b = buildings[n]; for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) { tiles[idx(x, y)] = T.Alley; bat[idx(x, y)] = -1; } gone.add(n); }
  function trim(n: number, side: 0 | 1 | 2 | 3) {
    const b = buildings[n]; if (side < 2 ? b.w <= 5 : b.h <= 5) { drop(n); return; } const x = side === 0 ? b.x : b.x + b.w - 1, y = side === 2 ? b.y : b.y + b.h - 1;
    if (side < 2) for (let j = b.y; j < b.y + b.h; j++) { tiles[idx(x, j)] = T.Alley; bat[idx(x, j)] = -1; } else for (let i = b.x; i < b.x + b.w; i++) { tiles[idx(i, y)] = T.Alley; bat[idx(i, y)] = -1; }
    if (side < 2) b.w--; else b.h--; if (side === 0) b.x++; if (side === 2) b.y++; b.wall = Math.min(4, Math.max(2, Math.floor(b.h / 3)));
  }
  for (let i = 0; i < N; i++) if (tiles[i] === LAND) tiles[i] = T.Alley;
  // The outer ring of tall houses, as ever.
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (x < LO || y < LO || x >= HI || y >= HI) tiles[idx(x, y)] = T.Building;
  // Nowhere a gap only one tile wide: the house beside it gives way.
  const solid = (i: number) => !walk(tiles[i]);
  for (let pass = 0; pass < 3; pass++) {
    let n = 0;
    for (let y = LO; y < HI; y++) for (let x = LO; x < HI; x++) {
      const i = idx(x, y); if (solid(i)) continue;
      if (solid(i - 1) && solid(i + 1)) { if (bat[i + 1] >= 0) trim(bat[i + 1], 0); else if (bat[i - 1] >= 0) trim(bat[i - 1], 1); n++; }
      if (solid(i - MAP_W) && solid(i + MAP_W)) { if (bat[i + MAP_W] >= 0) trim(bat[i + MAP_W], 2); else if (bat[i - MAP_W] >= 0) trim(bat[i - MAP_W], 3); n++; }
    }
    if (!n) break;
  }

  // Parks: a pond in the big ones, paths from side to side. Yards: tracks with trains that leave gaps.
  const greens = pieces(tiles, only(T.Grass), mark);
  for (const g of greens) {
    for (const i of g.tiles) own[i] = District.Park; if (g.n < 120) continue; const pick = () => g.tiles[rng.int(g.tiles.length)];
    if (g.n > 900 && rng.chance(0.75)) {
      let best = -1, c = -1; for (let k = 0; k < 40; k++) { const i = pick(), x = i % MAP_W, y = (i / MAP_W) | 0; let r = 0; while (r < 13 && [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].every(([a, b]) => { const j = idx(Math.round(x + a * (r + 5)), Math.round(y + b * (r + 5))); return j >= 0 && j < N && mark[j] === g.id && !calm[j]; })) r++; if (r > best) { best = r; c = i; } }
      if (best >= 5) { const cx = c % MAP_W, cy = (c / MAP_W) | 0, rr = Math.min(11, best); for (let y = -rr - 2; y <= rr + 2; y++) for (let x = -rr - 4; x <= rr + 4; x++) { const i = idx(cx + x, cy + y), q = Math.hypot(x / 1.25, y) + Math.sin(Math.atan2(y, x) * 3 + cx) * 0.8; if (i < 0 || i >= N || tiles[i] !== T.Grass) continue; if (q < rr) tiles[i] = T.Water; else if (q < rr + 1.7) tiles[i] = T.Path; } }
    }
    const edge = g.tiles.filter((i) => round.slice(0, 4).some((j) => tiles[i + j] === T.Sidewalk || tiles[i + j] === T.Road || tiles[i + j] === T.Quay)); if (edge.length < 8) continue;
    for (let n = Math.min(9, 2 + Math.floor(g.n / 420)); n > 0; n--) {
      const a = edge[rng.int(edge.length)], b = edge[rng.int(edge.length)]; let x = a % MAP_W, y = (a / MAP_W) | 0; const tx = b % MAP_W, ty = (b / MAP_W) | 0; let side = rng.chance(0.5);
      for (let s = 0; s < 220 && (x !== tx || y !== ty); s++) { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) if (at(x + i, y + j) === T.Grass) tiles[idx(x + i, y + j)] = T.Path; if (rng.chance(0.2)) side = !side; if (rng.chance(0.18)) { if (side) y += rng.chance(0.5) ? 1 : -1; else x += rng.chance(0.5) ? 1 : -1; } else if (side ? x !== tx : y === ty) x += Math.sign(tx - x); else y += Math.sign(ty - y); x = Math.max(LO, Math.min(HI - 2, x)); y = Math.max(LO, Math.min(HI - 2, y)); }
    }
  }
  const tracks = (g: Block) => {
    for (let y = g.y0 + 3; y <= g.y1 - 3; y += 6) for (let x = g.x0, from = -1; x <= g.x1 + 1; x++) {
      const on = x <= g.x1 && [-1, 0, 1, 2].every((j) => at(x, y + j) === T.Gravel); if (on) { if (from < 0) from = x; continue; } if (from < 0) continue; const len = x - from;
      if (len >= 9) { for (let i = from; i < x; i++) tiles[idx(i, y)] = tiles[idx(i, y + 1)] = T.Rail;
        let c = from + 1 + rng.int(6); while (c < x - 9) { const cars = rng.between(1, 4); for (let k = 0; k < cars && c < x - 7; k++) { if (![0, 3, 6].some((q) => calm[idx(c + q, y)])) props.push({ kind: "wagon", x: (c + 3) * TILE, y: (y + 2) * TILE, w: 6 * TILE - 4, h: 2 * TILE, r: 0, variant: rng.int(4) }); c += 7; } c += rng.between(6, 14); } }
      from = -1;
    }
  };
  const gravels = pieces(tiles, only(T.Gravel), mark); for (const g of gravels) if (g.n > 90) tracks(g);

  // Every tile belongs to a district: what is no block takes that of its neighbours.
  for (let i = 0; i < N; i++) if (own[i] === 255 && tiles[i] === T.Building && bat[i] < 0) own[i] = 254;
  { const q = new Int32Array(N); let h = 0, t = 0; for (let i = 0; i < N; i++) if (own[i] < 200) q[t++] = i; while (h < t) { const i = q[h++], d = own[i]; if (i > 0 && own[i - 1] >= 200) { own[i - 1] = d; q[t++] = i - 1; } if (i + 1 < N && own[i + 1] >= 200) { own[i + 1] = d; q[t++] = i + 1; } if (i >= MAP_W && own[i - MAP_W] >= 200) { own[i - MAP_W] = d; q[t++] = i - MAP_W; } if (i + MAP_W < N && own[i + MAP_W] >= 200) { own[i + MAP_W] = d; q[t++] = i + MAP_W; } } }

  // Nobody is locked in: what cannot be reached gets a bridge, and small yards lose the house in front of them.
  const seen = new Uint8Array(N); // 1: reached from the big part, 2: the piece in hand
  const grow = (from: number, to: number) => { let top = 0; const got: number[] = []; stack[top++] = from; seen[from] = to; while (top) { const i = stack[--top]; got.push(i); for (const j of [i - 1, i + 1, i - 256, i + 256]) if ((to === 2 ? !seen[j] : seen[j] !== 1) && walk(tiles[j])) { seen[j] = to; stack[top++] = j; } } return got; };
  { let most = 0, at0 = 0; for (const p of pieces(tiles, WALK, mark)) if (p.n > most) { most = p.n; at0 = mark[p.tiles[0]]; } for (let i = 0; i < N; i++) if (mark[i] === at0) seen[i] = 1; }
  for (let i = 0; i < N; i++) {
    if (seen[i] || !walk(tiles[i])) continue;
    for (let turn = 0; turn < 30 && seen[i] !== 1; turn++) {
      const got = grow(i, 2); if (got.length > 70 && bridge(got)) { grow(i, 1); break; }
      let m = -1, free = false; for (const k of got) for (const j of [k - 1, k + 1, k - 256, k + 256]) { if (seen[j] === 1) free = true; const n = bat[j]; if (n >= 0 && (m < 0 || buildings[n].w * buildings[n].h < buildings[m].w * buildings[m].h)) m = n; }
      if (free) { grow(i, 1); break; } if (m < 0) { for (const k of got) tiles[k] = T.Water; break; } drop(m); for (const k of got) seen[k] = 0;
    }
  }
  function bridge(got: number[]) {
    let best = 30, at0 = -1, dir = 0;
    for (const i of got) for (const d of [1, -1, MAP_W, -MAP_W]) { if (tiles[i + d] !== T.Water) continue; let k = 1; while (k < best && tiles[i + d * k] === T.Water) k++; const e = i + d * k, o = d === 1 || d === -1 ? MAP_W : 1; if (k < best && seen[e] === 1 && seen[e + o] === 1 && seen[e - o] === 1 && seen[i + o] === 2 && seen[i - o] === 2) { best = k; at0 = i; dir = d; } }
    if (at0 < 0) return false; const o = Math.abs(dir) === 1 ? MAP_W : 1; for (let k = 1; k < best; k++) for (const q of [-1, 0, 1]) if (tiles[at0 + dir * k + o * q] === T.Water) tiles[at0 + dir * k + o * q] = T.Bridge; return true;
  }
  // And no quarter hangs on a gap of one tile: the shortest way through what stands in between is opened two tiles wide.
  { const free = (i: number) => walk(tiles[i]) && walk(tiles[i + 1]) && walk(tiles[i + 256]) && walk(tiles[i + 257]), part = new Int32Array(N), group: Int32Array[] = [], b = todo, q = new Int32Array(N); let id = 0, end = 0; b.fill(0);
    for (let i = 0; i < N - 257; i++) if (free(i)) b[i] = 1;
    for (let s = b.indexOf(1, LO * 257); s >= 0; s = b.indexOf(1, s + 1)) { id++; let h = end; const from = end; q[end++] = s; b[s] = 0; while (h < end) { const i = q[h++]; part[i] = id; if (b[i - 1]) { b[i - 1] = 0; q[end++] = i - 1; } if (b[i + 1]) { b[i + 1] = 0; q[end++] = i + 1; } if (b[i - 256]) { b[i - 256] = 0; q[end++] = i - 256; } if (b[i + 256]) { b[i + 256] = 0; q[end++] = i + 256; } } group.push(q.subarray(from, end)); }
    let main = 0; group.forEach((g, n) => { if (g.length > group[main].length) main = n; }); const cost = new Int32Array(N), from = new Int32Array(N);
    group.forEach((g, n) => {
      if (n === main || g.length < 14) return; cost.fill(1e9); let now = Array.from(g), next: number[] = [], end = -1; for (const i of g) { cost[i] = 0; from[i] = -1; }
      for (let c = 0; c < 60 && end < 0 && now.length; c++) { // rings of the same price: what is open costs nothing
        for (let h = 0; h < now.length && end < 0; h++) { const i = now[h]; if (cost[i] !== c) continue; if (part[i] === main + 1) { end = i; break; }
          for (const j of [i - 1, i + 1, i - 256, i + 256]) { const x = j & 255, y = j >> 8; if (x < LO || y < LO || x > HI - 2 || y > HI - 2) continue; const q = c + (free(j) ? 0 : 1); if (q >= cost[j]) continue; cost[j] = q; from[j] = i; (q === c ? now : next).push(j); } }
        now = next; next = [];
      }
      for (let i = end; i >= 0; i = from[i]) for (const j of [i, i + 1, i + 256, i + 257]) if (tiles[j] === T.Water) tiles[j] = T.Bridge; else if (bat[j] >= 0) drop(bat[j]);
    });
  }
  const kept = buildings.filter((_, n) => !gone.has(n));
  const ring = (x: number, y: number, w: number, h: number) => kept.push({ x, y, w, h, wall: Math.min(3, h - 1), style: rng.int(6), district: own[idx(Math.min(HI - 6, Math.max(LO + 6, x)), Math.min(HI - 6, Math.max(LO + 6, y)))] as District, seed: rng.int(1e9) });
  for (let x = 0; x < MAP_W; x += 12) { ring(x, 0, Math.min(12, MAP_W - x), LO); ring(x, HI, Math.min(12, MAP_W - x), MAP_H - HI); }
  for (let y = LO; y < HI; y += 14) { const h = Math.min(14, HI - y); ring(0, y, LO, h); ring(HI, y, MAP_W - HI, h); }

  // Squares and lots as the rest of the game knows them: the largest rectangle in each.
  const plazas: CityMap["plazas"] = [], lots: CityMap["lots"] = [];
  for (const [t, list, min] of [[T.Plaza, plazas, 9], [T.Parking, lots, 7], [T.Yard, lots, 7]] as const) for (const b of pieces(tiles, only(t), mark)) if (b.n >= 90) { const r = box(b, mark); if (r.w >= min && r.h >= min) list.push({ ...r, district: own[idx(r.x + (r.w >> 1), r.y + (r.h >> 1))] as District }); }

  return furnish({ seed, id, S, rng, tiles, own, calm, props, lights, buildings: kept, plazas, lots, opens });
}

// ---------------------------------------------------------------- lamps, cars, clutter, landmarks
type Raw = { seed: number; id: PlanId; S: Sketch; rng: Rng; tiles: Uint8Array; own: Uint8Array; calm: Uint8Array; props: Prop[]; lights: Light[]; buildings: Building[]; plazas: CityMap["plazas"]; lots: CityMap["lots"]; opens: CityPlan["opens"] };
function furnish(q: Raw): CityMap {
  const { S, rng, tiles, own, calm, props, lights, plazas, opens } = q, at = (x: number, y: number) => (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H ? tiles[idx(x, y)] : T.Void), ok = (x: number, y: number) => walk(at(x, y));
  const clear = (x0: number, y0: number, x1: number, y1: number) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!ok(x, y)) return false; return true; };
  const rect = (kind: PropKind, tx: number, ty: number, w: number, h: number, extra: Partial<Prop> = {}) => props.push({ kind, x: tx * TILE + TILE / 2, y: ty * TILE + TILE, w, h, r: 0, variant: rng.int(4), ...extra });
  const circle = (kind: PropKind, tx: number, ty: number, r: number, extra: Partial<Prop> = {}) => props.push({ kind, x: tx * TILE + TILE / 2, y: ty * TILE + TILE - 3, r, variant: rng.int(6), ...extra });

  // Where the night begins: on one of the open squares, not at the edge of the city, another one every time.
  const rate = (o: { x: number; y: number }) => { const tx = Math.floor(o.x / TILE), ty = Math.floor(o.y / TILE), t = at(tx, ty); return (t === T.Plaza ? 0 : t === T.Parking || t === T.Yard ? 90 : 180) + Math.max(0, 70 - Math.min(tx - LO, ty - LO, HI - tx, HI - ty)) * 6 + rng.next() * 260; };
  const home = opens.map((o) => ({ o, k: rate(o) })).sort((a, b) => a.k - b.k)[0].o; let sx = Math.floor(home.x / TILE), sy = Math.floor(home.y / TILE);
  out: for (let r = 0; r < 12; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && clear(sx + i - 2, sy + j - 2, sx + i + 2, sy + j + 2)) { sx += i; sy += j; break out; }
  const spawn = { x: sx * TILE + 8, y: sy * TILE + 8 };

  // The landmarks, each at the kind of place it belongs to.
  const taken: MarkSpot[] = [spawn], far = (x: number, y: number, d: number) => taken.every((m) => Math.hypot(m.x - x, m.y - y) > d), take = (m: MarkSpot) => { taken.push(m); return m; };
  const search = (try1: (tx: number, ty: number) => boolean, spot: (tx: number, ty: number) => MarkSpot, like: number, min = 620): MarkSpot | null => {
    for (let k = 0; k < 14000; k++) { const tx = LO + 6 + rng.int(HI - LO - 12), ty = LO + 7 + rng.int(HI - LO - 14); if (k < 4500 && own[idx(tx, ty)] !== like) continue; if (!try1(tx, ty)) continue; const m = spot(tx, ty); if (far(m.x, m.y, k < 7500 ? min : k < 10000 ? Math.min(min, 260) : 90)) return m; }
    return null;
  };
  let gong: MarkSpot = { x: spawn.x, y: spawn.y - 96 };
  { const side = rng.chance(0.5) ? 1 : -1; for (const [dx, dy] of [[122 * side, -66], [-122 * side, -66], [96 * side, -84], [-96 * side, -84], [0, -104], [122 * side, 40], [-122 * side, 40]]) { const tx = Math.floor((spawn.x + dx) / TILE), ty = Math.floor((spawn.y + dy) / TILE); if (clear(tx - 3, ty - 2, tx + 3, ty + 2)) { gong = { x: spawn.x + dx, y: spawn.y + dy }; break; } } }
  const deckAt = (tx: number, ty: number) => { if (!clear(tx - 3, ty - 4, tx + 3, ty + 3)) return false; let n = 0; for (let j = -3; j <= 2; j++) for (let i = -2; i <= 2; i++) if (at(tx + i, ty + j) === T.Road) n++; return n >= 24; };
  const deck = take(search(deckAt, (tx, ty) => ({ x: tx * TILE + 8, y: ty * TILE + 5 }), District.Neon) ?? search((tx, ty) => clear(tx - 3, ty - 4, tx + 3, ty + 3), (tx, ty) => ({ x: tx * TILE + 8, y: ty * TILE + 5 }), District.Neon)!);
  const lawn = (tx: number, ty: number) => { for (let j = -5; j <= 4; j++) for (let i = -5; i <= 5; i++) { const t = at(tx + i, ty + j); if (t !== T.Grass && t !== T.Path) return false; } return true; };
  let oak = search(lawn, (tx, ty) => ({ x: tx * TILE + 8, y: ty * TILE + 8 }), District.Park, 420);
  if (!oak) { const o = opens.filter((p) => p !== home).sort((a, b) => Math.hypot(b.x - spawn.x, b.y - spawn.y) - Math.hypot(a.x - spawn.x, a.y - spawn.y))[0] ?? home, cx = Math.floor(o.x / TILE), cy = Math.floor(o.y / TILE); for (let j = -8; j <= 8; j++) for (let i = -9; i <= 9; i++) if (Math.hypot(i / 9, j / 8) < 1 && ok(cx + i, cy + j)) tiles[idx(cx + i, cy + j)] = T.Grass; oak = { x: o.x, y: o.y }; }
  take(oak);
  const railAt = (tx: number, ty: number) => at(tx, ty) === T.Rail && at(tx, ty - 1) !== T.Rail && at(tx - 3, ty) === T.Rail && at(tx + 3, ty) === T.Rail && clear(tx - 3, ty - 5, tx + 3, ty + 3);
  let crane = search(railAt, (tx, ty) => ({ x: tx * TILE + 8, y: (ty - 1) * TILE - 2 }), District.TrainYard);
  if (!crane) { // no yard tonight: a siding on open ground
    const m = search((tx, ty) => clear(tx - 7, ty - 5, tx + 7, ty + 4) && [T.Yard, T.Parking, T.Plaza, T.Gravel, T.Grass].includes(at(tx, ty)) && at(tx - 7, ty) === at(tx + 7, ty), (tx, ty) => ({ x: tx, y: ty }), District.Spillway, 0) ?? { x: Math.floor(opens[opens.length - 1].x / TILE), y: Math.floor(opens[opens.length - 1].y / TILE) };
    for (let j = -3; j <= 3; j++) for (let i = -8; i <= 8; i++) { const t = at(m.x + i, m.y + j); if (walk(t) && t !== T.Road && t !== T.Bridge) tiles[idx(m.x + i, m.y + j)] = j === 0 || j === 1 ? T.Rail : T.Gravel; }
    crane = { x: m.x * TILE + 8, y: (m.y - 1) * TILE - 2 };
  }
  take(crane);
  // The sluice stands at the end of a bridge, and its water runs down the longer of the two ways from there.
  // Its wheel is as wide as an alley: never where the ground round it falls into two halves.
  const mouth = (tx: number, ty: number) => {
    const left = new Uint8Array(169); let n = 0, from = -1; for (let j = 0; j < 13; j++) for (let i = 0; i < 13; i++) if (ok(tx + i - 6, ty + j - 6) && !(j >= 5 && j <= 6 && i >= 4 && i <= 8)) { left[j * 13 + i] = 1; if (j === 7 && i === 6) from = j * 13 + i; }
    if (from < 0) return true; const g = [from], go = (q: number) => { if (left[q] === 1) { left[q] = 2; g.push(q); } }; left[from] = 2; for (let h = 0; h < g.length; h++) { const q = g[h], x = q % 13; if (x > 0) go(q - 1); if (x < 12) go(q + 1); if (q > 12) go(q - 13); if (q < 156) go(q + 13); }
    for (const v of left) if (v === 1) n++; return n > 5;
  };
  type Way = { x: number; y: number; along: "x" | "y"; back: number; fore: number; at: MarkSpot; k: number }; let way: Way | null = null;
  const reach = (x: number, y: number, dx: number, dy: number) => { let r = 0, bad = 0; for (let k = 1; k <= 25; k++) { let n = 0; for (let q = -2; q <= 2; q++) if (ok(Math.floor(x / TILE) + dx * k + dy * q, Math.floor(y / TILE) + dy * k + dx * q)) n++; if (n < 2 && ++bad > 1) break; r = k; } return r * TILE; };
  for (const s of S.streets) {
    let from: P | null = null, last: P = s.pts[0];
    for (const [x, y, ux, uy] of stroll(s.pts, 1)) {
      const on = at(Math.floor(x), Math.floor(y)) === T.Bridge; if (on && !from) from = [x, y]; if (!on && from) {
        const mx = ((from[0] + last[0]) / 2) * TILE, my = ((from[1] + last[1]) / 2) * TILE, along = Math.abs(ux) > Math.abs(uy) ? "x" as const : "y" as const, back = along === "x" ? reach(mx, my, -1, 0) : reach(mx, my, 0, -1), fore = along === "x" ? reach(mx, my, 1, 0) : reach(mx, my, 0, 1);
        const k = back + fore - Math.abs(Math.min(Math.abs(ux), Math.abs(uy))) * 300 + rng.next() * 260 + (Math.hypot(mx - spawn.x, my - spawn.y) < 500 ? -500 : 0);
        if (!way || k > way.k) { let best: MarkSpot | null = null, bd = 1e9; const bx = Math.floor(mx / TILE), by = Math.floor(my / TILE); for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) { if (Math.hypot(i, j) >= bd) continue; const tx = bx + i, ty = by + j, t = at(tx, ty); if ((t !== T.Sidewalk && t !== T.Quay && t !== T.Path && t !== T.Grass && t !== T.Plaza && t !== T.Yard) || !clear(tx - 1, ty, tx + 1, ty + 2) || at(tx - 1, ty) === T.Road || at(tx + 1, ty) === T.Road) continue; const d = Math.hypot(i, j) + (at(tx, ty + 1) === T.Road ? 0 : 1.5) + (mouth(tx, ty) ? 14 : 0), px = tx * TILE + 8, py = ty * TILE + 4; if (d < bd && far(px, py, 220)) { bd = d; best = { x: px, y: py }; } } if (best) way = { x: mx, y: my, along, back: Math.min(400, back), fore: Math.min(400, fore), at: best, k }; }
        from = null;
      }
      last = [x, y];
    }
  }
  if (way && (way as Way).back + (way as Way).fore < 260) { // a bridge between two walls: the water goes where there is a street for it
    let best: Way | null = null; for (let n = 0; n < 24; n++) { const p = search((tx, ty) => clear(tx - 1, ty, tx + 1, ty + 2) && [T.Quay, T.Sidewalk].includes(at(tx, ty) as never) && !mouth(tx, ty), (tx, ty) => ({ x: tx * TILE + 8, y: ty * TILE + 4 }), District.Spillway, 220); if (!p) break; for (const along of ["x", "y"] as const) { const [i, j] = along === "x" ? [1, 0] : [0, 1], back = Math.min(400, reach(p.x, p.y + 40, -i, -j)), fore = Math.min(400, reach(p.x, p.y + 40, i, j)); if (!best || back + fore > best.back + best.fore) best = { x: p.x, y: p.y + 40, along, back, fore, at: p, k: 0 }; } } if (best) way = best;
  }
  if (!way) { const p = search((tx, ty) => clear(tx - 1, ty, tx + 1, ty + 2) && (at(tx, ty) === T.Quay || at(tx, ty) === T.Sidewalk) && !mouth(tx, ty), (tx, ty) => ({ x: tx * TILE + 8, y: ty * TILE + 4 }), District.Spillway, 300) ?? { x: spawn.x + 200, y: spawn.y }, h = reach(p.x, p.y + 40, 1, 0) + reach(p.x, p.y + 40, -1, 0) >= reach(p.x, p.y + 40, 0, 1) + reach(p.x, p.y + 40, 0, -1); way = { x: p.x, y: p.y + 40, along: h ? "x" : "y", back: Math.min(400, h ? reach(p.x, p.y + 40, -1, 0) : reach(p.x, p.y + 40, 0, -1)), fore: Math.min(400, h ? reach(p.x, p.y + 40, 1, 0) : reach(p.x, p.y + 40, 0, 1)), at: p, k: 0 }; }
  take(way.at);

  // Lamps along the kerbs, the quays and the park paths.
  const cell = new Map<number, number[]>(), apart = (x: number, y: number, d: number) => { const cx = x >> 3, cy = y >> 3; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) for (const k of cell.get((cy + j) * 64 + cx + i) ?? []) if (((k % MAP_W) - x) ** 2 + (((k / MAP_W) | 0) - y) ** 2 < d * d) return false; const h = cy * 64 + cx; if (!cell.has(h)) cell.set(h, []); cell.get(h)!.push(idx(x, y)); return true; };
  const lamp = (x: number, y: number) => circle("lamp", x, y, 3, { light: { color: LAMP[own[idx(x, y)]] ?? LAMP[0], radius: 70, y: -38 } });
  for (const s of S.streets) for (const [x, y, ux, uy, d] of stroll(s.pts, 1)) for (const side of [-1, 1]) {
    if (Math.floor(d + (side > 0 ? 0 : 4.5)) % 9) continue; const o = s.half + 0.6, tx = Math.floor(x - uy * o * side), ty = Math.floor(y + ux * o * side), t = at(tx, ty); if ((t !== T.Sidewalk && t !== T.Quay) || !apart(tx, ty, 7.5)) continue; lamp(tx, ty);
  }
  for (let y = LO + 2; y < HI - 2; y++) for (let x = LO + 2; x < HI - 2; x++) { const t = tiles[idx(x, y)]; if ((t === T.Quay || (t === T.Path && at(x + 1, y) === T.Grass) || (t === T.Sidewalk && at(x, y - 1) === T.Building)) && !calm[idx(x, y)] && apart(x, y, t === T.Quay ? 10 : 13)) lamp(x, y); }

  // Cars along the kerbs of the wide streets, where these run straight enough for a parked car.
  for (const s of S.streets) { if (s.half < 2.4 || s.lane) continue; let next = 4 + rng.int(8);
    for (const [x, y, ux, uy, d] of stroll(s.pts, 1)) { if (d < next) continue; next = d + rng.between(5, 13); if (rng.chance(0.47)) continue; const v = Math.abs(uy) > 0.94; if (!v && Math.abs(ux) < 0.94) continue; const o = (s.half - 0.5) * (rng.chance(0.5) ? -1 : 1), tx = Math.floor(x - uy * o), ty = Math.floor(y + ux * o), n = v ? [[0, -2], [0, -1], [0, 1], [0, 2]] : [[-2, 0], [-1, 0], [1, 0], [2, 0]]; if (at(tx, ty) !== T.Road || S.owner[idx(tx, ty)] === 255 || calm[idx(tx, ty)] || n.some(([i, j]) => at(tx + i, ty + j) !== T.Road || S.owner[idx(tx + i, ty + j)] === 255)) continue;
      if (v) props.push({ kind: "car", x: tx * TILE + 8, y: ty * TILE + TILE * 1.3, w: 18, h: 26, r: 0, variant: rng.int(8) + 100 }); else props.push({ kind: "car", x: tx * TILE + 8, y: ty * TILE + 14, w: 30, h: 14, r: 0, variant: rng.int(8) }); } }

  // The same clutter as ever; on the big open places only a little of it.
  const free = (x: number, y: number) => ok(x, y);
  for (let y = LO; y < HI; y++) for (let x = LO; x < HI; x++) {
    const i = idx(x, y), t = tiles[i], few = calm[i] === 1; if (few && !rng.chance(0.28)) continue;
    if (t === T.Alley && rng.chance(0.036) && [i - 1, i + 1, i - MAP_W].some((j) => tiles[j] === T.Building)) {
      const k = rng.weighted<PropKind>([["dumpster", 2], ["trash", 4], ["crate", 3], ["barrel", 2]]); if (k === "dumpster") { if (tiles[i - MAP_W] === T.Building && ok(x - 1, y) && ok(x + 1, y) && ok(x, y + 1) && ok(x, y + 2)) rect(k, x, y, 24, 12); } else circle(k, x, y, 5, { hp: k === "barrel" ? 30 : 18 });
    } else if (t === T.Sidewalk && rng.chance(0.012)) {
      const k = rng.weighted<PropKind>([["hydrant", 2], ["trash", 3], ["vending", 1], ["bench", 2], ["phone_booth", 0.4]]);
      if (k === "vending") rect(k, x, y, 14, 8, { light: { color: "#9fe3ff", radius: 34, y: -12 } }); else if (k === "bench") rect(k, x, y, 22, 6); else if (k === "phone_booth") rect(k, x, y, 14, 8, { light: { color: "#ffd690", radius: 30, y: -20 } }); else circle(k, x, y, 4, k === "trash" ? { hp: 18 } : {});
    } else if (t === T.Grass) { const roll = rng.next(); if (roll < 0.03 && free(x, y + 1)) circle("tree", x, y, 7); else if (roll < 0.05) circle("bush", x, y, 0); }
    else if (t === T.Parking && !few && x % 3 === 0 && rng.chance(0.07) && clear(x - 1, y - 2, x + 1, y + 1)) props.push({ kind: "car", x: x * TILE + 8, y: y * TILE + TILE, w: 18, h: 26, r: 0, variant: rng.int(8) + 100 });
    else if (t === T.Yard && rng.chance(0.03)) { if (rng.chance(0.5) && !few && clear(x - 3, y - 2, x + 3, y + 2)) rect("container", x, y, 44, 18, { variant: rng.int(5) }); else circle("crate", x, y, 5, { hp: 18 }); }
    else if (t === T.Gravel && rng.chance(0.012)) { if (rng.chance(0.4) && !few && clear(x - 3, y - 2, x + 3, y + 2)) rect("container", x, y, 44, 18, { variant: rng.int(5) }); else circle("barrel", x, y, 5, { hp: 30 }); }
  }
  for (const p of plazas) {
    for (let i = 0; i < 4; i++) { const px = p.x + 2 + rng.int(Math.max(1, p.w - 4)), py = p.y + 2 + rng.int(Math.max(1, p.h - 4)); if (p.district === District.Market) rect("stall", px, py, 30, 10, { variant: rng.int(4), light: { color: "#ffbf73", radius: 46, y: -18 } }); else rect("planter", px, py, 22, 10); }
    for (const y of [(p.y + 2) * TILE, (p.y + p.h - 2) * TILE]) for (let x = p.x + 1; x < p.x + p.w - 1; x += 6) lights.push({ x: x * TILE, y, r: 40, color: rng.chance(0.5) ? "#ff9f7a" : "#ffd27a", flicker: rng.next() });
  }
  const kept = props.filter((p) => { const tx = Math.floor(p.x / TILE), ty = Math.floor((p.y - 2) / TILE), t = at(tx, ty); return (ok(tx, ty) || p.kind === "wagon") && t !== T.Bridge && Math.hypot(p.x - spawn.x, p.y - spawn.y) >= 40; });
  for (const p of kept) if (p.light) lights.push({ x: p.x, y: p.y + p.light.y, h: -p.light.y, r: p.light.radius, color: p.light.color, flicker: p.kind === "lamp" && rng.chance(0.08) ? rng.next() : undefined });

  // Names, paint on the roads, and where the districts lie.
  const names = rng.shuffle(STREET_NAMES.slice()), streets: CityPlan["streets"] = [], paint: number[] = [];
  for (const s of S.streets) {
    let len = 0; for (let i = 1; i < s.pts.length; i++) len += Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]); s.name = s.name && len > 34 ? names.pop() ?? "" : "";
    if (s.name) { let best = 0, run = 0, mid: number[] | null = null; const all = [...stroll(s.pts, 1)]; for (let i = 0; i < all.length; i++) { const [x, y] = all[i]; run = ok(Math.floor(x), Math.floor(y)) ? run + 1 : 0; if (run > best) { best = run; mid = all[i - (run >> 1)]; } } if (mid && best > 26) { let a = Math.atan2(mid[3], mid[2]); if (a > Math.PI / 2 + 0.01) a -= Math.PI; if (a <= -Math.PI / 2 + 0.01) a += Math.PI; streets.push({ name: s.name, x: mid[0], y: mid[1], a, len: best }); } }
    if (s.lane || s.half < 2.4) continue; let was = 0, gap = 0;
    for (const [x, y, ux, uy, d] of stroll(s.pts, 0.5)) {
      const i = idx(Math.floor(x), Math.floor(y)), o = tiles[i] === T.Road ? S.owner[i] : 0, a = Math.round(Math.atan2(uy, ux) * 1000), px = Math.round(x * TILE), py = Math.round(y * TILE);
      if (o && o !== 255 && was === 255) paint.push(Math.round(px + ux * 8), Math.round(py + uy * 8), a, 1, Math.round(s.half * 32)); if (o === 255 && was && was !== 255) paint.push(Math.round(px - ux * 16), Math.round(py - uy * 16), a, 1, Math.round(s.half * 32));
      if (o && o !== 255 && d >= gap) { const j = idx(Math.floor(x + ux * 2.4), Math.floor(y + uy * 2.4)), k = idx(Math.floor(x - ux * 2.4), Math.floor(y - uy * 2.4)); if (S.owner[j] !== 255 && S.owner[k] !== 255) paint.push(px, py, a, 0, 2); gap = d + 2; }
      was = o;
    }
  }
  // The districts, looked at in blocks of four by four tiles: every piece of some size gets its name on the map.
  const quarters: CityPlan["quarters"] = [], Q = MAP_W >> 2, done = new Uint8Array(Q * Q), dd = (i: number) => own[((i / Q) | 0) * 4 * MAP_W + 2 * MAP_W + (i % Q) * 4 + 2];
  for (let s = 0; s < Q * Q; s++) {
    if (done[s]) continue; const d = dd(s), got = [s]; done[s] = 1; for (let h = 0; h < got.length; h++) { const i = got[h], x = i % Q; for (const j of [x ? i - 1 : -1, x < Q - 1 ? i + 1 : -1, i - Q, i + Q]) if (j >= 0 && j < Q * Q && !done[j] && dd(j) === d) { done[j] = 1; got.push(j); } }
    const inn = got.filter((i) => i % Q > 2 && i % Q < Q - 3 && i > Q * 3 && i < Q * (Q - 3)); if (inn.length < 44) continue; const mx = inn.reduce((v, i) => v + (i % Q), 0) / inn.length, my = inn.reduce((v, i) => v + ((i / Q) | 0), 0) / inn.length; let c = inn[0], best = 1e9; for (const i of inn) { const m = Math.hypot((i % Q) - mx, ((i / Q) | 0) - my); if (m < best) { best = m; c = i; } }
    quarters.push({ d, x: (c % Q) * 4 + 2, y: ((c / Q) | 0) * 4 + 2, n: inn.length * 16 });
  }
  const [name, line] = rng.pick(PLAN_NAMES[q.id]);
  return {
    seed: q.seed, tiles, district: own, buildings: q.buildings, props: kept, lights, spawn, plazas, lots: q.lots, roadsV: [], roadsH: [],
    plan: { id: q.id, name, line, paint: Int16Array.from(paint), opens, marks: { gong, deck, oak, sluice: way.at, crane }, flood: { x: Math.round(way.x), y: Math.round(way.y), along: way.along, back: way.back, fore: way.fore }, streets, quarters },
  };
}
/** Along a line in even steps: x, y, the way it runs, and how far one has come. */
type Step = [x: number, y: number, ux: number, uy: number, d: number];
const strolls = new WeakMap<P[], Step[]>();
export function stroll(pts: P[], step: number): Step[] {
  const had = step === 1 ? strolls.get(pts) : undefined; if (had) return had; const out: Step[] = []; if (step === 1) strolls.set(pts, out);
  let d = 0, next = 0;
  for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay); if (l < 0.001) continue; const ux = (bx - ax) / l, uy = (by - ay) / l; while (next <= d + l) { const k = next - d; out.push([ax + ux * k, ay + uy * k, ux, uy, next]); next += step; } d += l; }
  return out;
}
