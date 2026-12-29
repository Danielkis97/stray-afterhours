// The street enemies on a real skeleton (owner 21.11.: "own skeletons, a better style, cool, with their own unique
// moves"). Four-legged animals share one rig: a spine from hip to shoulder, four legs with a knee each that walk in
// diagonal pairs, a neck, a head with a jaw that opens, ears and a tail that swings after the body. Each animal brings
// its build, its colours and its own attack, played while the enemy winds up (e.tell). Drawing only: the fight, the
// hit circles and the AI are unchanged, the figures are only drawn larger and better.
import { Pix, mix } from "./pixel";
import { figureSprite } from "./figatlas";
import { light } from "./form";
import { Rig, bend, type Brush } from "./rig";

const TAU = Math.PI * 2;
type Pt = [number, number];
type Mats = Record<string, number>;
export type CritterSprite = { frames: HTMLCanvasElement[]; atk: HTMLCanvasElement[]; tell: HTMLCanvasElement; flash: HTMLCanvasElement; w: number; h: number; ax: number; ay: number; top?: number; wide?: number; face?: HTMLCanvasElement; faceFlash?: HTMLCanvasElement };

// A six-step ramp around one colour, shadows drifting to violet and lights to cream, as for the Strays.
const ramp = (c: string, dark = "#140e26", light = "#fff1cc", d = 0.82, l = 0.5) => [mix(c, dark, d), mix(c, dark, d * 0.6), mix(c, dark, d * 0.3), c, mix(c, light, l * 0.45), mix(c, light, l)];

// Pose of a four-legged animal. u: walk phase 0..1. crouch: body lowered, weight back. reach: body and head thrown
// forward. jaw: mouth open 0..1. head: head pitch (down +). tail: tail swing. glow: eyes lit (the wind-up).
type QPose = { u: number; crouch: number; reach: number; jaw: number; head: number; tail: number; glow: number; arch: number; rear: number; puff: number; fx: number };
const Q0: QPose = { u: 0, crouch: 0, reach: 0, jaw: 0, head: 0, tail: 0, glow: 0, arch: 0, rear: 0, puff: 0, fx: 0 };

type Quad = {
  w: number; h: number;
  len: number; leg: number; rb: number; rc: number; rh: number; snout: number; legR: number;
  ear: "round" | "point" | "flop" | "tiny"; tail: "rat" | "stub" | "bushy" | "curl" | "plume" | "none"; tailLen?: number;
  mats: (g: Rig) => Mats;
  eye: string; nose?: string;
  /** Extra detail on top of the body (collars, stripes, masks...). */
  deco?: (g: Rig, P: QParts, p: QPose, M: Mats) => void;
  /** The animal's own move: a pose for each of the attack frames, and what it throws or shows. */
  atk: (i: number) => Partial<QPose>;
  atkFx?: (g: Rig, P: QParts, p: QPose, M: Mats, i: number) => void;
};
type QParts = { hip: Pt; sh: Pt; head: Pt; snout: Pt; jawTip: Pt; tailRoot: Pt };

