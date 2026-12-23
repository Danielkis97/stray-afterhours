// The figures of the open world: the look a player builds in the editor, and every look of the people of the town, painted
// as lit anime figures of the same family as the fighters (gfx/hero). This file puts a figure together from its parts and
// keeps the finished pictures; what there is to wear lives in walker_wear, walker_props, walker_hair and walker_head, how
// they move in walker_pose, the painter itself in walker_rig.
// A picture costs about a millisecond, so none is made before it is needed and only a few are made in one game frame:
// until the right one is there, the figure shows the nearest one it already has.
import { Lit, PITCH } from "./walker_rig";
import { bones, BUILDS, canon, LEG, LOOP, rideBones, STANCES, WANIMS, wpose, type Bones, type WAnim, type WPose } from "./walker_pose";
import { type Ctx, type Look, type Skin, HASH, skinMats, hand } from "./walker_parts";
import { skull, ears, tail, faceWear } from "./walker_head";
import { face, smallWear } from "./walker_face";
import { bigFace, bigWear } from "./walker_bigface";
import { hair, veiled } from "./walker_hair";
import { TOPS, PANTS, SHOES, NECK } from "./walker_wear";
import { BACK, HATS, HELD, apron, hatFlags, held } from "./walker_props";
import type { RidePose, View } from "./avatar";
import type { Pix } from "./pixel";
export { BACK, HATS, HELD, TOPS, PANTS, SHOES, NECK, STANCES, WANIMS };
export { HAIR_OPTIONS } from "./walker_hair";
export type { WAnim, WPose, Look };

/** Size of a picture and the point between the soles in it. */
export const WK_W = 84, WK_H = 90, WK_X = 42, WK_FOOT = 81;
/** The same for the poses on the board: more room, because the arms fly. */
export const WR_W = 104, WR_H = 94, WR_X = 52, WR_FOOT = 77;
/** From the soles to the crown, and to the tips of the ears: where name tags and bubbles begin. */
export const WK_HEAD = 52, WK_TOP = 63;
/** How high the water stands on somebody who bathes: up to the shoulders. */
export const WK_WATER = 22;

const skins = new Map<string, Skin>();
function skinFor(a: Look): Skin {
  const k = JSON.stringify([a.archetype, a.colors, a.layers.hair]); let s = skins.get(k);
  if (!s) { if (skins.size > 90) skins.delete(skins.keys().next().value!); skins.set(k, (s = skinMats(a))); }
  return s;
}
const lits = new Map<number, Lit>();
const litFor = (w: number, h: number) => { let l = lits.get(w * 1000 + h); if (!l) lits.set(w * 1000 + h, (l = new Lit(w, h))); return l; };

