// The twelve playable Strays as posed, lit figures (owner 11.11.: "much more detail, character depth, a real
// skeleton"). Every Stray stands on the same skeleton: pelvis, spine, neck and head, two arms with elbows and two
// legs with knees, feet that pitch, plus tail, ears and cloth that swing after the body. A pose is a record of
// numbers, an animation a function from frame to pose, and each Stray brings a painter that dresses the skeleton
// through the lit-sprite painter (gfx/rig), so light, cast shadow and rim light come out the same for all twelve.
// Drawing only; the game never reads any of this.
import { Pix, mix, rgba } from "./pixel";
import { Rig, bend } from "./rig";

export const HW = 84, HH = 88, HCX = 42, HGY = 79;
/** How much larger the heads are than the points on them are written (owner 23.12.: the faces were too small to be seen). */
export const HEAD = 1.32;
export type Pt = [number, number];
export type HPose = Record<string, number>;
export const TAU = Math.PI * 2;
export const ease = (t: number) => t * t * (3 - 2 * t);
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const hex2 = (a: number) => Math.round(clamp(a, 0, 255)).toString(16).padStart(2, "0");
export const alpha = (c: string, a: number) => c.slice(0, 7) + hex2(a * 255);

// A six-step ramp around one colour: shadows drift to violet, lights to warm cream, the way hand-picked ramps do.
export function tones(c: string, dark = "#1a1234", light = "#fff3d0", d = 0.8, l = 0.5): string[] {
  return [mix(c, dark, d), mix(c, dark, d * 0.62), mix(c, dark, d * 0.3), c, mix(c, light, l * 0.42), mix(c, light, l)];
}

export const HBASE: HPose = {
  px: 0, py: 0, lean: 0, br: 0,       // pelvis offset (py down), torso tilt (forward +), breath
  hx: 0, hy: 0, tilt: 0,              // head offset and tilt
  ax: 1.5, ay: 9.8, ab: 1,            // near hand from its shoulder, elbow side
  bx: -0.5, by: 9.8, bb: 1,           // far hand
  fx: -2.6, fy: 0, fa: 0,             // near foot: x, lift, pitch (toe down +)
  gx: 3, gy: 0, ga: 0,                // far foot
  wa: 0, wk: 0, wb: 0,                // weapon angle, weapon state, second weapon value
  tail: 0, ear: 0, cloth: 0,          // what swings after the body
  blink: 0, mo: 0, eye: 0,            // face: lids, mouth open, mood (1 fierce, 2 squeezed shut, 3 glad)
  e: 0, e2: 0, fl: 0, aura: 0,        // effect progress, second effect, flash, ultimate aura
  rot: 0, air: 0, fade: 1, t: 0,      // whole figure: tip over, off the ground, fade, frame clock
};

export type Build = {
  leg: number; torso: number; hip: number; chest: number; arm: number; armR: number; legR: number;
  hrx: number; hry: number; neck: number; stoop?: number; foot?: number; hipW?: number; shW?: number;
  /** How large the head is drawn (HEAD if not given): a boxer has a small one on wide shoulders, a pup a big one. */
  head?: number;
  /** Floats this many pixels above the ground; comes down when it falls. */
  hover?: number;
};
/**
 * How far the Stray has awakened in this run (owner 22.12.: "a glow that changes with the build"): rank 0 to 3 and the
 * colours of the element the build leans on. 1 lights eyes and weapon, 2 the ends of hair and coat, 3 brings the ring of
 * the element and the Stray's own awakened form.
 */
export type Look = { rank: number; el: string; cols: [string, string, string] };
export type HAnim = { n: number; at: (i: number) => HPose };
export type Ctx = {
  g: Rig; p: HPose; B: Build; M: Record<string, number>;
  P: Pt; C: Pt; N: Pt; H: Pt; u: Pt; f: Pt; look?: Look;
  SA: Pt; EA: Pt; HA: Pt; SB: Pt; EB: Pt; HB: Pt;
  LA: Pt; KA: Pt; FA: Pt; LB: Pt; KB: Pt; FB: Pt;
  /** A point on the head, dx to the front and dy down from its centre; tilts with the head. */
  hp: (dx: number, dy: number) => Pt;
  /** A point on the torso: a to the front, b up from the pelvis. */
  tp: (a: number, b: number) => Pt;
};
export type Hero = {
  build: Build;
  /** Element colours for effects: core, mid, edge. */
  aura: [string, string, string];
  rim?: string;
  mats: (g: Rig) => Record<string, number>;
  /** How it stands at rest and how it carries its weapon on the run (u: 0..1 through the stride). */
  stance?: HPose;
  carry?: (u: number) => HPose;
  back?: (c: Ctx) => void;
  /** Own legs (bare shins, claws, shorts). side 0 near, 1 far. Return true if it drew the leg itself. */
  leg?: (c: Ctx, side: number) => boolean | void;
  torso: (c: Ctx) => void;
  head: (c: Ctx) => void;
  /** Sleeve detail after the arm is laid; side 0 near, 1 far. */
  sleeve?: (c: Ctx, side: number) => void;
  /** What the far hand holds or wears. Return true if it drew the hand itself. */
  farHand?: (c: Ctx) => boolean | void;
  nearHand?: (c: Ctx) => boolean | void;
  front?: (c: Ctx) => void;
  /** The awakened form (rank 3): what appears behind the figure, and in front of it. */
  wake?: (c: Ctx) => void;
  wakeFront?: (c: Ctx) => void;
  /** Awakened: copies of the figure behind it, by their distance. */
  echo?: number[];
  attack: HAnim;
  /** The figure's own way to move: changes on top of a shared animation (a stomp, a low run, a float). Gets the frame and the pose so far. */
  motion?: Record<string, (i: number, p: HPose) => HPose>;
  idle2?: HAnim;
  /** Changes on top of the shared ultimate / victory pose. */
  ult?: (i: number) => HPose;
};

