// What the figures of the open world are put together from: the colours of a look as lit materials, legs, arms, hands and
// the trunk, and small helpers for cloth, belts and things that hang loose. Clothes, hair, heads and props build on it.
import { mix, rgba } from "./pixel";
import { tones } from "./hero";
import type { Lit, Mat, Tex, V3 } from "./walker_rig";
import type { Bones } from "./walker_pose";

/** A look as the painter sees it: any string may stand in it, what is unknown falls back to the first option. */
export type Look = { archetype: string; colors: Record<string, string>; layers: Record<string, string> };
export type Skin = { list: Mat[]; ix: Record<string, number> };
export type Ctx = Bones & {
  g: Lit; M: Record<string, number>; look: Look; kind: string; C: Record<string, string>; L: Record<string, string>;
  /** Trunk outline at height b: half width and half depth, with whatever is worn on it. */
  prof: (b: number) => [number, number];
  /** Clothes made the sleeves this much thicker. */
  sleeve: number;
  hat: { flat: boolean; hood?: boolean; ears: "up" | "side" | "hide" };
};
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// ---------------------------------------------------------------- colours
const lum = (c: string) => { const v = rgba(c); return ((v & 255) * 0.3 + ((v >>> 8) & 255) * 0.59 + ((v >>> 16) & 255) * 0.11) / 255; };
/** Skin that suits a coat of fur, for looks that were saved before one could choose it. */
const FROM_FUR: Record<string, string> = {
  "#78d2ad": "#f2c09a", "#5f6678": "#d8976a", "#ebe8f2": "#f6d4c4", "#82c48e": "#a8d8a0", "#acd04a": "#c8dc84", "#e8a840": "#f0b88c", "#c87a5a": "#c98a62", "#8a6a9a": "#e8b49c", "#5a8ad8": "#eebc98", "#d86a8a": "#f4c8a8", "#3a3a48": "#a0644a", "#f0d8b0": "#f4d0a8",
};
export function skinOf(a: Look): string {
  if (a.colors.skin) return a.colors.skin;
  if (a.archetype === "smooth" || a.archetype === "robot") return a.colors.fur;
  const f = FROM_FUR[a.colors.fur]; if (f) return f;
  const l = lum(a.colors.fur); return l < 0.24 ? "#b0744e" : l < 0.5 ? "#d8976a" : l < 0.75 ? "#eebc98" : "#f6d4c4";
}
/** The same colour as bright as it gets: what a highlight on it should look like. */
export const vivid = (c: string) => { const v = rgba(c), q = [v & 255, (v >>> 8) & 255, (v >>> 16) & 255], k = 255 / Math.max(1, ...q); return "#" + q.map((x) => Math.min(255, Math.round(x * k)).toString(16).padStart(2, "0")).join(""); };
const SHADE = "#1a1040";
const ramp = (c: string, dark = SHADE, light = "#fff3d8", d = 0.8, l = 0.5) => tones(c, dark, light, d, l).map(rgba);
/** Cloth: very dark colours keep some light in them so folds and edges stay readable at night. */
const cloth = (c: string, l = 0.44) => { const k = lum(c), b = k < 0.2 ? mix(c, "#7474b0", 0.3 - k * 0.8) : c; return ramp(b, k > 0.6 ? "#3a3064" : "#0e0a26", k < 0.3 ? "#ccd0ff" : "#fff2d8", k > 0.6 ? 0.74 : 0.78, k < 0.25 ? l + 0.12 : l); };

