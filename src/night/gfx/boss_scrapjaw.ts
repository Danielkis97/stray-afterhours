// Scrapjaw, the Junkyard Titan, as a posed figure (see gfx/bossrig): a hulking robot welded together from scrapped
// cars. His chest is a red car door with a cracked window, his head the front of an old car (headlight eyes, a
// chrome bumper, a grille that is his crusher jaw, full of teeth), hubcaps on the shoulders, piston legs on tyre-tread
// feet with rocket nozzles under them, exhaust stacks on the back and a rusty missile box. The near arm ends in a
// circular saw, the far arm in a junkyard crane claw. Phase two: overheating, the door blown off, the core in his
// chest bare and burning. Drawing only.
import type { Pix } from "./pixel";
import { Rig, bend } from "./rig";
import { FW, FH, FCX, FGY, blender, ease, rnd, hex2, type Figure, type Pose } from "./figure";

const BASE: Pose = {
  bob: 0, lean: 0, sq: 0, jaw: 0, hp: 0, // body height, pitch (forward positive), squash on landing, jaw drop, head pitch
  lx: 14, ly: 0, rx: -16, ry: 0, // feet: near and far, x and lift
  sx: 30, sy: -52, cx: -6, cy: -54, cl: 0.4, // saw hand, claw hand, claw open (0 shut, 1 wide)
  spin: 0, saw: 1, fly: 0, // saw blade turning, blade on the arm (0 thrown), the thrown blade's flight
  pod: 0, fire: 0, laser: 0, la: 0, thrust: 0, heat: 0, vent: 0, // missile box raised, rockets leaving, the beam and its angle, boots, core, the burst
  steam: 0, dust: 0, open: 0, seed: 0, // steam, dust, the door blown off
};
const mix = blender(BASE);

const step = (i: number, n: number) => { const p = (i / n) * Math.PI * 2; return { lx: 14 + 12 * Math.sin(p), ly: Math.max(0, 7 * Math.cos(p)), rx: -16 - 12 * Math.sin(p), ry: Math.max(0, -7 * Math.cos(p)) }; };
const BRACE: Pose = { lean: -0.16, bob: 2, pod: 1, cx: -18, cy: -66, cl: 0.9, sx: 24, sy: -46, hp: -0.15, lx: 22, rx: -24 };
const DRAW: Pose = { lean: -0.1, sx: -34, sy: -86, cx: 8, cy: -48, hp: -0.1, jaw: 0.3, lx: 20, rx: -22, bob: 1 };
const FLING: Pose = { lean: 0.22, sx: 56, sy: -64, cx: -22, cy: -60, jaw: 0.6, lx: 26, rx: -24, saw: 0 };
const LIFT: Pose = { lean: -0.14, lx: 22, ly: 26, rx: -18, bob: -2, sx: 18, sy: -74, cx: -24, cy: -76, cl: 1, hp: -0.2, jaw: 0.4 };
const SLAM: Pose = { lean: 0.18, lx: 26, ly: 0, rx: -20, sq: 1, bob: 4, sx: 36, sy: -36, cx: 10, cy: -38, jaw: 0.8, dust: 1 };
const AIM: Pose = { lean: 0.12, hp: 0.22, jaw: 0.5, laser: 0.35, sx: 22, sy: -44, cx: -10, cy: -46, lx: 20, rx: -22, bob: 1 };
const CROUCH: Pose = { bob: 7, sq: 0.6, lean: 0.12, thrust: 0.4, sx: 20, sy: -36, cx: -16, cy: -38, lx: 18, rx: -18, hp: -0.1 };
const AIR: Pose = { bob: -34, lean: 0.06, thrust: 1, lx: 10, ly: 10, rx: -12, ry: 12, sx: 30, sy: -88, cx: -24, cy: -90, cl: 1, jaw: 0.7, hp: -0.15 };
const SPREAD: Pose = { lean: -0.08, sx: 50, sy: -96, cx: -42, cy: -96, cl: 1, heat: 1, steam: 1, jaw: 0.8, hp: -0.3, bob: -1, lx: 22, rx: -24 };

