// Shock dust and fire, rendered as real volumes in Blender (art/fx) and packed as data: red is the
// glow of the fire, green the smoke lit from the upper left, blue the coverage. They are brought to the exact size first
// and only then cut into the hard bands of an element's ramp, so they stay as crisp as everything painted by hand.
// Until the sheet is decoded, and for books that are not in it, the painted flipbooks stand in. Drawing only.
import sheetUrl from "./fxsheet/fx.png?inline";
import meta from "./fxsheet/fx.json";
import { Pix } from "./pixel";

const S = meta.size, BOOKS = meta.books as unknown as Record<string, [row: number, n: number]>;
let data: Uint8ClampedArray | null = null, W = 0;
const cache = new Map<string, HTMLCanvasElement[]>();

export async function loadFxSheet() {
  const i = new Image(); i.src = sheetUrl; await i.decode();
  const c = document.createElement("canvas"); c.width = W = i.width; c.height = i.height;
  const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(i, 0, 0);
  data = x.getImageData(0, 0, c.width, c.height).data;
}
export const hasFx = (book: string) => !!data && !!BOOKS[book];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const seam = (x: number, y: number) => ((BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5);
/** Where the bands of glow and of smoke begin, from bright to dark. */
const GLOW = [0.88, 0.68, 0.47, 0.29, 0.14], SMOKE = [0.44, 0.24];

export type FxLook = { ramp: string[]; smoke?: [string, string, string]; ink?: string | null; flip?: boolean; squash?: number };
/**
 * A whole book at `size` pixels. ramp: 0 white-hot to 4 deep glow (index 5 shades the seam to the smoke), smoke: lit, body, shade.
 */
export function volumeBook(key: string, book: string, size: number, look: FxLook): HTMLCanvasElement[] | null {
  const b = BOOKS[book];
  if (!data || !b) return null;
  const id = `${key}:${book}:${size}:${look.flip ? 1 : 0}`, hit = cache.get(id);
  if (hit) return hit;
  const d = data, [row, n] = b, P = look.ramp, sm = look.smoke ?? [P[5], P[6], P[7]], out: HTMLCanvasElement[] = [], step = S / size;
  const at = (f: number, x: number, y: number, ch: number) => d[((row * S + y) * W + f * S + x) * 4 + ch];
  // Every frame is painted the first time it is shown: a big blast would otherwise cost one long frame.
  const paint = (f: number) => {
    const p = new Pix(size, size), v = [0, 0, 0];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      v[0] = v[1] = v[2] = 0; const u = ((look.flip ? size - 1 - x : x) + 0.5) * step, w = (y + 0.5) * step;
      if (step > 1.3) {
        // smaller than the sheet: the mean of everything under the pixel
        const x0 = Math.max(0, Math.floor(u - step / 2)), x1 = Math.min(S, Math.ceil(u + step / 2)), y0 = Math.max(0, Math.floor(w - step / 2)), y1 = Math.min(S, Math.ceil(w + step / 2));
        for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) for (let ch = 0; ch < 3; ch++) v[ch] += at(f, i, j, ch);
        const m = (x1 - x0) * (y1 - y0) * 255; for (let ch = 0; ch < 3; ch++) v[ch] /= m;
      } else {
        const a = Math.min(S - 1.001, Math.max(0, u - 0.5)), c = Math.min(S - 1.001, Math.max(0, w - 0.5)), i = a | 0, j = c | 0, s = a - i, t = c - j;
        for (let ch = 0; ch < 3; ch++) v[ch] = (at(f, i, j, ch) * (1 - s) * (1 - t) + at(f, i + 1, j, ch) * s * (1 - t) + at(f, i, j + 1, ch) * (1 - s) * t + at(f, i + 1, j + 1, ch) * s * t) / 255;
      }
      if (v[2] < 0.4) continue;
      const q = seam(x, y) * 0.045, heat = v[0] + q, lit = v[1] + q;
      const k = GLOW.findIndex((g) => heat > g);
      p.set(x, y, k >= 0 ? P[k] : lit > SMOKE[0] ? sm[0] : lit > SMOKE[1] ? sm[1] : sm[2]);
    }
    if (look.ink !== null) p.outline(look.ink ?? "#140e18", false);
    return p.canvas();
  };
  for (let f = 0; f < n; f++) Object.defineProperty(out, f, { configurable: true, enumerable: true, get: () => { const c = paint(f); Object.defineProperty(out, f, { value: c }); return c; } });
  cache.set(id, out);
  return out;
}
