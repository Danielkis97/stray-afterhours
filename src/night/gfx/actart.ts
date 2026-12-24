// The pictures between two poses: sitting down, reaching out, crouching, leaping into the water. Every one is the same figure
// with its numbers somewhere between two poses of gfx/walker_pose, so it fits every look and joins on without a jump.
import type { Appearance, View } from "./avatar";
import { hold, paintPose, settle, stanceOf, WK_FOOT, WK_X } from "./walker";
import { REST, wpose, type WPose } from "./walker_pose";
import { appearanceKey } from "./avatar";

/** lower: from standing onto a seat (or the ground) · reach: a hand goes out to something · pick: down to the ground and up with
 *  it · leap: crouch, jump, stretch · pull: a rope from high up, twice · push: walking behind something heavy · spray: an arm over
 *  a wall while one walks along it · stir: both hands round and round · peer: bent over a glass. */
export type Act = "lower" | "reach" | "pick" | "leap" | "pull" | "push" | "spray" | "stir" | "peer";
export const ACT_N: Record<Act, number> = { lower: 8, reach: 7, pick: 10, leap: 6, pull: 10, push: 10, spray: 10, stir: 8, peer: 5 };

/** What cannot be half: a blink, a mood, whether the cloth lies on the thighs. */
const WHOLE = new Set(["eye", "mo", "blink", "glance", "t", "seat"]);
export function between(a: WPose, b: WPose, k: number): WPose {
  const o: WPose = {}; for (const q of new Set([...Object.keys(a), ...Object.keys(b)])) { const u = a[q] ?? REST[q] ?? 0, v = b[q] ?? REST[q] ?? 0; o[q] = WHOLE.has(q) ? (k > 0.5 ? v : u) : u + (v - u) * k; } return o;
}
const arc = (k: number) => Math.sin(Math.PI * Math.max(0, Math.min(1, k)));
const plus = (p: WPose, d: WPose, k = 1): WPose => { const o = { ...p }; for (const q in d) o[q] = (o[q] ?? REST[q] ?? 0) + d[q] * k; return o; };

