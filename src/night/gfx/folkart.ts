// How the people of the open world look while they do what they do (who they are: data/folk.ts, how they move: game/folk.ts).
// They are figures of the same painter as the players (gfx/walker), dressed by hand in gfx/walker_folk. Here is what the
// painter's own animations do not have: every kind of work, as poses of the skeleton, with the tool in the hands and the
// little things that fly about while one works. A picture is painted once, when it is really needed.
import { Pix } from "./pixel";
import type { V3 } from "./walker_rig";
import { bones, canon, LEG, rideBones, strideFps, wpose, type Bones, type Build, type WPose } from "./walker_pose";
import { buildOf, hold as holding, HELD, mayPaintNow, paintBones, paintedFor, settle, stanceOf, WK_FOOT, WK_H, WK_HEAD, WK_W, WK_X, type Look } from "./walker";
import { shaft } from "./walker_props";
import { FOLK_LOOKS } from "./walker_folk";
import type { View } from "./avatar";
import type { Act, FolkDef, Hold } from "../data/folk";

export const FOLK_W = WK_W, FOLK_H = WK_H, FOLK_X = WK_X, FOLK_FOOT = WK_FOOT;
/** From the feet to the top of the head: where names, speech and little signs over somebody begin. */
export const HEAD = WK_HEAD, KID_HEAD = 38;
export type Move = Act | "walk" | "wave" | "hop" | "ground" | "ride";
/** Pictures of each movement and how many of them a second. */
export const MOVES: Record<Move, [frames: number, fps: number]> = {
  stand: [48, 5], wait: [48, 4], walk: [10, 13], wave: [6, 9], hop: [1, 1], ride: [4, 5], sit: [24, 4], ground: [24, 4], sweep: [8, 8], dig: [8, 6], tap: [6, 8], water: [6, 7], write: [8, 6], listen: [8, 3], warm: [8, 5], gaze: [48, 4],
  serve: [8, 5], light: [8, 4], glide: [8, 6], trick: [8, 6], conduct: [8, 7], pick: [8, 5], dust: [6, 10], play: [8, 8], spray: [4, 8], build: [8, 6], lay: [6, 4], knit: [8, 8], throw: [8, 6], whisper: [8, 4], paint: [8, 6], wash: [8, 7], hang: [6, 4],
};
/** Whoever is in a hurry runs; and everybody's steps are as fast as they get along, so that no foot slides. */
const legOf = (d: FolkDef) => buildOf(FOLK_LOOKS[d.id]).leg, runs = (d: FolkDef) => (d.speed ?? 34) > 56 * Math.sqrt(legOf(d) / LEG);
export const walkFps = (d: FolkDef) => strideFps(runs(d) ? "run" : "walk", d.speed ?? 34, legOf(d));

const TAU = Math.PI * 2, mixTo = (a: number, b: number, t: number) => a + (b - a) * t;
type Air = (px: Pix, at: (v: V3) => [number, number], bn: Bones) => void;
type Shot = { p: WPose; held: string; air?: Air };
/** Puts hand B on the tool that hand A holds, d pixels along it. */
function both(p: WPose, B: Build, d: number, x = 0.05, z = 0.1): WPose {
  const t = shaft(p, x, z), k = B.arm / 13; p.bx = (-2 * B.shW - p.ax * k + t[0] * d) / k; p.by = p.ay + (t[1] * d) / k; p.bz = p.az + (t[2] * d) / k; p.box = 0.9; p.boy = 0.5; p.boz = -0.5; return p;
}
/** On one knee, the hands near the ground. */
const KNEEL: WPose = { px: 0, side: 0, twist: 0, tilt: 0, py: 8.6, pz: -1, lean: 0.42, nod: 0.2, fx: 2.6, fz: 4.6, fa: 0, gx: 3, gz: -6.4, gy: 0.4, ga: 0.9, fkx: 0.5, gkx: 0.5, ax: -1.4, ay: 8.4, az: 6.4, aox: 1, aoz: -0.4, bx: -1.4, by: 8.6, bz: 6.6, box: 1, boz: -0.4 };
const dots = (px: Pix, q: [number, number], l: [number, number, string][]) => { for (const [x, y, c] of l) px.set(Math.round(q[0]) + x, Math.round(q[1]) + y, c); };