// ---- skeleton
export function solve(p: HPose, B: Build, g: Rig, M: Record<string, number>): Ctx {
  const lean = p.lean + (B.stoop ?? 0), u: Pt = [Math.sin(lean), -Math.cos(lean)], f: Pt = [-u[1], u[0]];
  const P: Pt = [p.px, -B.leg + p.py];
  const N: Pt = [P[0] + u[0] * B.torso, P[1] + u[1] * B.torso - p.br * 0.4];
  const C: Pt = [P[0] + u[0] * B.torso * 0.6, P[1] + u[1] * B.torso * 0.6];
  const H: Pt = [N[0] + u[0] * 2 + p.hx, N[1] - B.neck - 2.3 + p.hy];
  const tp = (a: number, b: number): Pt => [P[0] + f[0] * a + u[0] * b, P[1] + f[1] * a + u[1] * b];
  const ct = Math.cos(p.tilt), st = Math.sin(p.tilt), big = B.head ?? HEAD;
  const hp = (dx: number, dy: number): Pt => { dx *= big; dy *= big; return [H[0] + dx * ct - dy * st, H[1] + dx * st + dy * ct]; };
  const sw = B.shW ?? 4.3, hw = B.hipW ?? 1.9, L = B.arm / 2, T = B.leg - 1.4, as = B.arm / 11;
  // Three-quarter view: the near shoulder and hip sit to the back, the far ones show at the front edge.
  const SA: Pt = [N[0] - u[0] * 2.2 - f[0] * (sw - 0.2), N[1] - u[1] * 2.2 - f[1] * (sw - 0.2)];
  const SB: Pt = [N[0] - u[0] * 2.2 + f[0] * (sw + 0.3), N[1] - u[1] * 2.2 + f[1] * (sw + 0.3)];
  const a = bend(SA[0], SA[1], SA[0] + p.ax * as, SA[1] + p.ay * as, L, L, p.ab), b = bend(SB[0], SB[1], SB[0] + p.bx * as, SB[1] + p.by * as, L, L, p.bb);
  const LA: Pt = [P[0] - hw, P[1] + 0.5], LB: Pt = [P[0] + hw * 0.9, P[1] + 0.5];
  const ka = bend(LA[0], LA[1], p.fx, -1.6 - p.fy, T / 2, T / 2, -1), kb = bend(LB[0], LB[1], p.gx, -1.6 - p.gy, T / 2, T / 2, -1);
  return {
    g, p, B, M, P, C, N, H, u, f, hp, tp,
    SA, EA: [a[0], a[1]], HA: [a[2], a[3]], SB, EB: [b[0], b[1]], HB: [b[2], b[3]],
    LA, KA: [ka[0], ka[1]], FA: [ka[2], ka[3]], LB, KB: [kb[0], kb[1]], FB: [kb[2], kb[3]],
  };
}