/** Paints a look on a posed skeleton. tip: the whole figure lies on its back (radians); zoom: how much larger than in the world (busts). */
export function paintBones(a: Look, bn: Bones, w: number, h: number, ox: number, oy: number, tip = 0, line?: number, zoom = 1): Pix {
  const g = litFor(w, h), sk = skinFor(a); g.reset(ox, oy, sk.list, zoom); if (tip) g.turn(tip);
  const T = bn.B.torso, L = a.layers, hat = hatFlags(L.headwear), c: Ctx = { ...bn, g, M: sk.ix, look: a, kind: a.archetype, C: a.colors, L, sleeve: 0, hat, prof: () => [4, 3] };
  const { B } = c;
  c.prof = (b) => { const k = b / T, w0 = k < 0 ? 4.1 : k < 0.36 ? 4.1 + (3.7 * B.waist - 4.1) * (k / 0.36) : k < 0.74 ? 3.7 * B.waist + (4.9 - 3.7 * B.waist) * ((k - 0.36) / 0.38) : k < 0.92 ? 4.9 : 4.9 - (k - 0.92) * 22; return w0 <= 0.6 ? [0, 0] : [w0 * B.w, w0 * 0.74 * B.d]; };
  tail(c); (PANTS[L.pants] ?? PANTS.jeans).paint(c); (SHOES[L.shoes] ?? SHOES.sneakers).paint(c); (TOPS[L.top] ?? TOPS.hoodie).paint(c);
  if (L.apron) apron(c);
  (BACK[L.back] ?? BACK.none).paint(c); (NECK[L.neck] ?? NECK.none).paint(c);
  for (const s of [0, 1]) { g.begin(0.4); hand(c, s); }
  // The face is set last, on skin and strands alike, so both eyes stay clear whatever the hair does.
  const lo = g.partNow + 2; skull(c); const hi = g.partNow; ears(c, hat.ears); hair(c); g.lo = lo; if (veiled(L.hair)) g.hi = hi; if (zoom > 1) bigFace(c); else face(c); g.hi = 1e9; faceWear(c); if (zoom > 1) bigWear(c); else smallWear(c); g.lo = 0;
  (HATS[L.headwear] ?? HATS.none).paint(c); held(c, L.held);
  const p = g.render("#7aa2ff", 0.5);
  if (line !== undefined) p.data.fill(0, Math.max(0, line) * w); // under water
  return p;
}
export const buildOf = (a: Look) => BUILDS[a.layers.build] ?? BUILDS.slim;
/** Everybody has a way to stand. Who did not choose one gets the one that goes with the rest. */
export function stanceOf(a: Look): string {
  if (a.layers.stance && STANCES[a.layers.stance]) return a.layers.stance;
  const k = a.colors.fur + a.colors.top + a.layers.hair + a.layers.top; let n = 7; for (let i = 0; i < k.length; i++) n = (n * 31 + k.charCodeAt(i)) % 9973;
  return ["easy", "hip", "pockets", "ready", "hip"][Math.floor(HASH(n) * 5)];
}
/** Arms that hold something keep holding it; they only swing a little with the step. */
export function hold(p: WPose, a: Look, anim: WAnim): WPose {
  const it = HELD[a.layers.held]; if (!it?.pose || anim === "cast" || anim === "hurt" || anim === "cheer" || anim === "dance" || anim === "soak") return p;
  const o: WPose = { ...p, ...it.pose }, k = 0.16;
  o.az = (it.pose.az ?? 0) + ((p.az ?? 0.7) - 0.7) * k; o.ay = (it.pose.ay ?? 0) + (anim === "idle" ? -0.4 * (p.br ?? 0) : 0);
  if (anim === "wave" || anim === "gesture") for (const q of ["bx", "by", "bz", "box", "boy", "boz"]) o[q] = p[q];
  return o;
}
/** What depends on who does it and from where one looks: how deep somebody sits, and a wave that is not hidden behind the head. */
export function settle(p: WPose, a: Look, view: View, anim: WAnim, seat?: number) {
  if (anim === "sit" && seat !== undefined) p.py = ((buildOf(a).leg - seat - 1.6) * LEG) / buildOf(a).leg; else if (anim === "ground") p.py = ((buildOf(a).leg - 2.6) * LEG) / buildOf(a).leg;
  if (anim === "wave" && view === "side") { p.bz = 7.4; p.by = -8.4; }
}
/** How long the painter may still work in this frame of the game (for whoever paints figures without `figure`). */
export const mayPaintNow = () => mayPaint(performance.now());
export const paintedFor = (ms: number) => { spent += ms; };
/** A free pose: everything the animations do not have (the people at work, gfx/folkart). */
export const paintPose = (a: Look, view: View, p: WPose, line?: number): Pix => paintBones(a, bones(p, buildOf(a), view), WK_W, WK_H, WK_X, WK_FOOT, 0, line);
/** One picture of an animation. seat: how high the seat is that somebody sits on; gust: wind across the picture (see windOn). */
export function paintWalker(a: Look, view: View, anim: WAnim, i: number, seat?: number, gust = 0): Pix {
  const p = hold(wpose(anim, i, a.layers.held !== "none" && a.layers.held ? "easy" : stanceOf(a)), a, anim);
  settle(p, a, view, anim, seat); if (gust) p.gust = gust;
  return paintPose(a, view, p, anim === "soak" ? WK_FOOT - WK_WATER : undefined);
}
/** The figure in a pose of the board riders (written in the small old grid, see walker_pose rideBones). */
export function paintRider(a: Look, q: RidePose): Pix {
  if (!q.lying) return paintBones(a, rideBones(q, buildOf(a)), WR_W, WR_H, WR_X, WR_FOOT);
  // On its back in the street: a leaping figure tipped over, head to the left.
  return paintBones(a, bones({ py: 2, lean: 0.12, nod: 0.25, ax: 5, ay: -2, az: 3, aox: 1, bx: 5, by: 1, bz: 3, box: 1, fx: 3, fz: 6, fy: 3, gx: 3.4, gz: 3, gy: 0.6, eye: 2, mo: 1, wind: -0.6, tail: 1, t: 1 }, buildOf(a), "side"), WR_W, WR_H, WR_X + 22, WR_FOOT - 7, -Math.PI / 2);
}

