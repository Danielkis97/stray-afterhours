// The dial under whoever is awake: one stroke of the thirteen lights up for every five levels, clockwise from the top, and a
// hand of light follows them round. Past the thirteenth they turn to gold, one after the other. It says how far the night has
// come without a word, and it is easy to find in a crowd. Drawing only.
import { pen, surface } from "./surface";

export const STROKES = 13, EVERY = 5;
const RX = 21, RY = 9, W = RX * 2 + 11, H = RY * 2 + 9, CX = W >> 1, CY = H >> 1, GOLD = "#ffd25c", TAU = Math.PI * 2;
/** How many strokes are lit, and how many of them are gold. */
export const strokesAt = (level: number) => { const n = Math.max(0, Math.floor(level / EVERY)); return { lit: Math.min(STROKES, n), gold: Math.max(0, Math.min(STROKES, n - STROKES)) }; };
const angle = (i: number) => -Math.PI / 2 + (i / STROKES) * TAU;
/** One stroke: a wedge pointing outwards, two pixels wide where it is widest, so that it reads as a mark and not as a dot. */
function stroke(c: CanvasRenderingContext2D, i: number, long: number, color: string, core: string) {
  const a = angle(i), co = Math.cos(a), si = Math.sin(a), wide = Math.abs(co) < 0.75;
  for (let k = 0; k <= long; k++) { const x = Math.round(CX + co * RX + (Math.abs(co) > 0.5 ? co * k : 0) - (wide ? 0.5 : 0)), y = Math.round(CY + si * RY + (Math.abs(si) > 0.5 ? si * k * 0.75 : 0)); c.fillStyle = k === long ? color : core; if (wide) c.fillRect(x, y, 2, 1); else c.fillRect(x, y, 1, 2); }
}
const kept = new Map<string, HTMLCanvasElement>();
function dial(lit: number, gold: number, color: string) {
  const key = `${lit}|${gold}|${color}`, hit = kept.get(key); if (hit) return hit; if (kept.size > 80) kept.clear();
  const o = surface(W, H), c = pen(o), end = lit >= STROKES ? TAU : ((lit - 1) / STROKES) * TAU;
  // the way of the hand, a thin line just inside the strokes
  c.fillStyle = color; c.globalAlpha = 0.5; let lx = NaN, ly = NaN;
  for (let t = 0; t <= end; t += 0.02) { const a = -Math.PI / 2 + t, x = Math.round(CX + Math.cos(a) * (RX - 3)), y = Math.round(CY + Math.sin(a) * (RY - 1.6)); if (x === lx && y === ly) continue; lx = x; ly = y; c.fillRect(x, y, 1, 1); }
  c.globalAlpha = 1; for (let i = 0; i < lit; i++) stroke(c, i, i % 13 === 0 ? 4 : 3, i < gold ? GOLD : color, i < gold ? "#fffbe0" : color);
  kept.set(key, o); return o;
}
export class HourDial {
  private level = -1; private at = -9; private which = 0;
  /** x, y: the feet on the screen; `t`: the clock of the picture. */
  draw(c: CanvasRenderingContext2D, x: number, y: number, level: number, color: string, t: number) {
    const { lit, gold } = strokesAt(level); if (this.level >= 0 && Math.floor(level / EVERY) > Math.floor(this.level / EVERY) && lit) { this.at = t; this.which = gold ? gold - 1 : lit - 1; } this.level = level; if (!lit) return;
    const img = dial(lit, gold, color); c.globalAlpha = 0.8; c.drawImage(img, x - CX, y - CY); c.globalAlpha = 1;
    // the stroke that has just been struck jumps up white and falls back into its place
    const k = (t - this.at) / 0.7; if (k >= 0 && k < 1) { c.save(); c.translate(x - CX, y - CY); c.globalAlpha = 1 - k * k; stroke(c, this.which, Math.round(4 + (1 - k) * 9), "#ffffff", "#ffffff"); c.restore(); c.globalAlpha = 1; }
  }
}
