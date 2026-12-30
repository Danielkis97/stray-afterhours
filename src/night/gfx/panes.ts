// The windows of the city hear a big blast: those near it flicker, a few burst, their glass falls to the pavement and it is
// dark behind them, until somebody puts the light on again. Which windows are lit and where, the painter of the houses says
// (gfx/city, Art.panes). Looks only, and only with the light on the graphics card: the run never asks.
import { hash2 } from "../core/rng";

/** One lit window in the world, and how far down the pavement below it begins. `rows` with `at`: which of its pixels are glass that can be seen, a number for every row, one bit for every pixel (signs, bars and flowers are not). */
export type Pane = { x: number; y: number; w: number; h: number; foot: number; rows: ArrayLike<number>; at: number };
/** How the painter hands them over: so many numbers each, x, y, w, h, foot and then the rows. */
export const PANE_ROWS = 12, PANE = 5 + PANE_ROWS;
/** Runs through a stretch of the world. */
export type Near = (x0: number, y0: number, x1: number, y1: number, each: (p: Pane) => void) => void;
type Hurt = Pane & { t: number; /** how long it stays dark (seconds), 0: it only flickers */ dark: number; fell: boolean; /** it only answers the bell */ bow: boolean };
const LEAST = 60, MOST = 40, SHAKE = 0.75, BOW = 0.24, WAKE = 0.6, FAST = 430;

export class Panes {
  private list = new Map<number, Hurt>(); private felt = new WeakSet<object>(); private blasts = 0; private broken = 0; private rang = -1;
  /** How many are dark because they burst. */
  get burst() { return this.broken; }
  /** A blast at this place; `of` is what caused it: the same one counts only once. The windows stand in the wall above the street, so only walls behind the blast hear it. */
  push(of: object, x: number, y: number, size: number, near: Near) {
    if (size < LEAST || this.felt.has(of)) return; this.felt.add(of); this.blasts++; const R = 34 + size * 1.25;
    near(x - R, y - R - 100, x + R, y + 8, (p) => {
      const key = p.y * 8192 + p.x; if (this.list.get(key)?.dark) return; const d = Math.hypot(p.x + p.w / 2 - x, (y - p.foot) * 1.3); if (d > R || p.foot > y + 12) return;
      const h = hash2(p.x, p.y, this.blasts), burst = h < 0.55 * (1 - d / R) && this.broken < MOST; if (burst) this.broken++;
      this.list.set(key, { ...p, t: -d / FAST, dark: burst ? 24 + hash2(p.y, p.x, this.blasts) * 40 : 0, fell: false, bow: false });
    });
  }
  /** The stroke of the bell runs over the land (gfx/moonlight): where its front passes, two windows in three blink twice, once each. The box is what can be seen. */
  bell(q: { x: number; y: number; r: number } | null, x0: number, y0: number, x1: number, y1: number, near: Near) {
    if (!q) { this.rang = -1; return; } const from = this.rang < 0 || q.r < this.rang ? q.r - 12 : this.rang; this.rang = q.r; if (from >= q.r) return;
    near(x0, y0, x1, y1, (p) => {
      const d = Math.hypot(p.x - q.x, (p.foot - q.y) * 1.25); if (d <= from || d > q.r || hash2(p.x, p.y, 8) < 0.34) return;
      const key = p.y * 8192 + p.x; if (!this.list.has(key)) this.list.set(key, { ...p, t: 0, dark: 0, fell: false, bow: true });
    });
  }
  /** `glass`: from this window it falls now. */
  step(dt: number, glass: (p: Pane) => void) {
    for (const [k, p] of this.list) {
      p.t += dt; if (p.t < 0) continue; if (p.dark && !p.fell) { p.fell = true; glass(p); }
      if (p.t > (p.dark ? p.dark + WAKE : p.bow ? BOW : SHAKE)) { this.list.delete(k); if (p.dark) this.broken--; }
    }
  }
  /** Is it dark behind this window right now? In calm light nothing flickers. */
  private off(p: Hurt, calm: boolean) {
    if (p.t < 0) return false; if (p.dark && p.t < p.dark) return true; if (calm) return false; if (p.bow) return p.t < 0.08 || p.t > 0.16;
    return hash2(Math.floor(p.t * (p.dark ? 11 : 19)), p.x, p.y) < (p.dark ? 0.5 : 0.62 - p.t * 0.5);
  }
  /** On the wall, before anybody stands in front of it. `out` takes the light away there. */
  draw(c: CanvasRenderingContext2D, X: (v: number) => number, Y: (v: number) => number, on: (x: number, y: number, m: number) => boolean, calm: boolean, out: (x: number, y: number, w: number, h: number) => void) {
    for (const p of this.list.values()) {
      if (!on(p.x, p.y, 16) || !this.off(p, calm)) continue; const x = X(p.x), y = Y(p.y), hole = p.dark && p.t < p.dark; c.globalAlpha = hole ? 0.86 : p.bow ? 0.5 : 0.7; c.fillStyle = "#0c0f1e";
      for (let j = 0; j < p.h;) { // rows that look the same go together
        const m = p.rows[p.at + j]; let n = 1; while (j + n < p.h && p.rows[p.at + j + n] === m) n++;
        for (let i = 0; i < p.w;) { if (!((m >> i) & 1)) { i++; continue; } let k = 1; while (i + k < p.w && (m >> (i + k)) & 1) k++; out(x + i, y + j, k, n); c.fillRect(x + i, y + j, k, n); i += k; }
        j += n;
      }
      c.globalAlpha = 1; if (!hole) continue; const glass = (i: number, j: number) => i >= 0 && j >= 0 && i < p.w && j < p.h && (p.rows[p.at + j] >> i) & 1;
      // What is left in the frame: teeth of glass along the lower edge and in one upper corner.
      for (let i = 0; i < p.w; i++) { const n = Math.floor(hash2(p.x + i, p.y, 5) * 3.4) - (i % 3 === 1 ? 1 : 0); for (let j = p.h - n; j < p.h; j++) if (glass(i, j)) { c.fillStyle = j === p.h - n ? "#b4d4ec" : "#5a7898"; c.fillRect(x + i, y + j, 1, 1); } }
      const r = hash2(p.x, p.y, 6) < 0.5; for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - j; i++) { const a = r ? p.w - 1 - i : i; if (glass(a, j)) { c.fillStyle = j ? "#5a7898" : "#b4d4ec"; c.fillRect(x + a, y + j, 1, 1); } }
    }
  }
}
