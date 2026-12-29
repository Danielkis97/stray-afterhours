// Posed boss figures (owner 11.11.: bosses "as high quality as it gets", with real animations for their abilities).
// A boss here is not a handful of fixed pictures but a figure with joints: every frame is a pose (where the feet,
// hands, weapon and head are), painted through the lit-sprite painter in gfx/rig. Each attack has its own windup
// and release; the frames are built the first time they are needed and kept.
// Drawing only: nothing in here is read by the simulation.
import { Pix } from "./pixel";
import { pen, surface } from "./surface";
import { Rig, bend } from "./rig";
import { bossArt } from "./bossatlas";
import { light } from "./form";
import type { Figure, Pose as AnyPose } from "./figure";
import { RATKING } from "./boss_ratking";
import { FATCAT } from "./boss_fatcat";
import { GATORKING } from "./boss_gatorking";
import { PIGEONQUEEN } from "./boss_pigeonqueen";
import { SILVERBACK } from "./boss_silverback";
import { MADAMENINE } from "./boss_madamenine";
import { SCRAPJAW } from "./boss_scrapjaw";
import { MOTHMOTHER } from "./boss_mothmother";
import { LANDLORD } from "./boss_landlord";
import { BROODMOTHER } from "./boss_broodmother";
import { WINDER } from "./boss_winder";

const W = 208, H = 178, CX = 102, GY = 172;

const BASE = {
  bob: 0, lean: 0, hx: 0, hy: 0, jaw: 0,
  lx: -13, ly: 0, rx: 13, ry: 0, // feet: near (screen left) and far, x and lift
  nx: -34, ny: -45, fx: 39, fy: -66, // hands: near (holds the pole) and far (holds the cannon)
  pa: -0.04, pg: 46, two: 0, spin: -1, zap: 0, // pole: angle from upright, grip height, far hand on it, overhead spin, charge
  ca: -0.95, rc: 0, mg: 0, fl: 0, sling: 0, // cannon: angle, recoil, muzzle glow, flash, slung on the back
  glint: -1, sr: 0, sb: 0, cap: 0, hit: 0, seed: 0, rush: 0,
};
export type Pose = typeof BASE;
type Anim = { n: number; fps: number; hold?: number; loop?: boolean; at: (i: number) => Partial<Pose> };

const ease = (t: number) => t * t * (3 - 2 * t);
function blend(a: Partial<Pose>, b: Partial<Pose>, t: number): Partial<Pose> {
  const A = { ...BASE, ...a }, B = { ...BASE, ...b }, o: Record<string, number> = {};
  for (const k in BASE) o[k] = (A as Record<string, number>)[k] + ((B as Record<string, number>)[k] - (A as Record<string, number>)[k]) * t;
  // Switches do not fade.
  for (const k of ["two", "sling"]) o[k] = t < 0.5 ? (A as Record<string, number>)[k] : (B as Record<string, number>)[k];
  o.spin = B.spin;
  return o as Partial<Pose>;
}

// ---- The Dogcatcher ------------------------------------------------------------------------------------------
const POLE = 86;
const AIM: Partial<Pose> = { ca: 0, fx: 40, fy: -58, lean: -4, bob: 3, rx: 18, lx: -17, hx: 1, hy: 1 };
const SPEAR: Partial<Pose> = { pa: 1.42, pg: 26, nx: -40, ny: -60, two: 1, sling: 1, bob: 4, lean: -6, lx: -19, rx: 15, hx: 1, hy: 2 };
const LUNGE: Partial<Pose> = { pa: 1.5, pg: 18, nx: 8, ny: -58, two: 1, sling: 1, bob: 5, lean: 12, lx: -26, rx: 24, zap: 1, hx: 3, hy: 2, jaw: 3, rush: 1 };
const CHOP: Partial<Pose> = { nx: -22, ny: -106, pa: -1.05, pg: 26, sling: 1, fx: 34, fy: -52, bob: -1, lean: -3, hy: -2, hx: -1, jaw: 2 };
const SLAM: Partial<Pose> = { nx: 26, ny: -50, pa: 0.36, pg: 52, sling: 1, fx: 36, fy: -44, bob: 6, lean: 8, hx: 3, hy: 4, rx: 20, lx: -16 };
const POINT: Partial<Pose> = { sling: 1, fx: 48, fy: -76, jaw: 4, hy: -1, hx: 2, lean: 3, bob: 1 };
const WHIRL: Partial<Pose> = { nx: -22, ny: -108, pg: 43, ca: -1.3, fx: 34, fy: -74, bob: 1, hy: 1 };
const ROAR: Partial<Pose> = { hy: -4, hx: -2, jaw: 5, nx: -48, ny: -74, pa: -0.45, pg: 40, fx: 46, fy: -84, ca: -1.25, lean: -2, bob: -1, cap: 1 };

