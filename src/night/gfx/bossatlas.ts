// Bosses modelled and rendered in Blender (art/figures), one sheet per boss with every pose of both phases.
// A boss without a sheet, or before the sheets are decoded, is painted by its own figure. Drawing only.
import { Pix } from "./pixel";
import { FW, FH } from "./figure";
import { UNKNOWN, guess, sheetForm } from "./form";

const URLS = import.meta.glob(["./figures/boss_*.png", "!./figures/*.n.png"], { query: "?inline", import: "default", eager: true }) as Record<string, string>;
const BOXES = import.meta.glob("./figures/boss_*.json", { import: "default", eager: true }) as Record<string, Record<string, number[]>>;
// Which way every pixel of a sheet faces (art/figures/forms.py), the same places in a second picture.
const FORMS = import.meta.glob("./figures/boss_*.n.png", { query: "?inline", import: "default", eager: true }) as Record<string, string>;
const sheets = new Map<string, HTMLImageElement>(), forms = new Map<string, HTMLImageElement>();
const nameOf = (path: string) => path.replace(/^.*boss_|(\.n)?\.\w+$/g, "");

export async function loadBosses() {
  const get = (from: Record<string, string>, to: typeof sheets) => Object.entries(from).map(async ([path, url]) => { const i = new Image(); i.src = url; await i.decode(); to.set(nameOf(path), i); });
  await Promise.all([...get(URLS, sheets), ...get(FORMS, forms).map((p) => p.catch(() => {}))]);
}

const cv = typeof document === "undefined" ? null : document.createElement("canvas");
/** Frame `k` of an animation in phase `v`, on the canvas every boss figure is painted on; null if it is not rendered. */
export function bossArt(kind: string, v: number, anim: string, k: number): Pix | null {
  const i = sheets.get(kind), b = i && BOXES[`./figures/boss_${kind}.json`]?.[`${v > 0 ? 1 : 0}${anim}${k}`];
  if (!i || !b || !cv) return null;
  const [x, y, w, h, ox, oy] = b, p = new Pix(FW, FH);
  cv.width = w; cv.height = h;
  const c = cv.getContext("2d", { willReadFrequently: true })!; c.drawImage(i, x, y, w, h, 0, 0, w, h);
  const read = () => new Uint32Array(c.getImageData(0, 0, w, h).data.buffer), s = read(), n = forms.get(kind);
  for (let j = 0; j < h; j++) p.data.set(s.subarray(j * w, (j + 1) * w), (oy + j) * FW + ox);
  if (n) { c.drawImage(n, x, y, w, h, 0, 0, w, h); const f = sheetForm(read()), to = (p.form = new Uint8Array(FW * FH).fill(UNKNOWN)); for (let j = 0; j < h; j++) to.set(f.subarray(j * w, (j + 1) * w), (oy + j) * FW + ox); }
  else p.form = guess(p);
  return p;
}
