// Whoever walks through snow, sand or mud leaves a trail: one print to the left, one to the right, pressed into the ground
// with its lower rim in the light. The wind closes them again. Drawing only.
import { MAP_H, MAP_W, T, TILE, idx, type CityMap } from "../world/map";

/** What gives way under a foot: how dark the print is, its lit rim, how long it stays whole and how long it takes to go (seconds). */
const SOFT: Partial<Record<number, { deep: string; rim: string; stay: number; go: number }>> = {
  [T.Snow]: { deep: "#46589c", rim: "#f0f6ff", stay: 16, go: 14 },
  [T.Sand]: { deep: "#6e4a30", rim: "#f6dca4", stay: 9, go: 9 },
  [T.Mud]: { deep: "#1c140e", rim: "#8a7050", stay: 20, go: 12 },
};
const MOST = 260, STEP = 10, JUMP = 60;
type Print = { x: number; y: number; t: number; kind: number; side: boolean };

export class Prints {
  private list: Print[] = []; private last = new WeakMap<object, { x: number; y: number; left: boolean }>();
  constructor(private map: CityMap) {}
  get count() { return this.list.length; }
  /** Once a frame; `who`: everybody on foot. Prints lie along the way that was walked, whoever is set down elsewhere begins anew. */
  step(dt: number, who: Iterable<{ x: number; y: number }>) {
    let old = 0; for (const p of this.list) p.t += dt; while (old < this.list.length && this.list[old].t > 34) old++; if (old) this.list.splice(0, old);
    for (const w of who) {
      const l = this.last.get(w); if (!l) { this.last.set(w, { x: w.x, y: w.y, left: false }); continue; }
      const dx = w.x - l.x, dy = w.y - l.y, d = Math.hypot(dx, dy); if (d < STEP) continue; l.x = w.x; l.y = w.y; if (d > JUMP) continue; l.left = !l.left;
      const tx = Math.floor(w.x / TILE), ty = Math.floor(w.y / TILE); if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) continue; const kind = this.map.tiles[idx(tx, ty)]; if (!SOFT[kind]) continue;
      const k = (l.left ? 2.6 : -2.6) / d; if (this.list.length >= MOST) this.list.shift();
      this.list.push({ x: w.x - dy * k, y: w.y + dx * k * 0.6, t: 0, kind, side: Math.abs(dx) > Math.abs(dy) });
    }
  }
  /** How strong a print still is, 0 to 1. */
  static left(kind: number, t: number) { const s = SOFT[kind]; return s ? Math.max(0, Math.min(1, 1 - (t - s.stay) / s.go)) : 0; }
  draw(c: CanvasRenderingContext2D, X: (v: number) => number, Y: (v: number) => number, on: (x: number, y: number, m: number) => boolean) {
    for (const p of this.list) {
      if (!on(p.x, p.y, 6)) continue; const s = SOFT[p.kind]!, a = Math.ceil(Prints.left(p.kind, p.t) * 4) / 4; if (a <= 0) continue; const x = X(p.x), y = Y(p.y);
      c.globalAlpha = a * 0.8; c.fillStyle = s.deep; if (p.side) { c.fillRect(x - 1, y - 1, 4, 2); c.fillRect(x - 3, y - 1, 1, 2); } else { c.fillRect(x - 1, y - 2, 3, 3); c.fillRect(x - 1, y + 2, 3, 1); }
      c.globalAlpha = a * 0.55; c.fillStyle = s.rim; if (p.side) c.fillRect(x - 1, y + 1, 4, 1); else c.fillRect(x - 1, y + 3, 3, 1);
    }
    c.globalAlpha = 1;
  }
}