// ---- shared parts
export function leg(c: Ctx, side: number) {
  const { g, M, B } = c, hip = side ? c.LB : c.LA, knee = side ? c.KB : c.KA, ank = side ? c.FB : c.FA, pitch = side ? c.p.ga : c.p.fa;
  const r = B.legR, fl = B.foot ?? 4.6;
  g.limb(hip[0], hip[1], knee[0], knee[1], r + 0.3, r, M.leg, 0.9);
  g.limb(knee[0], knee[1], ank[0], ank[1] - 0.6, r, r - 0.3, M.shin ?? M.leg, 0.9);
  // The shoe: heel under the ankle, toe out front, pitching with the step.
  const tx = ank[0] + Math.cos(pitch) * fl, ty = ank[1] + 0.2 + Math.sin(pitch) * fl;
  g.limb(ank[0] - 1, ank[1] + 0.1, tx, ty, 1.9, 1.6, M.shoe, 0.9);
  if (M.sole) for (let k = -2; k <= fl + 1; k++) g.px(ank[0] + Math.cos(pitch) * k, ank[1] + 1.6 + Math.sin(pitch) * k, { mat: M.sole });
}
export function arm(c: Ctx, side: number) {
  const { g, M, B } = c, s = side ? c.SB : c.SA, e = side ? c.EB : c.EA, h = side ? c.HB : c.HA;
  g.limb(s[0], s[1], e[0], e[1], B.armR + 0.3, B.armR, M.arm, 0.8);
  g.limb(e[0], e[1], h[0], h[1], B.armR, B.armR - 0.2, M.fore ?? M.arm, 0.8);
}
export function hand(c: Ctx, side: number, r = 1.9, mat?: number) {
  const h = side ? c.HB : c.HA;
  c.g.blob(h[0], h[1], r, r, mat ?? c.M.hand);
}
// A tail (or scarf, or ribbon) as a chain of short bones: each one turns a little further than the last.
export function chain(c: Ctx, x: number, y: number, ang: number, n: number, seg: number, r0: number, r1: number, mat: (i: number) => number, turn: (a: number, i: number) => number): Pt[] {
  const pts: Pt[] = [[x, y]];
  for (let i = 0; i < n; i++) {
    const a = i / n, r = r0 + (r1 - r0) * a, nx = x + Math.cos(ang) * seg, ny = y + Math.sin(ang) * seg;
    c.g.limb(x, y, nx, ny, r, r0 + (r1 - r0) * ((i + 1) / n), mat(i));
    x = nx; y = ny; ang += turn(a, i); pts.push([x, y]);
  }
  return pts;
}
// An eye: white, iris and a glint; lids follow the mood. w x h pixels with its top left at (x, y).
export function eye(c: Ctx, at: Pt, w: number, h: number, iris: string, o: { white?: string; pupil?: string; slit?: boolean; lid?: number; look?: number } = {}) {
  const { g, p } = c, x = Math.round(at[0]), y = Math.round(at[1]), white = o.white ?? "#fbf6ea", pupil = o.pupil ?? "#14111f";
  if (p.blink > 0.5 || p.eye === 2) {
    for (let i = 0; i < w; i++) g.px(x + i, y + (h >> 1) + (p.eye === 2 && (i === 0 || i === w - 1) ? -1 : 0), { em: "#14111f" });
    return;
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g.px(x + i, y + j, { em: white });
  const ix = x + w - 2 + (o.look ?? 0);
  for (let j = 0; j < h; j++) { g.px(ix, y + j, { em: iris }); if (!o.slit) g.px(ix - 1, y + j, { em: iris }); }
  if (o.slit) { for (let j = 0; j < h; j++) { g.px(ix - 1, y + j, { em: iris }); g.px(ix + 1 < x + w ? ix + 1 : ix, y + j, { em: iris }); g.px(ix, y + j, { em: pupil }); } }
  else for (let j = Math.max(0, h - 2); j < h; j++) g.px(ix, y + j, { em: pupil });
  g.px(ix - (o.slit ? 1 : 1), y, { em: "#ffffff" });
  // Lids: a dark line over the eye; fierce pulls it down on the inside, glad arches it.
  const lid = o.lid ?? 1;
  if (lid) for (let i = -1; i <= w; i++) g.px(x + i, y - 1 + (p.eye === 1 && i >= w - 2 ? 1 : 0), { tone: -0.3 });
  if (p.eye === 1) for (let i = w - 2; i < w; i++) g.px(x + i, y, { em: "#14111f" });
  if (p.eye === 3) for (let i = 0; i < w; i++) g.px(x + i, y + h - 1, { tone: 0.1, em: undefined });
}
// A soft glow: additive pixels on the air and a light that falls on the figure.
export function glow(c: Ctx, x: number, y: number, r: number, col: string, power: number, z = 9) {
  const { g } = c;
  if (power <= 0) return;
  g.lights.push({ x, y, z, c: col, p: power, r: r * 3.2 });
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const d = Math.hypot(i, j) / r;
    if (d <= 1) g.px(x + i, y + j, { air: true, empty: true, em: alpha(col, Math.min(0.5, (1 - d) * 0.7 * power + 0.08)) });
  }
}
// A hard little spark or star of light on top of everything.
export function spark(c: Ctx, x: number, y: number, r: number, core: string, mid: string) {
  const { g } = c, B = { make: true } as const;
  for (let k = -r; k <= r; k++) { g.px(x + k, y, { ...B, em: mid }); g.px(x, y + k, { ...B, em: mid }); }
  for (let k = -(r >> 1); k <= r >> 1; k++) { g.px(x + k, y + k, { ...B, em: mid }); g.px(x + k, y - k, { ...B, em: mid }); }
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (r > 1 && Math.abs(i) + Math.abs(j) < 2) g.px(x + i, y + j, { ...B, em: core });
  g.px(x, y, { ...B, em: core });
}