function pose(a: Appearance, act: Act, view: View, j: number, seat: number): WPose {
  const held = a.layers.held !== "none" && !!a.layers.held, S = hold(wpose("idle", 0, held ? "easy" : stanceOf(a)), a, "idle"), n = ACT_N[act];
  switch (act) {
    case "lower": { // look back a little, the hands feel for the seat, down with weight, once too deep, there
      const e = [0.06, 0.16, 0.34, 0.6, 0.84, 1, 1.07, 1.02][j], how = seat ? "sit" : "ground", T = hold(wpose(how, 0), a, how); settle(T, a, view, how, seat || undefined);
      const p = between(S, T, e), m = arc(e); return { ...plus(p, { lean: 0.36, nod: 0.1, az: -3.6, bz: -5, ay: 0.6, hyaw: -0.1, swx: 0.9, tail: 1 }, m), wind: (p.wind ?? 0) - 0.5 * m, seat: e > 0.55 ? 1 : 0 };
    }
    case "reach": { const k = [0.3, 0.78, 1, 1, 0.92, 0.5, 0.16][j]; return { ...plus(between(S, { ...S, ax: view === "side" ? 1.4 : 9.6, ay: view === "side" ? -2.4 : -4.6, az: 9.6, aox: 0.9, aoy: 0.6, aoz: -0.5, fz: 3.6, gz: -2.6 }, k), { lean: 0.14, twist: -0.24, py: 0.9, bz: -1.6, tail: 0.8 }, k) }; }
    case "pick": { // down on bent knees, a hand to the ground, and up with it over the head
      const d = [0.3, 0.72, 1, 1, 0.7, 0.2, 0, 0, 0, 0][j], u = [0, 0, 0, 0, 0.12, 0.55, 0.95, 1, 0.9, 0.45][j];
      const low = between(S, { ...S, py: 8.4, pz: -2, lean: 0.62, nod: 0.1, ax: 1.4, ay: 12.4, az: 8.4, bx: 2.2, by: 9, bz: 5, fz: 3.6, gz: -2, fkx: 0.6, gkx: 0.6 }, d);
      return { ...between(low, { ...S, py: -0.3, lean: -0.06, nod: -0.1, ax: 10.8, ay: -6.6, az: 2, aox: 1.4, aoy: 0.8, bx: 4.6, by: 7.6, bz: 1.4, box: 1.6, side: 0.06 }, u), eye: u > 0.5 ? 3 : 0, mo: u > 0.8 ? 1 : 0 };
    }
    case "leap": {
      const F: WPose[] = [{ py: 4.6, pz: -1.4, lean: 0.44, ay: 8, az: -6.4, by: 8, bz: -6.4 }, { py: -0.6, lean: 0.2, ay: -6, az: 5, by: -6, bz: 5, fy: 0.5, fz: -5, fa: 0.8, gy: 1.4, gz: -3.4, ga: 0.6 }, { py: -0.4, lean: 0.26, ay: -8, az: 5, by: -7, bz: 6, fy: 6.4, fz: 3.4, gy: 8, gz: 4.6 }, { py: -0.4, lean: 0.12, ay: -6, az: 3, ax: 4.6, by: -5, bz: 3, bx: 4.8, fy: 6, fz: 4.6, gy: 6.8, gz: 5.4 }, { py: 0, lean: 0.02, ay: -4, az: 2, ax: 6, by: -3, bz: 1, bx: 6.4, fy: 2, fz: 3.4, gy: 2.6, gz: 1 }, { py: 4.2, lean: 0.36, ay: 6, az: 3, ax: 5, by: 6, bz: 2, bx: 5, fz: 2.6, gz: -1.4 }];
      return { ...S, side: 0, tilt: 0, ...F[j], wind: j > 0 && j < 5 ? 1.4 : 0, eye: j > 1 && j < 5 ? 3 : 0, mo: j > 1 && j < 5 ? 1 : 0, tail: 1.6 };
    }
    case "pull": { const k = [0.5, 1, 1, 0.45, 0, 0.2, 0.8, 1, 0.4, 0][j], up = j === 4 || j === 9 ? 0 : k; return { ...between({ ...S, py: 3.6, lean: 0.2, ax: 0.6, ay: 5.4, az: 5.6, bx: 0.8, by: 3.6, bz: 5.6, fz: 3, gz: -2.4 }, { ...S, py: -0.8, lean: -0.04, nod: -0.24, ax: 1.4, ay: -8.4, az: 9, bx: 1.4, by: -5.4, bz: 9.6, aox: 1.1, box: 1.1 }, up), eye: up < 0.3 ? 2 : 0, wind: 0.6 * (1 - up) }; }
    case "push": { const w = wpose("walk", j), k = 0.5 * Math.sin((j / n) * Math.PI * 4); return { ...w, lean: 0.52, py: (w.py ?? 0) + 2.4, nod: -0.2, ax: 1.2, ay: 6 + k, az: 8.6, aox: 1, aoy: 0.4, bx: 1.2, by: 6 - k, bz: 8.6, box: 1, boy: 0.4, eye: 1 }; }
    case "spray": { const w = wpose("walk", j), u = (j / n) * Math.PI * 2; return { ...w, lean: 0.02, twist: 0, ax: 10.4 + 1.4 * Math.sin(u), ay: -4.6 + 4.4 * Math.cos(u), az: 3, aox: 1.4, aoy: 0.6, bx: 2.4, by: 9.6, bz: 1, hyaw: 0.05 * Math.sin(u), nod: -0.08 }; }
    case "stir": { const u = (j / n) * Math.PI * 2, x = 2 * Math.sin(u), z = 1.6 * Math.cos(u); return { ...S, px: 0.4 * Math.sin(u), py: 1.2, lean: 0.18, side: 0, twist: 0.12 * Math.sin(u), ax: -0.6 - x, ay: 4 - z * 0.5, az: 8 + z, aox: 1.2, bx: 0.2 + x, by: 5.6 - z * 0.5, bz: 7.4 + z, box: 1.2, swx: 0.5 * Math.sin(u), tail: Math.sin(u) }; }
    case "peer": { const k = [0.3, 0.75, 1, 1, 1][j]; return between(S, { ...S, py: 1.8, lean: 0.3, nod: 0.02, ax: 0, ay: -1.6, az: 7, aox: 1.3, bx: 0.4, by: 1.4, bz: 7.6, box: 1.3, fz: 2.8, gz: -2.4 }, k); }
  }
}
const got = new Map<string, HTMLCanvasElement>();
export type ActPic = { img: HTMLCanvasElement; ax: number; ay: number };
/** Picture `j` of a movement; feet on the anchor, like every standing figure. Painted once for a look. */
export function actPose(a: Appearance, act: Act, view: View, j: number, seat = 0): ActPic {
  j = Math.max(0, Math.min(ACT_N[act] - 1, j)); const key = `${act}${view}${seat}:${j}${appearanceKey(a)}`; let img = got.get(key);
  if (!img) { img = paintPose(a, view, pose(a, act, view, j, seat)).canvas(); if (got.size > 260) got.delete(got.keys().next().value!); got.set(key, img); }
  return { img, ax: WK_X, ay: WK_FOOT };
}