export function skinMats(a: Look): Skin {
  const list: Mat[] = [], ix: Record<string, number> = {}, C = a.colors, sk = skinOf(a);
  const m = (name: string, r: number[], spec = 0, calm?: number) => { list.push({ ramp: r, spec, calm }); ix[name] = list.length; };
  const fur = C.fur, hair = a.layers.hair === "none" || !C.hair ? fur : C.hair, dk = lum(sk) < 0.4;
  m("skin", ramp(sk, mix("#5a1c48", mix(sk, "#20103a", 0.7), 0.35), "#fff6ea", 0.7, dk ? 0.4 : 0.52), 0, 0.6);
  m("fur", ramp(fur, "#24103e", "#fff6dc", 0.78, 0.5)); m("fur2", ramp(mix(fur, "#fff4e4", 0.62), "#4a3464", "#ffffff", 0.7, 0.5)); m("furd", ramp(mix(fur, "#1c1030", 0.5), "#0c0620", "#e8d0ff", 0.8, 0.35));
  m("inner", ramp(mix("#f08aa8", sk, 0.2), "#4a1a40", "#ffe4ec"));
  const hs = lum(hair) > 0.6 ? 0.68 : 0.8, hd = lum(hair) > 0.6 ? "#4a3a82" : "#1a0830", hl = lum(hair) < 0.2 ? "#a898f0" : mix(vivid(hair), "#fffbe0", 0.45);
  m("hair", [mix(hair, hd, hs), mix(hair, hd, hs * 0.66), mix(hair, hd, hs * 0.36), hair, mix(hair, hl, 0.36), mix(hair, hl, 0.86)].map(rgba)); m("stub", ramp(mix(mix(hair, "#1a1030", 0.3), sk, 0.24), "#1a0830", "#fff0e0", 0.7, 0.3));
  m("top", cloth(C.top)); m("topd", cloth(mix(C.top, "#0c0a20", 0.42))); m("topl", cloth(mix(C.top, "#fff2e0", 0.4)));
  m("lea", cloth(C.top, 0.6), 3); m("puff", cloth(C.top, 0.55), 1);
  m("pants", cloth(C.pants, 0.4)); m("pantsd", cloth(mix(C.pants, "#0c0a20", 0.4), 0.36)); m("pantsl", cloth(mix(C.pants, "#f0e8ff", 0.3))); m("plea", cloth(C.pants, 0.6), 3);
  m("shoe", cloth(C.shoes, 0.5), 1); m("shoed", cloth(mix(C.shoes, "#14101e", 0.42), 0.42)); m("sole", ramp(lum(C.shoes) > 0.6 ? "#b8b0c8" : "#e4ded4", "#2a2440", "#ffffff"));
  m("acc", ramp(C.accent, "#2a0a3a", "#fff8e0", 0.8, 0.5)); m("accd", ramp(mix(C.accent, "#1a0a30", 0.4), "#14062a", "#ffe8d0", 0.8, 0.42)); m("accm", ramp(C.accent, "#2a0a3a", "#ffffff", 0.8, 0.6), 4);
  m("white", ramp("#f2ede4", "#3e3664", "#ffffff", 0.7, 0.5)); m("cream", ramp("#ecdcc0", "#4a3450", "#fffaf0", 0.72, 0.5)); m("dark", ramp("#2a2638", "#06040e", "#a8a0d0", 0.8, 0.42)); m("ink", ramp("#1a1624", "#020106", "#7a749a", 0.8, 0.4), 2);
  m("gold", ramp("#f0bc3c", "#5a2414", "#fffbe0", 0.8, 0.6), 4); m("steel", ramp("#a4acc4", "#1c1e3a", "#ffffff", 0.8, 0.7), 5); m("lea2", ramp("#7a4c30", "#1c0c1c", "#f0c090", 0.8, 0.5), 1); m("lea3", ramp("#4a3230", "#100814", "#d0a088", 0.8, 0.44), 1);
  m("wood", ramp("#b07a44", "#3a1a20", "#ffe2a8", 0.8, 0.5)); m("straw", ramp("#dcb060", "#5a2e24", "#fff2b8", 0.78, 0.5)); m("red", ramp("#e04038", "#4a0a2c", "#ffc0a0", 0.8, 0.5)); m("green", ramp("#4a9a4a", "#10283a", "#d8ffa8", 0.8, 0.5)); m("yellow", ramp("#f8d030", "#6a3a10", "#fffbd8", 0.78, 0.5));
  m("glass", ramp("#34507a", "#0a0e22", "#e0f4ff", 0.84, 0.75), 6); m("shade", ramp("#1c1a2c", "#050410", "#8a9ae0", 0.8, 0.6), 5); m("pink", ramp("#ff9ac4", "#5a1a50", "#fff0f8", 0.76, 0.5)); m("blue", ramp("#4a90d8", "#10184a", "#e0f6ff", 0.8, 0.5)); m("bone", ramp("#f0e4c8", "#4a3048", "#ffffff", 0.74, 0.5)); m("fluff", ramp("#fff6ea", "#6a5a90", "#ffffff", 0.6, 0.5));
  m("eye", ramp(C.eyes, "#0e0a26", "#ffffff"), 6);
  return { list, ix };
}

