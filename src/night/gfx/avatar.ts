import type { Color, Pix } from "./pixel";
import { KEEPSAKES } from "../data/critters";
import { figureNow, HELD, paintRider, paintWalker, WANIMS, WK_FOOT, WK_H, WK_HEAD, WK_TOP, WK_W, WR_FOOT, WR_H, WR_W, WR_X } from "./walker";
import { COLOURS, KINDS, LOOKS, OPTIONS, rollLook, SKINS } from "./walker_looks";

// The look a player builds, and everything the rest of the game needs to know about it. How it is drawn lives in
// gfx/walker (the figure, its poses, its pictures) and gfx/walker_looks (what there is to choose, outfits, presets).
export const AV_W = WK_W;
export const AV_H = WK_H;
export const AV_FOOT = WK_FOOT;
/** From the soles to the crown and to the tips of the ears: name tags and bubbles begin above. */
export const AV_HEAD = WK_HEAD, AV_TOP = WK_TOP;

export type View = "side" | "front" | "back";
export type AvAnim = "idle" | "run" | "cast" | "hurt";
export const AV_FRAMES: Record<AvAnim, number> = { idle: WANIMS.idle.n, run: WANIMS.run.n, cast: WANIMS.cast.n, hurt: WANIMS.hurt.n };
export const VIEWS: View[] = ["front", "side", "back"];

// ---------------------------------------------------------------- appearance data
export type Archetype = "whiskered" | "round" | "longear" | "smooth" | "fox" | "wolf" | "dog" | "raccoon" | "dragon" | "frog" | "robot" | "imp" | "deer" | "bull" | "moth" | "owl";
export const ARCHETYPES: { id: Archetype; name: string }[] = KINDS;
export type ColorKey = "fur" | "top" | "pants" | "shoes" | "accent" | "hair" | "eyes";
export type SlotKey = "eyes" | "brows" | "mouth" | "hair" | "headwear" | "face" | "top" | "pants" | "shoes" | "back" | "held";
/** Slots that came later: looks saved before do not have them, and nobody has to fill them in. */
export type ExtraSlot = "neck" | "hands" | "build" | "stance";
export type AnySlot = SlotKey | ExtraSlot;
export type Appearance = { archetype: Archetype; colors: Record<ColorKey, Color> & { skin?: Color }; layers: Record<SlotKey, string> & Partial<Record<ExtraSlot, string>> };

/** Every colour that was ever on offer stays valid; the ones of today stand in front. */
const WORN: Record<ColorKey, Color[]> = {
  fur: ["#78d2ad", "#5f6678", "#ebe8f2", "#82c48e", "#acd04a", "#e8a840", "#c87a5a", "#8a6a9a", "#5a8ad8", "#d86a8a", "#3a3a48", "#f0d8b0"],
  top: ["#2d3654", "#d6563a", "#24232e", "#3a8a5a", "#e8c040", "#c83a8a", "#5a8ad8", "#e8e4dc", "#7a4a2a", "#4a2a6a", "#ee8a2a", "#1a6a6a", "#26252f", "#d8443a"],
  pants: ["#262c40", "#2e3446", "#1c1b24", "#4a3a6a", "#5a4a3a", "#3a5a8a", "#6a6a6a", "#8a2a2a", "#1e1d26"],
  shoes: ["#ece4d0", "#3a3a44", "#101016", "#e8443a", "#3a6ad0", "#f0c040"],
  accent: ["#e8b84a", "#ff4fd8", "#5af0ff", "#8cf05a", "#ff7a3a", "#c39bff", "#ffffff", "#e84a5a", "#c83a3a", "#d8443a", "#3a6ad0", "#ee8a2a"],
  hair: ["#16151e", "#6a4a2a", "#e8c070", "#c83a3a", "#5af0ff", "#ff4fd8", "#e8e4dc", "#8cf05a", "#e8443a"],
  eyes: ["#1a1a24", "#3a6ad8", "#2e8a4a", "#8a3a2a", "#c39bff", "#e8b84a"],
};
export const PALETTES = Object.fromEntries((Object.keys(COLOURS) as ColorKey[]).map((k) => [k, [...new Set([...COLOURS[k], ...WORN[k]])]])) as Record<ColorKey, Color[]>;
export { COLOURS, SKINS };

export const SLOT_ORDER: SlotKey[] = ["top", "pants", "shoes", "eyes", "brows", "mouth", "hair", "headwear", "face", "back", "held"];
export const EXTRA_ORDER: ExtraSlot[] = ["neck", "hands", "build", "stance"];
export const SLOT_LABEL: Record<AnySlot, string> = { eyes: "Eyes", brows: "Brows", mouth: "Mouth", hair: "Hair", headwear: "Headwear", face: "Face", top: "Top", pants: "Pants", shoes: "Shoes", back: "Back", held: "Held item", neck: "Neck", hands: "Hands", build: "Build", stance: "Stance" };
/** Things the people of a region lend to whoever filled its page in the passport (data/critters): offered behind the free ones. */
let lentHeld: string[] = [];
export const lendHeld = (ids: string[]) => { lentHeld = ids.filter((id) => HELD[id]?.folk); };
export const layerOptions = (slot: AnySlot) => (slot === "held" && lentHeld.length ? [...OPTIONS.held, ...lentHeld.map((id) => ({ id, name: HELD[id].name }))] : OPTIONS[slot]);
const mayHold = (id: unknown) => Object.values(KEEPSAKES).some((k) => k.held === id);

export const paintAvatar = (a: Appearance, view: View, anim: AvAnim, f: number): Pix => paintWalker(a, view, anim, f);

