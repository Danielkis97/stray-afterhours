// Gnasher, the Sewer King, as a posed figure (see gfx/bossrig): a vast gator on four short legs, a gold crown,
// a chain of bottle caps round the neck, algae trailing off the scales. Phase two: a point of the crown snapped, the
// eyes burning green, the jaws dripping. Drawing only.
import type { Pix } from "./pixel";
import { Rig } from "./rig";
import { FW, FH, FCX, FGY, blender, ease, rnd, hex2, type Figure, type Pose } from "./figure";

const BASE: Pose = {
  bob: 0, rear: 0, hp: 0, jaw: 0.08, // body sink, rearing up on the hind legs, head pitch, jaws
  ts: 0, tc: 0, // tail: sway phase, curl up and forward (the sweep)
  l1: 0, l2: 0, l3: 0, l4: 0, // leg lifts: near front, far front, near hind, far hind
  spit: 0, flood: 0, dust: 0, roll: 0, rush: 0, whip: 0, brk: 1, blaze: 0, seed: 0,
};
const mix = blender(BASE, ["roll"]);

const COIL: Pose = { bob: 5, jaw: 0.25, tc: 0.25, hp: -0.1 };
const POUNCE: Pose = { rear: 0.75, jaw: 1, l1: 7, l2: 7, tc: -0.15, hp: 0.15 };
const COCK: Pose = { tc: 0.55, bob: 2, hp: 0.12, jaw: 0.2 };
const GULP: Pose = { hp: 0.45, jaw: 0.3, bob: 1, rear: 0.12 };
const TOWER: Pose = { rear: 0.8, hp: 0.25, jaw: 0.9, l1: 6, l2: 8, tc: 0.2 };
const ROLL: Pose = { bob: 2, jaw: 0.6, rush: 1 };