const ANIMS: Figure["anims"] = {
  idle: { n: 8, fps: 8, loop: true, at: (i) => { const p = (i / 8) * Math.PI * 2; return { bob: Math.round(1.4 * Math.sin(p)), spin: i * 0.5, cl: 0.4 + 0.1 * Math.sin(p), steam: i % 4 === 0 ? 0.5 : 0, seed: i }; } },
  walk: { n: 8, fps: 9, loop: true, at: (i) => ({ ...step(i, 8), bob: i % 4 === 0 ? 2 : 0, lean: 0.08, spin: i * 0.6, sx: 30 - 8 * Math.sin((i / 8) * Math.PI * 2), cx: -6 + 8 * Math.sin((i / 8) * Math.PI * 2), dust: i % 4 === 0 ? 0.4 : 0, seed: i }) },
  // 0 Missile Barrage: he braces, the box on his back swings up and opens; the rockets go up in a fan of smoke.
  wind0: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, BRACE, ease(i / 4)) : { ...BRACE, bob: 2 + (i % 2), steam: 0.4, seed: i }) },
  rel0: { n: 8, fps: 13, at: (i) => ({ ...BRACE, fire: i < 6 ? 1 - i / 7 : 0, bob: i < 3 ? 3 : 2, ...(i > 5 ? mix(BRACE, {}, (i - 5) / 2) : {}), seed: i }) },
  // 1 Buzzsaws: the saw arm goes back across his body, the blade screaming and throwing sparks; he flings it.
  wind1: { n: 7, fps: 13, hold: 5, at: (i) => (i < 5 ? { ...mix({}, DRAW, ease(i / 4)), spin: i * 1.2 } : { ...DRAW, spin: i * 1.6, steam: 0.3, seed: i }) },
  rel1: { n: 8, fps: 14, at: (i) => ({ ...(i < 4 ? FLING : mix(FLING, {}, ease((i - 3) / 4))), saw: i < 6 ? 0 : 1, fly: i < 6 ? (i + 1) / 6 : 0, spin: i * 1.5, seed: i }) },
  // 2 Piston Stomp: the near leg comes up high, the pistons hiss; it slams down and the street jumps.
  wind2: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, LIFT, ease(i / 3)) : { ...LIFT, ly: 26 + (i % 2), steam: 0.6, seed: i }) },
  rel2: { n: 7, fps: 13, at: (i) => ([
    SLAM, { ...SLAM, dust: 0.8, sq: 0.7, seed: 1 }, { ...SLAM, dust: 0.6, sq: 0.4, seed: 2 }, { ...mix(SLAM, {}, 0.3), dust: 0.4, seed: 3 },
    { ...mix(SLAM, {}, 0.55), dust: 0.2 }, mix(SLAM, {}, 0.8), {} ] as Pose[])[i] },
  // 3 Laser Sweep (phase two): he lowers his head, the headlights charge; the beam rakes across the street.
  wind3: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? { ...mix({}, AIM, ease(i / 4)), laser: 0.35 * ease(i / 4) } : { ...AIM, laser: 0.4 + (i % 2) * 0.1, seed: i }) },
  rel3: { n: 10, fps: 12, at: (i) => ({ ...AIM, laser: i < 8 ? 1 : 0.3, la: -0.45 + (i / 9) * 0.9, ...(i > 7 ? mix(AIM, {}, (i - 7) / 2) : {}), seed: i }) },
  // 4 Rocket Stomp (phase two): a crouch, the boots light; he comes down on you from the air.
  wind4: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, CROUCH, ease(i / 3)) : { ...CROUCH, thrust: 0.5 + (i % 2) * 0.2, seed: i }) },
  go4: { n: 2, fps: 14, loop: true, at: (i) => ({ ...AIR, bob: -34 - i, seed: i + 2 }) },
  rel4: { n: 7, fps: 13, at: (i) => ([
    { ...SLAM, thrust: 0.3 }, { ...SLAM, dust: 0.8, sq: 0.7, seed: 1 }, { ...SLAM, dust: 0.6, sq: 0.4, seed: 2 }, { ...mix(SLAM, {}, 0.3), dust: 0.4, seed: 3 },
    { ...mix(SLAM, {}, 0.55), dust: 0.2 }, mix(SLAM, {}, 0.8), {} ] as Pose[])[i] },
  // 5 Meltdown (phase two): arms flung wide, the core goes white hot; a burst of molten bolts.
  wind5: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, SPREAD, ease(i / 4)) : { ...SPREAD, bob: -1 + (i % 2), seed: i }) },
  rel5: { n: 8, fps: 13, at: (i) => ({ ...mix(SPREAD, {}, i < 3 ? 0.2 : ease((i - 2) / 5)), vent: i < 6 ? 1 - i / 6 : 0, heat: i < 4 ? 1 : 0.5, seed: i }) },
  // The phase change: he shudders, steam everywhere, the door bursts off; the core is bare.
  shift: { n: 10, fps: 8, hold: 8, at: (i) => ([
    { steam: 0.5, bob: 1 }, { steam: 0.8, bob: -1, lean: -0.05, seed: 1 }, { steam: 1, bob: 1, heat: 0.4, seed: 2 }, { steam: 1, bob: -1, heat: 0.7, lean: 0.05, seed: 3 },
    { ...mix({}, SPREAD, 0.7), open: 0.5, seed: 4 }, { ...SPREAD, open: 1, vent: 0.6, seed: 5 }, { ...SPREAD, open: 1, vent: 0.3, seed: 6 }, { ...SPREAD, open: 1, seed: 7 },
    { ...SPREAD, open: 1, hp: -0.25, seed: 8 }, { ...SPREAD, open: 1, seed: 9 } ] as Pose[])[i] },
};