const DOGCATCHER: Record<string, Anim> = {
  idle: { n: 8, fps: 7, loop: true, at: (i) => { const b = Math.round(0.6 - 0.6 * Math.cos((i / 8) * Math.PI * 2)); return { bob: b, fy: -66 + b, ca: -0.95 + 0.04 * Math.sin((i / 8) * Math.PI * 2), glint: i >= 2 && i <= 5 ? (i - 2) / 3 : -1 }; } },
  walk: { n: 8, fps: 10, loop: true, at: (i) => {
    const p = (i / 8) * Math.PI * 2, s = Math.sin(p), b = Math.round(1 + Math.cos(2 * p));
    return { lx: -11 + 10 * Math.cos(p), ly: Math.max(0, -s) * 6, rx: 13 - 10 * Math.cos(p), ry: Math.max(0, s) * 6, bob: b, lean: 2, nx: -34 + 2 * s, ny: -45 + b - (s > 0 ? 3 : 0), pa: -0.04 + 0.05 * s, fy: -66 + b + s * 1.5 };
  } },
  // 0 Net Volley: the cannon comes down off the shoulder, he braces, the muzzle heats up; then the kick.
  wind0: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? blend({}, { ...AIM, mg: 0.7 }, ease(i / 4)) : { ...AIM, mg: i % 2 ? 1 : 0.8, rc: i % 2, seed: i }) },
  rel0: { n: 6, fps: 14, at: (i) => [
    { ...AIM, fl: 1, rc: 9, lean: -8, hx: -2, mg: 1, ca: -0.12 }, { ...AIM, fl: 0.45, rc: 8, lean: -7, ca: -0.2, mg: 0.6 }, { ...AIM, rc: 5, lean: -5, ca: -0.25, mg: 0.3 },
    { ...AIM, rc: 2, lean: -3, ca: -0.35 }, blend(AIM, {}, 0.5), blend(AIM, {}, 0.85) ][i] },
  // 1 Catch Pole: the pole swings down like a spear, the noose crackles; then the lunge.
  wind1: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? blend({}, { ...SPEAR, zap: 0.6 }, ease(i / 4)) : { ...SPEAR, zap: 1, nx: -40 - (i % 2), seed: i }) },
  go1: { n: 2, fps: 14, loop: true, at: (i) => ({ ...LUNGE, ry: i ? 0 : 2, bob: 5 - i, seed: i + 3 }) },
  rel1: { n: 5, fps: 11, at: (i) => blend({ ...LUNGE, lean: 4, zap: 0.4, rush: 0 }, {}, ease(i / 4)) },
  // 2 Kennel: the pole goes up over the shoulder and comes down into the street.
  wind2: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? blend({}, { ...CHOP, zap: 0.5 }, ease(i / 4)) : { ...CHOP, zap: 1, ny: -106 - (i % 2), seed: i }) },
  rel2: { n: 7, fps: 13, at: (i) => [
    { nx: 16, ny: -72, pa: 0.9, pg: 20, sling: 1, fx: 36, fy: -48, bob: 2, lean: 5, zap: 1, jaw: 3 }, { ...SLAM, hit: 1, zap: 1, seed: 1 }, { ...SLAM, hit: 0.75, bob: 7, seed: 2 },
    { ...SLAM, hit: 0.45, seed: 3 }, { ...SLAM, hit: 0.2, seed: 4 }, SLAM, blend(SLAM, {}, 0.6) ][i] },
  // 3 Siren Sweep (phase two): he bellows and points, the beacon on his shoulder throws red and blue across him.
  wind3: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? { ...blend({}, POINT, ease(i / 3)), sr: i % 2, sb: 1 - (i % 2) } : { ...POINT, sr: i % 2, sb: 1 - (i % 2), hx: 2 + (i % 2) }) },
  rel3: { n: 8, fps: 12, loop: true, at: (i) => ({ ...POINT, fy: -84 + 30 * (i < 4 ? i / 4 : (8 - i) / 4), sr: i % 2, sb: 1 - (i % 2), jaw: 5 }) },
  // 4 Tranquilliser Spiral (phase two): the pole whirls over his head.
  wind4: { n: 6, fps: 12, hold: 3, at: (i) => (i < 3 ? blend({}, { ...WHIRL, pa: 1.5 }, ease(i / 2)) : { ...WHIRL, spin: ((i - 3) / 3) * Math.PI }) },
  rel4: { n: 6, fps: 20, loop: true, at: (i) => ({ ...WHIRL, spin: (i / 6) * Math.PI, zap: 0.6, seed: i, jaw: 3 }) },
  // The phase change: he doubles over, the cap goes flying, he roars.
  shift: { n: 10, fps: 8, hold: 8, at: (i) => [
    { bob: 4, hy: 4, lean: 2, cap: 0 }, { bob: 6, hy: 5, lean: 3, cap: 0 }, { bob: 7, hy: 6, lean: 3, cap: 0, nx: -34, ny: -44 }, { bob: 2, hy: 0, cap: 0.3, jaw: 2 },
    { ...blend({}, ROAR, 0.6), cap: 0.6, sr: 1 }, { ...ROAR, cap: 0.85, sb: 1 }, { ...ROAR, sr: 1 }, { ...ROAR, sb: 1, hy: -5 }, { ...ROAR, sr: 1, bob: 0, seed: 1 }, { ...ROAR, sb: 1, hy: -5, seed: 2 } ][i] },
};

