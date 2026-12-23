// The one place that knows whether we are in the page or in a worker (gfx/crew). Whatever paints the ground takes its
// canvases from here, so the very same code runs in both and gives the same pixels.
const inPage = typeof document !== "undefined";

/** An empty canvas. In a worker it is an OffscreenCanvas: the same thing for everything the painters do with it. */
export function surface(w: number, h: number): HTMLCanvasElement {
  if (!inPage) return new OffscreenCanvas(w, h) as unknown as HTMLCanvasElement;
  const c = document.createElement("canvas"); c.width = w; c.height = h; return c;
}
/** The pen for everything that is painted once and kept: such a picture lives in main memory. When the graphics process
 *  dies (a driver reset, a hungry game next door) every canvas on the card comes back empty and stays so, and patterns made
 *  of one with it; what lies in memory is simply sent up again. Only what is painted anew in every frame may ask for a
 *  plain `getContext("2d")`, and has to cover itself and set its state in every frame (tests/engine.spec.ts). */
export const pen = (c: HTMLCanvasElement): CanvasRenderingContext2D => c.getContext("2d", { willReadFrequently: true })!;
const known = new WeakMap<HTMLCanvasElement, Uint32Array>();
/** The pixels of a finished sprite, for painters that work on pixel buffers. Read once. */
export function pixelsOf(img: HTMLCanvasElement): Uint32Array {
  let d = known.get(img); if (d) return d;
  const x = pen(surface(img.width, img.height)); x.drawImage(img, 0, 0);
  d = new Uint32Array(x.getImageData(0, 0, img.width, img.height).data.buffer); known.set(img, d); return d;
}
/** Lays one pixel buffer over another, w pixels wide each; exact to the bit wherever it runs. */
export function lay(to: Uint32Array, W: number, H: number, from: Uint32Array, w: number, h: number, x: number, y: number) {
  for (let j = Math.max(0, -y), n = Math.min(h, H - y); j < n; j++) for (let i = Math.max(0, -x), m = Math.min(w, W - x), k = j * w + i, q = (y + j) * W + x + i; i < m; i++, k++, q++) {
    const v = from[k], a = v >>> 24; if (!a) continue; const o = to[q]; if (a === 255 || !(o >>> 24)) { to[q] = v; continue; }
    const b = 255 - a, mix = (s: number) => ((((v >>> s) & 255) * a + ((o >>> s) & 255) * b + 127) / 255) | 0;
    to[q] = ((Math.max(a, o >>> 24) << 24) | (mix(16) << 16) | (mix(8) << 8) | mix(0)) >>> 0;
  }
}