function quad(q: Quad, p: QPose, elite: boolean, fxOnly = false): Pix {
  // Heads a fifth larger than life: at this size the face is what reads.
  q = { ...q, rh: q.rh * 1.22, snout: q.snout * 1.1 };
  const g = new Rig(q.w, q.h);
  g.ox = Math.round(q.w * 0.5); g.oy = q.h - 3;
  g.ink = 0.18;
  const M = q.mats(g);
  const bob = Math.abs(Math.sin(p.u * TAU * 2)) * 0.7, sink = p.crouch * q.leg * 0.32;
  const by = -q.leg - q.rb * 0.55 + bob + sink - p.rear * q.leg * 0.5;
  const reach = p.reach * q.len * 0.28;
  const hip: Pt = [-q.len / 2 + reach * 0.6 - p.crouch * 2, by + p.rear * q.leg * 0.2];
  const sh: Pt = [q.len / 2 + reach, by - p.arch * 2 - p.rear * q.leg * 0.9 + p.crouch * 1.5];
  // Legs: a back pair and a front pair, diagonal steps. Far legs first and a step darker.
  const T = q.leg + 0.8, legs: { root: Pt; ph: number; front: boolean; far: boolean }[] = [
    { root: [hip[0] + 0.5, hip[1] + q.rb * 0.45], ph: 0.5, front: false, far: true },
    { root: [sh[0] - 0.5, sh[1] + q.rc * 0.45], ph: 0, front: true, far: true },
    { root: [hip[0] - 0.5, hip[1] + q.rb * 0.5], ph: 0, front: false, far: false },
    { root: [sh[0] + 0.5, sh[1] + q.rc * 0.5], ph: 0.5, front: true, far: false },
  ];
  const leg = (l: (typeof legs)[number]) => {
    const ph = p.u + l.ph, sw = Math.sin(ph * TAU), lift = Math.max(0, Math.cos(ph * TAU)) * q.leg * 0.32;
    let fx = l.root[0] + sw * q.len * 0.22 + (l.front ? 1 : -0.5), fy = -lift;
    if (l.front && p.rear > 0) { fx = l.root[0] + 3 + p.rear * 3; fy = -q.leg * p.rear * 0.9; }
    if (p.crouch > 0 && !l.front) fx -= p.crouch * 1.5;
    const k = bend(l.root[0], l.root[1], fx, fy - 1, T * 0.5, T * 0.55, l.front ? 1 : -1);
    g.begin(l.far ? 1 : 4);
    g.bias = l.far ? -0.16 : 0;
    g.limb(l.root[0], l.root[1], k[0], k[1], q.legR + 0.35, q.legR, M.fur, 0.9);
    g.limb(k[0], k[1], k[2], k[3], q.legR, q.legR - 0.25, M.leg ?? M.fur, 0.9);
    g.blob(k[2] + 0.8, k[3] + 0.4, q.legR + 0.3, q.legR * 0.75, M.paw ?? M.leg ?? M.fur);
    g.bias = 0;
  };
  for (const l of legs.filter((x) => x.far)) leg(l);
  // Tail, a chain that swings a beat behind.
  const tailRoot: Pt = [hip[0] - q.rb * 0.7, hip[1] - q.rb * 0.2];
  g.begin(1.5);
  if (q.tail !== "none") {
    const n = q.tail === "rat" ? 9 : q.tail === "plume" ? 6 : q.tail === "bushy" ? 5 : q.tail === "curl" ? 5 : 2, seg = (q.tailLen ?? q.len * 0.55) / n;
    let x = tailRoot[0], y = tailRoot[1], a = q.tail === "curl" || q.tail === "plume" ? -2.2 : q.tail === "stub" ? -2.6 : 3.0;
    for (let i = 0; i < n; i++) {
      const t = i / n, r = q.tail === "rat" ? 1.3 - t * 0.9 : q.tail === "bushy" ? 2.4 + Math.sin(t * Math.PI) * 1.6 + p.puff * 2 : q.tail === "plume" ? 2.6 + t * 1.8 + p.puff * 2 : 1.8;
      const nx = x + Math.cos(a) * seg, ny = y + Math.sin(a) * seg;
      g.limb(x, y, nx, ny, r, r, i >= n - 2 && M.tip ? M.tip : M.tail ?? M.fur, 0.9);
      x = nx; y = ny;
      a += (q.tail === "rat" ? 0.12 : q.tail === "curl" ? 0.75 : q.tail === "plume" ? 0.32 : 0.18) + Math.sin(p.tail * 2 + t * 3 + p.u * TAU) * 0.18;
    }
  }
  // Body: hindquarters, barrel, chest; belly paler underneath.
  g.begin(2.5);
  g.limb(hip[0], hip[1], sh[0], sh[1], q.rb + p.puff, q.rc + p.puff, M.fur, 0.95);
  if (M.belly) { g.begin(2.6); g.limb(hip[0] + 1, hip[1] + q.rb * 0.55, sh[0] - 1, sh[1] + q.rc * 0.6, q.rb * 0.45, q.rc * 0.5, M.belly, 0.8); }
  // Head on a short neck, snout forward, jaw that drops open.
  const head: Pt = [sh[0] + q.rh * 0.75 + reach * 0.3, sh[1] - q.rc * 0.6 - q.rh * 0.25 + p.head * 2 - p.rear * 1.5];
  const dir: Pt = [Math.cos(p.head * 0.35), Math.sin(p.head * 0.35)];
  const snout: Pt = [head[0] + dir[0] * (q.rh * 0.7 + q.snout * 0.5), head[1] + dir[1] * q.snout * 0.5 + q.rh * 0.2];
  const jawA = 0.25 + p.jaw * 0.9, jawTip: Pt = [head[0] + Math.cos(jawA) * (q.rh * 0.5 + q.snout), head[1] + q.rh * 0.35 + Math.sin(jawA) * (q.rh * 0.5 + q.snout) * 0.55];
  const P: QParts = { hip, sh, head, snout, jawTip, tailRoot };
  if (fxOnly) { // only what the move throws, to go on top of the rendered figure
    const f = new Rig(q.w, q.h); f.ox = g.ox; f.oy = g.oy;
    q.atkFx?.(f, P, p, q.mats(f), p.fx);
    return light(f.render("#7a98ff", 0.4));
  }
  g.begin(3);
  q.deco?.(g, P, p, M);
  // far ear
  g.begin(4.6);
  const ear = (dx: number, dy: number, far: boolean) => {
    g.bias = far ? -0.18 : 0;
    const e: Pt = [head[0] + dx, head[1] + dy];
    if (q.ear === "round") { g.blob(e[0], e[1], q.rh * 0.42, q.rh * 0.42, M.ear ?? M.fur); g.blob(e[0] + 0.3, e[1] + 0.3, q.rh * 0.22, q.rh * 0.22, M.inner ?? M.fur); }
    else if (q.ear === "point") g.slab([[e[0] - q.rh * 0.35, e[1] + q.rh * 0.45], [e[0] + q.rh * 0.35, e[1] + q.rh * 0.45], [e[0] - q.rh * 0.1 - p.reach * 1.5, e[1] - q.rh * 0.75]], M.ear ?? M.fur, 1);
    else if (q.ear === "flop") g.limb(e[0], e[1], e[0] - q.rh * 0.45 - p.reach, e[1] + q.rh * 0.9, q.rh * 0.3, q.rh * 0.22, M.ear ?? M.fur);
    else g.blob(e[0], e[1], q.rh * 0.22, q.rh * 0.2, M.ear ?? M.fur);
    g.bias = 0;
  };
  ear(q.rh * 0.15, -q.rh * 0.85, true);
  g.begin(5);
  g.limb(sh[0], sh[1] - q.rc * 0.2, head[0] - q.rh * 0.3, head[1] + q.rh * 0.2, q.rc * 0.8, q.rh * 0.8, M.fur, 0.95);
  g.blob(head[0], head[1], q.rh, q.rh * 0.92, M.fur);
  g.begin(5.3);
  g.limb(head[0] + q.rh * 0.3, head[1] + q.rh * 0.35, jawTip[0], jawTip[1], q.rh * 0.38, q.rh * 0.24, M.muzzle ?? M.fur, 0.9);
  if (p.jaw > 0.2) g.line(head[0] + q.rh * 0.4, head[1] + q.rh * 0.4, jawTip[0] - 0.5, jawTip[1] - 1, { em: "#5a0a1c", own: false }, 1);
  g.begin(5.6);
  g.limb(head[0] + q.rh * 0.2, head[1] - q.rh * 0.05, snout[0], snout[1], q.rh * 0.55, q.rh * 0.34, M.muzzle ?? M.fur, 0.9);
  const nz: Pt = [snout[0] + q.rh * 0.3, snout[1] - 0.5];
  g.px(nz[0], nz[1], { make: true, em: q.nose ?? "#1a1020" }); g.px(nz[0], nz[1] + 1, { make: true, em: q.nose ?? "#1a1020" });
  if (p.jaw > 0.3) { g.px(snout[0] + 0.5, snout[1] + q.rh * 0.35, { make: true, em: "#ffffff" }); g.px(jawTip[0] - 1.5, jawTip[1] - 1, { make: true, em: "#ffffff" }); }
  // eye: a dark socket, a bright iris, a glint; lit red-hot during the wind-up
  const ex = Math.round(head[0] + q.rh * 0.2), ey = Math.round(head[1] - q.rh * 0.25), lit = p.glow > 0.5;
  g.stamp(ex - 1, ey - 1, ["ooo", "oIW", "oIo"], { o: { em: "#14101c" }, I: { em: lit ? "#ff5a3a" : q.eye }, W: { em: "#ffffff" } });
  if (lit) g.lights.push({ x: ex, y: ey, z: 10, c: "#ff5a3a", p: 0.5, r: 12 });
  g.begin(5.9);
  ear(-q.rh * 0.25, -q.rh * 0.75, false);
  for (const l of legs.filter((x) => !x.far)) leg(l);
  q.atkFx?.(g, P, p, M, p.fx);
  const out = g.render("#7a98ff", 0.4);
  out.outline(elite ? "#5a1020" : "#14111f");
  if (elite) out.rim("#ffd27a", "#3a1a40", 0.45, 0.2);
  return out;
}

