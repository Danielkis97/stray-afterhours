// The skeleton of the figures of the open world and everything it can do. One skeleton in space (x to the side, y down, z to
// the front of the chest) that is turned for the view, so front, side and back are the same person doing the same thing.
// A pose is a record of numbers; an animation is a function from the frame to a pose. Drawing only.
import { reach, type V3 } from "./walker_rig";
import type { RidePose, View } from "./avatar";

export const TAU = Math.PI * 2;
export const ease = (t: number) => t * t * (3 - 2 * t);
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export type WPose = Record<string, number>;

/** Hand A is the near one in the side view (left in the front view) and holds things. Hands count from their shoulder: out, down, forward. */
export const REST: WPose = {
  px: 0, py: 0, pz: 0, lean: 0.03, side: 0, twist: 0, turn: 0, br: 0,   // pelvis, torso forward, torso sideways, shoulders against hips, whole body, breath
  hx: 0, hy: 0, hz: 0, hyaw: 0, nod: 0, tilt: 0,                       // head
  ax: 1.6, ay: 11.2, az: 0.6, aox: 0.5, aoy: 0, aoz: -1,                // hand A and where its elbow points
  bx: 1.6, by: 11.2, bz: 0.6, box: 0.5, boy: 0, boz: -1,
  fx: 2.5, fy: 0, fz: -2.2, fa: 0, fo: 0.28, fkx: 0.25,                 // foot A: out, lift, forward, pitch (toe down +), turned out, knee out
  gx: 2.7, gy: 0, gz: 2.4, ga: 0, go: 0.28, gkx: 0.25,
  wind: 0, swx: 0, ear: 0, tail: 0, t: 0,                               // what swings: back with the run, sideways, ears, tail, clock
  blink: 0, eye: 0, mo: 0,                                              // lids; mood 1 fierce 2 squeezed 3 glad; mouth open
  glance: 0, gust: 0,                                                   // 1: the head looks aside (at us, when the body does not); wind from outside, across the picture
  seat: 0, grip: 0,                                                     // sitting (cloth lies on the thighs), 1: the free hand helps to hold
};

export type Build = { leg: number; torso: number; neck: number; arm: number; armR: number; legR: number; shW: number; hipW: number; w: number; d: number; waist: number; head: number };
export const BUILDS: Record<string, Build> = {
  slim: { leg: 17.2, torso: 10.8, neck: 8.7, arm: 13, armR: 1.75, legR: 2.05, shW: 4.7, hipW: 2.2, w: 0.95, d: 0.95, waist: 0.88, head: 1.38 },
  athletic: { leg: 17.2, torso: 11.2, neck: 8.7, arm: 13.2, armR: 2, legR: 2.25, shW: 5.5, hipW: 2.4, w: 1.08, d: 1.02, waist: 0.94, head: 1.38 },
  broad: { leg: 16.8, torso: 11.8, neck: 8.8, arm: 13.8, armR: 2.5, legR: 2.7, shW: 6.6, hipW: 2.8, w: 1.32, d: 1.22, waist: 1.12, head: 1.4 },
  tall: { leg: 20, torso: 12, neck: 8.8, arm: 14.6, armR: 1.7, legR: 2, shW: 5.1, hipW: 2.2, w: 0.96, d: 0.92, waist: 0.86, head: 1.36 },
  stout: { leg: 13.6, torso: 11.4, neck: 8.6, arm: 12.6, armR: 2.5, legR: 2.7, shW: 6.2, hipW: 3.1, w: 1.4, d: 1.45, waist: 1.36, head: 1.4 },
  /** Only the people of the town: the old ones have grown shorter, the children are a head and a half smaller than anybody else. */
  old: { leg: 14.6, torso: 9.6, neck: 8.1, arm: 12.4, armR: 1.65, legR: 1.9, shW: 4.4, hipW: 2.1, w: 0.98, d: 1, waist: 1.02, head: 1.36 },
  small: { leg: 9.6, torso: 7.7, neck: 8.0, arm: 8.8, armR: 1.45, legR: 1.75, shW: 3.4, hipW: 1.7, w: 0.76, d: 0.84, waist: 1, head: 1.26 },
};

