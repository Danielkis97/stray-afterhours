import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

// A canvas for tests without a browser that really holds pixels: laying pictures over each other, cutting them out, reading them back.
// No lines, no text, no scaling. The pictures of the game are read from the disk.
class Sheet {
  readonly data: Uint8ClampedArray; globalAlpha = 1;
  constructor(readonly width: number, readonly height: number) { this.data = new Uint8ClampedArray(width * height * 4); }
  getContext() { return this; }
  createImageData(w: number, h: number) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; }
  getImageData(x: number, y: number, w: number, h: number) { const o = this.createImageData(w, h); this.each(w, h, x, y, (to, at) => { for (let k = 0; k < 4; k++) o.data[to + k] = this.data[at + k]; }); return o; }
  putImageData(d: { data: Uint8ClampedArray; width: number; height: number }, x: number, y: number) { this.each(d.width, d.height, x, y, (from, at) => { for (let k = 0; k < 4; k++) this.data[at + k] = d.data[from + k]; }); }
  drawImage(s: { data: Uint8ClampedArray; width: number; height: number }, ...q: number[]) {
    const [a, b, w, h, x, y] = q.length > 2 ? q : [0, 0, s.width, s.height, q[0], q[1]];
    this.each(w, h, x, y, (_, at, i, j) => { const f = ((b + j) * s.width + a + i) * 4, k = (s.data[f + 3] / 255) * this.globalAlpha; if (!(k > 0)) return; const u = this.data[at + 3] / 255, n = k + u * (1 - k); for (let c = 0; c < 3; c++) this.data[at + c] = (s.data[f + c] * k + this.data[at + c] * u * (1 - k)) / n; this.data[at + 3] = n * 255; });
  }
  private each(w: number, h: number, x: number, y: number, f: (n: number, at: number, i: number, j: number) => void) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < this.width && Y < this.height) f((j * w + i) * 4, (Y * this.width + X) * 4, i, j); } }
}
/** From now on, in this file, whatever the game paints ends up in such sheets (tests/bare clears it away again). */
export const sheets = () => { (globalThis as Record<string, unknown>).OffscreenCanvas = Sheet; };
/** A picture of the game, by its path below src/night. */
export function picture(path: string) {
  const { PNG } = createRequire(import.meta.url)("../node_modules/playwright-core/lib/utilsBundle.js") as { PNG: { sync: { read(b: Buffer): { data: Uint8Array; width: number; height: number } } } }, p = PNG.sync.read(readFileSync(new URL(`../src/night/${path}`, import.meta.url)));
  return { data: new Uint8ClampedArray(p.data), width: p.width, height: p.height };
}
