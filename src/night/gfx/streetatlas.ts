// The street props modelled and rendered in Blender (art/street), brought down to game pixels by art/street/pack.py.
// Both pictures are inlined into the bundle: the private playtest must not leave game art lying around as files.
// Until they are decoded, and for everything that is not in the atlas, the painted sprites (gfx/streetprops) stand in.
import atlasUrl from "./street/atlas.png?inline";
import glowUrl from "./street/glow.png?inline";
import groundUrl from "./street/ground.png?inline";
import boxes from "./street/atlas.json";
import { loadFigures } from "./figatlas";
import { loadBosses } from "./bossatlas";
import { loadFxSheet } from "./fxsheet";
import { loadCardArt } from "./cardart";
import { pen, surface } from "./surface";
import { UNKNOWN, carry, sheetForm } from "./form";
import type { Prop } from "../world/map";
import type { LitSprite } from "./streetprops";

type Box = [x: number, y: number, w: number, h: number, ax: number, ay: number, glows: number];
const BOX = boxes as unknown as Record<string, Box>;
const COUNT: Record<string, number> = {};
for (const k in BOX) { const kind = k.split(":")[0]; COUNT[kind] = (COUNT[kind] ?? 0) + 1; }

type Art = HTMLImageElement | ImageBitmap;
let art: Art | null = null, glow: Art | null = null, stones: Art | null = null, forms: Art | null = null;
// Which way every pixel of a prop faces (art/figures/forms.py), the same places in a second picture.
const FORMS = Object.values(import.meta.glob("./street/atlas.n.webp", { query: "?inline", import: "default", eager: true }) as Record<string, string>)[0];
/** The three decoded pictures (props, their glow, the ground), for the workers that paint the ground (gfx/crew). */
export const artPictures = (): [Art, Art, Art] | null => (art && glow && stones ? [art, glow, stones] : null);
export function takeArt(a: Art, g: Art, gr: Art) { readGround(gr); readRoofs(a, g); art = a; glow = g; stones = gr; }
// Rooftop furniture as raw pixels: the city painter works on pixel buffers, not on canvases.
export type Stamp = { w: number; h: number; ax: number; ay: number; px: Uint32Array; glow: Uint32Array | null };
const stamps = new Map<string, Stamp>();
export const roofArt = (kind: string, variant: number): Stamp | null => stamps.get(`roof_${kind}:${variant % (COUNT[`roof_${kind}`] || 1)}`) ?? null;
// Parts of house fronts (art/street/fronts.py).
export const frontArt = (kind: string, variant = 0): Stamp | null => stamps.get(`f_${kind}:${variant}`) ?? null;
function readRoofs(a: Art, g: Art) {
  const pixels = (img: Art, b: Box) => new Uint32Array(pen(cut(img, b)).getImageData(0, 0, b[2], b[3]).data.buffer);
  for (const k in BOX) if (k.startsWith("roof_") || k.startsWith("f_")) { const b = BOX[k]; stamps.set(k, { w: b[2], h: b[3], ax: b[4], ay: b[5], px: pixels(a, b), glow: b[6] ? pixels(g, b) : null }); }
}
// The district's lamp light as glass colour: the light itself is pale, so on the glass it is pushed towards full colour.
function glassTint(hex: string) {
  const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255], g = (c[0] + c[1] + c[2]) / 3, v = c.map((x) => g + (x - g) * 1.9), m = Math.max(...v);
  return `rgb(${v.map((x) => Math.max(0, Math.round((x / m) * 255))).join(",")})`;
}
// Stone by stone ground (art/street/ground.py): light and shade of one seamless tile, -1 to 1, read by the city painter.
export const TILE_PX = 120;
const SURFACES = ["gravel", "cobble", "brick", "block", "stucco", "panel", "corr", "rtile", "slate", "seam", "sedum", "tar", "asphalt", "slab", "grass", "dirt", "conc", "plank"] as const;
export const GROUND: Partial<Record<(typeof SURFACES)[number], Float32Array>> = {};
// Where the brick wall shows mortar.
export let MORTAR: Uint8Array | null = null;
function readGround(img: Art) {
  const x = pen(surface(img.width, img.height)); x.drawImage(img, 0, 0);
  SURFACES.forEach((n, i) => {
    if ((i + 1) * TILE_PX > img.width) return;
    const d = x.getImageData(i * TILE_PX, 0, TILE_PX, TILE_PX).data, out = new Float32Array(TILE_PX * TILE_PX);
    for (let k = 0; k < out.length; k++) out[k] = (d[k * 4] - 128) / 127;
    GROUND[n] = out;
    if (n === "brick") { MORTAR = new Uint8Array(out.length); for (let k = 0; k < out.length; k++) MORTAR[k] = d[k * 4 + 1] > 128 ? 1 : 0; }
  });
}
export async function loadStreet() {
  const figures = loadFigures().catch((e) => console.warn("figures not loaded, using painted enemies", e));
  const cards = loadCardArt().catch((e) => console.warn("card places not loaded, using painted ones", e));
  const effects = loadFxSheet().catch((e) => console.warn("effects not loaded, using painted ones", e));
  const bosses = loadBosses().catch((e) => console.warn("bosses not loaded, using painted ones", e));
  const load = async (src: string) => { const i = new Image(); i.src = src; await i.decode(); return i; };
  try { const [a, g, gr, f] = await Promise.all([load(atlasUrl), load(glowUrl), load(groundUrl), FORMS ? load(FORMS).catch(() => null) : null]); forms = f; takeArt(a, g, gr); }
  catch (e) { console.warn("street atlas not loaded, using painted props", e); }
  await figures; await bosses; await effects; await cards;
}

