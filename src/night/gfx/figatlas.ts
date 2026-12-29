// Street enemies modelled and rendered in Blender (art/figures), brought down to game pixels by art/figures/pack.py.
// Each kind is one strip: its walk, then the frames of its own move. Inlined like the street atlas.
// Until the picture is decoded, and for kinds that are not in it, the painted figures stand in. Drawing only.
import figuresUrl from "./figures/figures.png?inline";
import boxes from "./figures/figures.json";
import { Pix } from "./pixel";
import type { CritterSprite } from "./critters";
import { pen } from "./surface";
import { NOTHING, UNKNOWN, guess, sheetForm } from "./form";

type Box = [y: number, w: number, h: number, ax: number, ay: number, n: number];
const BOX = boxes as unknown as Record<string, Box>;
// Which way every pixel faces (art/figures/forms.py), the same places in a second picture.
const FORMS = Object.values(import.meta.glob("./figures/figures.n.webp", { query: "?inline", import: "default", eager: true }) as Record<string, string>)[0];
let art: CanvasRenderingContext2D | null = null, forms: CanvasRenderingContext2D | null = null;

export async function loadFigures() {
  const load = async (url: string) => {
    const i = new Image(); i.src = url; await i.decode();
    const c = document.createElement("canvas"); c.width = i.width; c.height = i.height;
    const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(i, 0, 0); return x;
  };
  const [a, f] = await Promise.all([load(figuresUrl), FORMS ? load(FORMS).catch(() => null) : null]); forms = f; art = a;
}

export type Strip = { frames: Pix[]; w: number; h: number; ax: number; ay: number };
/** All frames of a figure with `pad` empty pixels around them (room for what its move throws). */
export function figure(kind: string, pad = 0): Strip | null {
  const b = BOX[kind];
  if (!art || !b) return null;
  const [y, w, h, ax, ay, n] = b, ctx = art;
  const frames = Array.from({ length: n }, (_, k) => {
    const src = new Uint32Array(ctx.getImageData(k * w, y, w, h).data.buffer), p = new Pix(w + pad * 2, h + pad * 2);
    for (let j = 0; j < h; j++) p.data.set(src.subarray(j * w, (j + 1) * w), (j + pad) * p.w + pad);
    // A sheet of directions that is older than a figure has no place for it: then they are guessed.
    const f = forms && (k + 1) * w <= forms.canvas.width && y + h <= forms.canvas.height ? sheetForm(new Uint32Array(forms.getImageData(k * w, y, w, h).data.buffer)) : null;
    if (f && f.some((v) => v !== UNKNOWN)) { p.form = new Uint8Array(p.data.length).fill(UNKNOWN); for (let j = 0; j < h; j++) p.form.set(f.subarray(j * w, (j + 1) * w), (j + pad) * p.w + pad); } else p.form = guess(p);
    return p;
  });
  return { frames, w: w + pad * 2, h: h + pad * 2, ax: ax + pad, ay: ay + pad };
}

// The elite dress: a gold light along the upper edge and a blood-red outline instead of the ink one.
export function eliteDress(p: Pix) {
  const s = p.data.slice(), W = p.w, H = p.h, open = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || !(s[y * W + x] >>> 24);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (s[y * W + x] >>> 24 && (open(x - 1, y) || open(x + 1, y) || open(x, y - 1) || open(x, y + 1))) p.data[y * W + x] = 0;
  p.rim("#ffd27a", "#3a1a40", 0.45, 0.2);
  p.outline("#5a1020");
  return p;
}

/**
 * A whole enemy from its strip: `walk` frames of walking, the rest is its move. `fx` paints what the move throws
 * (sparks, beams, rings) on top, relative to the foot point; i counts the frames of the move, -1 while walking.
 */
export function figureSprite(kind: string, walk: number, elite: boolean, pad = 0, fx?: (p: Pix, i: number, f: number) => void): CritterSprite | null {
  const fig = figure(kind, pad);
  if (!fig) return null;
  const fl = new Pix(fig.w, fig.h); fl.draw(fig.frames[0], 0, 0); fl.silhouette("#fff6ea");
  // The body's own box in the first frame: bars, shields and portraits go by it, not by the room left for effects.
  let x0 = fig.w, x1 = 0, y0 = fig.h, y1 = 0;
  for (let y = 0; y < fig.h; y++) for (let x = 0; x < fig.w; x++) if (fig.frames[0].data[y * fig.w + x] >>> 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  const cut = (c: HTMLCanvasElement) => { const o = document.createElement("canvas"); o.width = x1 - x0 + 2; o.height = y1 - y0 + 2; pen(o).drawImage(c, 1 - x0, 1 - y0); return o; };
  const all = fig.frames.map((p, f) => {
    if (elite) eliteDress(p);
    p.ox = fig.ax; p.oy = fig.ay;
    if (fx) { const was = p.data.slice(); fx(p, f < walk ? -1 : f - walk, f); if (p.form) for (let i = 0; i < was.length; i++) if (!(was[i] >>> 24) && p.data[i]) p.form[i] = NOTHING; } // sparks beside the body are light
    return p.canvas();
  });
  const flash = fl.canvas();
  return { frames: all.slice(0, walk), atk: all.slice(walk), tell: all[walk], flash, w: fig.w, h: fig.h, ax: fig.ax, ay: fig.ay, top: fig.ay - y0 + 6, wide: x1 - x0 + 6, face: cut(all[0]), faceFlash: cut(flash) };
}