const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function paintDogcatcher(P: Pose, rage: boolean): Pix {
  const g = new Rig(W, H);
  g.ox = CX; g.oy = GY;
  const UNI = g.mat(["#0d181c", "#14262a", "#1d3832", "#2a4e3e", "#3d684a", "#5a885a", "#8cae76"]);
  const TRO = g.mat(["#0a0e18", "#121a28", "#1c2838", "#2a3a4e", "#3c5064", "#566c80", "#8096a4"]);
  const SKIN = g.mat(rage ? ["#3a0c18", "#5e141c", "#8c2220", "#b83a28", "#d85a3c", "#ee8460", "#fbb694"] : ["#3c1c22", "#5c2c2a", "#84442f", "#ab6038", "#cf8650", "#e8ae78", "#f8d6a8"]);
  const BOOT = g.mat(["#06070d", "#0c0e17", "#151825", "#202536", "#30374e", "#49536f", "#7a86a6"], 2);
  const METAL = g.mat(["#10121d", "#202537", "#384056", "#545f76", "#7c889e", "#a8b4c6", "#e2ecf4"], 2.5);
  const BRASS = g.mat(["#3a1e10", "#6a3a14", "#9a5e18", "#c88a22", "#e8b83a", "#f8dc6c", "#fff6b8"], 2.5);
  const ROPE = g.mat(["#3a2a1c", "#5a4428", "#7c6238", "#a08450", "#c4a870", "#e0cc98", "#f4ecc8"]);
  const SHIRT = g.mat(["#34364a", "#565a72", "#7e829a", "#a4a8bc", "#c6c8d6", "#e2e2ea", "#fafaf6"]);
  const HAIR = g.mat(["#100a0c", "#1c1012", "#2c1a16", "#42281c", "#5c3a24", "#7a5232", "#9e7448"]);
  const RED = g.mat(["#3a0a14", "#6a101c", "#a01a22", "#d02a2a", "#f04a3a", "#ff8060", "#ffc0a0"], 2);
  const bob = P.bob, lean = P.lean, hipY = -36 + bob;
  const nS = [-23 + lean, -72 + bob], fS = [22 + lean, -73 + bob];
  const hd = [4 + lean * 1.2 + P.hx, -95 + bob + P.hy];
  const nH = bend(nS[0], nS[1], P.nx, P.ny, 19, 19, 1);
  const u = [Math.sin(P.pa), -Math.cos(P.pa)]; // along the pole, butt to tip
  const farT = P.two > 0.5 ? [nH[2] + u[0] * 24, nH[3] + u[1] * 24] : [P.fx, P.fy];
  const fH = bend(fS[0], fS[1], farT[0], farT[1], 19, 19, 1);
  const lensA = rage ? "#ff4a36" : "#3ad0ee", lensB = rage ? "#a01420" : "#1a7c9e", lensC = rage ? "#ffd0b0" : "#eaffff";

  const cannon = (bx: number, by: number, a: number, z: number) => {
    const d = [Math.cos(a), Math.sin(a)], q = [-d[1], d[0]];
    bx -= d[0] * P.rc; by -= d[1] * P.rc;
    const at = (t: number, s = 0) => [bx + d[0] * t + q[0] * s, by + d[1] * t + q[1] * s];
    const rear = at(-15), muz = at(27), tank0 = at(-9, 8), tank1 = at(7, 8), mouth = at(33);
    g.begin(z);
    g.limb(tank0[0], tank0[1], tank1[0], tank1[1], 5, 5, RED);
    g.limb(rear[0], rear[1], muz[0], muz[1], 7.5, 7.5, METAL);
    for (const t of [-8, 4, 16]) { const a0 = at(t, -7), a1 = at(t, 7); g.line(a0[0], a0[1], a1[0], a1[1], t === 4 ? { mat: BRASS } : { tone: -0.22 }, t === 4 ? 2 : 1); }
    g.blob(rear[0], rear[1], 8, 8, BOOT);
    g.begin(z + 0.6);
    g.limb(muz[0], muz[1], mouth[0], mouth[1], 9.5, 10.5, METAL);
    g.begin(z + 0.3);
    const m2 = at(35);
    g.blob(m2[0], m2[1], 3.6, 8.6, BOOT, a, 0.3);
    g.blob(m2[0], m2[1], 2.6, 6, ROPE, a, 0.6);
    for (let k = -5; k <= 5; k += 2) { const n0 = at(35, k); g.px(n0[0], n0[1], { tone: -0.3 }); }
    if (P.mg > 0) {
      const al = Math.round(Math.min(1, P.mg) * 200).toString(16).padStart(2, "0");
      for (let k = -5; k <= 5; k++) { const n0 = at(35 + (Math.abs(k) < 3 ? 1 : 0), k); g.px(n0[0], n0[1], { em: "#ffe890" + al }); }
      g.lights.push({ x: m2[0] + d[0] * 6, y: m2[1] + d[1] * 6, z: 16, c: "#ffc860", p: P.mg * 0.75, r: 64 });
    }
    if (P.fl > 0) {
      // Muzzle flash: a hard star in front of the bell, and its light across the whole figure.
      const c0 = at(40), len = 10 + P.fl * 16;
      for (let k = 0; k < 9; k++) {
        const an = a + (k - 4) * 0.32, l = len * (k % 2 ? 0.55 : 1) * (1 - Math.abs(k - 4) * 0.12);
        g.line(c0[0], c0[1], c0[0] + Math.cos(an) * l, c0[1] + Math.sin(an) * l, { em: k % 2 ? "#ffb040" : "#fff6c8", make: true, mat: BRASS }, k === 4 ? 3 : 2);
      }
      g.disc(c0[0], c0[1], 3 + P.fl * 4, { em: "#ffffff", make: true, mat: BRASS });
      g.lights.push({ x: c0[0], y: c0[1], z: 22, c: "#fff0b0", p: 1.5 * P.fl, r: 130 });
    }
  };
  const fist = (x: number, y: number, z: number) => { g.begin(z); g.blob(x, y, 6.5, 6.5, BOOT); g.px(x - 2, y - 3, { tone: 0.2 }); g.line(x - 3, y + 2, x + 3, y + 2, { tone: -0.2 }); };
  const arm = (S: number[], J: number[], z: number) => {
    g.begin(z);
    g.limb(S[0], S[1], J[0], J[1], 9.5, 8, UNI);
    g.limb(J[0], J[1], J[2], J[3], 7.5, 6.5, SKIN);
    g.blob(J[0], J[1], 8.6, 8.6, UNI);
    // forearm hair and the rolled cuff
    for (let k = 0; k < 5; k++) { const t = 0.3 + k * 0.12; g.px(J[0] + (J[2] - J[0]) * t + (k % 2 ? 2 : -1), J[1] + (J[3] - J[1]) * t + (k % 2 ? 1 : -2), { tone: -0.16 }); }
  };
  const leg = (hx: number, fx: number, lift: number, z: number) => {
    const hip = [hx + lean * 0.3, hipY], an = [fx, -8 - lift], k = bend(hip[0], hip[1], an[0], an[1], 15, 15, -1);
    g.begin(z);
    g.limb(hip[0], hip[1], k[0], k[1], 10, 8, TRO);
    g.limb(k[0], k[1], k[2], k[3], 8, 6.5, TRO);
    g.blob(k[0] + 1, k[1], 5.5, 5.5, BOOT); // knee pad
    g.begin(z + 0.5);
    g.limb(k[2], k[3] - 3, k[2], k[3] + 2, 6.5, 6.5, BOOT);
    g.limb(fx - 2, -4.6 - lift, fx + 9, -4.2 - lift, 4.8, 4.4, BOOT);
    g.rect(fx - 8, -1 - lift, 23, 1, { tone: -0.5 });
    for (let k2 = 0; k2 < 3; k2++) g.px(fx - 1 + k2 * 2, -9 - lift, { mat: ROPE }); // laces
  };
  const pole = (z: number) => {
    const hx = nH[2], hy = nH[3];
    if (P.spin >= 0) {
      // Whirling overhead: seen from the front the circle is a flat ellipse; a pale smear trails the ends.
      const e = (a: number, k = 1) => [hx + Math.cos(a) * 44 * k, hy - 6 + Math.sin(a) * 13 * k];
      for (let s = 1; s <= 10; s++) for (const side of [0, Math.PI]) {
        const a = P.spin + side - s * 0.07, al = Math.round(128 * (1 - s / 11)).toString(16).padStart(2, "0");
        for (const k of [1, 0.93, 0.86, 0.79, 0.72]) { const p = e(a, k); g.px(p[0], p[1], { em: (k > 0.9 ? "#d8f4ff" : "#7ad8f0") + al, air: true }); g.px(p[0] + 1, p[1], { em: (k > 0.9 ? "#d8f4ff" : "#7ad8f0") + al, air: true }); }
      }
      const a0 = e(P.spin), a1 = e(P.spin + Math.PI);
      g.begin(z);
      g.limb(a0[0], a0[1], a1[0], a1[1], 2.2, 2.2, METAL);
      g.blob(a0[0], a0[1], 4.5, 4.5, ROPE); g.blob(a1[0], a1[1], 3, 3, BRASS);
      return;
    }
    const butt = [hx - u[0] * P.pg, hy - u[1] * P.pg], tip = [hx + u[0] * (POLE - P.pg), hy + u[1] * (POLE - P.pg)];
    g.begin(z);
    g.limb(butt[0], butt[1], tip[0], tip[1], 2.2, 2.2, METAL);
    g.limb(hx - u[0] * 9, hy - u[1] * 9, hx + u[0] * 9, hy + u[1] * 9, 3, 3, BOOT);
    g.blob(butt[0], butt[1], 3, 3, BRASS);
    g.limb(tip[0] - u[0] * 7, tip[1] - u[1] * 7, tip[0], tip[1], 3.4, 3.4, BRASS);
    // The noose: a rope loop on the end.
    const nc = [tip[0] + u[0] * 9, tip[1] + u[1] * 9], q = [-u[1], u[0]];
    const ring = (a: number) => [nc[0] + u[0] * Math.cos(a) * 9 + q[0] * Math.sin(a) * 7, nc[1] + u[1] * Math.cos(a) * 9 + q[1] * Math.sin(a) * 7];
    for (let k = 0; k < 16; k++) { const a = ring((k / 16) * Math.PI * 2), b = ring(((k + 1) / 16) * Math.PI * 2); g.limb(a[0], a[1], b[0], b[1], 1.7, 1.7, ROPE); }
    if (P.zap > 0) {
      // The noose is live: sparks jump round the loop and light him up in the boss colour.
      for (let k = 0; k < 7; k++) {
        const a = rnd(P.seed * 7 + k) * Math.PI * 2, p0 = ring(a), l = 3 + rnd(P.seed + k * 3) * 6 * P.zap, an = a + (rnd(k + P.seed * 2) - 0.5) * 2;
        const dx = (u[0] * Math.cos(an) + q[0] * Math.sin(an)) * l, dy = (u[1] * Math.cos(an) + q[1] * Math.sin(an)) * l, mid = [p0[0] + dx * 0.5 + (rnd(k * 5 + P.seed) - 0.5) * 4, p0[1] + dy * 0.5 + (rnd(k * 9 + P.seed) - 0.5) * 4];
        g.line(p0[0], p0[1], mid[0], mid[1], { em: "#eaffff", make: true, mat: METAL }); g.line(mid[0], mid[1], p0[0] + dx, p0[1] + dy, { em: "#5af0ff", make: true, mat: METAL });
      }
      for (let k = 0; k < 16; k += 2) { const a = ring((k / 16) * Math.PI * 2 + P.seed); g.px(a[0], a[1], { em: "#bff8ff" }); }
      g.lights.push({ x: nc[0], y: nc[1], z: 18, c: "#40d8ff", p: 0.85 * P.zap, r: 70 });
    }
    if (P.hit > 0) {
      // The pole strikes the street: a burst at its foot.
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI * (0.08 + 0.84 * (k / 9)), l0 = 4 + (1 - P.hit) * 10, l1 = l0 + 5 + P.hit * 9 * (k % 2 ? 0.6 : 1);
        g.line(butt[0] + Math.cos(a) * l0 * 1.6, butt[1] - 1 + Math.sin(a) * l0 * 0.7, butt[0] + Math.cos(a) * l1 * 1.6, butt[1] - 1 + Math.sin(a) * l1 * 0.7, { em: k % 2 ? "#5af0ff" : "#f0ffff", make: true, mat: METAL });
      }
      g.lights.push({ x: butt[0], y: butt[1] - 4, z: 14, c: "#60e0ff", p: 1.2 * P.hit, r: 90 });
    }
  };

  // ---- back to front
  if (P.sling > 0.5) cannon(6 + lean * 0.6, -58 + bob, 0.75, 1);
  if (P.two < 0.5) {
    arm(fS, fH, 2);
    if (P.sling < 0.5) cannon(fH[2], fH[3] - 5, P.ca, 2.6);
    fist(fH[2], fH[3], 3.4);
  }
  g.begin(3); g.blob(fS[0], fS[1], 10, 9, UNI);
  leg(9, P.rx, P.ry, 3);
  leg(-9, P.lx, P.ly, 4);
  // Pelvis and the barrel of a torso.
  g.begin(5);
  g.blob(lean * 0.3, -38 + bob, 21, 12, TRO, 0, 0.8);
  g.begin(6);
  const tx = 1 + lean * 0.6, ty = -56 + bob;
  g.blob(tx, ty, 27, 27, UNI, 0, 0.86);
  g.blob(nS[0] + 2, nS[1] + 1, 11, 10, UNI);
  // belt, buckle
  g.rect(-30, -37 + bob, 62, 5, { mat: BOOT });
  g.rect(-30, -37 + bob, 62, 1, { tone: 0.14 });
  g.rect(tx + 1, -38 + bob, 8, 7, { mat: BRASS }); g.rect(tx + 3, -36 + bob, 4, 3, { tone: -0.3 });
  // placket, buttons, pockets, name tape
  const px0 = Math.round(tx + 3);
  for (let y = -76; y < -38; y++) g.px(px0, y + bob, { tone: -0.2 });
  for (let y = -68; y < -40; y += 8) g.px(px0 - 2, y + bob, { mat: BRASS });
  for (const [x0, w] of [[-17, 12], [10, 11]] as const) {
    const X = Math.round(x0 + lean * 0.8);
    g.rect(X, -66 + bob, w, 1, { tone: -0.2 }); g.rect(X, -63 + bob, w, 1, { tone: -0.14 }); g.rect(X, -55 + bob, w, 1, { tone: -0.2 });
    g.rect(X, -66 + bob, 1, 12, { tone: -0.16 }); g.rect(X + w - 1, -66 + bob, 1, 12, { tone: -0.2 });
    g.px(X + (w >> 1), -62 + bob, { mat: BRASS });
  }
  g.rect(Math.round(10 + lean * 0.8), -72 + bob, 10, 3, { mat: SHIRT });
  for (let k = 0; k < 4; k++) g.px(Math.round(11 + lean * 0.8) + k * 2, -71 + bob, { tone: -0.5 });
  // collar: an open V with the undershirt (rage: torn open to the chest)
  const vw = rage ? 9 : 6, vh = rage ? 16 : 9;
  for (let j = 0; j < vh; j++) { const hw = Math.round(vw * (1 - j / vh)); g.rect(px0 - hw, -82 + bob + j, hw * 2 + 1, 1, { mat: rage ? SKIN : SHIRT }); g.px(px0 - hw - 1, -82 + bob + j, { tone: 0.16 }); g.px(px0 + hw + 1, -82 + bob + j, { tone: -0.2 }); }
  // a few cloth folds under the chest
  for (const [x0, y0, l] of [[-19, -50, 7], [-8, -46, 9], [14, -49, 7], [20, -58, 5]]) for (let k = 0; k < l; k++) g.px(x0 + lean * 0.5 + k, y0 + bob + (k >> 1), { tone: -0.13 });
  // badge
  g.begin(6.6);
  const bx = -11 + lean * 0.8, by = -71 + bob;
  g.slab([[bx, by - 5], [bx + 4.5, by - 1.5], [bx + 3, by + 4], [bx - 3, by + 4], [bx - 4.5, by - 1.5]], BRASS, 1.5);
  g.px(bx - 0.5, by - 0.5, { mat: RED }); g.px(bx + 0.5, by - 0.5, { mat: RED }); g.px(bx - 0.5, by + 0.5, { mat: RED });
  // belt pouches and the coiled leash at the hip
  g.begin(6.8);
  g.slab([[-21, -41 + bob], [-12, -41 + bob], [-12, -29 + bob], [-21, -29 + bob]], BOOT, 1.5);
  g.slab([[14, -41 + bob], [23, -41 + bob], [23, -30 + bob], [14, -30 + bob]], BOOT, 1.5);
  g.px(-17, -37 + bob, { mat: BRASS }); g.px(18, -37 + bob, { mat: BRASS });
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, b = ((k + 1) / 10) * Math.PI * 2; g.limb(25 + Math.cos(a) * 4, -27 + bob + Math.sin(a) * 5, 25 + Math.cos(b) * 4, -27 + bob + Math.sin(b) * 5, 1.4, 1.4, ROPE); }
  // radio on the near shoulder
  g.begin(7.2);
  g.slab([[nS[0] + 6, nS[1] - 6], [nS[0] + 12, nS[1] - 6], [nS[0] + 12, nS[1] + 4], [nS[0] + 6, nS[1] + 4]], BOOT, 1);
  g.px(nS[0] + 8, nS[1] - 4, { em: "#6aff8a" }); g.rect(nS[0] + 8, nS[1] - 1, 3, 1, { tone: 0.2 }); g.rect(nS[0] + 8, nS[1] + 1, 3, 1, { tone: 0.2 });
  // Neck and head.
  g.begin(7.5);
  g.limb(3 + lean, -80 + bob, hd[0] - 1, hd[1] + 8, 9, 9, SKIN);
  g.begin(8);
  const X = hd[0], Y = hd[1];
  g.blob(X - 14.5, Y + 1, 3.4, 4.8, SKIN); g.px(X - 15, Y + 1, { tone: -0.25 }); g.px(X - 15, Y + 2, { tone: -0.25 });
  g.blob(X, Y, 15, 14, SKIN);
  g.blob(X + 1, Y + 8 + P.jaw * 0.5, 14, 10 + P.jaw * 0.4, SKIN, 0, 0.9);
  // stubble
  for (let y = 6; y < 20 + P.jaw; y++) for (let x = -14; x < 16; x++) if ((x + y) % 2 === 0 && (y > 9 || Math.abs(x - 1) > 8)) g.px(X + x, Y + y, { tone: -0.07 });
  // mouth
  const mw = 9 + (P.jaw > 2 ? 2 : 0), my = Y + 11;
  if (P.jaw >= 1) {
    g.rect(X + 1, my, mw, 1 + Math.round(P.jaw), { em: "#2a0810" });
    g.rect(X + 2, my, mw - 2, 1, { em: "#f4f0e0" });
    if (P.jaw >= 3) { g.rect(X + 3, my + Math.round(P.jaw), mw - 4, 1, { em: "#e8e0d0" }); g.rect(X + 4, my + Math.round(P.jaw) - 1, mw - 6, 1, { em: "#c04050" }); }
  } else g.rect(X + 2, my, 8, 1, { tone: -0.5 });
  if (rage) { g.line(X - 6, Y - 9, X - 3, Y - 6, { mat: RED }); g.line(X - 3, Y - 6, X - 5, Y - 4, { mat: RED }); } // a vein at the temple
  g.begin(8.5);
  g.blob(X + 7, Y + 4.5, 3.4, 3.6, SKIN);
  g.blob(X + 1, Y + 8.6, 5.4, 2.8, HAIR); g.blob(X + 10.5, Y + 8.6, 4.6, 2.8, HAIR); g.blob(X - 3, Y + 10, 2.6, 2.6, HAIR); g.blob(X + 13.5, Y + 10, 2.2, 2.4, HAIR);
  // Mirrored shades.
  g.begin(9);
  g.slab([[X - 7, Y - 5], [X + 16, Y - 5], [X + 16, Y + 3], [X - 7, Y + 3]], BOOT, 1);
  g.line(X - 7, Y - 3, X - 14, Y - 1, { mat: BOOT, make: true });
  for (const lx of [X - 6, X + 7]) {
    for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) g.px(lx + i, Y - 4 + j, { em: j < 2 ? lensA : j < 4 ? (i + j) % 5 === 0 ? lensA : lensB : lensB });
    g.px(lx, Y - 4, { em: "#101622" }); g.px(lx + 7, Y + 1, { em: "#101622" }); g.px(lx, Y + 1, { em: "#101622" });
    g.px(lx + 1, Y - 3, { em: lensC }); g.px(lx + 2, Y - 3, { em: lensC });
    if (P.glint >= 0) { const gx = Math.round(P.glint * 9) - 1; for (let j = 0; j < 6; j++) for (const o of [0, 1]) { const xx = gx + o - j + 3; if (xx >= 0 && xx < 8) g.px(lx + xx, Y - 4 + j, { em: "#ffffff" }); } }
  }
  if (rage) for (const [x0, x1] of [[X - 6, X + 2], [X + 14, X + 6]]) g.line(x0, Y - 9, x1, Y - 6, { mat: HAIR, make: true }, 2);
  // Cap (phase one), or what is under it.
  if (P.cap < 1) {
    const c = P.cap, cx = X - 1 - c * 34, cy = Y - 12 - c * 44 + c * c * 30, r = -c * 2.4, co = Math.cos(r), si = Math.sin(r);
    const R = (x: number, y: number) => [cx + x * co - y * si, cy + x * si + y * co];
    g.begin(9.5);
    g.blob(cx, cy - 1, 16.5, 9, UNI, r);
    const b0 = R(-16, 4), b1 = R(16, 4);
    g.line(b0[0], b0[1], b1[0], b1[1], { mat: BOOT }, 2);
    g.begin(9.8);
    g.slab([R(4, 3), R(25, 6), R(24, 9.5), R(2, 7.5)], BOOT, 1.2);
    const bd = R(7, -3);
    g.blob(bd[0], bd[1], 3.4, 3.4, BRASS); g.px(bd[0], bd[1], { mat: RED });
  }
  if (P.cap > 0.2) {
    g.begin(8.2);
    g.blob(X - 1, Y - 10, 14, 5.6, HAIR);
    for (let k = 0; k < 7; k++) { const sx = X - 12 + k * 3.8; g.line(sx, Y - 11, sx - 1 + (k % 2) * 2, Y - 16 - (k % 3), { mat: HAIR, make: true }, k % 2 ? 1 : 2); }
  }
  // Beacon on the shoulder harness (phase two).
  if (rage) {
    const sx = nS[0] - 3, sy = nS[1] - 13, on = P.sr > 0 || P.sb > 0, col = P.sb > P.sr ? "#3a84ff" : "#ff3434";
    g.begin(7.8);
    g.slab([[sx - 5, sy + 4], [sx + 5, sy + 4], [sx + 5, sy + 8], [sx - 5, sy + 8]], BOOT, 1);
    g.blob(sx, sy, 5, 5.4, RED);
    if (on) {
      g.disc(sx, sy, 3.6, { em: col }); g.px(sx - 1, sy - 2, { em: "#ffffff" }); g.px(sx, sy - 2, { em: "#ffffff" });
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + P.seed, l = k % 2 ? 9 : 13; g.line(sx + Math.cos(a) * 7, sy + Math.sin(a) * 7, sx + Math.cos(a) * l, sy + Math.sin(a) * l, { em: col + "c0", make: true, mat: RED }); }
      g.lights.push({ x: sx + 6, y: sy - 2, z: 20, c: col, p: 0.8, r: 110 });
    }
  }
  if (P.two > 0.5) { arm(fS, fH, 9.9); fist(fH[2], fH[3], 10.4); }
  // Near arm, pole, fist.
  arm(nS, nH, 10);
  g.begin(10); g.disc(nS[0] - 4, nS[1] + 6, 2.6, { mat: BRASS }); g.px(nS[0] - 4, nS[1] + 6, { mat: RED }); // sleeve patch
  pole(11);
  fist(nH[2], nH[3], 12);
  if (P.rush > 0) {
    // Speed lines trailing the lunge.
    for (let k = 0; k < 9; k++) {
      const y = -14 - k * 11 + Math.round(rnd(k + P.seed * 5) * 6), x0 = -40 + lean * 0.5 - rnd(k * 3 + P.seed) * 22 - (k > 5 ? 10 : 0), len = 12 + rnd(k * 7 + P.seed) * 26;
      for (let i = 0; i < len; i++) g.px(x0 - i, y, { em: (k % 3 ? "#8ae4ff" : "#eafcff") + Math.round(120 * (1 - i / len)).toString(16).padStart(2, "0"), air: true });
    }
  }
  const out = g.render(rage ? "#ff4a3a" : "#5aa0ff", rage ? 0.5 : 0.4);
  out.outline("#120e1c");
  return out;
}