// ---- the animals
const fur = (g: Rig, c: string, extra: Record<string, string> = {}) => {
  const m: Mats = { fur: g.mat(ramp(c)) };
  for (const [k, v] of Object.entries(extra)) m[k] = g.mat(ramp(v));
  return m;
};
const spit = (g: Rig, x: number, y: number, n: number, col: string) => { for (let i = 0; i < n; i++) g.px(x + i * 1.6, y - Math.sin(i) * 1.5, { air: true, em: col }); };

const QUADS: Record<string, Quad> = {
  // Sewer Rat: lean, quick, a long pink tail; it rears up and snaps.
  rat: {
    w: 34, h: 24, len: 12, leg: 4.2, rb: 3.6, rc: 3, rh: 2.8, snout: 3, legR: 1, ear: "round", tail: "rat", tailLen: 12, eye: "#ff4a5a", nose: "#f08aa0",
    mats: (g) => fur(g, "#6a6280", { belly: "#a49cb8", muzzle: "#8a82a2", ear: "#f08aa0", inner: "#c86a88", tail: "#e08aa0", leg: "#e08aa0", paw: "#f0a0b4" }),
    atk: (i) => [{ rear: 0.5, glow: 1, jaw: 0.4 }, { rear: 0.8, glow: 1, jaw: 1, head: -0.4 }, { reach: 1, jaw: 1, head: 0.4 }, { reach: 0.4, jaw: 0.2 }][i],
  },
  // Golden Rat: the same build in gold leaf, coins sliding off it.
  goldrat: {
    w: 34, h: 24, len: 12, leg: 4.2, rb: 3.8, rc: 3.1, rh: 2.9, snout: 3, legR: 1, ear: "round", tail: "rat", tailLen: 12, eye: "#40e0ff", nose: "#c87a20",
    mats: (g) => ({ fur: g.mat(ramp("#e8b83a", "#4a1e0a", "#fffbe0", 0.8, 0.7), 4), belly: g.mat(ramp("#ffe08a", "#5a2a0a")), muzzle: g.mat(ramp("#f4c84a", "#4a1e0a")), ear: g.mat(ramp("#f4c84a")), tail: g.mat(ramp("#d8a030")), leg: g.mat(ramp("#c89028")), paw: g.mat(ramp("#e8b83a")) }),
    deco: (g, P) => { for (let i = 0; i < 3; i++) g.px(P.hip[0] + 2 + i * 3, P.hip[1] - 3 - (i % 2), { em: "#fffbe0" }); },
    atk: (i) => [{ crouch: 0.6, glow: 1 }, { crouch: 0.9, glow: 1, tail: 2 }, { reach: 0.6 }, { }][i],
    atkFx: (g, P, p, M, i) => { if (i >= 1) for (let k = 0; k < 4; k++) g.blob(P.hip[0] - 3 - k * 2.5, -1 - (k % 2) * 2, 1.3, 1, M.fur); },
  },
  // Plague Rat: mangy and green-tinged, sores, it leaves a toxic drool.
  plaguerat: {
    w: 38, h: 26, len: 13, leg: 4.4, rb: 4, rc: 3.3, rh: 3, snout: 3, legR: 1.1, ear: "round", tail: "rat", tailLen: 13, eye: "#c8ff4a", nose: "#6a8a3a",
    mats: (g) => fur(g, "#5a6a4a", { belly: "#8a9a6a", muzzle: "#6a7a5a", ear: "#c87a8a", inner: "#8a4a5a", tail: "#a07a7a", leg: "#a07a7a", paw: "#b08a8a", sore: "#8cf05a" }),
    deco: (g, P, p, M) => { for (const [dx, dy] of [[-2, -2], [2, -3], [4, -1]]) g.blob(P.hip[0] + 4 + dx, P.hip[1] + dy, 1, 0.8, M.sore); },
    atk: (i) => [{ head: 0.5, jaw: 0.5, glow: 1 }, { head: 0.7, jaw: 1, glow: 1 }, { head: 0.7, jaw: 1, fx: 1 }, { head: 0.2 }][i],
    atkFx: (g, P, p) => { if (p.fx > 0) for (let k = 0; k < 4; k++) g.px(P.jawTip[0] - 1 + k * 0.6, P.jawTip[1] + 1 + k * 1.4, { air: true, em: k % 2 ? "#8cf05a" : "#e0ffa0" }); },
  },
  // Alley Hound: big, scarred, a spiked collar; stops, aims and charges.
  hound: {
    w: 50, h: 36, len: 18, leg: 8, rb: 5, rc: 5.6, rh: 4.2, snout: 4.4, legR: 1.7, ear: "point", tail: "stub", eye: "#ffd23a", nose: "#14101c",
    mats: (g) => ({ ...fur(g, "#7a5a44", { belly: "#b8987a", muzzle: "#a8886a", leg: "#6a4a36", paw: "#4a3428", ear: "#5a3e2e" }), collar: g.mat(ramp("#c8303a")), stud: g.mat(ramp("#c8d0e0", "#202438", "#ffffff"), 4) }),
    deco: (g, P, p, M) => { g.begin(5.2); g.limb(P.sh[0] + 1, P.sh[1] - 2.5, P.sh[0] + 3, P.sh[1] + 2.5, 1.3, 1.3, M.collar); for (const t of [0.2, 0.6, 1]) g.px(P.sh[0] + 1 + t * 2, P.sh[1] - 2.5 + t * 5, { mat: M.stud }); },
    atk: (i) => [{ crouch: 0.7, glow: 1, head: 0.3, tail: 1 }, { crouch: 1, glow: 1, head: 0.35, jaw: 0.3 }, { reach: 1, jaw: 1, u: 0.25 }, { reach: 0.7, jaw: 0.7, u: 0.75 }][i],
  },
  // Ankle Biter: a tiny chihuahua with huge ears and a red sweater; it yaps and lunges.
  chihuahua: {
    w: 28, h: 24, len: 8, leg: 4.4, rb: 2.8, rc: 3, rh: 3.4, snout: 1.8, legR: 0.85, ear: "point", tail: "curl", tailLen: 5, eye: "#2a1810", nose: "#14101c",
    mats: (g) => fur(g, "#d8a874", { belly: "#f0d0a8", muzzle: "#e8c094", ear: "#d89a6a", inner: "#f0a0a8", sweater: "#d83a4a", leg: "#c8986a" }),
    deco: (g, P, p, M) => { g.begin(2.7); g.limb(P.hip[0] + 1.5, P.hip[1], P.sh[0], P.sh[1], 2.9, 3.1, M.sweater, 0.9); },
    atk: (i) => [{ jaw: 1, glow: 1, head: -0.3 }, { jaw: 0, glow: 1 }, { reach: 1, jaw: 1 }, { jaw: 0.6 }][i],
    atkFx: (g, P, p, M, i) => { if (p.jaw > 0.5) for (const [dx, dy] of [[3, -3], [4, 0], [3, 3]]) g.line(P.snout[0] + dx, P.snout[1] + dy, P.snout[0] + dx + 2, P.snout[1] + dy * 1.4, { air: true, em: "#fff6c8" }); },
  },
  // Bulldog Bouncer: a wide barrel with a spiked collar and a bouncer's earpiece; it shoulder-charges.
  bulldog: {
    w: 52, h: 38, len: 14, leg: 5.6, rb: 6.2, rc: 7.8, rh: 5.6, snout: 2.2, legR: 2.1, ear: "tiny", tail: "stub", eye: "#ff4a3a", nose: "#14101c",
    mats: (g) => ({ ...fur(g, "#8a6a52", { belly: "#e8d8c4", muzzle: "#e0ccb4", leg: "#7a5a44", ear: "#4a3428" }), collar: g.mat(ramp("#1e1c26")), stud: g.mat(ramp("#e8c04a", "#4a2a10"), 3) }),
    deco: (g, P, p, M) => { g.begin(5.2); g.limb(P.sh[0] + 1, P.sh[1] - 4, P.sh[0] + 3, P.sh[1] + 3, 1.8, 1.8, M.collar); for (const t of [0.15, 0.5, 0.85]) g.px(P.sh[0] + 1 + t * 2, P.sh[1] - 4 + t * 7, { mat: M.stud }); g.begin(5.75); g.blob(P.snout[0] - 1, P.snout[1] + 2.4, 3.2, 2.2, M.muzzle); g.px(P.snout[0], P.snout[1] + 3.6, { make: true, em: "#ffffff" }); g.px(P.snout[0] + 2, P.snout[1] + 3.4, { make: true, em: "#ffffff" }); g.limb(P.head[0] - 3.5, P.head[1] - 1, P.head[0] - 4.5, P.head[1] + 2.5, 0.8, 0.6, M.collar); },
    atk: (i) => [{ crouch: 0.8, glow: 1, head: 0.4 }, { crouch: 1, glow: 1, head: 0.5, puff: 0.6 }, { reach: 1, head: 0.5, jaw: 0.4 }, { reach: 0.5 }][i],
  },
  // K9 Unit: a lean police shepherd in a vest with a light on its back; it locks on and sprints.
  k9: {
    w: 50, h: 36, len: 17, leg: 8, rb: 4.6, rc: 5.2, rh: 4, snout: 4.4, legR: 1.6, ear: "point", tail: "bushy", tailLen: 9, eye: "#ffd23a", nose: "#14101c",
    mats: (g) => ({ ...fur(g, "#8a6a44", { belly: "#c8a478", muzzle: "#4a3a2e", leg: "#a07a4e", ear: "#3a2e26", tail: "#5a4434" }), vest: g.mat(ramp("#2a3a6a", "#0a0c20", "#a8c0ff")), lamp: g.mat(ramp("#e8eef8", "#202438", "#ffffff"), 4) }),
    deco: (g, P, p, M) => { g.begin(2.8); g.limb(P.hip[0] + 3, P.hip[1] - 0.5, P.sh[0] - 1.5, P.sh[1] - 0.5, 3.8, 4.4, M.vest, 0.7); g.begin(3.2); g.blob((P.hip[0] + P.sh[0]) / 2 + 1, P.sh[1] - 4.5, 1.6, 1.2, M.lamp); },
    atk: (i) => [{ crouch: 0.6, glow: 1, head: 0.2, tail: 1 }, { crouch: 0.9, glow: 1, head: 0.25 }, { reach: 1, jaw: 1, u: 0.25 }, { reach: 0.6, jaw: 0.6, u: 0.75 }][i],
    atkFx: (g, P, p) => { const x = (P.hip[0] + P.sh[0]) / 2 + 1, y = P.sh[1] - 6; if (p.glow > 0.5) { g.px(x, y, { make: true, em: (p.crouch > 0.8 ? "#3a8aff" : "#ff3a4a") }); g.lights.push({ x, y, z: 10, c: p.crouch > 0.8 ? "#3a8aff" : "#ff3a4a", p: 0.8, r: 20 }); } },
  },
  // Faker Possum: grey, ratty-tailed, white face; it plays dead and springs back hissing.
  possum: {
    w: 40, h: 28, len: 13, leg: 4.2, rb: 4.4, rc: 3.6, rh: 3.2, snout: 3.6, legR: 1.1, ear: "round", tail: "rat", tailLen: 14, eye: "#14101c", nose: "#f08aa0",
    mats: (g) => fur(g, "#9a96a6", { belly: "#d8d4e0", muzzle: "#f4f0f6", ear: "#2a2430", inner: "#f08aa0", tail: "#e8c0c8", leg: "#3a3440", paw: "#f0b0bc" }),
    atk: (i) => [{ crouch: 0.4, jaw: 1, glow: 1, puff: 0.6 }, { crouch: 0.5, jaw: 1, glow: 1, puff: 1 }, { reach: 0.8, jaw: 1, puff: 0.6 }, { }][i],
  },
  // Trash Bandit: a raccoon with a robber's mask and a sack of your XP over its shoulder.
  bandit: {
    w: 40, h: 30, len: 12, leg: 4.8, rb: 4.6, rc: 4.2, rh: 3.6, snout: 2.8, legR: 1.2, ear: "point", tail: "bushy", tailLen: 9, eye: "#ffd23a", nose: "#14101c",
    mats: (g) => ({ ...fur(g, "#7a7484", { belly: "#c8c0cc", muzzle: "#ece6ee", ear: "#3a3440", tail: "#6a6474", tip: "#2a2430", leg: "#3a3440" }), mask: g.mat(ramp("#1e1a26")), sack: g.mat(ramp("#b89a6a", "#2a1a14")) }),
    deco: (g, P, p, M) => { const h = P.head; g.begin(5.8); g.limb(h[0] - 2.5, h[1] - 1, h[0] + 2.8, h[1] - 0.8, 1.2, 1.1, M.mask, 0.6); g.begin(0.8); g.blob(P.hip[0] + 1, P.hip[1] - 5, 3.6, 3.2, M.sack); g.px(P.hip[0] + 1, P.hip[1] - 5, { em: "#8cf05a" }); },
    atk: (i) => [{ glow: 1, crouch: 0.3 }, { glow: 1, reach: 0.4 }, { reach: 1, u: 0.25 }, { reach: 0.6, u: 0.75 }][i],
    atkFx: (g, P, p) => { if (p.reach > 0.5) for (let k = 0; k < 3; k++) g.px(P.hip[0] - 4 - k * 3, P.hip[1] - 2 + k, { air: true, em: "#8cf05a" }); },
  },
  // Stink Bomb: a skunk with a white stripe and a huge tail; it raises it, shakes, and bursts.
  skunk: {
    w: 38, h: 30, len: 11, leg: 4, rb: 4.4, rc: 3.8, rh: 3.2, snout: 2.6, legR: 1.1, ear: "round", tail: "plume", tailLen: 12, eye: "#14101c", nose: "#14101c",
    mats: (g) => ({ ...fur(g, "#2a2632", { belly: "#3a3644", muzzle: "#3a3644", ear: "#2a2632", tail: "#2a2632", tip: "#f4f0f6", leg: "#1e1a26" }), stripe: g.mat(ramp("#f4f0f6", "#4a4458")) }),
    deco: (g, P) => { g.begin(2.7); g.line(P.hip[0], P.hip[1] - 4, P.sh[0] + 2, P.sh[1] - 4.5, { mat: 0 as never }, 1); },
    atk: (i) => [{ puff: 0.6, glow: 1, tail: 1 }, { puff: 1, glow: 1, tail: -1 }, { puff: 1.2, glow: 1, fx: 1 }, { puff: 0.4 }][i],
    atkFx: (g, P, p) => { if (p.fx > 0) for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; g.px(P.tailRoot[0] - 4 + Math.cos(a) * 6, P.tailRoot[1] - 8 + Math.sin(a) * 4, { air: true, em: k % 2 ? "#8cf05a" : "#c8ff8a" }); } },
  },
  // Ghost Cat: translucent, lit from inside, a long tail; it fades in and pounces.
  ghostcat: {
    w: 38, h: 32, len: 12, leg: 5.4, rb: 3.8, rc: 3.8, rh: 3.4, snout: 1.6, legR: 1.1, ear: "point", tail: "curl", tailLen: 12, eye: "#5af0ff", nose: "#a8f0ff",
    mats: (g) => ({ fur: g.mat(ramp("#9ac8e8", "#1a2a5a", "#ffffff", 0.7, 0.7), 2), belly: g.mat(ramp("#d0ecff", "#2a3a6a")), muzzle: g.mat(ramp("#c0e0ff", "#2a3a6a")), ear: g.mat(ramp("#9ac8e8", "#1a2a5a")), inner: g.mat(ramp("#5af0ff", "#0a2a4a")) }),
    atk: (i) => [{ crouch: 0.8, glow: 1, tail: 1 }, { crouch: 1, glow: 1, tail: -1 }, { reach: 1, jaw: 1, rear: 0.2 }, { reach: 0.4 }][i],
    atkFx: (g, P, p) => { if (p.reach > 0.5) for (let k = 0; k < 5; k++) g.px(P.hip[0] - 3 - k * 2.5, P.hip[1] - 1 + Math.sin(k) * 2, { air: true, em: "#5af0ff80" }); },
  },
};
// The skunk's stripe needs its own material; patch the deco to use it.
QUADS.skunk.deco = (g, P, p, M) => { g.begin(2.7); g.line(P.hip[0], P.hip[1] - 3.5, P.sh[0] + 1.5, P.sh[1] - 4, { mat: M.stripe } as Brush, 2); };