function paint(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX - 4; g.oy = FGY - 2;
  const RUST = g.mat(["#1a0c08", "#2e160c", "#4a2412", "#683418", "#884822", "#a86434", "#c88c5a"]);
  const TEAL = g.mat(["#06161a", "#0c262a", "#143a3e", "#1e5254", "#2e6e6a", "#4a8e84", "#82b8a8"], 1);
  const STEEL = g.mat(["#121520", "#1e2230", "#2e3446", "#444c62", "#626c84", "#8a94ac", "#c4ccdc"], 1);
  const CHROME = g.mat(["#1a1e2a", "#343a4c", "#58607a", "#8890aa", "#b4bcd2", "#dce2ee", "#ffffff"], 3);
  const PAINT = g.mat(["#2a0608", "#4a0c10", "#701418", "#982020", "#bc3428", "#d85a3e", "#f08c64"], 1.2);
  const RUBBER = g.mat(["#08080c", "#101016", "#18181f", "#22222a", "#2e2e38", "#3e3e4a", "#56566a"]);
  const GLASS = g.mat(["#06121c", "#0c1e2c", "#142c40", "#1e3c56", "#2e5470", "#4a7894", "#9cc4dc"], 3);
  const YEL = g.mat(["#3a2a06", "#6a4a0a", "#9a6e10", "#c89818", "#e8bc2a", "#f8d85a", "#fff2a0"]);
  const open = Math.max(P.open, rage ? 1 : 0), heat = Math.max(P.heat, rage ? 0.6 : 0);
  const HIP = [-2, -46 + P.bob], ct = Math.cos(P.lean), st = Math.sin(P.lean);
  // The upper body pitches round the hips and squashes down on a landing.
  const F = (x: number, y: number) => { const dx = x, dy = (y + 46) * (1 - P.sq * 0.08); return [HIP[0] + dx * ct - dy * st, HIP[1] + dx * st + dy * ct]; };
  const slabT = (pts: number[][], m: number, bevel = 1.6) => g.slab(pts.map(([x, y]) => F(x, y)), m, bevel);
  const blobT = (x: number, y: number, rx: number, ry: number, m: number, round = 1) => { const a = F(x, y); g.blob(a[0], a[1], rx, ry, m, P.lean, round); };
  const limbT = (x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, m: number) => { const a = F(x0, y0), b = F(x1, y1); g.limb(a[0], a[1], b[0], b[1], r0, r1, m); };
  const core = rage ? "#ffd25c" : "#ff7a2a";

  // ---- a leg: a rusty thigh, a piston shin, a block foot on tyre tread, a rocket nozzle under the heel.
  const leg = (hx: number, fx: number, lift: number, z: number, far: boolean) => {
    const h = F(hx, -44), fy = -6 - lift + (P.bob < -6 ? P.bob + 6 : 0), [kx, ky] = bend(h[0], h[1], fx, fy, 24, 24, 1);
    g.bias = far ? -0.16 : 0;
    g.begin(z); g.limb(h[0], h[1], kx, ky, 10, 8.5, RUST);
    g.begin(z + 0.2); g.limb(kx, ky, fx, fy, 6.5, 5.5, STEEL);
    g.begin(z + 0.3); g.limb(kx + 3, ky + 2, fx + 3, fy - 4, 2, 2, CHROME); // the piston rod
    g.begin(z + 0.25); g.blob(kx, ky, 6, 6, CHROME); // the knee joint
    g.begin(z + 0.4);
    g.slab([[fx - 11, fy - 2], [fx + 15, fy - 3], [fx + 17, fy + 5], [fx - 12, fy + 5]], STEEL, 1.6);
    g.slab([[fx - 12, fy + 3], [fx + 17, fy + 3], [fx + 16, fy + 7], [fx - 11, fy + 7]], RUBBER, 1);
    for (let k = 0; k < 7; k++) g.px(fx - 10 + k * 4, fy + 5, { tone: 0.2, own: true });
    if (P.thrust > 0) {
      const t = P.thrust;
      for (let j = 0; j < 6 + t * 16; j++) { const w = Math.round((1 - j / (6 + t * 16)) * (2 + t * 2.5)); for (let q = -w; q <= w; q++) g.px(fx + 2 + q + Math.sin(P.seed * 2 + j) * 0.8, fy + 8 + j, { em: (Math.abs(q) < w * 0.4 ? "#fff6c8" : j > 8 ? "#ff5a1a" : "#ffb03a") + hex2(255 * (1 - j / (8 + t * 16))), air: true }); }
      g.lights.push({ x: fx + 2, y: fy + 12, z: 10, c: "#ff8a3a", p: 0.5 * t, r: 50 });
    }
    g.bias = 0;
  };

  // ---- back to front: exhaust stacks and the missile box, the far arm and leg, the body, the head, the near leg and arm.
  // exhaust stacks
  g.begin(1);
  for (const [x, h] of [[-26, 30], [-18, 24]]) { limbT(x, -98, x - 4, -98 - h, 3.4, 3, STEEL); limbT(x - 4, -98 - h, x - 5, -100 - h, 4, 4, CHROME); }
  // the missile box on the back: an old oil drum on its side, swinging up on a hinge
  { const pa = -P.pod * 0.9, pv = (x: number, y: number) => { const c = Math.cos(pa), s = Math.sin(pa), dx = x + 24, dy = y + 104; return F(-24 + dx * c - dy * s, -104 + dx * s + dy * c); };
    g.begin(1.5);
    g.slab([pv(-48, -114), pv(-14, -114), pv(-12, -98), pv(-48, -98)], STEEL, 2);
    for (const x of [-40, -30, -20]) { const q0 = pv(x, -115), q1 = pv(x, -97); g.line(q0[0], q0[1], q1[0], q1[1], { tone: -0.3, own: true }); }
    for (let k = 0; k < 8; k++) { const q = pv(-47 + k * 4.4, -100); g.rect(q[0], q[1], 2, 2, { mat: k % 2 ? YEL : RUBBER, own: true }); } // hazard stripes
    // the rocket noses in their tubes, red tips poking out of the top
    g.begin(1.7);
    for (let k = 0; k < 4; k++) { if (P.fire > 0 && k % 2 === 0) continue; const q = pv(-43 + k * 8.4, -115), tip = pv(-43 + k * 8.4, -122 - P.pod * 3); g.limb(q[0], q[1], tip[0], tip[1], 2.8, 1.2, k % 2 ? PAINT : CHROME); }
    if (P.fire > 0) for (let k = 0; k < 6; k++) {
      // rockets leaving in a fan, each on a smoke trail
      const m = pv(-42 + (k % 4) * 8, -114), d = (1 - P.fire) * 70 + 10 + k * 6, a = -Math.PI / 2 + (k - 2.5) * 0.18;
      const x = m[0] + Math.cos(a) * d, y = m[1] + Math.sin(a) * d;
      g.limb(x, y, x - Math.cos(a) * 6, y - Math.sin(a) * 6, 1.6, 1.6, STEEL); g.px(x + Math.cos(a), y + Math.sin(a), { em: "#ff3a3a" });
      for (let j = 0; j < d * 0.8; j += 1) { const tx = x - Math.cos(a) * (8 + j), ty = y - Math.sin(a) * (8 + j); g.px(tx + Math.sin(j * 0.5 + k) * (j / 12), ty, { em: (j < 4 ? "#ffd25c" : "#c8c0b8") + hex2(Math.max(0, 200 - j * 4)), air: true }); }
    } }
  // the far arm: a crane claw
  const arm = (sx: number, sy: number, hx: number, hy: number, z: number, far: boolean) => {
    const s = F(sx, sy), [ex, ey] = bend(s[0], s[1], hx, hy + P.bob, 24, 24, far ? 1 : -1), h = [hx, hy + P.bob];
    g.bias = far ? -0.16 : 0;
    g.begin(z); g.limb(s[0], s[1], ex, ey, 8, 7, RUST);
    g.begin(z + 0.2); g.limb(ex, ey, h[0], h[1], 7, 6, STEEL);
    g.begin(z + 0.3); g.limb(ex - 2, ey + 3, h[0] - 2, h[1] + 2, 1.8, 1.8, CHROME);
    g.begin(z + 0.25); g.blob(ex, ey, 5.5, 5.5, CHROME);
    g.bias = 0;
    return [ex, ey, h[0], h[1]];
  };
  { const [, , hx, hy] = arm(-16, -94, P.cx, P.cy, 2, true);
    g.bias = -0.16; g.begin(2.6);
    g.blob(hx, hy, 6, 5, STEEL);
    for (const k of [-1, 0, 1]) { const a = Math.PI / 2 + k * (0.35 + P.cl * 0.45), b = a - k * 0.7, m = [hx + Math.cos(a) * 9, hy + Math.sin(a) * 9], t = [m[0] + Math.cos(b) * 8, m[1] + Math.sin(b) * 8]; g.limb(hx, hy, m[0], m[1], 2.6, 2.2, YEL); g.limb(m[0], m[1], t[0], t[1], 2.2, 1, CHROME); }
    g.bias = 0; }
  leg(-12, P.rx, P.ry, 3, true);
  // ---- the body: a rust-red hulk, the car door as a chest plate.
  g.begin(5);
  slabT([[-30, -48], [18, -46], [28, -72], [24, -102], [-22, -108], [-34, -82]], RUST, 3);
  for (let k = 0; k < 26; k++) { const a = F(-28 + rnd(k * 3) * 50, -50 - rnd(k * 7) * 54); g.px(a[0], a[1], { tone: rnd(k * 11) > 0.5 ? -0.25 : 0.15, own: true }); } // rust and dents
  for (let k = 0; k < 9; k++) { const a = F(-30 + k * 6, -50 + (k % 2)); g.px(a[0], a[1], { mat: CHROME, own: true }); } // rivets along the hips
  // welded-on patch panels: a dented steel plate over the shoulders, a teal car wing over the back, weld seams
  g.begin(5.2);
  slabT([[-22, -108], [10, -104], [12, -92], [-26, -94]], STEEL, 1.4);
  for (let k = 0; k < 6; k++) { const a = F(-20 + k * 6, -105 + k * 0.5); g.px(a[0], a[1], { mat: CHROME, own: true }); }
  g.begin(5.1);
  slabT([[-33, -84], [-14, -86], [-12, -60], [-29, -54]], TEAL, 1.6);
  for (let k = 0; k < 14; k++) { const a = F(-30 + rnd(k * 5) * 16, -82 + rnd(k * 9) * 26); g.px(a[0], a[1], { mat: RUST, own: true }); } // rust coming through the paint
  for (const [x0, y0, x1, y1] of [[-14, -86, -12, -60], [-26, -94, 12, -92]]) for (let k = 0; k <= 12; k++) { const t = k / 12, a = F(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t); g.px(a[0], a[1], { em: k % 2 ? "#ffb04a40" : "#2a140840" }); } // weld seams
  // the waist: a tyre
  g.begin(4.6); { const a = F(-6, -46); g.blob(a[0], a[1], 22, 7, RUBBER, P.lean, 0.8); for (let k = 0; k < 9; k++) g.px(a[0] - 18 + k * 4.5, a[1] - 1, { tone: 0.25, own: true }); }
  if (open < 1) {
    // the car door: red paint, a window with a crack, a chrome handle; it bursts off in the phase change
    const o = open * 8;
    g.begin(5.6);
    slabT([[-12 + o, -54], [18 + o, -54], [22 + o, -80], [-6 + o, -86]], PAINT, 1.6);
    g.begin(5.8);
    slabT([[-2 + o, -70], [17 + o, -70], [20 + o, -82], [1 + o, -85]], GLASS, 1);
    { const a = F(6 + o, -84), b = F(10 + o, -77), c = F(15 + o, -74); g.line(a[0], a[1], b[0], b[1], { em: "#c8e4f4" }); g.line(b[0], b[1], c[0], c[1], { em: "#c8e4f4" }); }
    { const a = F(10 + o, -63); g.rect(a[0], a[1], 5, 2, { mat: CHROME, make: true }); }
    // the core glowing through the window
    { const c = F(6 + o, -76); g.disc(c[0], c[1], 3, { em: core + "90", own: true }); }
    for (let k = 0; k < 6; k++) { const a = F(-8 + k * 5 + o, -56); g.px(a[0], a[1], { tone: -0.3, own: true }); }
  } else {
    // the bare core: a ring of scorched plating round a burning heart
    const c = F(4, -74), r = 10 + heat * 2;
    g.begin(5.6); g.blob(c[0], c[1], r + 3, r + 2, STEEL, 0, 0.6);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; g.px(c[0] + Math.cos(a) * (r + 2), c[1] + Math.sin(a) * (r + 1), { em: "#2a1408", own: true }); }
    g.disc(c[0], c[1], r, { em: "#ff5a1a" }); g.disc(c[0], c[1], r * 0.7, { em: "#ffb03a" }); g.disc(c[0], c[1], r * 0.35, { em: "#fff6c8" });
    for (let k = 0; k < 4; k++) { const a = P.seed * 0.7 + k * 1.6; g.line(c[0], c[1], c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * 0.9, { em: "#fff0a0" }); }
  }
  { const c = F(4, -74); g.lights.push({ x: c[0], y: c[1], z: 24, c: core, p: (open >= 1 ? 0.7 : 0.25) + heat * 0.5, r: 60 + heat * 30 }); }
  // the far shoulder hubcap
  g.begin(4.4); g.bias = -0.16; blobT(-16, -96, 9, 9, CHROME); g.bias = 0;
  // ---- the head: the front of an old car, thrust forward and low between the shoulders.
  const HX = 27, HY = -100, ch = Math.cos(P.hp), sh = Math.sin(P.hp);
  const Hd = (x: number, y: number) => { x = HX + (x - HX) * 1.3; y = HY + (y - HY) * 1.3; const dx = x - 14, dy = y - (-100); return F(14 + dx * ch - dy * sh, -100 + dx * sh + dy * ch); };
  const hslab = (pts: number[][], m: number, bevel = 1.6) => g.slab(pts.map(([x, y]) => Hd(x, y)), m, bevel);
  g.begin(7);
  hslab([[HX - 16, HY - 14], [HX + 12, HY - 12], [HX + 16, HY - 2], [HX + 14, HY + 4], [HX - 14, HY + 4]], RUST, 2.4); // bonnet and brow
  g.begin(7.2); hslab([[HX - 6, HY - 13], [HX + 8, HY - 12], [HX + 9, HY - 9], [HX - 6, HY - 10]], YEL, 1); // a hazard stripe on the bonnet
  // headlight eyes
  g.begin(7.6);
  const eyes = [Hd(HX + 10, HY - 4), Hd(HX - 1, HY - 5)], lit = P.laser > 0 || rage ? "#ff3a3a" : "#ffe08a";
  for (const [k, e] of eyes.entries()) { g.disc(e[0], e[1], k ? 3.6 : 4.4, { mat: CHROME, make: true }); g.disc(e[0], e[1], k ? 2.4 : 3.2, { em: lit }); g.px(e[0] - 1, e[1] - 1, { em: "#ffffff" }); g.lights.push({ x: e[0], y: e[1], z: 20, c: lit, p: 0.35 + P.laser * 0.6, r: 34 }); }
  // the crusher jaw: the upper grille with teeth, the bumper; the lower jaw drops open
  const jw = P.jaw * 9;
  g.begin(7.4);
  hslab([[HX - 12, HY + 4 + jw], [HX + 14, HY + 4 + jw], [HX + 12, HY + 12 + jw], [HX - 10, HY + 12 + jw]], STEEL, 1.6);
  g.begin(7.5); { const a = Hd(HX - 12, HY + 11 + jw), b = Hd(HX + 13, HY + 11 + jw); g.limb(a[0], a[1], b[0], b[1], 2.4, 2.4, CHROME); } // the bumper
  if (jw > 1) {
    g.begin(7.3); hslab([[HX - 12, HY + 3], [HX + 14, HY + 3], [HX + 14, HY + 5 + jw], [HX - 12, HY + 5 + jw]], RUBBER, 0.5);
    { const m = Hd(HX + 2, HY + 4 + jw * 0.5); g.disc(m[0], m[1], Math.min(4, jw * 0.4), { em: core + "a0", own: true }); }
  }
  g.begin(7.7);
  hslab([[HX - 13, HY + 1], [HX + 15, HY + 1], [HX + 14, HY + 5], [HX - 12, HY + 5]], CHROME, 1);
  for (let k = 0; k < 7; k++) { const t = Hd(HX - 10 + k * 3.8, HY + 5); g.line(t[0], t[1], t[0] + 1, t[1] + 3, { mat: CHROME, make: true }); } // upper teeth
  for (let k = 0; k < 6; k++) { const t = Hd(HX - 8 + k * 3.8, HY + 4 + jw); g.line(t[0], t[1], t[0] + 1, t[1] - 3, { mat: CHROME, make: true }); } // lower teeth
  for (let k = 0; k < 6; k++) { const a = Hd(HX - 9 + k * 4, HY + 7 + jw), b = Hd(HX - 9 + k * 4, HY + 10 + jw); g.line(a[0], a[1], b[0], b[1], { tone: -0.3, own: true }); } // grille slots
  // ---- the near leg.
  leg(8, P.lx, P.ly, 8, false);
  // ---- the near arm: the circular saw.
  g.begin(9); blobT(10, -96, 10, 10, CHROME); { const a = F(10, -96); g.disc(a[0], a[1], 3, { mat: STEEL, own: true }); }
  { const [ex, ey, hx, hy] = arm(10, -94, P.sx, P.sy, 9.4, false);
    const dx = hx - ex, dy = hy - ey, l = Math.hypot(dx, dy) || 1, sc = [hx + (dx / l) * 8, hy + (dy / l) * 8];
    g.begin(10); g.blob(hx, hy, 6.5, 6.5, STEEL); // the motor housing
    if (P.saw > 0.5) {
      g.begin(10.4); g.blob(sc[0], sc[1], 14, 14, CHROME, 0, 0.35);
      for (let k = 0; k < 16; k++) { const a = P.spin + (k / 16) * Math.PI * 2; const p0 = [sc[0] + Math.cos(a) * 14, sc[1] + Math.sin(a) * 14], p1 = [sc[0] + Math.cos(a + 0.18) * 17, sc[1] + Math.sin(a + 0.18) * 17]; g.line(p0[0], p0[1], p1[0], p1[1], { mat: CHROME, make: true }); }
      for (let k = 0; k < 3; k++) { const a = P.spin * 0.7 + (k / 3) * Math.PI * 2; g.line(sc[0] + Math.cos(a) * 4, sc[1] + Math.sin(a) * 4, sc[0] + Math.cos(a) * 11, sc[1] + Math.sin(a) * 11, { tone: -0.35, own: true }); }
      g.disc(sc[0], sc[1], 3, { mat: RUST, own: true });
      if (P.spin > 3) for (let k = 0; k < 8; k++) { const a = P.seed + k * 0.5 - 0.6, d = 17 + rnd(k + P.seed) * 12; g.px(sc[0] + Math.cos(a) * d, sc[1] + Math.sin(a) * d, { em: k % 2 ? "#fff0a0" : "#ffb03a", air: true }); }
    } else { g.begin(10.4); g.blob(sc[0], sc[1], 3.4, 3.4, RUST); }
  }
  // ---- the thrown blade, out in front of him.
  if (P.fly > 0) {
    const x = 60 + P.fly * 50, y = -70 + Math.sin(P.fly * Math.PI) * -14;
    g.begin(11); g.blob(x, y, 13, 13, CHROME, 0, 0.35);
    for (let k = 0; k < 16; k++) { const a = P.seed * 1.3 + (k / 16) * Math.PI * 2; g.line(x + Math.cos(a) * 13, y + Math.sin(a) * 13, x + Math.cos(a + 0.2) * 16, y + Math.sin(a + 0.2) * 16, { mat: CHROME, make: true }); }
    g.disc(x, y, 3, { mat: RUST, own: true });
    for (let j = 0; j < 3; j++) for (let k = 0; k < 18; k++) { const a = -Math.PI * 0.2 - k * 0.12, r = 18 + j * 2; g.px(x + Math.cos(a + Math.PI) * r * 0.9 - k * 1.2, y + Math.sin(a) * r * 0.5, { em: "#e8ecff" + hex2(120 - k * 6), air: true }); }
  }
  // ---- what he puts into the air.
  if (P.laser > 0.5) {
    // the beam from the headlights, raking across the street
    for (const [k, e] of eyes.entries()) {
      const a = 0.35 + P.la, len = 140;
      for (let j = 6; j < len; j++) { const x = e[0] + Math.cos(a) * j, y = e[1] + Math.sin(a) * j * 0.9; for (let w = -1; w <= 1; w++) g.px(x, y + w, { em: (w === 0 ? "#fff0f0" : "#ff3a3a") + hex2(k ? 160 : 255), air: true }); }
      const end = [e[0] + Math.cos(a) * len, e[1] + Math.sin(a) * len * 0.9];
      for (let s = 0; s < 6; s++) g.px(end[0] + (rnd(s + P.seed) - 0.5) * 12, end[1] + (rnd(s * 3 + P.seed) - 0.5) * 8, { em: "#ffd25c", air: true });
    }
  } else if (P.laser > 0) for (const e of eyes) for (let k = 0; k < 6; k++) { const a = P.seed + k; g.px(e[0] + Math.cos(a) * 6 * (1 - P.laser), e[1] + Math.sin(a) * 6 * (1 - P.laser), { em: "#ff8a8a", air: true }); }
  if (P.vent > 0) for (let k = 0; k < 16; k++) {
    // Meltdown: molten bolts flung out of the core in every direction
    const c = F(4, -74), a = (k / 16) * Math.PI * 2 + P.seed * 0.1, d = 16 + (1 - P.vent) * 70;
    const x = c[0] + Math.cos(a) * d, y = c[1] + Math.sin(a) * d * 0.8;
    g.disc(x, y, 2.2, { em: "#ffd25c" + hex2(255 * P.vent + 60), air: true }); for (let j = 1; j < 8; j++) g.px(x - Math.cos(a) * j, y - Math.sin(a) * j * 0.8, { em: "#ff5a1a" + hex2(200 * P.vent * (1 - j / 8)), air: true });
  }
  if (P.steam > 0 || heat > 0.5) for (let k = 0; k < 10; k++) {
    // steam out of the stacks and the joints
    const s = Math.max(P.steam, heat > 0.5 ? 0.4 : 0), base = k < 6 ? F(-30 - (k % 2) * 8, -126 + (k % 2) * 6) : F(-24 + (k - 6) * 18, -60);
    const up = ((P.seed * 5 + k * 7) % 20), x = base[0] + Math.sin(k + P.seed) * 4, y = base[1] - up;
    g.disc(x, y, 2 + up * 0.15, { em: "#d8d4e0" + hex2(140 * s * (1 - up / 22)), air: true });
  }
  if (P.dust > 0) for (let k = 0; k < 22; k++) {
    const side = k % 2 ? 1 : -1, d = 18 + (1 - P.dust) * 40 + rnd(k + P.seed * 3) * 36, hgt = rnd(k * 5 + P.seed) * 16 * P.dust + 1, r0 = 1 + rnd(k * 9) * 3 * P.dust;
    g.disc(side * d + 6, 4 - hgt, r0, { em: (k % 3 ? "#8a7a68" : "#c8b8a0") + hex2(Math.min(150, 130 * P.dust + 40)), air: true });
  }
  const out = g.render(rage ? "#ff7a2a" : "#ffb04a", rage ? 0.6 : 0.4);
  out.outline("#0e0a08");
  return out;
}