function cut(img: Art, b: Box) {
  const c = surface(b[2], b[3]);
  pen(c).drawImage(img, b[0], b[1], b[2], b[3], 0, 0, b[2], b[3]);
  return c;
}
/** With the moon in the picture every thing throws its own shadow, and it wanders with the hours: of the one painted into the picture only the dark rim at the foot stays. */
let moonlit = false;
/** Said before every picture of the world: the light can be changed in the middle of a night, and under the ground no moon shines. Both kinds of picture are kept. */
export function underMoon(on: boolean) { moonlit = on; }
/** Something that belongs to the ground itself keeps the shadow painted into its picture, and says nothing about which way it faces: the page and the painters in the background, who know of neither, paint the same. */
export function asPainted<T>(f: () => T): T { const was = moonlit; moonlit = false; still = true; try { return f(); } finally { moonlit = was; still = false; } }
let still = false;
/** Belongs into the name under which such a picture is kept. */
export const moonKey = () => (still ? "#" : moonlit ? "" : "*");
function heel(px: Uint32Array, w: number, h: number, ay: number) {
  const thin = (v: number) => v >>> 24 < 255 && v >>> 24 > 0 && (v & 255) < 20 && ((v >>> 8) & 255) < 20 && ((v >>> 16) & 255) < 28, drop: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!thin(px[y * w + x])) continue;
    let near = false; for (let j = -2; j <= 1 && !near; j++) for (let i = -3; i <= 3 && !near; i++) { const u = x + i, v = y + j; near = u >= 0 && v >= 0 && u < w && v < h && px[v * w + u] >>> 24 === 255; }
    if (!near || y < ay - 14) drop.push(y * w + x);
  }
  for (const i of drop) px[i] = 0;
}
/** The same for something that stands in the street: its pixels carry which way they face (gfx/form). */
function body(b: Box, own = false) {
  const c = cut(art!, b), x = pen(c), d = x.getImageData(0, 0, b[2], b[3]); if (moonlit && !own) heel(new Uint32Array(d.data.buffer), b[2], b[3], b[5]);
  const n = !still && forms && b[1] + b[3] <= forms.height ? sheetForm(new Uint32Array(pen(cut(forms, b)).getImageData(0, 0, b[2], b[3]).data.buffer)) : null;
  carry({ w: b[2], h: b[3], data: new Uint32Array(d.data.buffer), form: null }, n && n.some((v) => v !== UNKNOWN) ? n : null); x.putImageData(d, 0, 0); return c;
}

