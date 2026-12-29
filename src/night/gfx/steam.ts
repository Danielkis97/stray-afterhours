// The city breathes: lids in the middle of the street let steam out, which takes the colour of whatever shines through it,
// and every step in a puddle draws its ring. The shader paints both (gfx/gpu); here is only where. Looks only.
import { hash2 } from "../core/rng";
import { District, MAP_H, MAP_W, T, TILE, idx, type CityMap } from "../world/map";
import { Pix } from "./pixel";

export const VENTS = 10, PACES = 12;
let lid_: HTMLCanvasElement | null = null;
/** A cast lid seen from above and a little from the front: one dark edge, a lit upper rim, five slots. */
export function lid(): HTMLCanvasElement {
  if (lid_) return lid_; const p = new Pix(19, 13), inside = (x: number, y: number, r: number) => ((x - 9) / r) ** 2 + ((y - 6) / (r * 0.6)) ** 2 <= 1;
  for (let y = 0; y < 13; y++) for (let x = 0; x < 19; x++) {
    if (!inside(x, y, 8.6)) continue;
    if (!inside(x, y, 7.4)) p.set(x, y, "#100d18"); else if (!inside(x, y, 6.2)) p.set(x, y, y < 6 ? "#75738a" : "#3d3b4e"); else p.set(x, y, y % 2 && Math.abs(x - 9) < 5 && x !== 9 ? "#0b0910" : "#53516a");
  }
  return (lid_ = p.canvas());
}

export class Steam {
  readonly lids: { x: number; y: number; p: number }[] = [];
  /** x, y, strength of every column in the picture, and how many there are. */
  readonly vents = new Float32Array(VENTS * 3); count = 0;
  constructor(map: CityMap) {
    const seed = map.seed | 0, at = (x: number, y: number) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? T.Void : map.tiles[idx(x, y)]), W = 18, H = 12;
    for (let cy = 0; cy * H < MAP_H; cy++) for (let cx = 0; cx * W < MAP_W; cx++) for (let n = 0; n < 4; n++) {
      const tx = cx * W + 2 + Math.floor(hash2(cx, cy, seed + 311 + n) * (W - 4)), ty = cy * H + 2 + Math.floor(hash2(cx, cy, seed + 331 + n) * (H - 4)), t = at(tx, ty);
      if ((t !== T.Road && t !== T.Alley) || map.district[idx(tx, ty)] === District.Park) continue;
      if ([[-1, 0], [1, 0], [0, 1], [0, -1]].some(([i, j]) => at(tx + i, ty + j) !== t)) continue; const x = tx * TILE + 8, y = ty * TILE + 8;
      if (map.props.some((p) => Math.abs(p.x - x) < 22 + (p.w ?? p.r * 2) / 2 && Math.abs(p.y - y) < 18)) continue;
      this.lids.push({ x, y, p: hash2(tx, ty, seed + 351) }); break;
    }
  }
  /** `front`: how much of the bell's stroke is passing a place, it drives the steam out. */
  step(t: number, ox: number, oy: number, w: number, h: number, wet: boolean, front: (x: number, y: number) => number) {
    this.count = 0;
    for (const l of this.lids) {
      if (this.count >= VENTS) break; if (l.x < ox - 40 || l.x > ox + w + 40 || l.y < oy - 6 || l.y > oy + h + 78) continue;
      const k = (0.62 + 0.38 * Math.sin(t * 0.43 + l.p * 40)) * (wet ? 1 : 0.8) + front(l.x, l.y) * 0.7; this.vents.set([l.x, l.y, k], this.count++ * 3);
    }
  }
  /** The lids themselves, flat on the ground. */
  ground(c: CanvasRenderingContext2D, X: (v: number) => number, Y: (v: number) => number, on: (x: number, y: number, m: number) => boolean) { const g = lid(); for (const l of this.lids) if (on(l.x, l.y, 12)) c.drawImage(g, X(l.x) - 9, Y(l.y) - 6); }
}

/** Rings under the feet of whoever runs: place, age, size. Only seen where water stands. */
export class Paces {
  readonly list = new Float32Array(PACES * 4); private next = 0; private last = new WeakMap<object, [number, number]>();
  step(dt: number, who: { x: number; y: number }[], big: object | null) {
    for (let i = 0; i < PACES; i++) if (this.list[i * 4 + 3] > 0 && (this.list[i * 4 + 2] += dt) > 0.8) this.list[i * 4 + 3] = 0;
    for (let i = 0; i < who.length && i < 14; i++) this.pace(who[i], who[i].x, who[i].y, who[i] === big ? 1.8 : 1, who[i] === big ? 26 : 15);
  }
  /** `of` is who walks: a ring every `len` pixels of way. */
  pace(of: object, x: number, y: number, k: number, len: number) {
    const l = this.last.get(of); if (!l) { this.last.set(of, [x, y]); return; } if (Math.hypot(x - l[0], y - l[1]) < len) return;
    l[0] = x; l[1] = y; this.list.set([x, y, 0.0001, k], this.next * 4); this.next = (this.next + 1) % PACES;
  }
}
