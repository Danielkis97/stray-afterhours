// Where one ground meets another (owner 22.12.: "das sieht nicht aus als ob es reinpasst, eher reinkopiert, kein Übergang").
// The map only knows square tiles. Near a border every pixel asks how much of each ground lies around it and takes its
// place by that: the stones of a plaza come loose one by one and lie in the grass with moss between them, gravel rolls
// out pebble by pebble, asphalt crumbles, kerbs run round the street corners, two kinds of paving meet in a row of edging
// stones, and a pond has a bank instead of an edge. Looks only: who can walk where is still decided by the tiles.
import { hash2 } from "../core/rng";
import { District, MAP_H, MAP_W, T, idx, type CityMap } from "../world/map";
import { VO, vn, vor } from "./noise";

type RGB = [number, number, number];
const NAT = 1, RAISED = 2, TAR = 3; // 0 = keeps its square: walls, water, rails, bridges, everything below the city
const CLS = new Uint8Array(32);
CLS[T.Grass] = CLS[T.Path] = CLS[T.Gravel] = CLS[T.Snow] = CLS[T.Ice] = CLS[T.Sand] = CLS[T.Mud] = CLS[T.Litter] = CLS[T.Soil] = NAT;
CLS[T.Sidewalk] = CLS[T.Plaza] = CLS[T.Alley] = CLS[T.Yard] = CLS[T.Quay] = RAISED;
CLS[T.Road] = CLS[T.Parking] = TAR;
// Which paving carries the edging stones where two of them meet: the lower rank does.
const RANK = new Uint8Array(32); RANK[T.Sidewalk] = 4; RANK[T.Quay] = 5; RANK[T.Plaza] = 3; RANK[T.Yard] = 2; RANK[T.Alley] = 1;
export const isNatural = (t: number) => CLS[t] === NAT;
export const isSoft = (t: number) => CLS[t] > 0;

/** What lies under the trees of a closed wood and at the foot of a cliff, region by region. */
const UNDER: Partial<Record<number, T>> = { [District.Frost]: T.Snow, [District.Woods]: T.Litter, [District.Heights]: T.Gravel, [District.Beach]: T.Sand, [District.Marsh]: T.Mud };
export const groundOf = (map: CityMap, i: number) => { const t = map.tiles[i]; return t === T.Canopy || t === T.Cliff ? UNDER[map.district[i]] ?? T.Grass : t === T.Bridge && map.under ? map.under[i] || t : t; };
const WILD = [T.Snow, T.Ice, T.Sand, T.Mud, T.Litter, T.Soil];

const M = 4; // tiles read beyond the piece of ground being painted

export class Borders {
  private readonly G: number; private readonly x0: number; private readonly y0: number; private readonly seed: number;
  private readonly ty: Uint8Array; private readonly di: Uint8Array; private readonly cl: Uint8Array;
  private readonly near: Int32Array; // the closest paved tile, for grass that has stones lying in it
  private readonly flag: Uint8Array; // 1: something other than itself lies close by
  private readonly soft: (Float32Array | null)[] = []; private readonly plain: (Float32Array | null)[] = [];
  private readonly nat: Float32Array; private readonly raised: Float32Array; private readonly wet: Float32Array;
  private readonly dist: (Float32Array | null)[] = [];
  private readonly types: number[] = []; private readonly wild: boolean;
  // The answer for the pixel asked about last.
  t = 0; d = 0; k = 0;
  /** How much open ground lies around (0 all paved, 1 all grown), how much of that is grass, how close water is. */
  q = 0; grass = 1; mud = 0;
  /** How much snow lies around. */
  snow = 0;
  private g = 0; private w0 = 0; private w1 = 0; private w2 = 0; private w3 = 0;