export function paintHero(h: Hero, pose: HPose, look?: Look): Pix {
  const p = { ...HBASE, ...pose }, g = new Rig(HW, HH), lie = Math.abs(Math.sin(p.rot));
  g.ox = HCX + lie * 15; g.oy = HGY - p.air - lie * 6.5 - (h.build.hover ?? 0) * (1 - lie);
  g.ink = 0.2; g.crisp = true;
  g.turn(p.rot);
  const M = h.mats(g); if (M.skin) g.soften(M.skin, 0.6);
  const c = solve(p, h.build, g, M), B = h.build, rank = look?.rank ?? 0;
  c.look = look;
  g.begin(0.5);
  if (rank >= 3) h.wake?.(c);
  h.back?.(c);
  // Far arm and far leg sit a step darker: they are on the side away from the light.
  g.bias = -0.13;
  g.begin(1); arm(c, 1); h.sleeve?.(c, 1);
  g.begin(1.2); if (!h.farHand?.(c)) hand(c, 1, 1.8);
  g.begin(1.6); if (!h.leg?.(c, 1)) leg(c, 1);
  g.bias = 0;
  g.begin(2.4); if (!h.leg?.(c, 0)) leg(c, 0);
  // Hips in the cloth of the trousers, then the chest on top of them.
  g.begin(2.8);
  g.blob(c.P[0], c.P[1] + 0.4, B.hip - 0.4, 2.9, M.hips ?? M.leg);
  g.begin(3.2);
  const w0 = c.tp(0, 2.4);
  g.limb(w0[0], w0[1], c.C[0], c.C[1], B.hip - 0.6, B.chest + p.br * 0.35, M.top, 0.9);
  g.limb(c.C[0], c.C[1], c.N[0], c.N[1] + 1.6, B.chest + p.br * 0.35, B.chest - 0.9, M.top, 0.9);
  h.torso(c);
  g.fat = B.head ?? HEAD; if (M.hair) g.mass = { mat: M.hair, x: c.H[0] - 1, y: c.H[1] - 1, r: 9.4 * g.fat, k: 0.6 };
  h.head(c);
  g.fat = 1; g.mass = null;
  g.begin(5.4); arm(c, 0); h.sleeve?.(c, 0);
  g.begin(6); const held = g.partNow; if (!h.nearHand?.(c)) hand(c, 0);
  if (look && rank >= 1) {
    // energy on whatever the hand holds, and its light on the body
    g.contour(held, alpha(look.cols[1], rank >= 2 ? 0.85 : 0.6), alpha(look.cols[0], rank >= 2 ? 0.95 : 0.7));
    g.lights.push({ x: c.HA[0] + 3, y: c.HA[1], z: 9, c: look.cols[1], p: 0.2 + rank * 0.12, r: 14 + rank * 3 });
  }
  g.begin(7);
  if (p.aura > 0) aura(c, h);
  if (rank >= 3) h.wakeFront?.(c);
  h.front?.(c);
  if (look && rank >= 3) halo(c, look);
  const pix = g.render(look && rank >= 2 ? look.cols[1] : h.rim ?? "#6a9cff", rank >= 2 ? 0.55 : 0.42);
  // Light has no outline: glowing air is taken out, the body gets its dark edge, then the light goes back round it.
  const air: [number, number][] = [];
  for (let i = 0; i < pix.data.length; i++) if (pix.data[i] && !g.solid(i)) { air.push([i, pix.data[i]]); pix.data[i] = 0; }
  pix.outline("#14111f");
  for (const [i, v] of air) if (!pix.data[i]) pix.data[i] = v;
  if (look && rank >= 3 && h.echo) {
    // echoes of the figure itself, standing behind it in the colour of the build
    const src = pix.data.slice(), [, m1] = look.cols, v1 = rgba(m1), body = src.map((v, i) => (g.solid(i) ? v : 0));
    h.echo.forEach((d, n) => {
      const dx = Math.round(d + Math.sin((p.t / 8) * TAU + n) * 1.2);
      for (let y = 1; y < HH - 1; y++) for (let x = 1; x < HW - 1; x++) {
        const i = y * HW + x, q = x - dx; if (q < 1 || q >= HW - 1 || pix.data[i]) continue;
        const k = y * HW + q; if (!body[k]) continue;
        const edge = !body[k - 1] || !body[k + 1] || !body[k - HW] || !body[k + HW], lum = ((body[k] & 255) + ((body[k] >>> 8) & 255) + ((body[k] >>> 16) & 255)) / 765, a0 = (edge ? 0.8 : 0.22 + lum * 0.45) * (1 - n * 0.35) * clamp((HH - 10 - y) / 26, 0.15);
        pix.data[i] = ((Math.round(a0 * 255) << 24) | (v1 & 0xffffff)) >>> 0;
      }
    });
  }
  if (p.fade < 1) for (let i = 0; i < pix.data.length; i++) { const v = pix.data[i], a = v >>> 24; if (a) pix.data[i] = ((Math.round(a * p.fade) << 24) | (v & 0xffffff)) >>> 0; }
  return pix;
}