const ANIMS: Figure["anims"] = {
  idle: { n: 8, fps: 6, loop: true, at: (i) => { const p = (i / 8) * Math.PI * 2; return { bob: Math.round(0.6 - 0.6 * Math.cos(p)), ts: p, jaw: 0.08 + (i === 5 || i === 6 ? 0.14 : 0) }; } },
  walk: { n: 8, fps: 10, loop: true, at: (i) => {
    const p = (i / 8) * Math.PI * 2, s = Math.sin(p);
    return { l1: Math.max(0, s) * 5, l4: Math.max(0, s) * 4, l2: Math.max(0, -s) * 5, l3: Math.max(0, -s) * 4, bob: Math.round(0.5 + 0.5 * Math.cos(2 * p)), ts: p * 2, hp: s * 0.04 };
  } },
  // 0 Ambush: he sinks flat, then comes out of it jaws first.
  wind0: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, COIL, ease(i / 3)) : { ...COIL, bob: 5 + (i % 2), seed: i }) },
  go0: { n: 2, fps: 10, loop: true, at: (i) => ({ ...POUNCE, l1: 7 + i * 2, l2: 9 - i * 2, ts: i * 2 }) },
  rel0: { n: 6, fps: 12, at: (i) => ([{ bob: 7, jaw: 0.5, dust: 1 }, { bob: 6, jaw: 0.3, dust: 0.65, seed: 1 }, { bob: 4, dust: 0.35, seed: 2 }, { bob: 2, dust: 0.1, seed: 3 }, { bob: 1 }, {}] as Pose[])[i] },
  // 1 Tail Sweep: the tail cocks up over his back and comes round like a whip.
  wind1: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, COCK, ease(i / 4)) : { ...COCK, tc: 0.55 + (i % 2) * 0.04, seed: i }) },
  rel1: { n: 7, fps: 14, at: (i) => ([
    { tc: 0.2, bob: 3, whip: 1, jaw: 0.4 }, { tc: -0.25, bob: 4, whip: 1, jaw: 0.5, seed: 1 }, { tc: -0.5, bob: 4, whip: 0.7, dust: 0.6, seed: 2 }, { tc: -0.42, bob: 3, whip: 0.3, dust: 0.3, seed: 3 },
    { tc: -0.25, bob: 2 }, { tc: -0.1, bob: 1 }, {} ] as Pose[])[i] },
  // 2 Spit Rings: the head goes back, something green builds behind the teeth; two heaves.
  wind2: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, { ...GULP, spit: 0.7 }, ease(i / 4)) : { ...GULP, spit: i % 2 ? 1 : 0.8, seed: i }) },
  rel2: { n: 10, fps: 10, at: (i) => ([
    { hp: -0.1, jaw: 1, spit: 1, bob: 3 }, { hp: -0.05, jaw: 0.9, spit: 0.5, bob: 2, seed: 1 }, { hp: 0.1, jaw: 0.5 }, { ...GULP, spit: 0.5 }, { ...GULP, spit: 1, seed: 2 },
    { hp: -0.1, jaw: 1, spit: 1, bob: 3, seed: 3 }, { hp: -0.05, jaw: 0.9, spit: 0.5, bob: 2, seed: 4 }, { hp: 0.05, jaw: 0.5 }, { jaw: 0.25 }, {} ] as Pose[])[i] },
  // 3 Flood (phase two): he towers up and comes down on the street; the water answers.
  wind3: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, TOWER, ease(i / 4)) : { ...TOWER, rear: 0.8 + (i % 2) * 0.03, seed: i }) },
  rel3: { n: 7, fps: 12, at: (i) => ([
    { rear: 0.3, jaw: 0.7, bob: 2 }, { bob: 7, jaw: 0.5, flood: 1 }, { bob: 6, jaw: 0.4, flood: 0.8, seed: 1 }, { bob: 4, flood: 0.55, seed: 2 }, { bob: 2, flood: 0.3, seed: 3 }, { bob: 1, flood: 0.1, seed: 4 }, {} ] as Pose[])[i] },
  // 4 Death Roll (phase two): coiled, then over and over himself down the street.
  wind4: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, { ...COIL, tc: 0.5 }, ease(i / 3)) : { ...COIL, tc: 0.5, bob: 5 + (i % 2), seed: i }) },
  go4: { n: 4, fps: 16, loop: true, at: (i) => ({ ...ROLL, roll: i % 2, tc: i < 2 ? 0.2 : -0.2, seed: i + 2 }) },
  rel4: { n: 5, fps: 11, at: (i) => mix({ bob: 4, jaw: 0.5, dust: 0.6 }, {}, ease(i / 4)) },
  // The phase change: he thrashes upright, a pipe snaps off the crown, the roar.
  shift: { n: 10, fps: 8, hold: 8, at: (i) => ([
    { bob: 3, hp: -0.15 }, { bob: 5, hp: -0.25, jaw: 0.2 }, { bob: 5, hp: -0.25, tc: 0.3 }, { rear: 0.3, hp: 0.1, jaw: 0.5, brk: 0.2, blaze: 0.4 },
    { ...mix({}, TOWER, 0.7), brk: 0.5, blaze: 0.8 }, { ...TOWER, jaw: 1, brk: 0.8, blaze: 1 }, { ...TOWER, jaw: 1, blaze: 1 }, { ...TOWER, jaw: 1, hp: 0.32, blaze: 1 },
    { ...TOWER, jaw: 1, blaze: 1, seed: 1 }, { ...TOWER, jaw: 1, hp: 0.32, blaze: 1, seed: 2 } ] as Pose[])[i] },
};