// ---------------------------------------------------------------- the finished pictures
type Sheet = { got: Map<string, (HTMLCanvasElement | undefined)[]>; any: HTMLCanvasElement | null; at: number };
const byLook = new WeakMap<Look, Sheet>(), sheets = new Map<string, Sheet>();
export const lookKey = (a: Look) => JSON.stringify([a.archetype, a.colors, a.layers]);
function sheetOf(a: Look): Sheet {
  let s = byLook.get(a); if (s) return s;
  const k = lookKey(a); s = sheets.get(k);
  if (!s) {
    if (sheets.size > 110) for (const [n] of [...sheets].sort((x, y) => x[1].at - y[1].at).slice(0, 30)) sheets.delete(n);
    sheets.set(k, (s = { got: new Map(), any: null, at: 0 }));
  }
  byLook.set(a, s); return s;
}
/** How long the painter may work in one game frame, and what it has used. */
const BUDGET = 2.4; let spent = 0, frame0 = -1;
function mayPaint(now: number) { if (now - frame0 > 9) { frame0 = now; spent = 0; } return spent < BUDGET; }
function make(a: Look, s: Sheet, set: (HTMLCanvasElement | undefined)[], view: View, anim: WAnim, i: number, seat?: number, gust = 0) {
  const t = performance.now(), im = paintWalker(a, view, anim, i, seat, gust).canvas(); set[i] = im; s.any ??= im; spent += performance.now() - t; return im;
}
const setOf = (s: Sheet, view: View, anim: WAnim, seat?: number, gust = 0) => { const k = view + anim + (seat ?? "") + (gust ? "w" + gust : ""); let set = s.got.get(k); if (!set) s.got.set(k, (set = [])); return set; };
/** The picture for right now: the right one, or the nearest one that is ready while the right one waits its turn. */
export function figure(a: Look, view: View, anim: WAnim, i: number, seat?: number, gust = 0): HTMLCanvasElement | null {
  const now = performance.now(), n = WANIMS[anim].n, s = sheetOf(a), set = setOf(s, view, anim, seat, gust); i = canon(anim, ((i % n) + n) % n); s.at = now;
  if (set[i]) return set[i]!;
  if (mayPaint(now)) return make(a, s, set, view, anim, i, seat, gust);
  if (gust) { const q = set[canon(anim, (i + n - 1) % n)] ?? setOf(s, view, anim, seat)[i]; if (q) return q; }
  for (let d = 1; d < n; d++) { const q = set[(i - d + n) % n] ?? set[(i + d) % n]; if (q) return q; }
  return setOf(s, view, "idle").find((q) => q) ?? s.any;
}
/** The picture an animation shows at time t (seconds since it began). Everybody runs at the same speed, so short legs take more steps. */
export function figureAt(a: Look, view: View, anim: WAnim, t: number, gust = 0): HTMLCanvasElement | null { const w = WANIMS[anim], i = Math.floor(t * w.fps * (anim === "run" ? LEG / buildOf(a).leg : 1)); return figure(a, view, anim, w.once ? Math.min(i, w.n - 1) : i, undefined, gust); }
/** The wind of the land on hair and cloth of somebody who stands still: 0 calm, 1 a breeze, 2 a gust; it blows to the left
 *  in the picture, so whoever is drawn mirrored gets it from the other side. It only changes from one breath to the next. */
const winds = new WeakMap<object, { g: number; k: number }>();
export function windOn(a: object, strength: number, flip: boolean, t: number): number {
  let s = winds.get(a); if (!s) winds.set(a, (s = { g: 0, k: -1 })); const k = Math.floor((t * WANIMS.idle.fps) / LOOP);
  if (k !== s.k) { s.k = k; const d = s.g * 0.05; s.g = strength > 0.66 - d ? 2 : strength > 0.3 - d ? 1 : 0; } return s.g ? (flip ? s.g : -s.g) : 0;
}
/** At once, whatever it costs: for the editor and for pictures that are kept elsewhere. */
export function figureNow(a: Look, view: View, anim: WAnim, i: number, seat?: number): HTMLCanvasElement { const s = sheetOf(a), set = setOf(s, view, anim, seat), n = WANIMS[anim].n; i = canon(anim, ((i % n) + n) % n); s.at = performance.now(); return set[i] ?? make(a, s, set, view, anim, i, seat); }
/** Paints ahead what a look will soon need, with what is left of the time of this frame. True when all is there. */
const SOON: [View, WAnim][] = [["front", "idle"], ["side", "run"], ["front", "run"], ["back", "run"], ["side", "idle"], ["back", "idle"], ["front", "gesture"], ["side", "sit"], ["front", "wave"], ["front", "dance"]];
export function warmFigure(a: Look, n = SOON.length): boolean {
  const s = sheetOf(a);
  for (let j = 0; j < n; j++) { const [v, an] = SOON[j], set = setOf(s, v, an); for (let q = 0; q < WANIMS[an].n; q++) { const i = canon(an, q); if (!set[i]) { if (!mayPaint(performance.now())) return false; make(a, s, set, v, an, i); } } }
  return true;
}
/** The middle between the hands in a picture: for what is put into them afterwards (gfx/spotart). */
export function handsAt(a: Look, view: View, anim: WAnim, i: number): [number, number] {
  const b = bones(hold(wpose(anim, i, "easy"), a, anim), buildOf(a), view); return [WK_X + (b.HA[0] + b.HB[0]) / 2, WK_FOOT + (b.HA[1] + b.HB[1]) / 2 + ((b.HA[2] + b.HB[2]) / 2) * PITCH];
}