const SCALE_KEY = new Map<string, CritterSprite>();
export function critter(kind: string, elite = false): CritterSprite | null {
  const q = QUADS[kind];
  if (!q) return null;
  const key = kind + (elite ? ":e" : "");
  const hit = SCALE_KEY.get(key);
  if (hit) return hit;
  const pose = (o: Partial<QPose>) => ({ ...Q0, ...o });
  // The figure from Blender, if there is one; the light on the K9's back is part of the model.
  const fx = !!q.atkFx && kind !== "k9";
  const fig = figureSprite(kind, 6, elite, fx ? 8 : 0, fx ? (p, i) => { if (i >= 0) p.draw(quad(q, pose({ ...q.atk(i), fx: i }), false, true), p.ox - Math.round(q.w * 0.5), p.oy - (q.h - 3)); } : undefined);
  if (fig) { SCALE_KEY.set(key, fig); return fig; }
  const frames = Array.from({ length: 6 }, (_, i) => quad(q, pose({ u: i / 6, tail: Math.sin((i / 6) * TAU) }), elite).canvas());
  const atk = Array.from({ length: 4 }, (_, i) => quad(q, pose({ ...q.atk(i), fx: i }), elite).canvas());
  const fl = quad(q, pose({ crouch: 0.3 }), false);
  fl.silhouette("#fff6ea");
  const s: CritterSprite = { frames, atk, tell: atk[0], flash: fl.canvas(), w: q.w, h: q.h, ax: Math.round(q.w * 0.5), ay: q.h - 3 };
  SCALE_KEY.set(key, s);
  return s;
}
export const CRITTERS = Object.keys(QUADS);