/** The leg the poses are written for. */
export const LEG = 17.2;
/** Which way chest and face look in each view. The side view is a three-quarter view, like the fighters'. */
export const YAW: Record<View, { body: number; head: number }> = { front: { body: 0, head: 0 }, side: { body: 0.98, head: 0.56 }, back: { body: Math.PI, head: Math.PI } };

export type Bones = {
  B: Build; p: WPose; view: View; face: View; yaw: number; yawTop: number; yawHead: number;
  P: V3; N: V3; H: V3; SA: V3; EA: V3; HA: V3; SB: V3; EB: V3; HB: V3; LA: V3; KA: V3; FA: V3; LB: V3; KB: V3; FB: V3;
  /** Body direction (side, down, front) to the picture, without moving it. */
  dir: (x: number, y: number, z: number) => V3;
  /** A point on the trunk: a to its side, b up from the pelvis, z to the front. */
  tp: (a: number, b: number, z: number) => V3;
  /** A point on the head: x to its side, y down from the middle, z to the front. */
  hp: (x: number, y: number, z: number) => V3;
  /** Which way loose things are blown in the picture (x, y, z), 0 at rest. */
  w: V3;
  /** Is hand A drawn on the near side of the trunk? */
  toeA: V3; toeB: V3;
};
const turned = (x: number, y: number, z: number, yaw: number): V3 => { const c = Math.cos(yaw), s = Math.sin(yaw); return [x * c + z * s, y, -x * s + z * c]; };

export function bones(p0: WPose, B: Build, view: View): Bones {
  const p = { ...REST, ...p0 }, yaw = YAW[view].body + p.turn, yawTop = yaw + p.twist, gl = p.glance > 0.5, yawHead = (gl ? (view === "front" ? YAW.side.head : view === "side" ? 0.04 : Math.PI - 0.62) : YAW[view].head) + p.hyaw + p.turn * 0.4, face: View = gl && view !== "back" ? (view === "front" ? "side" : "front") : view;
  const dir = (x: number, y: number, z: number) => turned(x, y, z, yaw);
  // Steps and bends are written for the usual legs; shorter ones take shorter steps.
  const lk = B.leg / LEG, P0: V3 = [p.px, -B.leg + p.py * lk, p.pz], P = dir(P0[0], P0[1], P0[2]);
  // up along the spine: forward by lean, sideways by side
  const up: V3 = [Math.sin(p.side), -Math.cos(p.lean) * Math.cos(p.side), Math.sin(p.lean)], fw: V3 = [0, Math.sin(p.lean), Math.cos(p.lean)];
  const tb = (a: number, b: number, z: number): V3 => [P0[0] + up[0] * b + a, P0[1] + up[1] * b + fw[1] * z + a * Math.sin(p.side), P0[2] + up[2] * b + fw[2] * z];
  const top = (a: number, b: number, z: number): V3 => { // the shoulders turn against the hips
    const k = clamp(b / B.torso), c = Math.cos(p.twist * k), s = Math.sin(p.twist * k); return tb(a * c + z * s, b, -a * s + z * c);
  };
  const tp = (a: number, b: number, z: number): V3 => { const q = top(a, b, z); return dir(q[0], q[1], q[2]); };
  const T = B.torso + p.br * 0.35, N = tp(0, T, 0);
  const n0 = top(0, T, 0), H0: V3 = [n0[0] + up[0] * 3 + p.hx, n0[1] - B.neck + p.hy, n0[2] + p.lean * 4 + 0.4 + p.hz], H = dir(H0[0], H0[1], H0[2]);
  const cn = Math.cos(p.nod), sn = Math.sin(p.nod), ct = Math.cos(p.tilt), st = Math.sin(p.tilt);
  const hk = B.head, hp = (x: number, y: number, z: number): V3 => {
    x *= hk; y *= hk; z *= hk; const y1 = y * cn + z * sn, z1 = -y * sn + z * cn, v = turned(x, y1, z1, yawHead);
    return [H[0] + v[0] * ct - v[1] * st, H[1] + v[0] * st + v[1] * ct, H[2] + v[2]];
  };
  const L = B.arm / 2, sh = T - 1.7;
  const armOf = (s: number, hx: number, hy: number, hz: number, ox: number, oy: number, oz: number): [V3, V3, V3] => {
    const q = top(s * B.shW, sh, 0), k = B.arm / 13;
    const [e, h] = reach(q, [q[0] + s * hx * k, q[1] + hy * k, q[2] + hz * k], L, L, [s * ox, oy, oz]);
    return [dir(...q), dir(...e), dir(...h)];
  };
  const [SA, EA, HA] = armOf(-1, p.ax, p.ay, p.az, p.aox, p.aoy, p.aoz), [SB, EB, HB] = armOf(1, p.bx, p.by, p.bz, p.box, p.boy, p.boz);
  const l = (B.leg - 1.8) / 2 + 0.25;
  const legOf = (s: number, fx: number, fy: number, fz: number, kx: number): [V3, V3, V3] => {
    const q: V3 = [P0[0] + s * B.hipW, P0[1] + 0.6 + s * B.hipW * Math.sin(p.side) * -0.4, P0[2]];
    const [k, f] = reach(q, [s * fx, -1.9 - fy * lk, fz * lk], l, l, [s * kx, 0, 1]);
    return [dir(...q), dir(...k), dir(...f)];
  };
  const [LA, KA, FA] = legOf(-1, p.fx, p.fy, p.fz, p.fkx), [LB, KB, FB] = legOf(1, p.gx, p.gy, p.gz, p.gkx);
  const toe = (s: number, pitch: number, out: number): V3 => dir(s * Math.sin(out) * Math.cos(pitch), Math.sin(pitch), Math.cos(out) * Math.cos(pitch));
  const wd = dir(p.swx, -Math.max(0, p.wind) * 0.45, -p.wind); wd[0] += p.gust * (0.6 + 0.14 * Math.sin(p.t * 1.571)); wd[1] -= Math.abs(p.gust) * 0.2;
  return {
    B, p, view, face, yaw, yawTop, yawHead, P, N, H, SA, EA, HA, SB, EB, HB, LA, KA, FA, LB, KB, FB, dir, tp, hp,
    w: wd, toeA: toe(-1, p.fa, p.fo), toeB: toe(1, p.ga, p.go),
  };
}