/** The pose for one picture. */
function shot(a: Look, m: Move, f: number, view: View, h: Hold, d: FolkDef, seat: number): Shot {
  const B = buildOf(a), n = MOVES[m][0], u = f / n, s = Math.sin(u * TAU), c = Math.cos(u * TAU), idle = (st = stanceOf(a)) => wpose("idle", f, st);
  const keep = (p: WPose, an: "idle" | "walk" | "sit" = "idle") => (h === "none" ? p : holding(p, { ...a, layers: { ...a.layers, held: h } }, an)), calm = h === "none" ? stanceOf(a) : "easy";
  /** Work: both feet apart, weight in the middle. */
  const work = (o: WPose): WPose => ({ ...idle("easy"), px: 0, side: 0, twist: 0, tilt: 0, fx: 3.4, fz: 2.6, gx: 3.4, gz: -2.4, fo: 0.3, go: 0.5, ...o });
  switch (m) {
    case "walk": return { p: keep(wpose(runs(d) ? "run" : "walk", f), "walk"), held: h };
    case "wave": { const p = wpose("wave", f); settle(p, a, view, "wave"); return { p, held: "none" }; }
    case "hop": return { p: { ...wpose("cheer", 1), py: -1, fy: 5, gy: 3.4, ax: 6, ay: -6, bx: 6.4, by: -4, eye: 2, mo: 1, ear: 1.4, wind: -1.2 }, held: "none" };
    case "trick": return { p: keep({ ...idle("ready"), hyaw: 0.12 * s }), held: h };
    case "stand": return { p: keep(idle(calm)), held: h };
    case "wait": return { p: keep({ ...idle(h === "none" && !["crossed", "pockets"].includes(calm) ? (d.id.length % 2 ? "crossed" : "pockets") : calm), hyaw: 0.34 * Math.sin(u * TAU), nod: 0.04 }), held: h };
    case "serve": { const k = 0.5 - 0.5 * c, p = keep(idle("easy")); return { p: { ...p, az: p.az + 2 * k, ay: p.ay - 0.8 * k, lean: 0.05 + 0.09 * k, nod: 0.08 * k, eye: f > 3 && f < 7 ? 3 : 0, blink: 0 }, held: h }; }
    case "sit": case "ground": case "knit": {
      const low = !seat, p = wpose(low ? "ground" : "sit", f); settle(p, a, view, low ? "ground" : "sit", seat || undefined); const th = m === "knit" ? "needles" : h === "case" || h === "can" || h === "oilcan" ? "none" : h;
      const it = HELD[th]; if (it?.pose) for (const q of Object.keys(it.pose)) p[q] = it.pose[q]; if (th !== "none") { p.nod = 0.16; p.ay = Math.min(p.ay, 7.2); }
      if (m === "knit") { const j = f & 1; p.ay = 6.4 + j; p.by = 7.4 - j; p.eye = f > 4 ? 3 : 0; p.blink = 0; } else if (th === "book") p.hyaw = 0.1 * s;
      return { p, held: th };
    }
    case "sweep": { const p = both(work({ py: 1, lean: 0.18, twist: -0.24 * s, side: 0.05 * s, nod: 0.12, hyaw: 0.14 * s, ax: -2.6, ay: 7.4, az: 5.4 + 1.6 * s, aox: 1, aoz: -0.3, tx: view === "side" ? 0 : 0.5 * s, tz: 0.3 + 0.42 * s, swx: s, tail: s }), B, -6.4); return { p, held: "broom", air: f > 0 && f < 4 ? (px, at, bn) => { const t = bn.dir(...shaft(p)), q = at([bn.HA[0] + t[0] * 16, bn.HA[1] + t[1] * 16, bn.HA[2] + t[2] * 16]); dots(px, q, [[4 + f, -1 - f, "#e8dcc8a0"], [2 + f * 2, 0, "#e8dcc880"], [7 + f, -f, "#e8dcc860"]]); } : undefined }; }
    case "dig": {
      const [py, lean, ay, az, tx, ty, tz] = [[1, 0.2, 5.4, 5.6, 0, 0, 0.45], [3, 0.42, 8.4, 6.4, 0, 0, 0.25], [3.6, 0.5, 10, 6.6, 0, 0, 0.18], [3.2, 0.36, 9, 6.6, 0, 0, 0.9], [1.6, 0.2, 6, 7.4, 0, -0.3, 1.4], [0.4, 0, 2.4, 8, 0, -1.1, 1.8], [0.4, 0.04, 3.4, 7, 0, -0.7, 1.5], [0.8, 0.12, 5, 6, 0, -0.2, 0.9]][f];
      const p = both(work({ py, lean, ax: -1.6, ay, az, tx, ty, tz, nod: 0.06 + lean * 0.3, mo: f === 5 ? 1 : 0, swx: f === 5 ? -1 : 0.4, fz: 4, gz: -3.4 }), B, -7);
      return { p, held: "shovel", air: f === 1 || f === 2 ? undefined : (px, at, bn) => { const t = bn.dir(...shaft(p)), q = at([bn.HA[0] + t[0] * 10, bn.HA[1] + t[1] * 10 - 1.6, bn.HA[2] + t[2] * 10]); if (f === 3 || f === 4) dots(px, q, [[0, -1, "#6a4a34"], [1, -1, "#8a6444"], [2, -1, "#6a4a34"], [1, -2, "#a87c54"], [-1, 0, "#4a3426"]]); else if (f > 4) { const j = f - 5; dots(px, q, [[4 + j * 4, -5 + j * j * 3, "#8a6444"], [6 + j * 4, -7 + j * j * 3, "#6a4a34"], [2 + j * 5, -8 + j * j * 4, "#a87c54"], [8 + j * 3, -3 + j * j * 4, "#6a4a34"]]); } } };
    }
    case "tap": {
      const t = HELD[h] && h !== "none" ? h : "wrench", [ay, az, lean] = [[-3.4, 3.4, 0.04], [-5, 2.4, 0], [4.4, 8.6, 0.26], [4.8, 8.4, 0.26], [2.6, 7, 0.16], [-0.6, 5, 0.08]][f];
      return { p: work({ py: 1 + lean * 4, lean, ax: -0.6, ay, az, aox: 1, aoy: 0.7, aoz: -0.4, bx: 1, by: 8.6, bz: 4, box: 1.2, boz: -0.6, twist: f < 2 ? 0.22 : -0.16, nod: 0.12, blink: f === 2 ? 1 : 0, t: f }), held: t, air: f === 2 || f === 3 ? (px, at, bn) => { const g = bn.dir(0, -4, 5), q = at([bn.HA[0] + g[0], bn.HA[1] + g[1], bn.HA[2] + g[2]]), j = f - 1; dots(px, q, [[0, 0, "#fffbe0"], [j * 2, -j * 2, "#ffe07a"], [-j, -j * 3, "#ffd25c"], [j * 3, j, "#ffb45a"], [-j * 2, j, "#ffb45a"], [1, -j * 4, "#ff8a3a"]]); } : undefined };
    }
    case "water": {
      if (h === "baton") { const p = both(work({ py: 1.2 + 0.3 * s, lean: 0.24, nod: 0.16, ax: -2 + 1.6 * c, ay: 6.4, az: 6.2 + 1.4 * s, tx: 0.16 * c, tz: 0.2 + 0.2 * s }), B, -4.4); return { p, held: "stick" }; }
      const p = work({ py: 1, lean: 0.18, nod: 0.18, ax: 0.8, ay: 5.6 + 0.5 * s, az: 7.6, aox: 1, aoy: 0.6, bx: 1, by: 8.6, bz: 1.4, box: 1.4, boz: -0.7 });
      return { p, held: "can", air: (px, at, bn) => { for (let i = 0; i < 9; i++) { const j = (i * 3 + f) % 14, g = bn.dir(((i % 3) - 1) * 0.8, 2.2 + j * 1.15, 7 + j * 0.24 + (i % 2) * 0.8), q = at([bn.HA[0] + g[0], bn.HA[1] + g[1], bn.HA[2] + g[2]]); if (q[1] < WK_FOOT + 3) dots(px, q, [[0, 0, i % 3 ? "#a8dcff" : "#f0fbff"], [0, 1, "#6ab4f0b0"]]); } } };
    }
    case "write": return { p: { ...idle("easy"), hyaw: 0.05, nod: f === 6 ? -0.02 : 0.2, ax: -3.4 + 0.7 * Math.sin(u * TAU * 2), ay: 4.6 + 0.4 * Math.cos(u * TAU * 2), az: 6.6, aox: 1.2, aoy: 0.7, aoz: -0.4, bx: -2, by: 6, bz: 6, box: 1.2, boy: 0.6, boz: -0.5, blink: f === 6 ? 1 : 0 }, held: "notebook" };
    case "listen": { const t = h === "shell" ? "shell" : "trumpet", pose = HELD.trumpet.pose!; return { p: { ...idle("easy"), ...pose, ...(t === "shell" ? { ax: 2.4, ay: -5.4, az: 2.2 } : {}), tilt: -0.1 - 0.03 * s, lean: 0.12, nod: 0.05, eye: f > 1 && f < 6 ? 3 : 0, blink: 0 }, held: t }; }
    case "warm": return { p: work({ py: 1.4, lean: 0.2, nod: 0.12, ax: -1.6 + 0.4 * s, ay: 4.8 + 0.4 * s, az: 9, bx: -1.6 - 0.4 * s, by: 4.8 - 0.4 * s, bz: 9, eye: f > 4 ? 3 : 0, blink: 0, wind: 0.2 }), held: "none" };
    case "gaze": return { p: { ...(h === "none" ? { ...idle("easy"), ax: -1.4, ay: 9.6, az: -3.4, aox: 1.2, aoz: -0.4, bx: -1.4, by: 9.4, bz: -3.4, box: 1.2, boz: -0.4 } : keep(idle("easy"))), nod: -0.2, hyaw: 0.1 * s }, held: h };
    case "light": { const p = both({ ...idle("easy"), side: 0, twist: 0, ax: -0.8, ay: 0.6 - 0.8 * s, az: 7, aox: 1, aoy: 0.6, nod: -0.24, tz: -0.42 }, B, 6.4, 0, 0); return { p, held: "pole" }; }
    case "glide": { // two long strokes, one with each leg
      const k = Math.sin(((f % 4) / 4) * Math.PI), l = f < 4, o = 3 + 5.6 * k;
      return { p: { ...wpose("walk", f), lean: 0.3 + 0.06 * k, py: 1.8 + 0.8 * (1 - k), px: l ? -0.8 : 0.8, side: (l ? 1 : -1) * 0.06 * k, twist: (l ? 1 : -1) * 0.2, fx: l ? 1.4 : 2.6 + k * 1.6, fz: l ? 2.4 : -o, fy: l ? 0 : 1.4 + 2.6 * k, fa: l ? 0 : 0.5 * k, gx: l ? 2.6 + k * 1.6 : 1.4, gz: l ? -o : 2.4, gy: l ? 1.4 + 2.6 * k : 0, ga: l ? 0.5 * k : 0, ax: 7.6, ay: 3.6 - (l ? 1.6 : 0) * k, az: l ? 3 : -3, aox: 0.4, aoy: 1, bx: 7.6, by: 3.6 - (l ? 0 : 1.6) * k, bz: l ? -3 : 3, box: 0.4, boy: 1, nod: -0.12, wind: 1.7, blink: 0, t: f }, held: "none",
        air: (px, at, bn) => { const q = at(l ? bn.FA : bn.FB); for (let i = 0; i < 9; i++) px.set(Math.round(q[0]) + 4 - i, Math.round(q[1]) + 3, i < 5 ? "#ffffff" : "#c8e8ffa0"); } };
    }
    case "conduct": { const k = Math.sin(u * TAU * 2), v = Math.cos(u * TAU * 2); return { p: { ...idle("easy"), side: 0.05 * s, tilt: 0.08 * s, py: 0.5 - 0.5 * v, ax: 3.4 + 2 * s, ay: -1.6 + 4.4 * k, az: 5.6, aox: 1.2, aoy: 0.7, aoz: -0.2, bx: 3.4 + 2 * s, by: -1.6 - 4.4 * k, bz: 5.6, box: 1.2, boy: 0.7, boz: -0.2, eye: f > 3 ? 3 : 0, blink: 0, mo: f === 2 ? 1 : 0, swx: s, tail: 1.4 * s, wind: 0.4 }, held: "baton" }; }
    case "pick": { const k = 0.5 - 0.5 * c; return { p: { ...idle("easy"), ...KNEEL, ay: 8.6 - 3 * k, az: 7.6 - 1.4 * k, by: 9.4, bz: 6.6, hyaw: 0.1 * s, nod: 0.24 - 0.1 * k, blink: f === 6 ? 1 : 0 }, held: "none" }; }
    case "build": return { p: { ...idle("easy"), ...KNEEL, ay: 8.4 + 1.4 * s, az: 7 + 0.6 * c, by: 8.4 - 1.4 * s, bz: 7 - 0.6 * c, ax: -1.4 + 0.8 * c, hyaw: 0.08 * s, mo: 0 }, held: "none" };
    case "wash": return { p: { ...idle("easy"), ...KNEEL, ax: -2.8 + s, ay: 8 + 0.5 * c, az: 7.4, bx: -2.8 + s, by: 8 - 0.5 * c, bz: 7.4 }, held: "suds", air: (px, at, bn) => { for (let i = 0; i < 3; i++) { const j = (f + i * 3) % 8, q = at([(bn.HA[0] + bn.HB[0]) / 2 + i * 3 - 3 + Math.sin(j + i) * 1.4, bn.HA[1] - 3 - j * 1.8, bn.HA[2] + 4]); dots(px, q, [[0, 0, "#ffffffd0"], [1, 0, "#d8f0ffa0"], [0, 1, "#b8dcffa0"], [1, 1, "#ffffff70"]]); } } };
    case "lay": { // down with it, and up again
      const k = [0.1, 0.55, 1, 1, 0.6, 0.2][f], st = keep(idle("easy")), p: WPose = { ...st }; for (const q of Object.keys(KNEEL)) p[q] = mixTo(st[q] ?? 0, KNEEL[q], k); if (h !== "none") { p.ay = mixTo(st.ay, 9.6, k); p.az = mixTo(st.az, 7.4, k); if (HELD[h]?.two) { p.by = p.ay; p.bz = p.az; } else p.boz = -0.5; } return { p, held: h };
    }
    case "dust": return { p: { ...idle("easy"), lean: 0.06, nod: -0.12, side: 0.03 * s, ax: 0.4 + 1.6 * s, ay: -3.2 + 1.8 * Math.abs(s), az: 6.6, aox: 1.1, aoy: 0.8, bx: 1, by: 8.6, bz: 0.6, box: 1.6, boz: -0.7, blink: 0 }, held: "duster", air: (px, at, bn) => { const q = at([bn.HA[0], bn.HA[1] - 9, bn.HA[2] + 5]); dots(px, q, [[5 + f, 2 - f, "#e8dcccb0"], [7, f, "#e8dccc90"], [-3 - f, 1 - f, "#e8dccc80"], [3, 6 + f, "#fff6e0a0"]]); } };
    case "play":
      if (h === "mic") { const k = f & 3; return { p: { ...idle("hip"), ...HELD.mic.pose, ax: -0.6, ay: 0.6, az: 5.6, bx: 4 + 1.6 * s, by: 4 - 5 * c, bz: 4, box: 1.2, boy: 0.8, boz: -0.2, side: 0.05 * s, tilt: 0.06 * s, mo: k === 1 || k === 2 ? 1 : 0, eye: f > 4 ? 3 : 0, blink: 0 }, held: "mic" }; }
      return { p: { ...idle("easy"), ...HELD.guitar.pose, ay: 8.2 + 0.9 * Math.sin(u * TAU * 2), hy: -0.5 * Math.abs(s), nod: 0.1 + 0.05 * s, tilt: 0.05 * s, py: 0.4 + 0.4 * c, eye: f > 3 ? 3 : 0, blink: 0, swx: 0.8 * s }, held: "guitar" };
    case "spray": return { p: work({ lean: 0.08, ax: 0.6, ay: 0.4 + 1.8 * s, az: 8.4, aox: 1, aoy: 0.8, bx: 1, by: 8.6, bz: 0.6, box: 1.6, boz: -0.7, blink: 0 }), held: "spray", air: (px, at, bn) => { for (let i = 0; i < 16; i++) { const j = 3 + ((i * 5 + f * 3) % 11), g = bn.dir((((i * 7) % 5) - 2) * j * 0.09, -4 + (((i * 11 + f) % 7) - 3) * j * 0.07, j * 0.8), q = at([bn.HA[0] + g[0], bn.HA[1] + g[1], bn.HA[2] + g[2]]); dots(px, q, [[0, 0, a.colors.accent + (i & 1 ? "b0" : "70")]]); } } };
    case "paint": return { p: { ...idle("easy"), lean: 0.05, ax: 0.6 + 0.8 * c, ay: 1.4 - 4 * c, az: 7.6, aox: 1, aoy: 0.8, bx: 1, by: 8.6, bz: 0.6, box: 1.6, boz: -0.7, tilt: 0.08 * s, nod: -0.06 }, held: "brush" };
    case "throw": {
      const [ax, ay, az, lean, tw] = [[2.6, -1, -4, -0.06, 0.34], [2.6, -5, -5.6, -0.14, 0.5], [0.6, -7, 6, 0.16, -0.2], [-1, 1, 9, 0.3, -0.42], [-0.6, 6, 7.4, 0.22, -0.3], [1.4, 9.8, 2, 0.08, -0.1], [2, 11, 0.8, 0.03, 0], [2.2, 9, -1.4, 0, 0.12]][f];
      return { p: work({ ax, ay, az, lean, twist: tw, aox: 1, aoy: f < 3 ? 0.4 : 0, aoz: f < 3 ? -0.8 : -1, bx: 3, by: 7, bz: f < 2 ? 5 : 0, box: 1, fz: 3.6, gz: -3.6, mo: f === 2 || f === 3 ? 1 : 0, eye: f === 6 ? 3 : 0, blink: 0, wind: f === 3 ? 1 : 0.3 }), held: f < 2 || f > 6 ? h : "none" };
    }
    case "whisper": return { p: { ...idle("easy"), lean: 0.2, nod: 0.06, hyaw: 0.14, tilt: 0.08, ax: -2.4, ay: -4.6, az: 6.4, aox: 1, aoy: 0.9, aoz: -0.2, mo: f % 4 === 1 || f % 4 === 2 ? 1 : 0, eye: f > 5 ? 3 : 0, blink: 0 }, held: "none" };
    case "hang": return { p: { ...idle("easy"), side: 0, twist: 0, tilt: 0, nod: -0.2, ax: 0.6, ay: -8.6 + 0.6 * s, az: 5.4, aox: 1.2, aoy: 0.8, aoz: 0, bx: 0.6, by: -8.6 - 0.6 * s, bz: 5.4, box: 1.2, boy: 0.8, boz: 0, fa: 0.4, ga: 0.4, fy: 1, gy: 1, py: -1 }, held: "sheet" };
    case "ride": return { p: {}, held: h };
  }
}