function paint(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX + 4; g.oy = FGY;
  const SC = g.mat(["#0c1a14", "#14281c", "#1e3c28", "#2c5436", "#427048", "#62905e", "#94b884"]);
  const DS = g.mat(["#08120e", "#0e1c14", "#16291c", "#203a28", "#2e4e36", "#446848", "#688a66"]);
  const CREAM = g.mat(["#3c3a26", "#5a5636", "#7c764c", "#a09864", "#c2ba84", "#dcd6a8", "#f4f0d0"]);
  const RUST = g.mat(["#28100a", "#461c0e", "#6a2c12", "#904218", "#b45c24", "#d07e3c", "#eaac6c"], 1.5);
  const GOLD = g.mat(["#3a1e10", "#6a3a14", "#9a5e18", "#c88a22", "#e8b83a", "#f8dc6c", "#fff6b8"], 2.5);
  const RED = g.mat(["#3a0a14", "#6a101c", "#a01a22", "#d02a2a", "#f04a3a", "#ff8060", "#ffc0a0"], 2);
  const STEEL = g.mat(["#10121d", "#202537", "#384056", "#545f76", "#7c889e", "#a8b4c6", "#e2ecf4"], 2.5);
  const TOOTH = g.mat(["#5a5644", "#807a60", "#a8a080", "#c8c2a0", "#e2dcc0", "#f4f0dc", "#fffef4"]);
  const GUM = g.mat(["#2a0812", "#4a0e1c", "#70182a", "#98283c", "#bc4456", "#dc7080", "#f4a8b0"]);
  const rollUp = P.roll > 0.5, ra = -P.rear * 0.55, rc = Math.cos(ra), rs = Math.sin(ra), pv = [-24, -14];
  // Whole-body transform: the death roll turns him belly up, rearing lifts the front round the hind hips.
  const T = (x: number, y: number) => { if (rollUp) y = -46 - y; const dx = x - pv[0], dy = y - pv[1]; return [pv[0] + dx * rc - dy * rs, pv[1] + dx * rs + dy * rc + P.bob * (y > -10 ? 0 : 1)]; };
  const rot = (x: number, y: number, cx: number, cy: number, a: number) => { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy; return [cx + dx * c - dy * s, cy + dx * s + dy * c]; };
  const Hd = (x: number, y: number) => { const p = rot(x, y, 26, -26, -P.hp); return T(p[0], p[1]); };
  const U = (x: number, y: number) => { const p = rot(x, y, 30, -25, -P.jaw * 0.34); return Hd(p[0], p[1]); };
  const Lw = (x: number, y: number) => { const p = rot(x, y, 30, -22, P.jaw * 0.42); return Hd(p[0], p[1]); };
  const limbT = (F: (x: number, y: number) => number[], x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, m: number, round = 1) => { const a = F(x0, y0), b = F(x1, y1); g.limb(a[0], a[1], b[0], b[1], r0, r1, m, round); };
  const blobT = (F: (x: number, y: number) => number[], x: number, y: number, rx: number, ry: number, m: number) => { const a = F(x, y); g.blob(a[0], a[1], rx, ry, m); };

  const leg = (x: number, lift: number, z: number, m: number, front: boolean) => {
    // Legs stay on the street while he rears (the hind ones) or lift with the body (the front ones).
    const F = front || rollUp ? T : (px: number, py: number) => [px, py + (py > -10 ? 0 : P.bob)];
    const k = F(x, -15), f = F(x + 3, -5 - lift), ft = F(x + 8, -3.4 - lift);
    g.begin(z);
    g.limb(k[0], k[1], f[0], f[1], 7.4, 5.6, m);
    g.begin(z + 0.3);
    g.limb(f[0] - 1, f[1] + 1.4, ft[0], ft[1], 4, 3.2, m);
    for (let c = 0; c < 3; c++) g.px(ft[0] + 3, ft[1] - 2 + c * 2, { mat: TOOTH, make: true });
  };

  // ---- back to front. The tail: thick at the root, ridged, swaying; it curls up over his back to strike.
  g.begin(1);
  let tp = [-38, -22], th = Math.PI;
  const tailPts: number[][] = [];
  for (let i = 0; i < 13; i++) {
    const a = i / 13, r0 = 12 - a * 10, np = [tp[0] + Math.cos(th) * 5, tp[1] + Math.sin(th) * 5], A = T(tp[0], tp[1]), B = T(np[0], np[1]);
    g.limb(A[0], A[1], B[0], B[1], r0, r0 - 0.7, i % 2 ? SC : DS);
    tailPts.push(A);
    if (i % 2 === 0 && i < 11) { const up = T(tp[0] - Math.sin(th) * (r0 + 3), tp[1] + Math.cos(th) * (r0 + 3)), s0 = T(tp[0] - 3 * Math.cos(th) - Math.sin(th) * (r0 - 1), tp[1] - 3 * Math.sin(th) + Math.cos(th) * (r0 - 1)), s1 = T(tp[0] + 3 * Math.cos(th) - Math.sin(th) * (r0 - 1), tp[1] + 3 * Math.sin(th) + Math.cos(th) * (r0 - 1)); g.slab([s0, up, s1], SC, 1); }
    tp = np; th += 0.03 + Math.sin(P.ts + a * 3.2) * 0.13 * (0.3 + a) + P.tc * 0.34;
  }
  if (P.whip > 0) {
    // The sweep: a pale arc where the tail has just been.
    const c0 = T(-30, -20);
    for (let k = 0; k < 46; k++) { const a = Math.PI * (0.95 + k * 0.022), d = 52 + (k % 3) * 4; g.px(c0[0] + Math.cos(a) * d * 1.2, c0[1] + Math.sin(a) * d * 0.55 + 16, { em: (k % 2 ? "#c8f0d8" : "#6ad8a0") + hex2(128 * P.whip * (k / 46)), air: true }); g.px(c0[0] + Math.cos(a) * (d - 2) * 1.2, c0[1] + Math.sin(a) * (d - 2) * 0.55 + 16, { em: "#6ad8a0" + hex2(100 * P.whip * (k / 46)), air: true }); }
  }
  leg(-16, P.l4, 2, DS, false);
  leg(27, P.l2, 2, DS, true);
  // Body: a long barrel of scales, pale underneath.
  g.begin(5);
  limbT(T, -34, -24, 24, -25, 16, 14.5, SC, 0.92);
  limbT(T, -30, -13.5, 24, -15.5, 7.5, 7, CREAM, 0.8);
  { const a = T(-52, -44), b = T(42, -4); for (let y = Math.floor(Math.min(a[1], b[1]) - 30); y <= Math.max(a[1], b[1]) + 30; y++) for (let x = Math.floor(a[0] - 6); x <= b[0] + 6; x++) { const k1 = (((x + y) % 7) + 7) % 7, k2 = (((x - y) % 7) + 7) % 7; if (k1 === 0 || k2 === 0) g.px(x, y, { tone: -0.06 }); } }
  for (let k = 0; k < 9; k++) { const x = -34 + k * 7, s0 = T(x - 3.4, -39 + k * 0.1), s1 = T(x + 3.4, -39 + k * 0.1), up = T(x - 0.5, -46 - (k % 3 === 1 ? 2 : 0)); g.begin(5.5); g.slab([s0, up, s1], k % 2 ? SC : DS, 1.2); }
  // algae hanging off the ridge and tail
  for (let k = 0; k < 7; k++) { const a = k < 4 ? T(-30 + k * 13, -36) : tailPts[(k - 3) * 3] ?? tailPts[0], l = 6 + rnd(k * 3) * 8; for (let j = 0; j < l; j++) g.px(a[0] + Math.sin(j * 0.8 + k + P.ts) * 1.5, a[1] + (rollUp ? -j : j) + 2, { em: (j % 2 ? "#7ac85a" : "#4a9a4a") + hex2(200 - j * 10) }); }
  // Near legs.
  leg(-24, P.l3, 7, SC, false);
  leg(19, P.l1, 7, SC, true);
  // Head: lower jaw, the mouth, upper jaw with eye ridge and nostril, teeth.
  g.begin(7.4);
  limbT(Lw, 27, -18.5, 60, -16.5, 7, 4, CREAM);
  if (P.jaw > 0.18) {
    g.begin(7.5);
    g.slab([Hd(30, -22), U(60, -20), Lw(58, -19)], GUM, 1);
    const tg0 = Lw(34, -20.5), tg1 = Lw(50, -19.5); g.limb(tg0[0], tg0[1], tg1[0], tg1[1], 2.6, 2, GUM);
  }
  g.begin(8);
  limbT(U, 27, -28, 64, -25, 11, 6.4, SC);
  blobT(U, 24, -30, 12, 11.5, SC);
  limbT(Hd, 16, -27, 28, -27, 14.5, 12, SC, 0.9); // neck
  { const a = U(22, -42), b = U(68, -18); for (let y = Math.floor(Math.min(a[1], b[1]) - 14); y <= Math.max(a[1], b[1]) + 14; y++) for (let x = Math.floor(Math.min(a[0], b[0]) - 14); x <= Math.max(a[0], b[0]) + 10; x++) if (((((x + y) % 7) + 7) % 7 === 0) || ((((x - y) % 7) + 7) % 7 === 0)) g.px(x, y, { tone: -0.05 }); }
  blobT(U, 62.5, -29, 3, 2.6, SC); { const n = U(63, -30); g.px(n[0], n[1], { tone: -0.5 }); g.px(n[0] + 1, n[1], { tone: -0.5 }); }
  g.begin(8.3);
  blobT(U, 39, -37, 7.4, 6, SC);
  { const e = U(40, -37), bl = Math.max(P.blaze, rage ? 0.7 : 0);
    // The eye: a dark socket, a wide yellow iris with a slit, one white glint; a heavy brow over it.
    // set pixel by pixel (owner 17.11.: faces built from shapes never read): a reptile's almond eye, slit pupil
    g.stamp(Math.round(e[0]) - 4, Math.round(e[1]) - 2, ["..oooooo..", ".oWYYkYYo.", "oYYYYkYYYo", "oYYYYkYYyo", ".oyyykyyo.", "..oooooo.."], {
      o: { em: "#0a140c" }, k: { em: "#0a140c" }, W: { em: "#ffffff" }, Y: { em: bl > 0 ? "#9aff5a" : "#f4d23a" }, y: { em: bl > 0 ? "#4ac02a" : "#c89a1c" } });
    for (let k = 0; k < 11; k++) g.px(e[0] - 5 + k, e[1] - 3 - (k > 2 && k < 9 ? 1 : 0), { mat: DS, make: true });
    if (bl > 0) { for (let k = 0; k < 6; k++) g.px(e[0] - k * 1.5 + rnd(P.seed + k) * 2, e[1] - 2 - k * 1.6, { em: (k < 2 ? "#e8ffb0" : "#7ae040") + hex2(220 - k * 32), air: true }); g.lights.push({ x: e[0] + 2, y: e[1], z: 18, c: "#7ae040", p: 0.6 * bl, r: 46 }); }
  }
  // teeth: upper row pointing down, lower row up between them
  g.begin(8.6);
  for (let k = 0; k < 8; k++) { const t = k / 7, a = U(33 + t * 28, -17.6 - t * 1.6 + 0), big = k % 3 === 0; g.rect(a[0], a[1], 2, big ? 4 : 3, { mat: TOOTH, make: true }); }
  if (P.jaw > 0.18) for (let k = 0; k < 6; k++) { const t = k / 5, a = Lw(36 + t * 20, -22.6 + t * 1); g.rect(a[0], a[1] - 2, 2, 3, { mat: TOOTH, make: true }); }
  if (rage) for (let k = 0; k < 4; k++) { const a = Lw(40 + k * 5, -13); for (let j = 0; j < 4 + ((k + Math.round(P.seed)) % 3) * 2; j++) g.px(a[0], a[1] + j, { em: "#9af03a" + hex2(220 - j * 24), air: true }); }
  if (P.spit > 0) {
    const m = Hd(46, -20 + P.jaw * 2);
    g.disc(m[0], m[1], 2.5 + P.spit * 3.5, { em: "#b8f060", make: true, mat: GUM }); g.disc(m[0] - 1, m[1] - 1, 1 + P.spit, { em: "#f0ffd0" });
    for (let k = 0; k < 8; k++) { const a = rnd(k * 3 + P.seed) * Math.PI * 2, d = 6 + rnd(k + P.seed * 5) * 8 * P.spit; g.px(m[0] + Math.cos(a) * d, m[1] + Math.sin(a) * d, { em: "#9af03a" + hex2(190), air: true }); }
    g.lights.push({ x: m[0], y: m[1], z: 18, c: "#8ad83a", p: 0.8 * P.spit, r: 70 });
  }
  // Chain of bottle caps round the neck.
  g.begin(8.8);
  for (let k = 0; k < 7; k++) { const a = Hd(19 + Math.sin((k / 6) * Math.PI) * 3, -40 + k * 4.6); g.blob(a[0], a[1], 2.7, 2.7, [GOLD, RED, STEEL][k % 3]); g.px(a[0], a[1], { tone: -0.25 }); }
  // No crown (owner 17.11.: not every boss wears one). The Sewer King carries a manhole cover chained to his skull
  // like a battering plate: cast iron, a grid in it, two brass bolts, rust running down. Phase two: a bite out of the rim.
  g.begin(9);
  { limbT(U, 12, -41, 10.5, -33, 1.4, 1.4, STEEL); limbT(U, 33, -42, 35, -34, 1.4, 1.4, STEEL);
    g.begin(9.2);
    limbT(U, 9, -43, 36, -45, 4.6, 4.6, STEEL, 0.6);
    blobT(U, 22.5, -48, 12.8, 3.4, STEEL);
    for (let x = 12.5; x <= 32.5; x += 3.2) { const o = U(x, -48); g.px(o[0], o[1], { tone: -0.26, own: true }); g.px(o[0], o[1] + (Math.round(x) % 2 ? -2 : 2), { tone: -0.2, own: true }); }
    for (const x of [13.5, 31.5]) { const q = U(x, -43.6); g.rect(q[0] - 1, q[1] - 1, 2, 2, { mat: GOLD }); }
    for (const [x, y] of [[17, -42.4], [25.5, -43.4], [29, -41.8]]) { const q = U(x, y); g.px(q[0], q[1], { mat: RED }); g.px(q[0], q[1] + 1, { mat: RED }); }
    if (rage) { const q = U(30.5, -47.5); g.disc(q[0], q[1], 3.2, { tone: -0.7 }); g.px(q[0] - 3, q[1] + 2, { tone: -0.5 }); g.px(q[0] - 5, q[1] + 3, { tone: -0.4 }); }
  }
  if (P.brk > 0.01 && P.brk < 1) { const k = P.brk, o = U(25.5, -55), fx = o[0] - k * 30, fy = o[1] - k * 40 + k * k * 36, an = k * 5; g.begin(12); g.slab([[fx - Math.cos(an) * 5 - Math.sin(an) * 2.5, fy - Math.sin(an) * 5 + Math.cos(an) * 2.5], [fx + Math.cos(an) * 6, fy + Math.sin(an) * 6], [fx - Math.cos(an) * 5 + Math.sin(an) * 2.5, fy - Math.sin(an) * 5 - Math.cos(an) * 2.5]], STEEL, 1); }
  // Ground effects: dust when he lands, water when he floods the street.
  if (P.dust > 0) for (let k = 0; k < 18; k++) {
    const side = k % 2 ? 1 : -1, d = 20 + (1 - P.dust) * 30 + rnd(k + P.seed * 3) * 34, hgt = rnd(k * 5 + P.seed) * 14 * P.dust + 1, r0 = 1 + rnd(k * 9) * 2.4 * P.dust;
    g.disc(-6 + side * d, -hgt, r0, { em: (k % 3 ? "#b8b0a8" : "#e8e0d4") + hex2(Math.min(128, 120 * P.dust + 40)), air: true });
  }
  if (P.flood > 0) {
    for (let k = 0; k < 22; k++) {
      const a = -Math.PI * (0.04 + 0.92 * (k / 21)), l0 = 14 + (1 - P.flood) * 26, l1 = l0 + 6 + P.flood * 16 * (k % 2 ? 0.6 : 1), x0 = 14;
      g.line(x0 + Math.cos(a) * l0 * 2, -1 + Math.sin(a) * l0 * 0.8, x0 + Math.cos(a) * l1 * 2, -1 + Math.sin(a) * l1 * 0.8, { em: k % 2 ? "#6ad8a0" : "#e0fff0", make: true, mat: STEEL });
    }
    g.lights.push({ x: 14, y: -6, z: 14, c: "#6ad8a0", p: 1.1 * P.flood, r: 110 });
  }
  if (P.rush > 0) for (let k = 0; k < 9; k++) {
    const y = -6 - k * 6 + Math.round(rnd(k + P.seed * 5) * 4), x0 = -70 - rnd(k * 3 + P.seed) * 22, len = 12 + rnd(k * 7 + P.seed) * 22;
    for (let i = 0; i < len; i++) g.px(x0 - i, y, { em: (k % 3 ? "#6ad8a0" : "#e0fff0") + hex2(120 * (1 - i / len)), air: true });
  }
  const out = g.render(rage ? "#ff4a3a" : "#5ac8a0", rage ? 0.5 : 0.4);
  out.outline("#120e1c");
  return out;
}

