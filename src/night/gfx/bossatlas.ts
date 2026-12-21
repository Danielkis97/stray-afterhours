// Bosses modelled and rendered in Blender (art/figures), one sheet per boss with every pose of both phases.
// A boss without a sheet, or before the sheets are decoded, is painted by its own figure. Drawing only.
import { Pix } from "./pixel";
import { FW, FH } from "./figure";

const URLS = import.meta.glob("./figures/boss_*.png", { query: "?inline", import: "default", eager: true }) as Record<string, string>;
const BOXES = import.meta.glob("./figures/boss_*.json", { import: "default", eager: true }) as Record<string, Record<string, number[]>>;
const sheets = new Map<string, HTMLImageElement>();
const nameOf = (path: string) => path.replace(/^.*boss_|\.\w+$/g, "");

export async function loadBosses() {
  await Promise.all(Object.entries(URLS).map(async ([path, url]) => { const i = new Image(); i.src = url; await i.decode(); sheets.set(nameOf(path), i); }));
}

const cv = typeof document === "undefined" ? null : document.createElement("canvas");
/** Frame `k` of an animation in phase `v`, on the canvas every boss figure is painted on; null if it is not rendered. */
export function bossArt(kind: string, v: number, anim: string, k: number): Pix | null {
  const i = sheets.get(kind), b = i && BOXES[`./figures/boss_${kind}.json`]?.[`${v > 0 ? 1 : 0}${anim}${k}`];
  if (!i || !b || !cv) return null;
  const [x, y, w, h, ox, oy] = b, p = new Pix(FW, FH);
  cv.width = w; cv.height = h;
  const c = cv.getContext("2d", { willReadFrequently: true })!; c.drawImage(i, x, y, w, h, 0, 0, w, h);
  const s = new Uint32Array(c.getImageData(0, 0, w, h).data.buffer);
  for (let j = 0; j < h; j++) p.data.set(s.subarray(j * w, (j + 1) * w), (oy + j) * FW + ox);
  return p;
}