// ---------------------------------------------------------------- body
export function hand(c: Ctx, side: number, r = 1.75, mat?: number) {
  const h = side ? c.HB : c.HA, e = side ? c.EB : c.EA, L = c.L.hands, { g, M } = c, m = mat ?? (L === "gloves" ? M.dark : L === "claws" ? M.furd : M.skin), k = c.B.armR / 1.8, d = Math.hypot(h[0] - e[0], h[1] - e[1], h[2] - e[2]) || 1, u: V3 = [(h[0] - e[0]) / d, (h[1] - e[1]) / d, (h[2] - e[2]) / d];
  g.limb(add(h, u, -0.6), add(h, u, 0.9), r * k, r * k * 0.86, m, L === "fingerless" ? (_a, t) => (t < 0.62 ? M.dark : 0) : undefined);
  if (L === "claws") g.dot(add(h, u, 3), { make: true, mat: M.bone });
}
/** One arm in its sleeve; t of the texture runs 0..1 over the upper arm and 1..2 over the forearm. */
export function arm(c: Ctx, side: number, up: number, fore: number, r: number, tex?: (a: number, t: number) => number, rf = r) {
  const { g } = c, s = side ? c.SB : c.SA, e = side ? c.EB : c.EA, h = side ? c.HB : c.HA;
  g.begin(0.2); g.limb(s, e, r + 0.35, r, up, tex && ((a, t, q) => { void q; return tex(a, t); }));
  g.limb(e, lerp(e, h, 0.92), r, rf - 0.15, fore, tex && ((a, t) => tex(a, 1 + t)));
}
export function leg(c: Ctx, side: number, up: number, shin: number, r: number, tex?: (a: number, t: number, side: number) => number, rk = r, ra = r - 0.35) {
  const { g } = c, h = side ? c.LB : c.LA, k = side ? c.KB : c.KA, a = side ? c.FB : c.FA;
  g.begin(0); g.limb(h, k, r + 0.45, rk, up, tex && ((x, t) => tex(x, t, side)));
  g.limb(k, [a[0], a[1] - 0.4, a[2]], rk, ra, shin, tex && ((x, t) => tex(x, 1 + t, side)));
}
/** Heel to toe. */
export function shoe(c: Ctx, side: number, o: { mat: number; len?: number; r?: number; toe?: number; sole?: number; thick?: number; tex?: Tex }) {
  const { g } = c, f = side ? c.FB : c.FA, d = side ? c.toeB : c.toeA, n = (o.len ?? 3.5) + 0.7, r = (o.r ?? 1.85) + 0.35;
  g.begin(0.3);
  const heel = add(f, d, -0.9), tip = add([f[0], f[1] + 0.25, f[2]], d, n), th = o.thick ?? 0.5;
  g.limb(heel, tip, r, r * (o.toe ?? 0.9), o.mat, o.tex ?? (o.sole ? (_a, _t, s) => (s.dy > th ? o.sole! : 0) : undefined));
}
/** The angle on the body of something at a sideways distance x from its middle line (for textures given in pixels). */
export const across = (a: number, w: number) => Math.sin(a) * w;

// ---------------------------------------------------------------- things that hang and wrap
/** A ribbon, a scarf end, a tail: short bones, each one a little further round. dir: first direction (picture space). */
export function chain(c: Ctx, p: V3, d: V3, n: number, seg: number, r0: number, r1: number, mat: number | ((i: number) => number), bend: (i: number, d: V3) => V3, tex?: Tex): V3[] {
  const pts: V3[] = [p];
  for (let i = 0; i < n; i++) {
    const l = Math.hypot(...d) || 1, q: V3 = [p[0] + (d[0] / l) * seg, p[1] + (d[1] / l) * seg, p[2] + (d[2] / l) * seg];
    if (q[1] > -1) q[1] = -1;
    c.g.limb(p, q, r0 + (r1 - r0) * (i / n), r0 + (r1 - r0) * ((i + 1) / n), typeof mat === "number" ? mat : mat(i), tex);
    p = q; pts.push(p); d = add([d[0] / l, d[1] / l, d[2] / l], bend(i, d));
  }
  return pts;
}
/** A belt round the trunk at height b. */
export function belt(c: Ctx, b: number, mat: number, h = 1.3, o: { buckle?: number; slant?: number; grow?: number; tex?: Tex } = {}) {
  const { g } = c, k = o.grow ?? 0.35, sl = o.slant ?? 0, e = h + 1.2; g.begin(0.5);
  const q0 = c.prof(b), w: [number, number] = [q0[0] + k, q0[1] + k];
  g.lathe(c.tp(0, b - e, 0), c.tp(0, b + e, 0), () => w, c.yaw, c.yaw, mat, (a, y, s) => { const m = y - e - sl * Math.sin(a); return m < -h || m > h ? -1 : o.tex ? o.tex(a, m, s) : 0; });
  if (o.buckle) { const q = c.tp(0, b, c.prof(b)[1] + k + 0.6); if (facing(c, 0) > 0.1) { const v = c.g.at(q); for (let j = -1; j <= 0; j++) for (let i = -1; i <= 1; i++) g.px(v[0] + i, v[1] + j, q[2] + 1.5, { mat: o.buckle, make: true }); } }
}
/** How much a place at angle a of the trunk looks at us: 1 straight, 0 at the edge, below that it is hidden. */
export const facing = (c: Ctx, a: number) => Math.cos(a) * Math.cos(c.yaw) - Math.sin(a) * Math.sin(c.yaw);
/** A place on the surface of the trunk (angle a, height b, that far out). */
export function onBody(c: Ctx, a: number, b: number, out = 0.4): V3 { const [w, d] = c.prof(b); return c.tp(Math.sin(a) * (w + out), b, Math.cos(a) * (d + out)); }
/** A cuff or a turned edge round a limb, between t0 and t1 of the way from p to q. */
export function cuff(c: Ctx, p: V3, q: V3, t0: number, t1: number, r: number, mat: number, lift = 0.5) { c.g.begin(lift); c.g.limb(lerp(p, q, t0), lerp(p, q, t1), r, r, mat, undefined, 0.8, 0.5); }
export const HASH = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