const cv = new Map<string, HTMLCanvasElement>(), MOST = 900;
/** Which movements are only breathing: those loops hold a blink and a look aside, and the wind plays with hair and cloth. */
const REST: Partial<Record<Move, "idle" | "sit">> = { stand: "idle", wait: "idle", gaze: "idle", sit: "sit", ground: "sit" };
const same = (m: Move, f: number) => (REST[m] ? canon(REST[m]!, f) : f);
export const restful = (m: Move) => !!REST[m];
const key = (d: FolkDef, m: Move, f: number, v: View, h: Hold, seat: number, gust: number) => `${d.id}|${m}|${same(m, f)}|${v}|${h}|${seat}|${gust}`;
/** May another picture be painted in this frame of the game? The people share the painter's time with the players. */
export const mayPaintFolk = mayPaintNow;
export const hasFrame = (d: FolkDef, m: Move, f: number, v: View, h: Hold, seat = 0, gust = 0) => cv.has(key(d, m, f, v, h, seat, gust));
/** One picture of somebody, facing right; its feet stand at FOLK_X, FOLK_FOOT. seat: how high the bench is they sit on. */
export function folkFrame(d: FolkDef, m: Move, f: number, v: View, h: Hold, seat = 0, gust = 0): HTMLCanvasElement {
  f = same(m, f); const k = key(d, m, f, v, h, seat, gust); let c = cv.get(k); if (c) return c;
  if (cv.size > MOST) { let n = 200; for (const o of cv.keys()) { cv.delete(o); if (!--n) break; } }
  const t = performance.now(); cv.set(k, (c = folkPix(d, m, f, v, h, seat, gust).canvas())); paintedFor(performance.now() - t); return c;
}
/** The same as pixels (for contact sheets and tests). */
export function folkPix(d: FolkDef, m: Move, f: number, v: View, h: Hold, seat = 0, gust = 0): Pix {
  const a0 = FOLK_LOOKS[d.id], B = buildOf(a0), old = a0.layers.stoop; f %= MOVES[m][0];
  if (m === "ride") return paintBones({ ...a0, layers: { ...a0.layers, held: "none" } }, rideBones({ body: "front", head: "side", dip: 2 + (f === 2 ? 1 : 0), squat: 1, footA: { x: 25, y: 37 }, footB: { x: 11, y: 37 }, handA: { x: 30, y: 25 - (f & 1) }, handB: { x: 6, y: 24 + (f & 1) }, lean: 3, wind: -1, sway: f, hx: 1 }, B), WK_W, WK_H, WK_X, WK_FOOT);
  const { p, held, air } = shot(a0, m, f, v, h, d, seat); if (old && m !== "hop") { p.lean = (p.lean ?? 0) + 0.15; p.hz = (p.hz ?? 0) + 0.8; p.nod = (p.nod ?? 0) - 0.06; p.py = (p.py ?? 0) + (p.seat ? 0 : 0.8); }
  if (gust) p.gust = gust;
  const bn = bones(p, B, v), px = paintBones({ ...a0, layers: { ...a0.layers, held, ...(p.seat || m === "lay" ? { back: "none" } : {}) } }, bn, WK_W, WK_H, WK_X, WK_FOOT);
  air?.(px, (q) => [WK_X + q[0], WK_FOOT + q[1] + q[2] * 0.26], bn); return px;
}