// ---------------------------------------------------------------- riding a board (gfx/skateart has the poses)
// On a board one stands sideways: the chest and the face look different ways, the feet stand apart with the knees out and
// the arms keep the balance.
export const RIDE_W = WR_W, RIDE_H = WR_H, RIDE_X = WR_X, RIDE_FOOT = WR_FOOT;
export type RidePt = { x: number; y: number };
/** Points are in a small grid of 36 x 40; the soles stand on y 37 and the middle is x 18. A is the front foot. */
export type RidePose = {
  body: View; head: View; dip: number; squat: number; footA: RidePt; footB: RidePt; handA: RidePt; handB: RidePt;
  lean: number; // how far the head hangs over the feet, in pixels
  wind: number; // what flutters blows this way: -1, 0 or 1
  sway: number; // 0..3, the beat of everything loose
  hx?: number; hy?: number; blink?: boolean; shout?: boolean; lying?: boolean; ahead?: boolean; // ahead: foot B is in front of the board
};
export const paintRide = (a: Appearance, q: RidePose): Pix => paintRider(a, q);

export const appearanceKey = (a: Appearance) => JSON.stringify([a.archetype, a.colors, a.layers]);
/** The pictures by view and animation. Each one is painted when somebody looks at it for the first time. (Moving figures
 *  use figure/figureAt of gfx/walker, which never paint more than a few in one frame of the game.) */
export function avatarAtlas(a: Appearance): Record<View, Record<AvAnim, HTMLCanvasElement[]>> {
  const strip = (v: View, an: AvAnim) => { const l = new Array<HTMLCanvasElement>(AV_FRAMES[an]); for (let i = 0; i < l.length; i++) Object.defineProperty(l, i, { enumerable: true, get: () => figureNow(a, v, an, i) }); return l; };
  const all = (v: View) => ({ idle: strip(v, "idle"), run: strip(v, "run"), cast: strip(v, "cast"), hurt: strip(v, "hurt") });
  return { front: all("front"), side: all("side"), back: all("back") };
}

// ---------------------------------------------------------------- defaults, dice and what comes over the wire
export const PRESETS: { name: string; a: Appearance }[] = LOOKS;
export const DEFAULT_APPEARANCE: Appearance = PRESETS[0].a;
export const randomAppearance = (rand: () => number = Math.random): Appearance => rollLook(rand);
// Another player's look as it came over the network: anything not on our own lists falls back to the default,
// so a hand-made message can never make the painter draw something it does not know.
export function sanitizeAppearance(v: unknown): Appearance {
  const o = (v && typeof v === "object" ? v : {}) as { archetype?: unknown; colors?: Record<string, unknown>; layers?: Record<string, unknown> };
  const d = DEFAULT_APPEARANCE;
  const archetype = ARCHETYPES.some((a) => a.id === o.archetype) ? (o.archetype as Archetype) : d.archetype;
  const colors = {} as Appearance["colors"];
  for (const k of Object.keys(PALETTES) as ColorKey[]) { const c = o.colors?.[k]; colors[k] = PALETTES[k].includes(c as Color) || (k === "hair" && PALETTES.fur.includes(c as Color)) || (k === "fur" && SKINS.includes(c as Color)) ? (c as Color) : d.colors[k]; }
  if (SKINS.includes(o.colors?.skin as Color)) colors.skin = o.colors!.skin as Color;
  const layers = {} as Appearance["layers"];
  for (const k of SLOT_ORDER) { const l = o.layers?.[k]; layers[k] = OPTIONS[k].some((x) => x.id === l) || (k === "held" && mayHold(l)) ? (l as string) : d.layers[k]; }
  for (const k of EXTRA_ORDER) { const l = o.layers?.[k]; if (OPTIONS[k].some((x) => x.id === l)) layers[k] = l as string; }
  return { archetype, colors, layers };
}

// ---------------------------------------------------------------- class look (hybrid)
// In a run the class supplies the silhouette: outfit, footwear, back item and weapon.
// The avatar keeps its head: archetype, fur, eyes, hair, headwear and face; its accent tints the outfit.
type Outfit = Pick<Appearance["layers"], "top" | "pants" | "shoes" | "back" | "held"> & { top_color: Color; pants_color: Color; shoes_color: Color };
export const CLASS_OUTFITS: Record<string, Outfit> = {
  cat: { top: "bomber", pants: "jeans", shoes: "sneakers", back: "none", held: "camera", top_color: "#2d3654", pants_color: "#262c40", shoes_color: "#ece4d0" },
  bear: { top: "hoodie", pants: "jeans", shoes: "boots", back: "katana", held: "none", top_color: "#d6563a", pants_color: "#2e3446", shoes_color: "#3a3a44" },
  bunny: { top: "tux", pants: "jeans", shoes: "sneakers", back: "none", held: "duck", top_color: "#24232e", pants_color: "#1c1b24", shoes_color: "#101016" },
  devil: { top: "tux", pants: "jeans", shoes: "boots", back: "cape", held: "none", top_color: "#26252f", pants_color: "#1e1d26", shoes_color: "#3a3a44" },
  frog: { top: "colorblock", pants: "jeans", shoes: "sneakers", back: "none", held: "mic", top_color: "#d8443a", pants_color: "#3a5a8a", shoes_color: "#ece4d0" },
  robot: { top: "colorblock", pants: "track", shoes: "boots", back: "backpack", held: "melon", top_color: "#ee8a2a", pants_color: "#4a3a6a", shoes_color: "#3a3a44" },
};
export function classLook(a: Appearance, classId: string): Appearance {
  const o = CLASS_OUTFITS[classId];
  if (!o) return a;
  return {
    archetype: a.archetype,
    colors: { ...a.colors, top: o.top_color, pants: o.pants_color, shoes: o.shoes_color },
    layers: { ...a.layers, top: o.top, pants: o.pants, shoes: o.shoes, back: o.back, held: o.held },
  };
}