/**
 * The ring of the element behind an awakened Stray: a thin broken circle and the element's own shapes riding on it. It
 * only paints where nothing stands, so it always lies behind the figure. One idle loop (8 frames) turns it by one step.
 */
function halo(c: Ctx, L: Look) {
  const { g, p } = c, [c0, c1, c2] = L.cols, R = 19, x0 = c.C[0] - 3, y0 = c.C[1] - 7, n = 12, turn = (p.t / 8) * (TAU / n);
  const put = (x: number, y: number, col: string) => g.px(x, y, { air: true, empty: true, em: col });
  g.lights.push({ x: x0 - 10, y: y0 - 6, z: 4, c: c1, p: 0.3, r: 34 });
  // the ring: bright at the crown, fading out towards the ground
  for (let a = 0; a < TAU; a += 0.5 / R) {
    const k = clamp(0.62 - Math.sin(a) * 0.75);
    if (k < 0.08) continue;
    put(x0 + Math.cos(a) * (R - 1), y0 + Math.sin(a) * (R - 1), alpha(c2, k * 0.7));
    put(x0 + Math.cos(a) * R, y0 + Math.sin(a) * R, alpha(k > 0.9 ? c0 : c1, k));
  }
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * TAU, co = Math.cos(a), si = Math.sin(a), k = clamp(0.62 - si * 0.75), big = i % 3 === 0 && !turn ? 1 : 0;
    if (k < 0.3) continue;
    const at = (r: number, s: number, col: string) => put(x0 + co * r - si * s, y0 + si * r + co * s, alpha(col, k)), len = 5 + big;
    if (L.el === "volt") for (let j = 0; j <= len; j++) at(R + 1 + j, j < 2 ? 0 : j < 4 ? 1.4 : 0, j < 3 ? c0 : c1);
    else if (L.el === "fire") for (let j = 0; j <= len; j++) for (let s = -1.6; s <= 1.6; s += 0.8) { if (Math.abs(s) <= (1 - j / len) * 1.8) put(x0 + co * (R + 1) + s, y0 + si * (R + 1) - j + (co > 0 ? 0 : 0), alpha(j < 2 ? c0 : j < 4 ? c1 : c2, k)); }
    else if (L.el === "frost") for (let j = 0; j <= len; j += 0.8) for (let s = -0.8; s <= 0.8; s += 0.8) { if (Math.abs(s) <= Math.min(j, (len - j) * 0.5)) at(R + 1 + j, s, s < 0 ? c0 : s ? c2 : c1); }
    else if (L.el === "toxic") { const r = 1.2 + (i % 2) * 0.8; for (let b = 0; b < TAU; b += 0.6) put(x0 + co * (R + 3.4) + Math.cos(b) * r, y0 + si * (R + 3.4) + Math.sin(b) * r, alpha(b > 3.4 && b < 5 ? c0 : c1, k)); }
    else if (L.el === "cash") { const w = 0.6 + 1.5 * Math.abs(Math.cos((p.t / 8) * Math.PI + i)); for (let y = -2; y <= 2; y++) for (let s = -w; s <= w; s += 0.5) if ((s / (w + 0.3)) ** 2 + (y / 2.5) ** 2 <= 1) put(x0 + co * (R + 3.6) + s, y0 + si * (R + 3.6) + y, alpha(s < -w * 0.2 ? c0 : y > 0 ? c2 : c1, k)); }
    else for (let j = 0; j < 4; j++) at(R + 1 + j, 0, c1);
  }
}

// The ultimate: light climbs up around the body in the Stray's own colours and falls back on it.
function aura(c: Ctx, h: Hero) {
  const { g, p } = c, [c0, c1, c2] = h.aura, k = p.aura, cy = c.C[1];
  g.lights.push({ x: c.C[0], y: cy + 10, z: 8, c: c1, p: 0.3 * k, r: 40 });
  for (let i = 0; i < 26; i++) {
    const a = rnd(i * 3.1) * TAU, sp = 0.5 + rnd(i * 7.7), ph = (p.t * 0.11 * sp + rnd(i)) % 1;
    const r = 11 + rnd(i * 1.7) * 6, x = Math.cos(a) * r * (1 - ph * 0.35), y = 8 - ph * 34 * k;
    const col = ph < 0.3 ? c0 : ph < 0.65 ? c1 : c2;
    g.px(c.C[0] + x, cy + y, { air: true, make: false, em: ph < 0.5 ? col : alpha(col, 0.5) });
    if (ph < 0.4 && i % 3 === 0) g.px(c.C[0] + x, cy + y + 1, { air: true, em: alpha(c1, 0.5) });
  }
  // a ring on the ground
  for (let a = 0; a < TAU; a += 0.09) {
    const rr = 14 + Math.sin(p.t * 0.9) * 1.2, x = Math.cos(a) * rr, y = Math.sin(a) * rr * 0.3;
    if (((a * 11 + p.t) | 0) % 3) g.px(x, y - 0.5, { air: true, em: alpha(a > Math.PI ? c2 : c1, 0.55 * k) });
  }
}