// ---------------------------------------------------------------- animations
/** How far a foot reaches forward and back, and how much of the time it stands on the ground. */
const STRIDE = { walk: 6.3, run: 10.2 }, DUTY = { walk: 0.55, run: 0.36 };
/** Pictures a second at which no foot slides over the ground, for somebody who gets along `v` pixels a second. Seen from the
 *  side a figure is turned a little towards us, so its steps look that much shorter. */
export const strideFps = (anim: "walk" | "run", v: number, leg = LEG) => (WANIMS[anim].n * DUTY[anim] * v * LEG) / (2 * STRIDE[anim] * leg * Math.sin(YAW.side.body));
const SIN = (u: number) => Math.sin(u * TAU), COS = (u: number) => Math.cos(u * TAU);
/** One foot through a stride: on the ground it slides back, then it swings through with a lifted knee.
 *  `duty`: how much of the time it is on the ground, more than half when walking, less when running. */
function step(ph: number, stride: number, lift: number, duty = DUTY.walk): [z: number, y: number, pitch: number] {
  ph = ((ph % 1) + 1) % 1;
  if (ph < duty) { const s = ph / duty; return [stride * (1 - 2 * s), s > 0.72 ? (s - 0.72) * 3.2 : 0, s > 0.68 ? (s - 0.68) * 2.6 : s < 0.14 ? -0.4 * (1 - s / 0.14) : 0]; }
  const s = (ph - duty) / (1 - duty);
  return [-stride + 2 * stride * ease(s), 0.9 * (1 - s) + lift * Math.sin(Math.PI * s), 0.83 * (1 - s) - 0.42 * s];
}
/** Standing and sitting take longer than their pictures: loops of eight breaths of which one has a blink in it and one a look
 *  aside. Pictures that are the same have the same number here, so each one is painted only once. */