// What he throws and puts into the air, over the rendered figure: boot flames, rockets, sparks off the saw, the
// thrown blade, the headlight beam, molten bolts, steam and dust.
function fx(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX - 4; g.oy = FGY - 2;
  const STEEL = g.mat(["#121520", "#1e2230", "#2e3446", "#444c62", "#626c84", "#8a94ac", "#c4ccdc"], 1);
  const CHROME = g.mat(["#1a1e2a", "#343a4c", "#58607a", "#8890aa", "#b4bcd2", "#dce2ee", "#ffffff"], 3);
  const RUST = g.mat(["#1a0c08", "#2e160c", "#4a2412", "#683418", "#884822", "#a86434", "#c88c5a"]);
  const heat = Math.max(P.heat, rage ? 0.6 : 0);
  const HIP = [-2, -46 + P.bob], ct = Math.cos(P.lean), st = Math.sin(P.lean);
  const F = (x: number, y: number) => { const dx = x, dy = (y + 46) * (1 - P.sq * 0.08); return [HIP[0] + dx * ct - dy * st, HIP[1] + dx * st + dy * ct]; };
  // boot flames
  if (P.thrust > 0) for (const fx0 of [P.rx, P.lx]) {
    const t = P.thrust, fy = -6 - (fx0 === P.lx ? P.ly : P.ry) + (P.bob < -6 ? P.bob + 6 : 0), n = 6 + t * 16;
    for (let j = 0; j < n; j++) { const w = Math.round((1 - j / n) * (2 + t * 2.5)); for (let q = -w; q <= w; q++) g.px(fx0 + 2 + q + Math.sin(P.seed * 2 + j) * 0.8, fy + 8 + j, { em: (Math.abs(q) < w * 0.4 ? "#fff6c8" : j > 8 ? "#ff5a1a" : "#ffb03a") + hex2(255 * (1 - j / n)), air: true }); }
    g.lights.push({ x: fx0 + 2, y: fy + 12, z: 10, c: "#ff8a3a", p: 0.5 * t, r: 50 });
  }
  // rockets leaving the drum in a fan, each on a smoke trail
  if (P.fire > 0) { const pa = -P.pod * 0.9, pv = (x: number, y: number) => { const c = Math.cos(pa), s = Math.sin(pa), dx = x + 24, dy = y + 104; return F(-24 + dx * c - dy * s, -104 + dx * s + dy * c); };
    for (let k = 0; k < 6; k++) {
      const m = pv(-42 + (k % 4) * 8, -114), d = (1 - P.fire) * 70 + 10 + k * 6, a = -Math.PI / 2 + (k - 2.5) * 0.18, x = m[0] + Math.cos(a) * d, y = m[1] + Math.sin(a) * d;
      g.limb(x, y, x - Math.cos(a) * 6, y - Math.sin(a) * 6, 1.6, 1.6, STEEL); g.px(x + Math.cos(a), y + Math.sin(a), { em: "#ff3a3a" });
      for (let j = 0; j < d * 0.8; j += 1) { const tx = x - Math.cos(a) * (8 + j), ty = y - Math.sin(a) * (8 + j); g.px(tx + Math.sin(j * 0.5 + k) * (j / 12), ty, { em: (j < 4 ? "#ffd25c" : "#c8c0b8") + hex2(Math.max(0, 200 - j * 4)), air: true }); }
    } }
  // sparks off the screaming saw
  if (P.saw > 0.5 && P.spin > 3) { const s = F(10, -94), [ex, ey] = bend(s[0], s[1], P.sx, P.sy + P.bob, 24, 24, -1), hx = P.sx, hy = P.sy + P.bob, l = Math.hypot(hx - ex, hy - ey) || 1, sc = [hx + ((hx - ex) / l) * 8, hy + ((hy - ey) / l) * 8];
    for (let k = 0; k < 10; k++) { const a = P.seed + k * 0.5 - 0.6, d = 17 + rnd(k + P.seed) * 14; g.rect(sc[0] + Math.cos(a) * d, sc[1] + Math.sin(a) * d, k % 3 ? 1 : 2, 1, { em: k % 2 ? "#fff0a0" : "#ffb03a", air: true }); } }
  // the thrown blade
  if (P.fly > 0) {
    const x = 60 + P.fly * 50, y = -70 + Math.sin(P.fly * Math.PI) * -14;
    g.begin(11); g.blob(x, y, 13, 13, CHROME, 0, 0.35);
    for (let k = 0; k < 16; k++) { const a = P.seed * 1.3 + (k / 16) * Math.PI * 2; g.line(x + Math.cos(a) * 13, y + Math.sin(a) * 13, x + Math.cos(a + 0.2) * 16, y + Math.sin(a + 0.2) * 16, { mat: CHROME, make: true }); }
    g.disc(x, y, 3, { mat: RUST, own: true });
    for (let j = 0; j < 3; j++) for (let k = 0; k < 18; k++) { const a = -Math.PI * 0.2 - k * 0.12, r = 18 + j * 2; g.px(x + Math.cos(a + Math.PI) * r * 0.9 - k * 1.2, y + Math.sin(a) * r * 0.5, { em: "#e8ecff" + hex2(120 - k * 6), air: true }); }
  }
  // the headlights: where they are on the car-front head
  const HX = 27, HY = -100, ch = Math.cos(P.hp), sh = Math.sin(P.hp);
  const Hd = (x: number, y: number) => { x = HX + (x - HX) * 1.3; y = HY + (y - HY) * 1.3; const dx = x - 14, dy = y - (-100); return F(14 + dx * ch - dy * sh, -100 + dx * sh + dy * ch); };
  const eyes = [Hd(HX + 10, HY - 4), Hd(HX - 1, HY - 5)];
  for (const e of eyes) g.lights.push({ x: e[0], y: e[1], z: 20, c: P.laser > 0 || rage ? "#ff3a3a" : "#ffe08a", p: 0.35 + P.laser * 0.6, r: 34 });
  { const c = F(4, -74), open = Math.max(P.open, rage ? 1 : 0); g.lights.push({ x: c[0], y: c[1], z: 24, c: rage ? "#ffd25c" : "#ff7a2a", p: (open >= 1 ? 0.7 : 0.25) + heat * 0.5, r: 60 + heat * 30 }); }
  // ---- what he puts into the air.
  if (P.laser > 0.5) {
    // the beam from the headlights, raking across the street
    for (const [k, e] of eyes.entries()) {
      const a = 0.35 + P.la, len = 140;
      for (let j = 6; j < len; j++) { const x = e[0] + Math.cos(a) * j, y = e[1] + Math.sin(a) * j * 0.9; for (let w = -1; w <= 1; w++) g.px(x, y + w, { em: (w === 0 ? "#fff0f0" : "#ff3a3a") + hex2(k ? 160 : 255), air: true }); }
      const end = [e[0] + Math.cos(a) * len, e[1] + Math.sin(a) * len * 0.9];
      for (let s = 0; s < 6; s++) g.px(end[0] + (rnd(s + P.seed) - 0.5) * 12, end[1] + (rnd(s * 3 + P.seed) - 0.5) * 8, { em: "#ffd25c", air: true });
    }
  } else if (P.laser > 0) for (const e of eyes) for (let k = 0; k < 6; k++) { const a = P.seed + k; g.px(e[0] + Math.cos(a) * 6 * (1 - P.laser), e[1] + Math.sin(a) * 6 * (1 - P.laser), { em: "#ff8a8a", air: true }); }
  if (P.vent > 0) for (let k = 0; k < 16; k++) {
    // Meltdown: molten bolts flung out of the core in every direction
    const c = F(4, -74), a = (k / 16) * Math.PI * 2 + P.seed * 0.1, d = 16 + (1 - P.vent) * 70;
    const x = c[0] + Math.cos(a) * d, y = c[1] + Math.sin(a) * d * 0.8;
    g.disc(x, y, 2.2, { em: "#ffd25c" + hex2(255 * P.vent + 60), air: true }); for (let j = 1; j < 8; j++) g.px(x - Math.cos(a) * j, y - Math.sin(a) * j * 0.8, { em: "#ff5a1a" + hex2(200 * P.vent * (1 - j / 8)), air: true });
  }
  if (P.steam > 0 || heat > 0.5) for (let k = 0; k < 10; k++) {
    // steam out of the stacks and the joints
    const s = Math.max(P.steam, heat > 0.5 ? 0.4 : 0), base = k < 6 ? F(-30 - (k % 2) * 8, -126 + (k % 2) * 6) : F(-24 + (k - 6) * 18, -60);
    const up = ((P.seed * 5 + k * 7) % 20), x = base[0] + Math.sin(k + P.seed) * 4, y = base[1] - up;
    g.disc(x, y, 2 + up * 0.15, { em: "#d8d4e0" + hex2(140 * s * (1 - up / 22)), air: true });
  }
  if (P.dust > 0) for (let k = 0; k < 22; k++) {
    const side = k % 2 ? 1 : -1, d = 18 + (1 - P.dust) * 40 + rnd(k + P.seed * 3) * 36, hgt = rnd(k * 5 + P.seed) * 16 * P.dust + 1, r0 = 1 + rnd(k * 9) * 3 * P.dust;
    g.disc(side * d + 6, 4 - hgt, r0, { em: (k % 3 ? "#8a7a68" : "#c8b8a0") + hex2(Math.min(150, 130 * P.dust + 40)), air: true });
  }
  return g.render("#ffb04a", 0.2);
}

export const SCRAPJAW: Figure = { base: BASE, anims: ANIMS, paint, fx, scheme: "moves", rage: { open: 1 } };