// What his moves throw, over the rendered figure (art/figures/dogcatcher.py): the hot muzzle and its flash, sparks round
// the noose, the smear of the whirling pole, the blow into the street, the beacon, the lines of the lunge.
// The joints are the ones from paintDogcatcher().
function fxDogcatcher(P: Pose, rage: boolean): Pix {
  const g = new Rig(W, H);
  g.ox = CX; g.oy = GY;
  const M = g.mat(["#fff6b8", "#fff6b8", "#fff6b8", "#fff6b8", "#fff6b8", "#fff6b8", "#fff6b8"]), { bob, lean } = P, hex = (v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0");
  const nS = [-23 + lean, -72 + bob], fS = [22 + lean, -73 + bob], nH = bend(nS[0], nS[1], P.nx, P.ny, 19, 19, 1), u = [Math.sin(P.pa), -Math.cos(P.pa)], q = [-u[1], u[0]];
  if ((P.mg > 0 || P.fl > 0) && P.sling < 0.5) {
    const fH = bend(fS[0], fS[1], P.fx, P.fy, 19, 19, 1), a = P.ca, d = [Math.cos(a), Math.sin(a)], bx = fH[2] - d[0] * P.rc, by = fH[3] - 5 - d[1] * P.rc, at = (t: number, s = 0) => [bx + d[0] * t - d[1] * s, by + d[1] * t + d[0] * s];
    if (P.mg > 0) for (let k = -8; k <= 8; k++) { const n = at(35.5 - (k * k) / 40, k), o = at(37 - (k * k) / 30, k * 0.8); g.px(n[0], n[1], { em: "#ffe890" + hex(230 * P.mg), air: true }); g.px(o[0], o[1], { em: "#ffb040" + hex(150 * P.mg), air: true }); }
    if (P.fl > 0) {
      const c = at(41), len = 12 + P.fl * 17;
      for (let k = 0; k < 9; k++) { const an = a + (k - 4) * 0.32, l = len * (k % 2 ? 0.55 : 1) * (1 - Math.abs(k - 4) * 0.12); g.line(c[0], c[1], c[0] + Math.cos(an) * l, c[1] + Math.sin(an) * l, { em: k % 2 ? "#ffb040" : "#fff6c8", make: true, mat: M }, k === 4 ? 3 : 2); }
      g.disc(c[0], c[1], 3.5 + P.fl * 4.5, { em: "#ffffff", make: true, mat: M });
      for (let k = 0; k < 7; k++) { const an = a + (rnd(k * 3 + 2) - 0.5) * 1.7, l = len + 3 + rnd(k * 7) * 12 * (1.4 - P.fl); g.px(c[0] + Math.cos(an) * l, c[1] + Math.sin(an) * l, { em: "#ffe890", make: true, mat: M }); }
    }
  }
  if (P.spin >= 0) {
    const e = (a: number, k = 1) => [nH[2] + Math.cos(a) * 44 * k, nH[3] - 8 + Math.sin(a) * 12 * k];
    for (let s = 1; s <= 14; s++) for (const side of [0, Math.PI]) { const a = P.spin + side - s * 0.065, al = hex(170 * (1 - s / 15)); for (const k of [1.03, 0.95, 0.87, 0.79, 0.7]) { const p = e(a, k); g.rect(p[0], p[1], 2, 1, { em: (k > 0.9 ? "#eafcff" : "#7ad8f0") + al, air: true }); } }
  }
  const nc = P.spin >= 0 ? [nH[2] + Math.cos(P.spin) * 49, nH[3] - 8 + Math.sin(P.spin) * 14] : [nH[2] + u[0] * (POLE - P.pg + 9), nH[3] + u[1] * (POLE - P.pg + 9)];
  if (P.zap > 0) {
    const flat = P.spin >= 0 ? 0.45 : 1, ring = (a: number) => [nc[0] + u[0] * Math.cos(a) * 9 * flat + q[0] * Math.sin(a) * 7, nc[1] + u[1] * Math.cos(a) * 9 * flat + q[1] * Math.sin(a) * 7];
    for (let k = 0; k < 7; k++) {
      const a = rnd(P.seed * 7 + k) * Math.PI * 2, p0 = ring(a), l = 3 + rnd(P.seed + k * 3) * 7 * P.zap, an = a + (rnd(k + P.seed * 2) - 0.5) * 2, dx = (u[0] * Math.cos(an) + q[0] * Math.sin(an)) * l, dy = (u[1] * Math.cos(an) + q[1] * Math.sin(an)) * l, mid = [p0[0] + dx * 0.5 + (rnd(k * 5 + P.seed) - 0.5) * 4, p0[1] + dy * 0.5 + (rnd(k * 9 + P.seed) - 0.5) * 4];
      g.line(p0[0], p0[1], mid[0], mid[1], { em: "#eaffff", make: true, mat: M }); g.line(mid[0], mid[1], p0[0] + dx, p0[1] + dy, { em: "#5af0ff", make: true, mat: M });
    }
    for (let k = 0; k < 16; k++) if (rnd(k * 3 + P.seed) < 0.35 + P.zap * 0.4) { const a = ring((k / 16) * Math.PI * 2 + P.seed); g.px(a[0], a[1], { em: k % 2 ? "#ffffff" : "#8af4ff", make: true, mat: M }); }
  }
  if (P.hit > 0) {
    const bx = nH[2] - u[0] * P.pg, by = nH[3] - u[1] * P.pg;
    for (let k = 0; k < 10; k++) { const a = -Math.PI * (0.08 + 0.84 * (k / 9)), l0 = 4 + (1 - P.hit) * 10, l1 = l0 + 5 + P.hit * 9 * (k % 2 ? 0.6 : 1); g.line(bx + Math.cos(a) * l0 * 1.6, by - 1 + Math.sin(a) * l0 * 0.7, bx + Math.cos(a) * l1 * 1.6, by - 1 + Math.sin(a) * l1 * 0.7, { em: k % 2 ? "#5af0ff" : "#f0ffff", make: true, mat: M }); }
  }
  if (rage && (P.sr > 0 || P.sb > 0)) {
    const sx = nS[0] - 3, sy = nS[1] - 13, col = P.sb > P.sr ? "#3a84ff" : "#ff3434";
    g.disc(sx, sy, 4, { em: col }); g.disc(sx, sy, 4, { em: col, make: true, mat: M }); g.rect(sx - 2, sy - 2, 2, 2, { em: "#ffffff", make: true, mat: M });
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + P.seed * 0.8, l = k % 2 ? 10 : 15; g.line(sx + Math.cos(a) * 7, sy + Math.sin(a) * 7, sx + Math.cos(a) * l, sy + Math.sin(a) * l, { em: col + "d0", air: true }); }
  }
  if (P.rush > 0) for (let k = 0; k < 9; k++) {
    const y = -14 - k * 11 + Math.round(rnd(k + P.seed * 5) * 6), x0 = -40 + lean * 0.5 - rnd(k * 3 + P.seed) * 22 - (k > 5 ? 10 : 0), len = 12 + rnd(k * 7 + P.seed) * 26;
    for (let i = 0; i < len; i++) g.px(x0 - i, y, { em: (k % 3 ? "#8ae4ff" : "#eafcff") + hex(150 * (1 - i / len)), air: true });
  }
  return g.render(rage ? "#ff4a3a" : "#5aa0ff", 0.3);
}