export const LOOP = 8, BLINKS = [14, 38, 43], ASIDE = 16;
export const canon = (anim: WAnim, i: number) => (anim === "idle" ? (i >= ASIDE && i < ASIDE + LOOP || BLINKS.includes(i) ? i : i % LOOP) : anim === "sit" || anim === "ground" || anim === "soak" ? (i === BLINKS[0] ? i : i % LOOP) : i);
export type WAnim = "idle" | "walk" | "run" | "cast" | "hurt" | "gesture" | "wave" | "dance" | "sit" | "ground" | "cheer" | "soak";
/** Frames, pictures a second, and whether it plays once. */
export const WANIMS: Record<WAnim, { n: number; fps: number; once?: boolean }> = {
  idle: { n: 48, fps: 5 }, walk: { n: 10, fps: 12 }, run: { n: 10, fps: 22.3 }, cast: { n: 6, fps: 12 }, hurt: { n: 3, fps: 10, once: true },
  gesture: { n: 10, fps: 8, once: true }, wave: { n: 6, fps: 9 }, dance: { n: 16, fps: 11 }, sit: { n: 24, fps: 5 }, ground: { n: 24, fps: 5 }, cheer: { n: 8, fps: 10 }, soak: { n: 24, fps: 5 },
};
/** Standing at ease, the weight on one leg. */
const STAND: WPose = { px: -0.7, side: 0.045, tilt: -0.05, twist: 0.1, fx: 2.9, fz: -1.4, fo: 0.4, gx: 4, gz: 2.2, go: 0.6, ax: 2, ay: 11.2, az: 0.9, bx: 2.6, by: 10.7, bz: 0.4 };
/** What people do with their hands while they stand: nobody just hangs there. Merged over STAND. */
export const STANCES: Record<string, { name: string; pose: WPose }> = {
  easy: { name: "At ease", pose: {} },
  hip: { name: "Hand on the hip", pose: { px: -1, side: 0.08, tilt: -0.08, bx: 1, by: 8.6, bz: 0.6, box: 1.6, boy: 0, boz: -0.7, gx: 4.4 } },
  pockets: { name: "Hands in the pockets", pose: { ax: 0.1, ay: 9, az: 2.2, aox: 1.7, aoz: -0.9, bx: 0.1, by: 9, bz: 2.2, box: 1.7, boz: -0.9, py: 0.4, nod: 0.05, fx: 3.2, gx: 3.6 } },
  crossed: { name: "Arms crossed", pose: { ax: -5.4, ay: 5, az: 4.6, aox: 1.2, aoy: 1.2, aoz: 0.6, bx: -5.4, by: 6, bz: 5.4, box: 1.2, boy: 1.2, boz: 0.6, lean: -0.03, nod: -0.05, fx: 3.6, gx: 3.8, twist: 0 } },
  ready: { name: "Ready to move", pose: { py: 1.2, lean: 0.1, twist: -0.22, ax: 2.4, ay: 8.4, az: 3.4, aox: 1, bx: 3, by: 8.8, bz: -1.4, box: 1, fx: 4, fz: 3, gx: 4, gz: -2.6, side: 0, px: 0 } },
};