// What his moves throw, over the rendered figure (it stands exactly where paint() puts it): the green glob behind his
// teeth, the slime of phase two, the sweep of the tail, the piece of iron that flies off, dust, flood and rush.
function fx(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX + 4; g.oy = FGY;
  const STEEL = g.mat(["#10121d", "#202537", "#384056", "#545f76", "#7c889e", "#a8b4c6", "#e2ecf4"], 2.5);
  const ra = -P.rear * 0.55, rot = (x: number, y: number, cx: number, cy: number, a: number) => { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy; return [cx + dx * c - dy * s, cy + dx * s + dy * c]; };
  const T = (x: number, y: number) => { if (P.roll > 0.5) y = -46 - y; const q = rot(x, y, -24, -14, ra); return [q[0], q[1] + (y > -10 ? 0 : P.bob)]; };
  const Hd = (x: number, y: number) => { const q = rot(x, y, 26, -26, -P.hp); return T(q[0], q[1]); };
  const U = (x: number, y: number) => { const q = rot(x, y, 30, -25, -P.jaw * 0.34); return Hd(q[0], q[1]); };
  const Lw = (x: number, y: number) => { const q = rot(x, y, 30, -22, P.jaw * 0.42); return Hd(q[0], q[1]); };
  if (P.whip > 0) {
    const c0 = T(-30, -20);
    for (let k = 0; k < 46; k++) { const a = Math.PI * (0.95 + k * 0.022), d = 52 + (k % 3) * 4; for (let j = 0; j < 4; j++) g.px(c0[0] + Math.cos(a) * (d - j) * 1.2, c0[1] + Math.sin(a) * (d - j) * 0.55 + 16, { em: (j < 2 ? "#e0fff0" : "#6ad8a0") + hex2((170 - j * 24) * P.whip * (k / 46)), air: true }); }
  }
  const bl = Math.max(P.blaze, rage ? 0.7 : 0);
  if (bl > 0) { const e = U(41, -37); for (let k = 0; k < 7; k++) g.rect(e[0] - k * 1.6 + rnd(P.seed + k) * 2, e[1] - 4 - k * 1.6, k < 3 ? 2 : 1, 1, { em: (k < 2 ? "#e8ffb0" : "#7ae040") + hex2((230 - k * 28) * Math.min(1, bl + 0.2)), air: true }); }
  if (rage) for (let k = 0; k < 4; k++) { const a = Lw(40 + k * 5, -13); for (let j = 0; j < 4 + ((k + Math.round(P.seed)) % 3) * 2; j++) g.px(a[0], a[1] + j, { em: "#9af03a" + hex2(230 - j * 22), air: true }); }
  if (P.spit > 0) {
    const m = Hd(50, -21 + P.jaw * 2);
    g.disc(m[0], m[1], 4.5 + P.spit * 3.5, { em: "#4a9a1c", air: true }); g.disc(m[0], m[1], 3 + P.spit * 3.2, { em: "#a8ec48", air: true }); g.disc(m[0] - 1.5, m[1] - 1.5, 1.4 + P.spit, { em: "#f4ffd8", air: true });
    for (let k = 0; k < 12; k++) { const a = rnd(k * 3 + P.seed) * Math.PI * 2, d = 8 + rnd(k + P.seed * 5) * 9 * P.spit; g.rect(m[0] + Math.cos(a) * d, m[1] + Math.sin(a) * d, k % 3 ? 1 : 2, k % 3 ? 1 : 2, { em: (k % 2 ? "#9af03a" : "#e8ffb0") + hex2(220), air: true }); }
  }
  if (P.brk > 0.01 && P.brk < 1) { const k = P.brk, o = U(34, -50), x = o[0] - k * 30, y = o[1] - k * 40 + k * k * 36, an = k * 5, c = Math.cos(an), s = Math.sin(an); g.begin(12); g.slab([[x - c * 5 - s * 2.5, y - s * 5 + c * 2.5], [x + c * 6, y + s * 6], [x - c * 5 + s * 2.5, y - s * 5 - c * 2.5]], STEEL, 1); }
  if (P.dust > 0) for (let k = 0; k < 24; k++) {
    const side = k % 2 ? 1 : -1, d = 20 + (1 - P.dust) * 30 + rnd(k + P.seed * 3) * 34, hgt = rnd(k * 5 + P.seed) * 14 * P.dust + 1;
    g.disc(-6 + side * d, -hgt, 1 + rnd(k * 9) * 2.6 * P.dust, { em: (k % 3 ? "#b8b0a8" : "#e8e0d4") + hex2(Math.min(160, 140 * P.dust + 40)), air: true });
  }
  if (P.flood > 0) for (let k = 0; k < 26; k++) {
    const a = -Math.PI * (0.04 + 0.92 * (k / 25)), l0 = 14 + (1 - P.flood) * 26, l1 = l0 + 6 + P.flood * 16 * (k % 2 ? 0.6 : 1), x0 = 14;
    g.line(x0 + Math.cos(a) * l0 * 2, -1 + Math.sin(a) * l0 * 0.8, x0 + Math.cos(a) * l1 * 2, -1 + Math.sin(a) * l1 * 0.8, { em: k % 2 ? "#6ad8a0" : "#e0fff0", air: true }, k % 2 ? 1 : 2);
  }
  if (P.rush > 0) for (let k = 0; k < 9; k++) {
    const y = -6 - k * 6 + Math.round(rnd(k + P.seed * 5) * 4), x0 = -70 - rnd(k * 3 + P.seed) * 22, len = 12 + rnd(k * 7 + P.seed) * 22;
    for (let i = 0; i < len; i++) g.px(x0 - i, y, { em: (k % 3 ? "#6ad8a0" : "#e0fff0") + hex2(150 * (1 - i / len)), air: true });
  }
  return g.render("#6ad8a0", 0.2);
}

export const GATORKING: Figure = { base: BASE, switches: ["roll"], anims: ANIMS, paint, fx, scheme: "moves" };