// ---- Registry --------------------------------------------------------------------------------------------------
export const FIGURES: Record<string, Figure> = {
  ratking: RATKING,
  fatcat: FATCAT,
  gatorking: GATORKING,
  pigeonqueen: PIGEONQUEEN,
  silverback: SILVERBACK,
  madamenine: MADAMENINE,
  scrapjaw: SCRAPJAW,
  mothmother: MOTHMOTHER,
  landlord: LANDLORD,
  broodmother: BROODMOTHER,
  winder: WINDER,
  dogcatcher: { base: BASE, anims: DOGCATCHER as Figure["anims"], paint: (p, rage) => paintDogcatcher(p as Pose, rage), fx: (p, rage) => fxDogcatcher(p as Pose, rage), scheme: "moves", rage: { cap: 1 } },
};

export type BossRig = {
  w: number; h: number; ax: number; ay: number;
  anims: string[];
  scheme: Figure["scheme"];
  has(anim: string): boolean;
  /** Frame number for an animation that started t seconds ago, and whether a play-once animation has finished. */
  at(anim: string, t: number): { k: number; done: boolean };
  /** How many frames an animation has. */
  count(anim: string): number;
  frame(anim: string, k: number): HTMLCanvasElement;
  /** The same as a flat pale shape: painted only when somebody asks, so ask only while it is shown. */
  flash(anim: string, k: number): HTMLCanvasElement;
  /** What is really in these animations, over a whole showing of `ms` milliseconds: the box around all their poses. */
  reach(anims: string[], ms: number): Box | null;
  pix(anim: string, k: number): Pix;
};
const rigs = new Map<string, BossRig>();
export type Box = { x: number; y: number; w: number; h: number };
/** Lets go of the poses of every boss but these: a boss takes about 30 MB, a long night has eleven of them. */
export function keepRigs(kinds: string[]) { for (const key of [...rigs.keys()]) if (!kinds.includes(key.split(":")[0])) rigs.delete(key); }
/** The box around everything that is more than a haze; [x0, y0, x1, y1], x1 < 0: nothing. */
function extent(p: Pix) {
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0, i = 0; y < p.h; y++) for (let x = 0; x < p.w; x++, i++) if (p.data[i] >>> 24 > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return [x0, y0, x1, y1];
}

