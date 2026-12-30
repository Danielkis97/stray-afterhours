// Shock dust and fire, rendered as real volumes in Blender (art/fx) and packed as data: red is the
// glow of the fire, green the smoke lit from the upper left, blue the coverage. They are brought to the exact size first
// and only then cut into the hard bands of an element's ramp, so they stay as crisp as everything painted by hand.
// Until the sheet is decoded, and for books that are not in it, the painted flipbooks stand in. Drawing only.
import sheetUrl from "./fxsheet/fx.png?inline";
import meta from "./fxsheet/fx.json";
import { Pix, rgba } from "./pixel";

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
  // Every frame is painted the first time it is shown: a big blast would otherwise cost one long frame.
  const paint = (f: number) => {
    const p = new Pix(size, size), V = [...P.slice(0, 5), ...sm].map(rgba), top = (row * S * W + f * S) * 4, line = W * 4, small = step > 1.3;
    // Which part of the sheet lies under a column (and under a row, it is the same): from, to, or the share of the second one.
    const from = new Int32Array(size), to = new Int32Array(size), share = new Float64Array(size);
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) * step; if (small) { from[x] = Math.max(0, Math.floor(u - step / 2)); to[x] = Math.min(S, Math.ceil(u + step / 2)); } // smaller than the sheet: the mean of everything under the pixel
      else { const a = Math.min(S - 1.001, Math.max(0, u - 0.5)); from[x] = a | 0; share[x] = a - from[x]; }
    }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const col = look.flip ? size - 1 - x : x, i = from[col], j = from[y]; let heat = 0, lit = 0;
      // The cover first: where there is none, nothing else has to be known.
      if (small) {
        const x1 = to[col], y1 = to[y], m = (x1 - i) * (y1 - j) * 255; let g = 0, l = 0, c = 0;
        for (let v = j; v < y1; v++) for (let q = top + v * line + i * 4 + 2, end = q + (x1 - i) * 4; q < end; q += 4) c += d[q];
        if (c / m < 0.4) continue;
        for (let v = j; v < y1; v++) for (let q = top + v * line + i * 4, end = q + (x1 - i) * 4; q < end; q += 4) { g += d[q]; l += d[q + 1]; }
        heat = g / m; lit = l / m;
      } else {
        const s = share[col], t = share[y], q = top + j * line + i * 4, r = q + line;
        if ((d[q + 2] * (1 - s) * (1 - t) + d[q + 6] * s * (1 - t) + d[r + 2] * (1 - s) * t + d[r + 6] * s * t) / 255 < 0.4) continue;
        heat = (d[q] * (1 - s) * (1 - t) + d[q + 4] * s * (1 - t) + d[r] * (1 - s) * t + d[r + 4] * s * t) / 255;
        lit = (d[q + 1] * (1 - s) * (1 - t) + d[q + 5] * s * (1 - t) + d[r + 1] * (1 - s) * t + d[r + 5] * s * t) / 255;
      }
      const q = seam(x, y) * 0.045; heat += q; lit += q; let k = 0; while (k < 5 && !(heat > GLOW[k])) k++;
      p.data[y * size + x] = V[k < 5 ? k : lit > SMOKE[0] ? 5 : lit > SMOKE[1] ? 6 : 7];
    }
    if (look.ink !== null) p.outline(look.ink ?? "#140e18", false);
    return p.canvas();
  };
  for (let f = 0; f < n; f++) Object.defineProperty(out, f, { configurable: true, enumerable: true, get: () => { const c = paint(f); Object.defineProperty(out, f, { value: c }); return c; } });
  cache.set(id, out);
  return out;
}