// ---- the things that belong to somebody
const INK = "#16121f";
const once = new Map<string, HTMLCanvasElement>();
const memo = (k: string, w: number, h: number, f: (p: Pix) => void) => { let c = once.get(k); if (!c) { const p = new Pix(w, h); f(p); p.outline(INK); once.set(k, (c = p.canvas())); } return c; };
/** Barrow's cart: kettles, a lamp, a chair and a whole door. Anchor 21, 29. */
export const cartSprite = (f: number) => memo(`cart${f & 3}`, 44, 34, (p) => {
  p.rect(4, 15, 32, 8, "#8a5a34"); p.hline(4, 15, 32, "#c89058"); p.hline(4, 19, 32, "#5a3420"); for (const x of [10, 18, 26]) p.vline(x, 16, 7, "#5a3420"); p.line(35, 18, 42, 14, "#6a4428", 2);
  p.rect(6, 2, 7, 13, "#4a8a8a"); p.vline(6, 2, 13, "#8ad0c8"); p.rect(8, 4, 3, 3, "#2a5a60"); p.rect(8, 9, 3, 4, "#2a5a60"); p.set(11, 8, "#ffd25c");
  p.ball(18, 10, 4, 4, "#d8503a", "#ff9a7a", "#8a2a2a"); p.line(21, 9, 24, 6, "#d8503a", 2); p.hline(16, 5, 4, "#3a2a34"); p.ball(27, 11, 4, 3.5, "#aab4c8", "#f0f6ff", "#6a7490"); p.hline(25, 7, 4, "#3a2a34"); p.rect(31, 6, 4, 6, "#ffd27a"); p.rect(32, 7, 2, 4, "#fff6d0"); p.hline(30, 5, 6, "#4a4458"); p.hline(30, 12, 6, "#4a4458"); p.rect(22, 13, 3, 2, "#e0b860");
  for (const x of [11, 29]) { p.disc(x, 26, 5, "#3a2a34"); p.disc(x, 26, 3, "#8a6a4a"); for (let i = 0; i < 4; i++) { const a = f * 0.4 + i * 1.571; p.set(x + Math.round(Math.cos(a) * 3), 26 + Math.round(Math.sin(a) * 3), "#3a2a34"); } p.set(x, 26, "#ffd25c"); }
});
/** What people hold up in the air above their head: the moment they notice something. */
export const markSprite = (k: "!" | "?" | "heart" | "note" | "zz") => memo(`mk${k}`, 11, 12, (p) => {
  if (k === "!") { p.rect(4, 1, 3, 6, "#ffd25c"); p.rect(4, 8, 3, 2, "#ffd25c"); p.vline(4, 1, 6, "#fff6d0"); }
  else if (k === "?") { p.rect(3, 1, 5, 2, "#8ce0ff"); p.rect(7, 2, 2, 3, "#8ce0ff"); p.rect(4, 5, 3, 2, "#8ce0ff"); p.rect(4, 8, 3, 2, "#8ce0ff"); }
  else if (k === "heart") { p.rect(1, 2, 3, 4, "#ff5a7a"); p.rect(7, 2, 3, 4, "#ff5a7a"); p.rect(2, 3, 7, 4, "#ff5a7a"); p.rect(3, 7, 5, 1, "#ff5a7a"); p.rect(4, 8, 3, 1, "#ff5a7a"); p.set(5, 9, "#ff5a7a"); p.rect(2, 3, 2, 1, "#ffd0dc"); }
  else if (k === "note") { p.vline(6, 1, 7, "#c39bff"); p.rect(3, 7, 4, 3, "#c39bff"); p.rect(6, 1, 3, 2, "#c39bff"); p.set(3, 7, "#f0e0ff"); }
  else { p.hline(2, 2, 5, "#a8b8e8"); p.line(6, 3, 2, 7, "#a8b8e8"); p.hline(2, 7, 5, "#a8b8e8"); }
});