// ---- shared motion. Each returns only what differs from the rest pose.
const SIN = (u: number) => Math.sin(u * TAU), COS = (u: number) => Math.cos(u * TAU);
function step(ph: number, stride: number, lift: number): [number, number, number] {
  ph = ((ph % 1) + 1) % 1;
  if (ph < 0.5) { const s = ph * 2; return [stride * (1 - 2 * s), 0, s > 0.7 ? (s - 0.7) * 2.2 : s < 0.12 ? -0.35 : 0]; }
  const s = (ph - 0.5) * 2;
  return [-stride + 2 * stride * ease(s), lift * Math.sin(Math.PI * s) + (s < 0.5 ? 0.7 * Math.sin(Math.PI * s * 2) : 0), 0.9 * (1 - s) - 0.35 * s];
}
export const MOTION = {
  idle: (i: number): HPose => {
    const u = i / 8, b = SIN(u);
    return { br: b, hy: -0.45 * b - 0.2, ay: 9.8 - 0.35 * b, by: 9.8 - 0.3 * SIN(u - 0.08), tail: SIN(u - 0.15), ear: i === 5 ? 1 : 0, cloth: 0.25 * SIN(u - 0.2), blink: i === 6 ? 1 : 0, t: i };
  },
  run: (i: number): HPose => {
    const u = i / 8, [fx, fy, fa] = step(u, 5.2, 3.6), [gx, gy, ga] = step(u + 0.5, 5.2, 3.6);
    return {
      fx: fx - 0.4, fy, fa, gx: gx + 0.6, gy, ga, py: 0.5 + 0.9 * Math.cos(u * 2 * TAU + 0.5), lean: 0.17, px: 0.5,
      ax: 1 - 4.2 * COS(u), ay: 6.8 - 1.3 * Math.abs(COS(u)), bx: -0.5 + 4.2 * COS(u), by: 6.8 - 1.3 * Math.abs(COS(u)),
      hx: 0.6, hy: 0.5 * Math.cos(u * 2 * TAU - 0.6), tail: 1.2 * SIN(u - 0.2), cloth: 1.2 + 0.35 * Math.sin(u * 2 * TAU), ear: -0.6 + 0.3 * Math.sin(u * 2 * TAU), t: i,
    };
  },
  // Out of a run: the front foot plants, the weight falls back, coat and tail swing on past the body and settle.
  // (ax to by are added to the figure's own stance.)
  stop: (i: number): HPose & { ax: number; ay: number; bx: number; by: number } => {
    const k = [1, 0.72, 0.34, 0.1][i], on = [-0.5, -1.7, -0.7, 0.5][i];
    return { lean: -0.16 * k, px: -0.9 * k, py: 1.5 * k, fx: -2.6 - 1.2 * k, fy: 0, fa: 0.45 * k, gx: 3 + 2.6 * k, gy: 0.5 * (i === 0 ? 1 : 0), ga: -0.4 * k,
      ax: 1.8 * k, ay: -1.6 * k, bx: 1.4 * k, by: -1.8 * k, hx: 0.7 * k, hy: 0.4 * k, tilt: 0.08 * k, tail: on, ear: 0.8 * k, cloth: on * 0.9, t: i };
  },
  dash: (i: number): HPose => {
    const k = i % 2 ? 1 : -1;
    return { lean: 0.52, px: 2, py: 2.6 + (i % 2) * 0.5, fx: 2 + 6.5 * k, fy: k > 0 ? 0.4 : 2.6, fa: k > 0 ? -0.3 : 0.9, gx: 1 - 6.5 * k, gy: k > 0 ? 2.8 : 0.3, ga: k > 0 ? 0.9 : -0.3,
      ax: -5.5, ay: 2.5 + i % 2, bx: -6, by: 1.5 - (i % 2), hx: 1.4, hy: 0.6, tail: -1.5, cloth: 2.2, ear: -1, eye: 1, t: i };
  },
  hurt: (i: number): HPose => {
    const k = [1, 0.8, 0.5, 0.2][i % 4];
    return { lean: -0.34 * k, px: -1.6 * k, py: 1.2 * k, hx: -1.4 * k, hy: 0.6 * k, tilt: -0.28 * k, ax: 1.5 - 3 * k, ay: 9.8 - 4.5 * k, bx: -0.5 - 4 * k, by: 9.8 - 5.5 * k,
      fx: -2.6 + 0.5 * k, fy: 0, gx: 3 + 1.6 * k, gy: 1.8 * k, ga: -0.4 * k, eye: 2, mo: k, tail: 2 * k, ear: -1, cloth: -0.8 * k, t: i };
  },
  die: (i: number): HPose => {
    // hit, stagger, knees give, tip over backwards, bounce, lie still, fade
    const rot = -[0, 0.06, 0.16, 0.48, 1.02, 1.5, 1.57, 1.57, 1.57][i], k = clamp(i / 5);
    return { rot, air: i === 6 ? 1.6 : 0, fade: i === 7 ? 0.7 : i === 8 ? 0.35 : 1, lean: -0.3 + 0.3 * k, px: -1.5 * (1 - k), py: [1, 2.2, 3.4, 2.5, 1, 0, 0, 0, 0][i], hx: -1 - k, tilt: -0.3 - 0.25 * k,
      ax: -1 - 4 * k, ay: 5 - 9 * k, ab: -1, bx: -4 - 2 * k, by: 4 - 8 * k, fx: -2.6 + k, fy: 0.8 * k, gx: 3 + 2 * k, gy: 2.5 * k + (i > 5 ? 1 : 0), ga: -0.6 * k,
      eye: 2, mo: 1, tail: 2 - 3 * k, ear: -1, cloth: -1, t: i };
  },
  victory: (i: number): HPose => {
    // crouch, jump with a fist in the air, land, cheer
    const air = [0, 0, 4.5, 7.5, 7, 3.5, 0, 0][i], cr = [1.2, 2.8, 0, -0.5, -0.5, 0, 2.4, 0.8][i], up = clamp([0, 0.2, 0.8, 1, 1, 0.9, 0.7, 0.4][i]);
    return { air, py: cr, lean: 0.06 - 0.1 * up, ax: 2 + 2 * up, ay: 8 - 17 * up, ab: -1, bx: -1 - 2.5 * up, by: 8 - 13 * up, bb: 1,
      fx: -2.6 - (air > 3 ? 1 : 0), fy: air > 3 ? 1 : 0, fa: air > 0 ? 0.8 : 0, gx: 3 + (air > 3 ? 1.5 : 0), gy: air > 3 ? 2.2 : 0, ga: air > 0 ? 0.7 : 0,
      hy: -0.6 * up, tilt: -0.12 * up, eye: 3, mo: up, tail: 1.6 * SIN(i / 8), ear: air > 3 ? 1 : 0, cloth: air > 5 ? -1.2 : air > 0 ? 1 : 0, t: i };
  },
  ult: (i: number): HPose => {
    // gather low, burst up, hang in the light, come down
    const g = [0.5, 1, 1, 0, 0, 0, 0, 0, 0, 0][i], up = [0, 0, 0.1, 0.8, 1, 1, 1, 1, 0.8, 0.3][i], hov = i >= 3 && i <= 8 ? 2.4 + Math.sin(i * 1.3) * 0.7 : 0;
    return { air: hov, py: 3.4 * g, lean: 0.24 * g - 0.14 * up, hx: 0.8 * g, hy: 1.2 * g - 0.8 * up, tilt: 0.16 * g - 0.2 * up,
      ax: 3 * g + 4.5 * up, ay: 9.8 - 4 * g - 15 * up, ab: up > 0.5 ? -1 : 1, bx: 2 * g - 5 * up, by: 9.8 - 4 * g - 14 * up,
      fx: -2.6 - 1.4 * g - up * 0.6, fy: hov ? 0.8 : 0, fa: hov ? 0.9 : 0, gx: 3 + 1.2 * g + up, gy: 0, ga: hov ? 0.7 : 0,
      aura: i < 2 ? 0.25 + 0.2 * i : i === 9 ? 0.5 : 1, eye: 1, mo: up, tail: 2 * up + SIN(i / 5), ear: up, cloth: -1.6 * up + g, t: i };
  },
  idle2: (i: number): HPose => {
    // a look over the shoulder and a stretch
    const k = Math.sin((i / 8) * Math.PI);
    return { hx: -1.6 * k, tilt: -0.14 * k, lean: -0.06 * k, ax: 1.5 + k, ay: 9.8 - 2 * k, bx: -0.5 - k, by: 9.8 - 3 * k, tail: 2 * k, ear: i === 3 ? 1 : 0, blink: i === 7 ? 1 : 0, t: i };
  },
};
/** What the arms and the weapon do; taken from the attack when it plays over the run. */
export const UPPER = ["ax", "ay", "ab", "bx", "by", "bb", "wa", "wk", "wb", "e", "e2", "fl", "mo", "eye"];

