// A Waker who is still asleep is a figure of stone. It breathes a Z now and then, and it gets its colours back from the feet up,
// as far as whoever it is has been earned (game/wake). So one sees from across the Hall who is close.
import { speciesAtlas, type SpeciesId } from "./species";
import { pen, pixelsOf } from "./surface";

const spans = new Map<string, [top: number, low: number]>();
/** The first and the last row of the figure that has anything in it. */
function span(sp: SpeciesId): [number, number] {
  let s = spans.get(sp); if (s) return s;
  const img = speciesAtlas(sp).frames.idle[0], px = pixelsOf(img), w = img.width, full = (y: number) => { for (let x = 0; x < w; x++) if (px[y * w + x] >>> 24 > 128) return true; return false; };
  let top = 0, low = img.height - 1; while (top < low && !full(top)) top++; while (low > top && !full(low)) low--;
  spans.set(sp, (s = [top, low])); return s;
}
const cut = new Map<string, HTMLCanvasElement>(), STONE = [[14, 15, 28], [44, 47, 70], [70, 75, 103], [98, 104, 136], [132, 139, 172]];
/** The figure with every pixel answered by `f` (its light from 0 to 1). */
function carved(key: string, sp: SpeciesId, f: (light: number) => number[]): HTMLCanvasElement {
  let s = cut.get(key + sp); if (s) return s;
  const src = speciesAtlas(sp).frames.idle[0], px = pixelsOf(src), c = pen((s = Object.assign(document.createElement("canvas"), { width: src.width, height: src.height }))), d = c.createImageData(src.width, src.height);
  px.forEach((v, i) => { if (v >>> 24 < 128) return; const q = f(((v & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + ((v >> 16) & 255) * 0.11) / 255); d.data.set([q[0], q[1], q[2], 255], i * 4); });
  c.putImageData(d, 0, 0); cut.set(key + sp, s); return s;
}
export const stoneOf = (sp: SpeciesId) => carved("stone", sp, (l) => STONE[l < 0.09 ? 0 : l < 0.26 ? 1 : l < 0.48 ? 2 : l < 0.74 ? 3 : 4]);
/** The part of the figure that is awake already, over the stone, with one bright row where it ends: `x`, `y` are the corner of the frame. */
export function drawStir(c: CanvasRenderingContext2D, sp: SpeciesId, x: number, y: number, share: number) {
  const [top, low] = span(sp), n = Math.min(low - top, Math.round((low - top) * share)); if (n < 1) return;
  const img = speciesAtlas(sp).frames.idle[0], from = low - n + 1; c.drawImage(img, 0, from, img.width, n, x, y + from, img.width, n); c.drawImage(carved("rim", sp, () => [255, 226, 150]), 0, from, img.width, 1, x, y + from, img.width, 1);
}
const Z = ["###", "..#", ".#.", "#..", "###"], BIG = ["####", "...#", "..#.", ".#..", "#...", "####"];
/** Two Zs on their way up, one after the other. `x` is the middle of the figure, `y` the top of the frame. */
export function drawSleep(c: CanvasRenderingContext2D, sp: SpeciesId, x: number, y: number, t: number) {
  const top = y + span(sp)[0];
  for (let i = 0; i < 2; i++) {
    const k = ((t * 0.32 + i * 0.5) % 1.7); if (k > 1) continue;
    const g = k > 0.45 ? BIG : Z, zx = Math.round(x + 6 + k * 9 + Math.sin(k * 7) * 2), zy = Math.round(top - 2 - k * 17); c.globalAlpha = k > 0.8 ? 0.5 : 1;
    for (const [dx, dy, col] of [[1, 1, "#0b0c16"], [0, 0, "#cfd6f4"]] as const) { c.fillStyle = col; g.forEach((r, j) => { for (let q = 0; q < r.length; q++) if (r[q] === "#") c.fillRect(zx + q + dx, zy + j + dy, 1, 1); }); }
  }
  c.globalAlpha = 1;
}