// One frame of an animated or loose sprite (structures, shrine, van, chests).
export type AtlasFrame = { img: HTMLCanvasElement; ax: number; ay: number };
const frames = new Map<string, AtlasFrame>();
export function atlasFrame(name: string, v = 0): AtlasFrame | null {
  const box = `${name}:${v}`, b = BOX[box], key = box + moonKey(), hit = frames.get(key);
  if (hit) return hit;
  if (!art || !b) return null;
  const f = { img: body(b, /^(d_|t_|metro)/.test(name)), ax: b[4], ay: b[5] }; // under the ground there is no moon
  if (glow && b[6]) glows.set(f.img, dimmed(cut(glow, b)));
  frames.set(key, f);
  return f;
}
/** The picture as it was painted, carrying nothing: for whoever works on its colours. */
export const atlasPlain = (name: string, v = 0) => { const b = BOX[`${name}:${v}`]; return art && b ? cut(art, b) : null; };
// The part of a sprite that shines by itself, to be added on top of the night (gfx passes in game/render).
const glows = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
export const glowOf = (img: HTMLCanvasElement) => glows.get(img) ?? null;
export const shareGlow = (from: HTMLCanvasElement, to: HTMLCanvasElement) => { const g = glows.get(from); if (g) glows.set(to, g); };
// Added at full strength, signs would burn out to white.
function dimmed(c: HTMLCanvasElement) {
  const e = c.getContext("2d")!;
  e.globalCompositeOperation = "source-atop"; e.globalAlpha = 0.6; e.fillStyle = "#000000"; e.fillRect(0, 0, c.width, c.height);
  return c;
}
// Thrown and summoned things are drawn by their middle: all frames cut to the same tight box.
const crops = new Map<string, HTMLCanvasElement>();
export function atlasCrop(name: string, v = 0, from = 0, n = COUNT[name] ?? 0): HTMLCanvasElement | null {
  const box = `${name}:${v}`, key = box + moonKey(), hit = crops.get(key);
  if (hit) return hit;
  if (!art || !BOX[box]) return null;
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  const all = Array.from({ length: n }, (_, i) => atlasFrame(name, from + i)!.img);
  for (const c of all) {
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  all.forEach((c, i) => {
    const o = document.createElement("canvas"); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
    pen(o).drawImage(c, -x0, -y0);
    crops.set(`${name}:${from + i}${moonKey()}`, o);
  });
  return crops.get(key) ?? null;
}
const SOFT = new Set(["neon", "billboard", "portal", "gate", "fountain", "lantern_string", "merchant", "mirror", "locker", "shelter"]);
export function atlasProp(p: Prop): LitSprite | null {
  if (!art || !glow) return null;
  const v = p.variant;
  const kind = p.kind === "car" && v >= 100 ? "carup" : p.kind === "gate" && v >= 10 ? "chains" : p.kind, n = COUNT[kind];
  if (!n) return null;
  const pick = p.kind === "lamp" ? (v % 3 === 1 ? 1 : 0) : (v >= 100 ? v - 100 : v) % n;
  const b = BOX[`${kind}:${pick}`];
  if (!b) return null;
  const img = body(b), emit = b[6] ? cut(glow, b) : undefined;
  // Lamps are rendered with white light; the district's colour goes on here.
  if (p.kind === "lamp" && emit) {
    const e = emit.getContext("2d")!;
    e.globalCompositeOperation = "source-atop"; e.globalAlpha = 0.9; e.fillStyle = glassTint(p.light?.color ?? "#ffd690"); e.fillRect(0, 0, b[2], b[3]);
    img.getContext("2d")!.drawImage(emit, 0, 0);
    e.globalAlpha = 0.6; e.fillStyle = "#000000"; e.fillRect(0, 0, b[2], b[3]); // added on top of the lit sprite: at full strength it would burn out to white
  }
  // Signs and fixtures glow in large areas: added at full strength their colours would burn out to white too.
  if (emit && SOFT.has(kind)) dimmed(emit); if (emit && kind === "portal") dimmed(emit); // the big moon on top
  return { img, ax: b[4], ay: b[5], emit };
}