// ---- helpers the figures share
export const tri = (c: Ctx, a: Pt, b: Pt, d: Pt, mat: number, bevel = 1.1) => c.g.slab([a, b, d], mat, bevel);
/**
 * Recolour part of the torso right after it is laid: everything inside (or outside) a band across its width. The band
 * runs from a0 to a1 at the pelvis and shifts by k0 / k1 per pixel of height: an open jacket, a shirt front, a belly.
 */
export function panel(c: Ctx, mat: number, inside: boolean, a0: number, a1: number, k0 = 0, k1 = 0, b0 = 0, b1 = 99) {
  for (let b = Math.max(0, b0); b <= Math.min(c.B.torso + 2.5, b1); b += 0.5) for (let a = -10; a <= 10; a += 0.5) {
    const on = a >= a0 + b * k0 && a <= a1 + b * k1;
    if (on === inside) { const q = c.tp(a, b); c.g.px(q[0], q[1], { mat, own: true }); }
  }
}
/** A seam, fold or stripe running up the torso at a (+ k per pixel of height). */
export function seam(c: Ctx, a: number, k: number, b0: number, b1: number, tone: number, mat?: number) {
  for (let b = b0; b <= b1; b += 0.5) { const q = c.tp(a + b * k, b); c.g.px(q[0], q[1], mat ? { mat, own: true } : { tone, own: true }); }
}
/** A belt or sash across the hips at height b. */
export function band(c: Ctx, b: number, mat: number, r = 1.2, drop = 0.6) {
  const a = c.tp(-c.B.hip + 0.3, b + drop), d = c.tp(c.B.hip - 0.3, b - drop);
  c.g.limb(a[0], a[1], d[0], d[1], r, r, mat, 0.5);
}
/** A blade trail: a crescent round (cx, cy) from angle a0 to a1, w thick in the middle; k fades it. */
export function crescent(c: Ctx, cx: number, cy: number, R: number, a0: number, a1: number, w: number, cols: [string, string, string], k = 1) {
  const n = Math.ceil(Math.abs(a1 - a0) * R * 1.5);
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = a0 + (a1 - a0) * u, th = w * Math.pow(Math.sin(Math.PI * u), 0.7);
    for (let t = 0; t <= th; t += 0.5) {
      const rr = R - t, d = t / Math.max(0.5, th), col = d < 0.3 ? cols[0] : d < 0.65 ? cols[1] : cols[2];
      c.g.px(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, { air: true, em: alpha(col, (d < 0.65 ? 1 : 0.5) * k) });
    }
  }
}
/** A flame standing on (x, y): a flickering teardrop in three colours that also lights the figure. */
export function flame(c: Ctx, x: number, y: number, size: number, t: number, cols: [string, string, string] = ["#fff6c8", "#ffb03a", "#e8501e"], lean = 0, light = 1) {
  const h = Math.round(size * 3.1);
  for (let j = 0; j <= h; j++) {
    const u = j / h, w = size * (u < 0.3 ? 0.62 + u * 1.3 : 1 - (u - 0.3) / 0.7) * (1 + 0.2 * Math.sin(t * 2.1 + j)), ox = lean * j + Math.sin(t * 1.7 + j * 0.9) * u * 1.1;
    for (let i = -Math.ceil(w); i <= Math.ceil(w); i++) {
      if (Math.abs(i) > w) continue;
      const d = Math.abs(i) / Math.max(0.5, w);
      c.g.px(x + i + ox, y - j, { make: true, em: d < 0.4 && u < 0.55 ? cols[0] : d < 0.75 && u < 0.8 ? cols[1] : cols[2] });
    }
  }
  if (light > 0) glow(c, x, y - h * 0.4, Math.round(size * 1.6 + 2), cols[1], (0.45 + size * 0.14) * light);
}
/** Rings of sound (or force) opening out from (x, y) towards angle dir. */
export function rings(c: Ctx, x: number, y: number, dir: number, k: number, cols: [string, string, string], n = 3, spread = 1, reach = 22) {
  for (let i = 0; i < n; i++) {
    const u = k - i * 0.22;
    if (u <= 0 || u > 1.15) continue;
    const R = 3 + u * reach, fade = clamp(1.25 - u);
    for (let a = -spread; a <= spread; a += 0.9 / R) {
      const col = i % 2 ? cols[1] : cols[2], edge = 1 - Math.abs(a) / spread;
      c.g.px(x + Math.cos(dir + a) * R, y + Math.sin(dir + a) * R, { air: true, em: alpha(edge > 0.7 && i === 0 ? cols[0] : col, Math.min(1, fade * (0.45 + edge * 0.7))) });
    }
  }
}
