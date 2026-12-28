// A statue that is still asleep: it breathes a Z now and then, and it gets its colours back from the feet up, as far as whoever
// it is has been earned (game/wake). So one sees from across the Hall who is close.
import { speciesAtlas, type SpeciesId } from "./species";
import { pixelsOf } from "./surface";

const spans = new Map<string, [top: number, low: number]>();
/** The first and the last row of the figure that has anything in it. */
function span(sp: SpeciesId): [number, number] {
  let s = spans.get(sp); if (s) return s;
  const img = speciesAtlas(sp).frames.idle[0], px = pixelsOf(img), w = img.width, full = (y: number) => { for (let x = 0; x < w; x++) if (px[y * w + x] >>> 24 > 128) return true; return false; };
  let top = 0, low = img.height - 1; while (top < low && !full(top)) top++; while (low > top && !full(low)) low--;
  spans.set(sp, (s = [top, low])); return s;
}
/** The part of the figure that is awake already, over its dark shape: `x`, `y` are the corner of the frame. */
export function drawStir(c: CanvasRenderingContext2D, sp: SpeciesId, x: number, y: number, share: number) {
  const [top, low] = span(sp), n = Math.min(low - top, Math.round((low - top) * share)); if (n < 1) return;
  const img = speciesAtlas(sp).frames.idle[0], from = low - n + 1; c.globalAlpha = 0.82; c.drawImage(img, 0, from, img.width, n, x, y + from, img.width, n); c.globalAlpha = 1;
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