export function wpose(anim: WAnim, i: number, stance = "easy"): WPose {
  const n = canon(anim, LOOP) ? WANIMS[anim].n : LOOP, u = (i % n) / n, shut = BLINKS.includes(i) ? 1 : 0;
  switch (anim) {
    case "idle": case "soak": {
      const b = SIN(u), S = { ...STAND, ...(STANCES[stance] ?? STANCES.easy).pose }, j = i - ASIDE, off = anim === "idle" && j >= 0 && j < LOOP - 1; // the head turns behind closed eyes, there and back
      return { ...S, br: b, hy: -0.4 * b, ay: S.ay - 0.4 * b, by: S.by - 0.35 * SIN(u - 0.08), swx: -0.6 + 0.26 * SIN(u - 0.12), tail: SIN(u - 0.15), ear: anim === "idle" && (i === ASIDE + 5 || i === BLINKS[1]) ? 1 : 0, wind: 0.52 + 0.16 * SIN(u - 0.3), blink: shut || (off && (j === 0 || j === LOOP - 2)) ? 1 : 0, glance: off && j > 0 && j < LOOP - 2 ? 1 : 0, t: i % LOOP, ...(anim === "soak" ? { eye: 3, blink: 0 } : {}) };
    }
    case "walk": {
      const [fz, fy, fa] = step(u, STRIDE.walk, 3), [gz, gy, ga] = step(u + 0.5, STRIDE.walk, 3), c = COS(u);
      return { fx: 1.7, fz, fy, fa, fo: 0.12, gx: 1.7, gz, gy, ga, go: 0.12, py: 0.55 + 0.55 * COS(u * 2 - 0.06), px: -0.55 * SIN(u + 0.02), lean: 0.06, twist: 0.16 * c, side: 0.03 * SIN(u),
        ax: 1.5, ay: 10.8 - 0.6 * Math.abs(c), az: 0.7 - 4.2 * c, bx: 1.5, by: 10.8 - 0.6 * Math.abs(c), bz: 0.7 + 4.2 * c, hy: 0.25 * COS(u * 2 - 0.1), hyaw: -0.05 * c, tilt: 0.02 * SIN(u),
        wind: 1.05 + 0.2 * SIN(u * 2), swx: 0.4 * SIN(u - 0.1), tail: SIN(u - 0.2), ear: 0.35 * SIN(u * 2), blink: i === 5 ? 1 : 0, t: i };
    }
    case "run": {
      const [fz, fy, fa] = step(u, STRIDE.run, 6, DUTY.run), [gz, gy, ga] = step(u + 0.5, STRIDE.run, 6, DUTY.run), c = COS(u);
      return { fx: 1.4, fz: fz - 1.6, fy, fa: fa * 1.4, fo: 0.06, gx: 1.4, gz: gz - 1.6, gy, ga: ga * 1.4, go: 0.06, py: 1.3 + 1.6 * COS(u * 2 - 0.34), pz: 0.6, px: -0.4 * SIN(u), lean: 0.42, twist: 0.36 * c, side: 0.03 * SIN(u), nod: -0.2,
        ax: 2.2, ay: 7 - 1.8 * Math.abs(c), az: 0.8 - 7.6 * c, bx: 2.2, by: 7 - 1.8 * Math.abs(c), bz: 0.8 + 7.6 * c, hy: 0.5 * COS(u * 2 - 0.5) + 0.6, hz: 0.3, hyaw: -0.1 * c,
        wind: 2.3 + 0.35 * SIN(u * 2 - 0.2), swx: 0.55 * SIN(u - 0.12), tail: 1.3 * SIN(u - 0.2), ear: -0.9 + 0.4 * SIN(u * 2), t: i };
    }
    case "cast": { // a snap of the fingers, a push of the open hand: whatever the moment needs
      const k = [0.25, 0.8, 1, 1, 0.7, 0.3][i % 6], s = i > 1 ? 1 : 0;
      return { ...STAND, px: 0, fz: -3 - k, gz: 3 + k, py: 1.4 * k, lean: 0.03 + 0.12 * s * k, ax: 1.6 + 0.6 * k, ay: 11 - 10.6 * k, az: 1 + 9.4 * k * (s ? 1 : 0.5), aox: 0.9, aoy: 0.5, aoz: -0.6, bx: 2.8 + k, by: 10.6 - 2.6 * k, bz: -1.6 * k,
        twist: -0.24 * k * s, eye: 1, mo: s && i < 4 ? 1 : 0, wind: [0.2, -0.3, 1.3, 1, 0.6, 0.3][i % 6], swx: 0.4 * k, tail: 1.4 * k, ear: 0.6 * k, t: i };
    }
    case "hurt": {
      const k = [1, 0.75, 0.35][i % 3];
      return { ...STAND, px: 0, lean: -0.3 * k, py: 1.6 * k, pz: -1.2 * k, hz: -0.8 * k, nod: -0.22 * k, tilt: -0.2 * k, ax: 4 * k + 1.4, ay: 10.5 - 6 * k, az: 3 * k, aox: 1, bx: 5 * k + 1, by: 10.5 - 7 * k, bz: 2 * k, box: 1, gz: 3 + 1.4 * k, gy: 1.6 * k, ga: -0.4 * k, eye: 2, mo: 1, wind: -1.1 * k, ear: -1, tail: 2 * k, t: i };
    }
    case "gesture": { // a hand through the hair, the hip pushed out
      const k = Math.sin(clamp(u * 1.25) * Math.PI), h = clamp(k * 1.6);
      return { ...STAND, px: -0.5 - 0.5 * h, side: 0.03 + 0.05 * h, tilt: 0.12 * h, nod: 0.08 * h, hyaw: 0.12 * h, ax: 1.7, bx: 2.1 + 1.2 * h, by: 10.9 - 21.5 * h, bz: 0.4 + 2.6 * h, box: 1.2, boy: 0.4 - h, boz: 0.4 * h - 1 + h, eye: h > 0.8 ? 3 : 0, swx: 1.3 * SIN(u * 2), tail: 1.6 * SIN(u * 2), ear: i === 4 ? 1 : 0, wind: 0.2 + 0.3 * h, t: i };
    }
    case "wave": {
      const s = SIN(u);
      return { ...STAND, side: 0.05, tilt: 0.08, bx: 4.6 + 1.9 * s, by: -9.6 + 0.5 * Math.abs(s), bz: 1.4, box: 1.4, boy: 0.8, boz: 0, eye: 3, mo: 1, swx: 0.8 * s, tail: 1.6 * s, ear: 0.6, hy: -0.4 * Math.abs(s), wind: 0.2, t: i };
    }
    case "cheer": {
      const j = Math.max(0, SIN(u)), c = Math.max(0, -SIN(u));
      return { ...STAND, px: 0, py: -5 * j + 2.6 * c, fy: 4.4 * j, gy: 5.2 * j, fa: 0.7 * j, ga: 0.7 * j, ax: 3.6, ay: -10.5 + 4 * c, az: 1, aox: 1.4, aoy: 0.6, aoz: 0, bx: 3.6, by: -10.5 + 4 * c, bz: 1, box: 1.4, boy: 0.6, boz: 0, eye: 3, mo: 1, wind: -0.7 * j + 0.5 * c, ear: j, tail: 1.6 * SIN(u), t: i };
    }
    case "dance": { // two bars: step and pump, then a shoulder roll with the hands high
      const s = SIN(u * 2), c = COS(u * 2), bounce = Math.abs(SIN(u * 2)), hi = i >= 8;
      return hi
        ? { px: 1.6 * s, py: 1.6 - 1.4 * bounce, side: -0.13 * s, twist: 0.3 * c, tilt: 0.14 * s, fx: 3.6, fz: -0.6, gx: 3.6, gz: 0.8, fy: Math.max(0, 1.6 * s), gy: Math.max(0, -1.6 * s), fa: Math.max(0, 0.6 * s), ga: Math.max(0, -0.6 * s), fo: 0.6, go: 0.6, ax: 3.4 + s, ay: -8.6 + 2 * c, az: 1.6, aox: 1.4, aoy: 0.7, aoz: 0, bx: 3.4 - s, by: -8.6 - 2 * c, bz: 1.6, box: 1.4, boy: 0.7, boz: 0, eye: 3, mo: i % 4 < 2 ? 1 : 0, swx: 1.7 * SIN(u * 2 - 0.15), tail: 1.8 * s, ear: 0.6 * c, wind: 0.2, t: i }
        : { px: 1.3 * s, py: 1.9 - 1.6 * bounce, side: 0.1 * s, twist: 0.42 * c, tilt: -0.12 * s, lean: 0.08, fx: 3.2 + Math.max(0, s), fz: 1.6 * c, gx: 3.2 + Math.max(0, -s), gz: -1.6 * c, fy: Math.max(0, 2.2 * s), gy: Math.max(0, -2.2 * s), fo: 0.5, go: 0.5, ax: 3, ay: 4.4 + 2.4 * s, az: 5 + 1.6 * c, aox: 1.2, aoy: 0.4, aoz: -0.4, bx: 3, by: 4.4 - 2.4 * s, bz: 5 - 1.6 * c, box: 1.2, boy: 0.4, boz: -0.4, eye: 3, mo: i % 4 === 1 ? 1 : 0, swx: 1.6 * SIN(u * 2 - 0.15), tail: 1.7 * s, ear: 0.6 * c, wind: 0.25, t: i };
    }
    case "sit": case "ground": {
      const b = SIN(u), low = anim === "ground";
      return { seat: 1, py: low ? 14.6 : 9.4, pz: low ? -3 : -4.4, lean: low ? 0.1 : 0.12, br: b, hy: -0.35 * b, nod: 0.05,
        ...(low ? { fx: 3.6, fz: 7.4, fa: -0.35, gx: 2.4, gz: 5, gy: 0.2, fkx: 0.7, gkx: 0.3, fo: 0.4 } : { fx: 2.6, fz: 3.4, gx: 3, gz: 5.2, fo: 0.3, go: 0.45, fkx: 0.3, gkx: 0.45 }),
        ax: -0.4, ay: low ? 6.6 : 8, az: low ? 7.4 : 6.6, aox: 1, aoz: -0.6, bx: 0.6, by: low ? 7.6 : 8.2, bz: low ? 5 : 6, box: 1, boz: -0.6, swx: 0.7 * SIN(u - 0.12), tail: SIN(u - 0.1), ear: shut, blink: shut, wind: 0.12, t: i % LOOP };
    }
  }
}

