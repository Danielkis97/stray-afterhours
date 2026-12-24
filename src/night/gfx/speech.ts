// Speech and name tags over somebody's head, in the pixel font. One look for everybody: townsfolk, station keepers, other
// players. Whole pixels; a bubble never leaves the picture, only its tail stays with the speaker.
import { ctxText } from "./font";

export type Speech = { alpha?: number; shown?: number; scale?: 1 | 2; w?: number; more?: boolean };
const wrapped = new Map<string, string[]>();
export function wrap(text: string, width: number): string[] {
  const key = `${width}|${text}`; let l = wrapped.get(key); if (l) return l;
  l = []; let cur = ""; for (const w of text.toUpperCase().split(" ")) { if (cur && (cur + " " + w).length > width) { l.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; } if (cur) l.push(cur);
  if (wrapped.size > 300) wrapped.clear(); wrapped.set(key, l); return l;
}
/** A bubble whose tail ends at x, y. `shown`: how many letters have been said so far; `more`: it goes on. */
export function bubble(c: CanvasRenderingContext2D, x: number, y: number, text: string, o: number | Speech = 1) {
  const q: Speech = typeof o === "number" ? { alpha: o } : o, s = q.scale ?? 1, lines = wrap(text, s === 2 ? 26 : 32), w = Math.max(...lines.map((l) => l.length)) * 4 * s + 9 + s * 2, h = lines.length * 7 * s + 5 + s * 2;
  let bx = Math.round(x - w / 2); if (q.w) bx = Math.max(3, Math.min(q.w - w - 3, bx)); const by = Math.max(3, Math.round(y - h - 5)), tx = Math.max(bx + 6, Math.min(bx + w - 7, Math.round(x))), box = (i: number, col: string) => { c.fillStyle = col; c.fillRect(bx + 2 - i, by - i, w - 4 + i * 2, h + i * 2); c.fillRect(bx + 1 - i, by + 1 - i, w - 2 + i * 2, h - 2 + i * 2); c.fillRect(bx - i, by + 2 - i, w + i * 2, h - 4 + i * 2); };
  c.globalAlpha = q.alpha ?? 1;
  box(1, "#16121f"); c.fillStyle = "#16121f"; c.fillRect(tx - 3, by + h, 7, 2); c.fillRect(tx - 2, by + h + 2, 5, 1); c.fillRect(tx - 1, by + h + 3, 3, 2);
  box(0, "#f6eedd"); c.fillStyle = "#d8c8b4"; c.fillRect(bx + 2, by + h - 1, w - 4, 1); c.fillStyle = "#fffaf0"; c.fillRect(bx + 2, by, w - 4, 1); c.fillStyle = "#f6eedd"; c.fillRect(tx - 2, by + h - 1, 5, 2); c.fillRect(tx - 1, by + h + 1, 3, 1); c.fillRect(tx, by + h + 2, 1, 2);
  let left = q.shown ?? 1e9; lines.forEach((l, i) => { if (left > 0) ctxText(c, l.slice(0, left), bx + 5 + (s >> 1), by + 4 + (s >> 1) + i * 7 * s, "#241c30", s); left -= l.length + 1; });
  if (q.more && left > 0) { c.fillStyle = "#a8642a"; for (let i = 0; i < 3; i++) c.fillRect(bx + w - 8 + i, by + h - 5 + i, 5 - i * 2, 1); }
  c.globalAlpha = 1;
}
/** A line of light letters with a dark edge, centred on x and kept inside the picture. */
export function tagText(c: CanvasRenderingContext2D, text: string, x: number, y: number, col: string, s = 1, w = 0) {
  const n = text.length * 4 * s; let X = Math.round(x - n / 2); if (w) X = Math.max(3, Math.min(w - n - 3, X));
  for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) ctxText(c, text, X + i * s, y + j * s, "#16121f", s); ctxText(c, text, X, y, col, s);
}