  constructor(map: CityMap, tx0: number, ty0: number, n: number) {
    const G = (this.G = n + 2 * M), N = G * G, seed = (this.seed = map.seed | 0); void seed;
    this.x0 = tx0 - M; this.y0 = ty0 - M;
    const ty = (this.ty = new Uint8Array(N)), di = (this.di = new Uint8Array(N)), cl = (this.cl = new Uint8Array(N));
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const x = this.x0 + i, y = this.y0 + j, g = j * G + i;
      if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) { ty[g] = T.Void; continue; }
      di[g] = map.district[idx(x, y)]; ty[g] = groundOf(map, idx(x, y)); cl[g] = CLS[ty[g]];
    }
    const seen = new Set<number>(), dists = new Set<number>();
    for (let g = 0; g < N; g++) if (cl[g]) { seen.add(ty[g]); dists.add(di[g]); }
    this.types = [...seen]; this.wild = WILD.some((t) => seen.has(t));
    // How much of a ground lies round a tile. Walls and water count for nothing, so a border runs straight up to them.
    const blur = (on: (g: number) => number, of: (g: number) => number, kern: number[]) => {
      const out = new Float32Array(N);
      for (let j = 1; j < G - 1; j++) for (let i = 1; i < G - 1; i++) {
        let a = 0, b = 0;
        for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const g = (j + v) * G + i + u, k = kern[Math.abs(u)] * kern[Math.abs(v)]; if (of(g)) { b += k; a += k * on(g); } }
        out[j * G + i] = b ? a / b : 0;
      }
      return out;
    };
    const soft = (g: number) => (cl[g] ? 1 : 0), tent = [2, 1], natural = (g: number) => (cl[g] === NAT ? 1 : 0);
    this.nat = blur(natural, soft, tent);
    const paving = (g: number) => cl[g] === RAISED || cl[g] === TAR;
    this.raised = this.extend((g) => (cl[g] === RAISED ? 1 : 0), paving);
    for (const t of this.types) { this.soft[t] = CLS[t] === NAT ? blur((g) => (ty[g] === t ? 1 : 0), natural, tent) : null; this.plain[t] = CLS[t] === NAT ? null : this.extend((g) => (ty[g] === t ? 1 : 0), paving); }
    this.wet = blur((g) => (ty[g] === T.Water ? 1 : 0), (g) => (cl[g] === NAT || ty[g] === T.Water ? 1 : 0), tent);
    if (dists.size > 1) for (const d of dists) this.dist[d] = blur((g) => (di[g] === d ? 1 : 0), soft, tent);
    this.near = new Int32Array(N).fill(-1); this.flag = new Uint8Array(N);
    const mixed = dists.size > 1;
    for (let j = 2; j < G - 2; j++) for (let i = 2; i < G - 2; i++) {
      const g = j * G + i; let best = 99, odd = 0;
      for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) {
        const h = g + v * G + u, r = u * u + v * v; if (!cl[h] && !(ty[h] === T.Water && r < 3)) continue;
        if (cl[h] !== NAT && cl[h] && r < best) { best = r; this.near[g] = h; }
        if (ty[h] !== ty[g] && (r < 3 || cl[h] === NAT || cl[g] === NAT) && (cl[g] || cl[h] === NAT)) odd = 1;
        if (mixed && cl[g] && di[h] !== di[g]) odd = 1;
      }
      this.flag[g] = odd;
    }
  }
  /** Ones and zeroes per tile; whatever is no paving takes the mean of what lies beside it. */
  private extend(on: (g: number) => number, of: (g: number) => boolean) {
    const { G } = this, out = new Float32Array(G * G);
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const g = j * G + i; if (of(g)) { out[g] = on(g); continue; }
      let a = 0, b = 0;
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const x = i + u, y = j + v; if (x < 0 || y < 0 || x >= G || y >= G || !of(y * G + x)) continue; const k = u && v ? 0.2 : 1; b += k; a += k * on(y * G + x); }
      out[g] = b ? a / b : 0;
    }
    return out;
  }
  /** Does a district from this one on lie anywhere near? */
  has(d: number) { return this.dist.length > d; }
  private cell(tx: number, ty: number) { return (ty - this.y0) * this.G + tx - this.x0; }
  /** Is there anything to decide in this tile? */
  mixed(tx: number, ty: number) { return this.flag[this.cell(tx, ty)] === 1; }
  private aim(wx: number, wy: number) {
    const x = wx / 16 - 0.5 - this.x0, y = wy / 16 - 0.5 - this.y0, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    this.g = j * this.G + i; this.w0 = (1 - fx) * (1 - fy); this.w1 = fx * (1 - fy); this.w2 = (1 - fx) * fy; this.w3 = fx * fy;
  }
  private read(F: Float32Array) { const g = this.g, G = this.G; return F[g] * this.w0 + F[g + 1] * this.w1 + F[g + G] * this.w2 + F[g + G + 1] * this.w3; }
  private natAt(wx: number, wy: number) { this.aim(wx, wy); return this.read(this.nat); }
  /** A colour per district, running into the next one instead of jumping at a tile. */
  tint(P: RGB[]): RGB {
    if (!this.dist.length) return P[this.d] ?? P[0];
    let r = 0, g = 0, b = 0, s = 0;
    for (let d = 0; d < 13; d++) { const F = this.dist[d]; if (!F) continue; const w = this.read(F); if (w <= 0) continue; const c = P[d] ?? P[0]; r += c[0] * w; g += c[1] * w; b += c[2] * w; s += w; }
    return s > 0 ? [r / s, g / s, b / s] : P[this.d] ?? P[0];
  }
  /** Decides what lies at one pixel of a mixed tile. */
  at(wx: number, wy: number) {
    const { ty, cl, di, seed } = this, px = wx + 0.5, py = wy + 0.5, own = this.cell(wx >> 4, wy >> 4);
    this.t = ty[own]; this.d = di[own]; this.k = 0; this.edge = false; this.mud = 0; this.snow = 0; this.grass = 1; this.q = cl[own] === NAT ? 1 : 0;
    if (ty[own] === T.Water) { this.bank(wx, wy); return; }
    if (!cl[own]) return;
    this.aim(px, py);
    const q = (this.q = this.read(this.nat)), wet = this.read(this.wet);
    if (q > 0.002) {
      const paved = this.near[own];
      if (paved >= 0 && q < 0.998 && this.stands(wx, wy, cl[own] === NAT ? ty[paved] : ty[own], q)) {
        this.aim(px, py); if (cl[own] === NAT) { this.t = ty[paved]; this.d = di[paved]; } else this.pave(wx, wy);
        return;
      }
      this.aim(px, py); this.open(wx, wy, q, paved >= 0); this.mud = wet; return;
    }
    this.pave(wx, wy);
  }
  /** Does the paving still hold at this pixel? Stones go one at a time, asphalt and concrete crumble. */
  private stands(wx: number, wy: number, t: number, q: number) {
    const s = this.seed, wave = (vn(wx, wy, 31, s + 501) - 0.5) * 0.34;
    if (t === T.Plaza) {
      vor(wx, wy, 11, s + 41); const id = VO.id, gap = VO.d2 - VO.d1, c = this.natAt(wx + VO.dx, wy + VO.dy);
      return c + wave + (id - 0.5) * 0.8 < 0.5 && gap > 1 + q * 3.4 + (vn(wx, wy, 3, s + 503) - 0.5) * 2 * q;
    }
    if (t === T.Sidewalk || t === T.Quay) {
      const z = t === T.Quay ? 20 : 8, sx = Math.floor(wx / z), sy = Math.floor(wy / z), ax = wx - sx * z, ay = wy - sy * z, id = hash2(sx, sy, s + 505);
      const c = this.natAt(sx * z + z / 2, sy * z + z / 2), e = Math.min(ax, z - 1 - ax), f = Math.min(ay, z - 1 - ay), corner = e + f;
      return c + wave + (id - 0.5) * 0.8 < 0.5 && Math.min(e, f) >= q * 1.9 - 0.45 && corner >= q * 4.6 * hash2(sx * 4 + (ax > z / 2 ? 1 : 0), sy * 4 + (ay > z / 2 ? 1 : 0), s + 507);
    }
    if (t === T.Alley) return q + wave + (vn(wx, wy, 6, s + 509) - 0.5) * 0.7 + (vn(wx, wy, 3, s + 511) - 0.5) * 0.24 < 0.5;
    return q + wave * 0.8 + (vn(wx, wy, 9, s + 513) - 0.5) * 0.42 + (vn(wx, wy, 3, s + 515) - 0.5) * 0.24 < 0.5; // asphalt, concrete
  }
  /** Open ground: which of grass, earth and gravel. */
  private open(wx: number, wy: number, q: number, stones: boolean) {
    if (this.wild) { this.wide(wx, wy, q, stones); return; }
    const s = this.seed, S = this.soft, G = S[T.Grass], P = S[T.Path], V = S[T.Gravel];
    let g = G ? this.read(G) : 0, p = P ? this.read(P) : 0, v = V ? this.read(V) : 0; const sum = g + p + v || 1; g /= sum; p /= sum; v /= sum;
    this.grass = g;
    const n = (vn(wx, wy, 9, s + 521) - 0.5) * 0.46 + (vn(wx, wy, 4, s + 523) - 0.5) * 0.34;
    if (v > 0.01) { // pebbles, each on its own
      const a = Math.floor(wx / 3), b = Math.floor(wy / 3);
      if (v + (hash2(a, b, s + 525) - 0.5) * 0.55 + n * 0.5 > 0.5) { this.t = T.Gravel; return; }
    }
    if (g + n > 0.5 && g > 0.02) {
      // Where stones came out the earth shows first, then the first tufts, then the lawn.
      if (stones && q < 0.72 && q + (vn(wx, wy, 5, s + 527) - 0.5) * 0.55 + (vn(wx, wy, 15, s + 529) - 0.5) * 0.3 < 0.36) { this.t = T.Path; this.k = -0.1; return; }
      this.t = T.Grass; return;
    }
    this.t = p >= v || v < 0.3 ? T.Path : T.Gravel;
  }
  /** The same for the grounds of the open world: each spreads in its own way, whoever is strongest at this pixel has it. */
  private wide(wx: number, wy: number, q: number, stones: boolean) {
    const s = this.seed, big = vn(wx, wy, 13, s + 551) - 0.5, small = vn(wx, wy, 5, s + 553) - 0.5; let best = -9, sum = 0, grass = 0;
    for (const t of this.types) {
      const F = this.soft[t]; if (!F) continue; const w = this.read(F); if (w <= 0.004) continue; sum += w; if (t === T.Grass) grass = w; else if (t === T.Snow) this.snow = w;
      let j = 0;
      if (t === T.Grass) j = (vn(wx, wy, 9, s + 521) - 0.5) * 0.7 + (vn(wx, wy, 4, s + 523) - 0.5) * 0.5;
      else if (t === T.Snow) j = big * 0.8 + small * 0.5 + 0.04;
      else if (t === T.Sand) j = big * 0.5 + (hash2(wx, wy, s + 555) - 0.5) * 0.26;
      else if (t === T.Litter) j = (hash2(wx >> 1, wy >> 1, s + 557) - 0.5) * 0.5 + small * 0.6;
      else if (t === T.Gravel) j = (hash2(Math.floor(wx / 3), Math.floor(wy / 3), s + 525) - 0.5) * 0.7;
      else if (t === T.Ice) j = -big * 0.4;
      else if (t === T.Soil) j = small * 0.5; else j = -small * 0.5;
      if (w + j > best) { best = w + j; this.t = t; }
    }
    this.grass = sum ? grass / sum : 0;
    if (stones && q < 0.6 && this.t === T.Grass && q + small * 0.5 < 0.32) { this.t = T.Path; this.k = -0.1; }
  }
  /** Between two kinds of paving: a kerb down to the road, a row of edging stones everywhere else. */
  private pave(wx: number, wy: number) {
    const { ty, di, seed } = this, own = this.cell(wx >> 4, wy >> 4), lx = wx & 15, ly = wy & 15; let a = -1, b = -1, ta = 0, tb = 0;
    for (const t of this.types) { const F = this.plain[t]; if (!F) continue; const w = this.read(F); if (w > a) { b = a; tb = ta; a = w; ta = t; } else if (w > b) { b = w; tb = t; } }
    if (a < 0) return;
    if (ta !== ty[own]) { // rounded off: the ground of the neighbour, and its district with it
      const G = this.G, u = lx < 8 ? -1 : 1, v = ly < 8 ? -1 : 1;
      for (const h of [own + u, own + v * G, own + u + v * G]) if (ty[h] === ta) { this.d = di[h]; break; }
    }
    this.t = ta;
    const F = this.raised, g = this.g, G = this.G, r = this.read(F);
    if (r > 0.001 && r < 0.999) {
      const fx = this.w1 + this.w3, fy = this.w2 + this.w3;
      const gx = ((F[g + 1] - F[g]) * (1 - fy) + (F[g + G + 1] - F[g + G]) * fy) / 16, gy = ((F[g + G] - F[g]) * (1 - fx) + (F[g + G + 1] - F[g + 1]) * fx) / 16, len = Math.hypot(gx, gy) || 1e-3;
      const d = (r - 0.5) / len, nx = -gx / len, ny = -gy / len; // n points down to the road
      if (d >= 0 && d < 3) {
        const side = Math.abs(ny) > Math.abs(nx), along = side ? wx : wy, q = d < 1 ? 0 : d < 2 ? 1 : 2;
        let k = side ? (ny > 0 ? [-0.42, -0.08, 0.3][q] : [0.26, 0.13, 0.02][q]) : nx < 0 ? [0.28, 0.13, 0.02][q] : [-0.38, 0.18, 0.05][q];
        if (((along % 13) + 13) % 13 === 0) k -= 0.16;
        this.k = k; this.edge = true; return;
      }
      if (d < 0 && d > -5) { // the kerb's shadow, and the damp gutter in front of it
        const far = -d; if (ny > 0.3 || nx > 0.3) this.k -= far < 1 ? 0.34 : far < 2 ? 0.17 : 0;
        if (far < 4.5) this.k -= 0.06 * vn(wx, wy, 7, seed + 531);
      }
      return;
    }
    if (b > 0.04 && CLS[ta] === RAISED && CLS[tb] === RAISED && RANK[ta] < RANK[tb]) {
      const d = (a - b) * 8;
      if (d < 5) {
        const A = this.plain[ta]!, fx = this.w1 + this.w3, fy = this.w2 + this.w3, g2 = this.g, G2 = this.G;
        const gx = (A[g2 + 1] - A[g2]) * (1 - fy) + (A[g2 + G2 + 1] - A[g2 + G2]) * fy, gy = (A[g2 + G2] - A[g2]) * (1 - fx) + (A[g2 + G2 + 1] - A[g2 + 1]) * fx;
        const across = Math.abs(gy) > Math.abs(gx), along = across ? wx : wy, m = ((along % 10) + 10) % 10, id = hash2(Math.floor(along / 10), across ? wy >> 4 : wx >> 4, seed + 533);
        const joint = d < 0.7 || d > 4.2 || m === 0;
        this.k = joint ? -0.34 : (id - 0.5) * 0.16 + (m === 1 || (d < 1.7 && (across ? gy > 0 : gx > 0)) || (d > 3.2 && (across ? gy < 0 : gx < 0)) ? 0.16 : 0.02);
        this.edge = true;
      }
    }
  }
  /** Set when the pixel belongs to a kerb or an edging stone; the painter takes the colour of the footway for it. */
  edge = false;
  /** The rim of a pond: the bank reaches into the water, mud first, then the lit line where the water laps. */
  private bank(wx: number, wy: number) {
    const own = this.cell(wx >> 4, wy >> 4), s = this.seed; this.aim(wx + 0.5, wy + 0.5);
    const w = this.read(this.wet) + (vn(wx, wy, 13, s + 541) - 0.5) * 0.24 + (vn(wx, wy, 5, s + 543) - 0.5) * 0.12; this.mud = w; this.q = 1;
    if (w >= 0.62) return;
    // The nearest dry tile lends its ground.
    let best = 99, h = -1; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const g = own + v * this.G + u, r = u * u + v * v; if (this.cl[g] === NAT && r < best) { best = r; h = g; } }
    if (h < 0) return;
    this.d = this.di[h]; const own2 = this.ty[h]; if (own2 !== T.Grass && own2 !== T.Path && own2 !== T.Gravel) { this.t = own2; this.grass = 0; this.k = w > 0.5 ? -0.05 - (w - 0.5) * 1.6 : 0; return; }
    this.t = w > 0.55 ? T.Path : this.ty[h]; this.grass = this.ty[h] === T.Grass ? 0.8 : 0.2; if (w > 0.55) this.k = -0.16 - (w - 0.55) * 2;
  }
}