export function bossRig(kind: string, v = 0): BossRig | null {
  const fig = FIGURES[kind];
  if (!fig) return null;
  const key = `${kind}:${v}`;
  let rig = rigs.get(key);
  if (rig) return rig;
  const pixes = new Map<string, Pix>(), frames = new Map<string, HTMLCanvasElement>(), flashes = new Map<string, HTMLCanvasElement>(), boxes = new Map<string, number[]>();
  const pix = (anim: string, k: number) => {
    const id = `${anim}:${k}`;
    let p = pixes.get(id);
    if (!p) {
      const pose: AnyPose = { ...fig.base, ...fig.anims[anim].at(k) };
      if (v > 0 && anim !== "shift") Object.assign(pose, fig.rage); // what phase two changed stays changed
      const art = bossArt(kind, v, anim, k);
      if (art && fig.fx) art.draw(light(fig.fx(pose, v > 0)), 0, 0);
      if (art) fig.finish?.(art, pose);
      p = art ?? fig.paint(pose, v > 0); if (anim === "idle") pixes.set(id, p); // the still pictures (gfx/enemies) are made of these
    }
    return p;
  };
  rig = {
    w: W, h: H, ax: CX, ay: GY,
    anims: Object.keys(fig.anims),
    scheme: fig.scheme,
    has: (a) => !!fig.anims[a],
    at: (a, t) => {
      const d = fig.anims[a], k = Math.max(0, Math.floor(t * d.fps));
      if (d.loop) return { k: k % d.n, done: false };
      if (k < d.n) return { k, done: false };
      return d.hold !== undefined ? { k: d.hold + ((k - d.n) % (d.n - d.hold)), done: false } : { k: d.n - 1, done: true };
    },
    pix,
    count: (a) => fig.anims[a].n,
    frame: (a, k) => { const id = `${a}:${k}`; let c = frames.get(id); if (!c) { const p = pix(a, k); c = p.canvas(); frames.set(id, c); boxes.set(id, extent(p)); } return c; },
    reach: (anims, ms) => {
      // Eight looks into each animation are enough to know how far the poses go.
      const b = [1e9, 1e9, -1, -1], per = ms / anims.length;
      for (const a of anims) for (let i = 0; i < 8; i++) { const { k } = rig!.at(a, ((i / 8) * per) / 1000); rig!.frame(a, k); const q = boxes.get(`${a}:${k}`)!; for (const j of [0, 1]) { b[j] = Math.min(b[j], q[j]); b[j + 2] = Math.max(b[j + 2], q[j + 2]); } }
      return b[2] < 0 ? null : { x: b[0], y: b[1], w: b[2] - b[0] + 1, h: b[3] - b[1] + 1 };
    },
    flash: (a, k) => {
      const id = `${a}:${k}`;
      let c = flashes.get(id);
      if (!c) {
        const f = rig!.frame(a, k), d = pen(f).getImageData(0, 0, f.width, f.height), q = new Uint32Array(d.data.buffer); // it lies in main memory
        for (let i = 0; i < q.length; i++) q[i] = q[i] >>> 24 > 128 ? 0xffeaf6ff : 0;
        c = surface(f.width, f.height); pen(c).putImageData(d, 0, 0); flashes.set(id, c);
      }
      return c;
    },
  };
  rigs.set(key, rig);
  return rig;
}
// The still picture for cards, the codex and the boss intro: the figure's foot point is at (CX, GY) of the Pix.
export const RIG_FOOT = { x: CX, y: GY };