// ---------------------------------------------------------------- the poses of the board riders and of the people at work
// They are written as points of the small old figure (36 x 40, soles on y 37, middle x 18; see avatar.ts RidePose). Feet keep
// their pixels, because the board under them keeps its size; everything above grows with the longer body.
const G = 1.5;
export function rideBones(q: RidePose, B: Build): Bones {
  const front = q.body === "front", back = q.body === "back", sx = back ? -1 : 1, bodyView: View = q.body;
  const yaw = q.body === "side" ? (q.head === "back" ? 2.1 : q.head === "front" ? 0.8 : 0.98) : q.body === "back" ? Math.PI : q.head === "side" ? 0.22 : 0;
  const drop = Math.min(B.leg - 6.5, q.dip * 2), sh = q.lean / 36, base = bones({ py: drop, lean: 0.05 + q.squat * 0.24 + Math.max(0, q.dip - 2) * 0.05, wind: 0, swx: 0 }, B, bodyView);
  // start from the plain skeleton, then put hands and feet where the pose wants them
  const shear = (v: V3): V3 => [v[0] - sh * v[1], v[1], v[2]], at = (v: V3, dy = 0): V3 => shear([v[0], v[1] + dy, v[2]]);
  const c = Math.cos(yaw), s = Math.sin(yaw), lean = base.p.lean, P0: V3 = [0, -B.leg + drop, 0], up: V3 = [0, -Math.cos(lean), Math.sin(lean)];
  const v3 = (x: number, y: number, z: number): V3 => [x * c + z * s, y, -x * s + z * c];
  const tpRaw = (a: number, b: number, z: number): V3 => v3(P0[0] + a, P0[1] + up[1] * b + Math.sin(lean) * z, P0[2] + up[2] * b + Math.cos(lean) * z), tp = (a: number, b: number, z: number) => at(tpRaw(a, b, z));
  const T = B.torso, N = tp(0, T, 0), P = at(v3(...P0)), hy = YAW[q.head].head + (q.body === "front" && q.head === "side" ? 0.12 : 0);
  const n = tpRaw(0, T, 0), H = at([n[0] + (q.hx ?? 0) * 1.3, n[1] - B.neck + (q.hy ?? 0) * 1.4 + q.squat * 0.6, n[2] + 0.6 + lean * 3]), ch = Math.cos(hy), shd = Math.sin(hy), tilt = sh * 0.7, ct = Math.cos(tilt), st = Math.sin(tilt), nod = q.squat * -0.06 + (q.hy ?? 0) * 0.1, cn = Math.cos(nod), sn = Math.sin(nod);
  const hp = (x: number, y: number, z: number): V3 => { x *= B.head; y *= B.head; z *= B.head; const y1 = y * cn + z * sn, z1 = -y * sn + z * cn, X = x * ch + z1 * shd, Z = -x * shd + z1 * ch; return [H[0] + X * ct - y1 * st, H[1] + X * st + y1 * ct, H[2] + Z]; };
  // A is on the right of the picture in the front and back view, and the near one in the side view.
  const sideOf = (a: boolean) => (q.body === "side" ? (a ? -1 : 1) : (a ? 1 : -1) * sx), L = B.arm / 2, l = (B.leg - 1.8) / 2 + 0.25;
  const arm = (a: boolean, h: { x: number; y: number }): [V3, V3, V3] => {
    const sd = sideOf(a), S = tp(sd * B.shW, T - 1.7, 0), ox = q.body === "side" ? (a ? 22 : 14) : a ? 23 : 13, oy = 23 + q.dip + q.squat, hx = (h.x - ox) * G, hyy = (h.y - oy) * G * 1.25;
    const near = q.body === "side" ? (a ? 2.4 : -1.4) : back ? -1.5 : hyy > 2 && Math.abs(hx) < 6 ? 4.2 : 1, out = Math.sign(hx) || (a ? 1 : -1);
    const [e, hd] = reach(S, [S[0] + hx, S[1] + hyy - near * 0.26, S[2] + near], L, L, q.body === "side" ? [-0.7, 0.5, a ? 0.4 : -0.4] : [out * 0.8, 0.9, back ? 0.4 : -0.5]);
    return [S, e, hd];
  };
  const foot = (a: boolean, f: { x: number; y: number }): [V3, V3, V3] => {
    const sd = sideOf(a), hipP = at(v3(P0[0] + sd * B.hipW, P0[1] + 0.6, P0[2])), X = f.x - 18, z = q.body === "side" ? (a ? 1.6 : q.ahead ? 3.4 : -1.6) : !a && q.ahead ? 3 : 0;
    const out = Math.sign(X) || (a ? 1 : -1), [k, e] = reach(hipP, [X, f.y - 37 - 1.9 - z * 0.26, z], l, l, q.body === "side" ? [1, 0, 0.2] : [out * (0.75 + q.dip * 0.05), 0, back ? -0.7 : 0.9]);
    return [hipP, k, e];
  };
  const [SA, EA, HA] = arm(true, q.handA), [SB, EB, HB] = arm(false, q.handB), [LA, KA, FA] = foot(true, q.footA), [LB, KB, FB] = foot(false, q.footB), t = q.sway * 2;
  // Which side of the body holds things: always the hand called A.
  const toe = (a: boolean, f: V3): V3 => (q.body === "side" ? [0.92, 0, a ? 0.3 : -0.2] : front && q.head === "side" ? [0.35 + 0.2 * Math.sign(f[0]), 0, 0.85] : [Math.sign(f[0]) * 0.4, 0, back ? -0.9 : 0.9]);
  return {
    B, p: { ...base.p, t, tail: Math.sin((q.sway / 4) * TAU), blink: q.blink ? 1 : 0, mo: q.shout ? 1 : 0, eye: q.shout ? 1 : 0, ear: q.wind ? -0.7 : 0, wind: q.wind ? 1.5 + 0.35 * Math.sin((q.sway / 4) * TAU) : 0.15, swx: 0, tilt },
    view: bodyView, face: q.head, yaw, yawTop: yaw, yawHead: hy, P, N, H, SA, EA, HA, SB, EB, HB, LA, KA, FA, LB, KB, FB,
    dir: v3, tp, hp, w: [q.wind * (1.5 + 0.35 * Math.sin((q.sway / 4) * TAU)) + (q.wind ? 0 : 0.6 * Math.sin((q.sway / 4) * TAU)), q.wind ? -0.55 : 0, 0], toeA: toe(true, FA), toeB: toe(false, FB),
  };
}
