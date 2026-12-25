// The Landlord, Owner of the City, as a posed figure (see gfx/bossrig): a vast pig in a white three-piece suit with
// tails, a top hat with a gold band, a gold monocle, a fat cigar, a gold watch chain across the pink belly that
// bulges out of the waistcoat, a red cravat. A gold-knobbed cane in the near hand, a great ring of keys in the far
// one. Phase two: the jacket thrown off, shirt sleeves rolled up, red braces, the cane a red-hot wrecking rod and the
// hat knocked askew. Drawing only.
import type { Pix } from "./pixel";
import { Rig, bend } from "./rig";
import { FW, FH, FCX, FGY, blender, ease, rnd, hex2, type Figure, type Pose } from "./figure";

const BASE: Pose = {
  bob: 0, lean: 0, hp: 0, jaw: 0, // body height, pitch (forward positive), head pitch, mouth open
  lx: 10, ly: 0, rx: -10, ry: 0, // feet: near and far, x and lift
  nx: 30, ny: -40, ca: 0.15, // near hand and the cane's angle from straight down (forward positive)
  fx: -24, fy: -50, // far hand with the keys
  wb: 0, wr: 0, fly: 0, // the wrecking ball on its chain from the cane tip: angle, how far out (0 none); its flight once let go
  notes: 0, coins: 0, smash: 0, locks: 0, rush: 0, dust: 0, smoke: 0.4, hat: 0, coat: 0, seed: 0,
};
const mix = blender(BASE);

const step = (i: number, n: number) => { const p = (i / n) * Math.PI * 2; return { lx: 10 + 9 * Math.sin(p), ly: Math.max(0, 5 * Math.cos(p)), rx: -10 - 9 * Math.sin(p), ry: Math.max(0, -5 * Math.cos(p)) }; };
const DRAW: Pose = { lean: -0.12, nx: 6, ny: -96, ca: Math.PI - 0.5, fx: -30, fy: -60, hp: -0.1, jaw: 0.3 };
const THROW: Pose = { lean: 0.18, nx: 46, ny: -66, ca: 1.25, fx: -26, fy: -56, jaw: 0.7, lx: 16, rx: -14 };
const BAG: Pose = { lean: -0.08, fx: -46, fy: -113, nx: 34, ny: -44, ca: 0.2, hp: -0.25, jaw: 0.6 };
const SWING0: Pose = { lean: -0.16, nx: 40, ny: -98, ca: Math.PI * 0.93, wr: 1, wb: Math.PI * 0.25, fx: -30, fy: -62, jaw: 0.3 }; // the cane up beside his hat, the ball swings clear of his face
const SWING1: Pose = { lean: 0.2, nx: 48, ny: -62, ca: 1.35, wr: 1, wb: 0.4, fx: -22, fy: -54, jaw: 0.8, lx: 18, rx: -16 };
const RAISE: Pose = { lean: -0.12, nx: 24, ny: -112, ca: Math.PI, fx: -26, fy: -60, bob: -3, hp: -0.25, jaw: 0.6, hat: 1 };
const SLAM: Pose = { lean: 0.22, nx: 40, ny: -34, ca: 0.05, bob: 3, jaw: 0.9, smash: 1, dust: 1, lx: 16, rx: -14 };
const KEYS: Pose = { lean: -0.1, fx: -45, fy: -114, nx: 30, ny: -42, ca: 0.15, hp: -0.2, jaw: 0.5 }; // both held up beside his head, never in front of it
const DUCK: Pose = { lean: 0.42, hp: 0.3, nx: 34, ny: -40, ca: 1.0, fx: -30, fy: -46, bob: 3, jaw: 0.4, lx: 18, rx: -18 };

const ANIMS: Figure["anims"] = {
  idle: { n: 8, fps: 7, loop: true, at: (i) => { const p = (i / 8) * Math.PI * 2; return { bob: Math.round(1.5 * Math.sin(p)), ca: 0.15 + 0.03 * Math.sin(p), smoke: 0.4 + 0.3 * Math.sin(p), seed: i }; } },
  walk: { n: 8, fps: 9, loop: true, at: (i) => { const p = (i / 8) * Math.PI * 2; return { ...step(i, 8), bob: i % 4 === 0 ? 2 : 0, lean: 0.06, nx: 30 + 6 * Math.sin(p), ca: 0.15 + 0.25 * Math.sin(p), fx: -24 - 5 * Math.sin(p), seed: i }; } },
  // 0 Eviction Notice: the cane goes back over his shoulder; he flings it forward and three notices fly.
  wind0: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, DRAW, ease(i / 3)) : { ...DRAW, ny: -96 - (i % 2), seed: i }) },
  rel0: { n: 7, fps: 13, at: (i) => ({ ...(i < 3 ? THROW : mix(THROW, {}, ease((i - 2) / 4))), notes: i < 6 ? (i + 1) / 6 : 0, seed: i }) },
  // 1 Rent Due: he hoists a money bag high and shakes it; the coins come down.
  wind1: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, BAG, ease(i / 4)) : { ...BAG, fy: BAG.fy! + (i % 2) * 3, seed: i }) },
  rel1: { n: 8, fps: 12, at: (i) => ({ ...(i < 4 ? { ...BAG, fy: BAG.fy! + 2 + (i % 2) * 6 } : mix(BAG, {}, ease((i - 3) / 4))), coins: i < 7 ? (i + 1) / 7 : 0, seed: i }) },
  // 2 Wrecking Ball: a ball on a chain hangs off the cane; he winds it back and lets it fly.
  wind2: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? { ...mix({}, SWING0, ease(i / 4)), wr: Math.min(1, i / 2) } : { ...SWING0, wb: SWING0.wb! + (i % 2) * 0.1, seed: i }) },
  rel2: { n: 7, fps: 14, at: (i) => ([
    { ...SWING1 }, { ...SWING1, wb: 0.1, seed: 1 }, { ...SWING1, wr: 0, fly: 0.25, seed: 2 }, { ...mix(SWING1, {}, 0.35), wr: 0, fly: 0.5, seed: 3 },
    { ...mix(SWING1, {}, 0.6), wr: 0, fly: 0.75 }, { ...mix(SWING1, {}, 0.85), wr: 0, fly: 1 }, {} ] as Pose[])[i] },
  // 3 Demolition (phase two): the rod goes up over his head with both hands; he brings it down on the street.
  wind3: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, RAISE, ease(i / 4)) : { ...RAISE, bob: -3 - (i % 2), seed: i }) },
  rel3: { n: 7, fps: 13, at: (i) => ([
    SLAM, { ...SLAM, smash: 0.8, dust: 0.8, seed: 1 }, { ...SLAM, smash: 0.6, dust: 0.6, seed: 2 }, { ...mix(SLAM, {}, 0.3), smash: 0.4, dust: 0.4, seed: 3 },
    { ...mix(SLAM, {}, 0.55), smash: 0.2, dust: 0.2 }, mix(SLAM, {}, 0.8), {} ] as Pose[])[i] },
  // 4 Foreclosure (phase two): he holds up the ring of keys; padlocks of light close round you.
  wind4: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? { ...mix({}, KEYS, ease(i / 4)), locks: 0.4 * ease(i / 4) } : { ...KEYS, locks: 0.5 + (i % 2) * 0.08, seed: i }) },
  rel4: { n: 7, fps: 12, at: (i) => ({ ...(i < 3 ? KEYS : mix(KEYS, {}, ease((i - 2) / 4))), locks: i < 2 ? 1 : Math.max(0, 1 - (i - 1) / 5), seed: i }) },
  // 5 Hostile Takeover (phase two): head down, he charges like the pig he is.
  wind5: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, DUCK, ease(i / 3)) : { ...DUCK, ...step(i, 4), seed: i }) },
  go5: { n: 4, fps: 14, loop: true, at: (i) => ({ ...DUCK, ...step(i, 4), lx: 10 + 14 * Math.sin((i / 4) * Math.PI * 2), rx: -10 - 14 * Math.sin((i / 4) * Math.PI * 2), rush: 1, dust: 0.5, seed: i }) },
  rel5: { n: 6, fps: 12, at: (i) => ({ ...mix(DUCK, {}, ease(i / 5)), dust: i < 3 ? 0.6 - i * 0.2 : 0, seed: i }) },
  // The phase change: he tears the jacket off and throws it away, the hat flies up, the cane glows red.
  shift: { n: 10, fps: 8, hold: 8, at: (i) => ([
    { hp: 0.2, jaw: 0.2 }, { hp: 0.25, jaw: 0.4, fx: -8, fy: -86, coat: 0.2 }, { fx: 10, fy: -90, coat: 0.45, jaw: 0.6, lean: -0.05 }, { fx: -40, fy: -100, coat: 0.75, jaw: 0.8, hat: 0.6 },
    { ...mix({}, RAISE, 0.7), coat: 1, hat: 1 }, { ...RAISE, coat: 1, jaw: 1, hat: 1 }, { ...RAISE, coat: 1, jaw: 1, hat: 1, hp: -0.32, seed: 1 }, { ...RAISE, coat: 1, jaw: 1, hat: 1, seed: 2 },
    { ...RAISE, coat: 1, jaw: 1, hat: 1, hp: -0.3, seed: 3 }, { ...RAISE, coat: 1, jaw: 0.8, hat: 1, seed: 4 } ] as Pose[])[i] },
};

function paint(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX - 2; g.oy = FGY - 2;
  const PIG = g.mat(["#3a1420", "#5a2030", "#7e3242", "#a44a58", "#c66a74", "#e09098", "#f6bcc0"]);
  const SUIT = g.mat(["#4a4640", "#6a665e", "#8e8a80", "#b2aea2", "#d2cec2", "#ebe8de", "#ffffff"]);
  const SHIRT = g.mat(["#2e3a4e", "#44526a", "#5e6e8a", "#7c8eaa", "#9cb0c8", "#c0d2e4", "#e8f2fc"]);
  const RED = g.mat(["#2a0408", "#480a10", "#6e121a", "#961c24", "#bc2c32", "#dc4a4a", "#f47a72"]);
  const HAT = g.mat(["#06060a", "#0c0c12", "#14141c", "#1e1e28", "#2a2a36", "#3c3c4a", "#5a5a6c"], 1.5);
  const GOLD = g.mat(["#3a1e10", "#6a3a14", "#9a5e18", "#c88a22", "#e8b83a", "#f8dc6c", "#fff6b8"], 2.5);
  const WOOD = g.mat(["#120806", "#20100a", "#321a10", "#462616", "#5c341e", "#784a2c", "#9a6844"], 1);
  const IRON = g.mat(["#0c0c10", "#16161c", "#22222a", "#30303a", "#44444e", "#60606c", "#8a8a98"], 2);
  const SPAT = g.mat(["#3a3a3a", "#5a5a58", "#7e7e7a", "#a2a29c", "#c4c4bc", "#e2e2da", "#fafaf2"]);
  const coat = Math.max(P.coat, rage ? 1 : 0), hot = rage || P.coat > 0.7;
  const C = [0, -40], ct = Math.cos(P.lean), st = Math.sin(P.lean);
  const F = (x: number, y: number) => { const dx = x - C[0], dy = y - C[1]; return [C[0] + dx * ct - dy * st, C[1] + dx * st + dy * ct + P.bob]; };
  const Hd = (x: number, y: number) => { const c = Math.cos(P.hp), s = Math.sin(P.hp), dx = x - 14, dy = y + 88; return F(14 + dx * c - dy * s, -88 + dx * s + dy * c); };
  const blobT = (T: (x: number, y: number) => number[], x: number, y: number, rx: number, ry: number, m: number, round = 1) => { const a = T(x, y); g.blob(a[0], a[1], rx, ry, m, P.lean + (T === Hd ? P.hp : 0), round); };
  const slabT = (T: (x: number, y: number) => number[], pts: number[][], m: number, bevel = 1.6) => g.slab(pts.map(([x, y]) => T(x, y)), m, bevel);

  // ---- a leg: short and fat in white trousers, a white spat over a black shoe.
  const leg = (hx: number, fx: number, lift: number, z: number, far: boolean) => {
    const h = F(hx, -30), fy = -5 - lift, [kx, ky] = bend(h[0], h[1], fx, fy, 14, 14, 1);
    g.bias = far ? -0.16 : 0;
    g.begin(z); g.limb(h[0], h[1], kx, ky, 9, 7.5, coat >= 1 ? SHIRT : SUIT); g.limb(kx, ky, fx, fy, 7, 6, coat >= 1 ? SHIRT : SUIT);
    g.begin(z + 0.2); g.blob(fx + 3, fy + 1, 8, 4.5, SPAT, 0, 0.8);
    g.begin(z + 0.3); g.slab([[fx + 1, fy + 3], [fx + 13, fy + 2], [fx + 13, fy + 6], [fx - 3, fy + 6]], HAT, 1);
    g.bias = 0;
  };
  // ---- an arm: from the shoulder to a pink trotter; the sleeve white, or rolled up in phase two.
  const arm = (sx: number, sy: number, hx: number, hy: number, z: number, far: boolean) => {
    const s = F(sx, sy), h = [hx, hy + P.bob], [ex, ey] = bend(s[0], s[1], h[0], h[1], 18, 18, far ? 1 : -1);
    g.bias = far ? -0.16 : 0;
    g.begin(z); g.limb(s[0], s[1], ex, ey, 7.5, 6.5, coat >= 1 ? SHIRT : SUIT);
    g.begin(z + 0.1); g.limb(ex, ey, h[0], h[1], 6, 5, coat >= 1 ? PIG : SUIT);
    if (coat >= 1) { g.begin(z + 0.15); g.blob(ex, ey, 6.5, 5.5, SHIRT, 0, 0.8); } // the rolled sleeve
    else { const cx = ex + (h[0] - ex) * 0.82, cy = ey + (h[1] - ey) * 0.82; g.begin(z + 0.15); g.blob(cx, cy, 5.5, 5.5, SHIRT); } // the shirt cuff
    g.begin(z + 0.2); g.blob(h[0], h[1], 5.2, 4.8, PIG); // the trotter
    g.bias = 0;
  };

  // ---- back to front: the coat tails, the far arm with the keys, the far leg, the body, the head, the near leg and arm.
  if (coat < 1) { g.begin(1); slabT(F, [[-22, -62], [-8, -56], [-14, -24], [-30, -18]], SUIT, 2); } // the tails of the coat
  arm(-12, -84, P.fx, P.fy, 2, true);
  { // the ring of keys
    const k = [P.fx - 2, P.fy + P.bob + 6]; g.begin(2.5); g.bias = -0.1;
    for (let j = 0; j < 14; j++) { const a = (j / 14) * Math.PI * 2; g.px(k[0] + Math.cos(a) * 6, k[1] + Math.sin(a) * 6, { mat: GOLD, make: true }); }
    for (let j = 0; j < 7; j++) { const a = P.seed * 0.4 + j * 0.9 + Math.PI * 0.3, b = [k[0] + Math.cos(a) * 6, k[1] + Math.sin(a) * 6], t = [b[0] + Math.cos(a) * 7, b[1] + Math.sin(a) * 7]; g.line(b[0], b[1], t[0], t[1], { mat: j % 2 ? GOLD : IRON, make: true }); g.px(t[0] + Math.cos(a + 1.6), t[1] + Math.sin(a + 1.6), { mat: j % 2 ? GOLD : IRON, make: true }); }
    g.bias = 0;
  }
  leg(-8, P.rx, P.ry, 3, true);
  // the body: vast and round; the coat over it, the waistcoat, the belly pushing out between them
  g.begin(5);
  blobT(F, 2, -60, 27, 29, coat >= 1 ? SHIRT : SUIT);
  if (coat >= 1) for (let x = -22; x <= 26; x += 4) for (let y = -88; y <= -32; y += 1) { const a = F(x + (y + 60) * 0.05, y); g.px(a[0], a[1], { tone: -0.12, own: true }); } // pinstripes
  if (coat < 1 && coat > 0) for (let k = 0; k < 10; k++) { const a = F(-20 + k * 4, -60 + Math.sin(k) * 8); g.px(a[0], a[1], { tone: -0.2, own: true }); }
  g.begin(5.4);
  slabT(F, [[4, -86], [22, -82], [28, -56], [22, -38], [6, -36]], coat >= 1 ? SHIRT : RED, 2); // the waistcoat (red) or the shirt front
  g.begin(5.8);
  blobT(F, 16, -52, 15, 15, PIG, 0.9); // the belly
  { const a = F(22, -50); g.px(a[0], a[1], { tone: -0.3, own: true }); g.px(a[0] + 1, a[1], { tone: -0.3, own: true }); } // the navel
  if (coat >= 1) { g.begin(6); for (const x of [8, 20]) { const a = F(x, -86), b = F(x + 4, -34); g.limb(a[0], a[1], b[0], b[1], 1.8, 1.8, RED); } } // braces
  else { g.begin(6); for (let k = 0; k < 3; k++) { const a = F(10 + k * 2, -80 + k * 8); g.disc(a[0], a[1], 1.2, { mat: GOLD, make: true }); } } // waistcoat buttons
  // the gold watch chain across the belly, the watch in a pocket
  g.begin(6.2);
  for (let k = 0; k <= 12; k++) { const t = k / 12, a = F(4 + t * 24, -62 + Math.sin(t * Math.PI) * 9); g.px(a[0], a[1], { mat: GOLD, make: true }); }
  { const a = F(28, -62); g.disc(a[0], a[1], 2.4, { mat: GOLD, make: true }); }
  // the coat lapels
  if (coat < 1) { g.begin(6.4); slabT(F, [[2, -90], [12, -86], [8, -64], [0, -70]], SUIT, 1.4); for (let k = 0; k < 5; k++) { const a = F(4 + k * 1.4, -86 + k * 4); g.px(a[0], a[1], { tone: -0.2, own: true }); } }
  // the red cravat with a gold pin
  g.begin(6.6); slabT(F, [[10, -90], [20, -88], [17, -78], [12, -78]], RED, 1.2); { const a = F(15, -84); g.px(a[0], a[1], { mat: GOLD, make: true }); }
  // ---- the head: big, pink, jowly; floppy ears, a broad snout, little eyes, a monocle, a cigar, a top hat.
  g.begin(7);
  blobT(Hd, 14, -98, 17, 15, PIG);
  blobT(Hd, 20, -88, 13, 8, PIG); // the jowls
  g.begin(6.8); g.bias = -0.14; slabT(Hd, [[2, -108], [-8, -114], [-4, -100]], PIG, 1.4); g.bias = 0; // far ear
  g.begin(7.6);
  blobT(Hd, 30, -96, 8, 7.5, PIG); // the snout
  g.begin(7.9);
  { const s = Hd(37, -97); g.blob(s[0], s[1], 3.6, 5.2, PIG, 0, 0.6); g.rect(s[0], s[1] - 3, 2, 2, { em: "#3a0e18" }); g.rect(s[0], s[1] + 1, 2, 2, { em: "#3a0e18" }); }
  // the mouth: a smug line, or open with tusks; the cigar in the corner
  { const m = Hd(28, -88), jw = Math.round(P.jaw * 5);
    if (jw > 0) { g.rect(m[0] - 6, m[1], 10, jw + 1, { em: "#3a0a12" }); g.px(m[0] - 5, m[1] - 1, { em: "#f4ecd8" }); g.px(m[0] + 2, m[1] - 1, { em: "#f4ecd8" }); g.px(m[0] - 5, m[1] - 2, { em: "#f4ecd8" }); }
    else for (let k = 0; k < 10; k++) { g.px(m[0] - 7 + k, m[1] + (k < 3 ? -1 : 0), { em: "#3a0a12" }); if (k > 2 && k < 8) g.px(m[0] - 7 + k, m[1] + 1, { em: "#7e3242" }); } // a smug line, the lip under it
    const c0 = [m[0] + 3, m[1] + 1], c1 = [m[0] + 13, m[1] + 4 - jw * 0.5];
    g.begin(8); g.limb(c0[0], c0[1], c1[0], c1[1], 1.7, 1.7, WOOD); g.px(c1[0] + 1, c1[1], { em: "#ff7a2a" }); g.px(c1[0] + 1, c1[1] - 1, { em: "#ffd25c" });
    if (P.smoke > 0) for (let k = 0; k < 7; k++) { const up = ((P.seed * 3 + k * 4) % 22), x = c1[0] + 2 + Math.sin(k + P.seed * 0.5 + up * 0.2) * 3, y = c1[1] - 2 - up; g.disc(x, y, 1 + up * 0.08, { em: "#d8d4dc" + hex2(150 * P.smoke * (1 - up / 24)), air: true }); } }
  // eyes, set pixel by pixel (owner 17.11.: faces built from shapes never read): a heavy brow slanting down to the
  // snout, a white eye with a hard pupil looking at you, the near one behind a thick gold monocle on a chain.
  g.begin(8.2);
  { const LID = { em: "#2a0c14" }, BROW = { em: "#4a1220" }, WHITE = { em: "#f4ecdc" }, PUP = { em: hot ? "#ff3a3a" : "#140a10" }, SHINE = { em: "#ffffff" };
    const n = Hd(24, -104).map(Math.round), f = Hd(15, -105).map(Math.round);
    // the far eye: smaller, half turned away
    for (let x = -2; x <= 1; x++) g.px(f[0] + x, f[1] - 2, LID);
    g.rect(f[0] - 1, f[1] - 1, 3, 2, WHITE); g.px(f[0] + 1, f[1] - 1, PUP); g.px(f[0] + 1, f[1], PUP);
    for (let x = -3; x <= 2; x++) g.px(f[0] + x, f[1] - 5 + Math.floor((x + 3) / 2.5), BROW);
    // the near eye
    for (let x = -3; x <= 2; x++) g.px(n[0] + x, n[1] - 2, LID);
    g.rect(n[0] - 2, n[1] - 1, 4, 3, WHITE); g.rect(n[0], n[1] - 1, 2, 2, PUP); if (!hot) g.px(n[0], n[1] - 1, SHINE);
    for (let x = -4; x <= 3; x++) { const y = n[1] - 6 + Math.floor((x + 4) / 3); g.px(n[0] + x, y, BROW); g.px(n[0] + x, y + 1, BROW); }
    if (hot) g.lights.push({ x: n[0], y: n[1], z: 16, c: "#ff3a3a", p: 0.25, r: 16 });
    // the monocle: a two-pixel gold ring with a lit edge, a hint of glass, and the chain down to the waistcoat
    const mx = n[0] - 0.5, my = n[1] + 0.5;
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
      const d = Math.hypot(x + 0.5, y + 0.5);
      if (d >= 4.2 && d <= 5.7) g.px(Math.floor(mx + x + 0.5), Math.floor(my + y + 0.5), x + y < -3 ? { em: "#fff0a0" } : x + y > 3 ? { em: "#9a5e18" } : { mat: GOLD, make: true });
      else if (d < 4.2 && x + y < -3) g.px(Math.floor(mx + x + 0.5), Math.floor(my + y + 0.5), { em: "#e8f6ff38", air: true });
    }
    for (let j = 0; j < 12; j += 1) if (j % 2 === 0) g.px(n[0] - 5 - Math.round(j * 0.55), n[1] + 5 + j, { mat: GOLD, make: true }); }
  // near ear, flopping over
  g.begin(8.4); slabT(Hd, [[6, -110], [-2, -120], [12, -112]], PIG, 1.4);
  // the top hat: tall, black, a gold band; it jumps when he shouts and sits askew in phase two
  g.begin(9);
  { const tilt = (rage ? -0.25 : 0) - P.hat * 0.15, lift = P.hat * 4 + 4, Ht =(x: number, y: number) => { const c = Math.cos(tilt), s = Math.sin(tilt), dx = x - 12, dy = y + 112; return Hd(12 + dx * c - dy * s, -112 - lift + dx * s + dy * c); };
    slabT(Ht, [[-4, -112], [28, -112], [28, -108], [-4, -108]], HAT, 1);
    slabT(Ht, [[2, -136], [22, -136], [21, -111], [3, -111]], HAT, 2);
    g.begin(9.2); slabT(Ht, [[3, -117], [21, -117], [21, -113], [3, -113]], hot ? RED : GOLD, 1); }
  // ---- the near leg.
  leg(10, P.lx, P.ly, 8.5, false);
  // ---- the cane in the near hand: dark wood with a gold knob, or a red-hot iron rod; a wrecking ball on a chain.
  const hand = [P.nx, P.ny + P.bob], cd = [Math.sin(P.ca), Math.cos(P.ca)], tip = [hand[0] + cd[0] * 40, hand[1] + cd[1] * 40], knob = [hand[0] - cd[0] * 7, hand[1] - cd[1] * 7];
  g.begin(9.4);
  g.limb(knob[0], knob[1], tip[0], tip[1], hot ? 3.2 : 2.2, hot ? 2.8 : 1.8, hot ? IRON : WOOD);
  if (hot) for (let k = 4; k < 40; k += 1) for (const w of [-1, 0, 1]) { const x = hand[0] + cd[0] * k + cd[1] * w, y = hand[1] + cd[1] * k - cd[0] * w; g.px(x, y, { em: (k > 28 ? "#fff0a0" : k > 14 ? "#ffb03a" : "#ff5a1a") + hex2(120 + k * 3) }); }
  g.begin(9.5); g.blob(knob[0], knob[1], 3.6, 3.6, GOLD);
  if (hot) g.lights.push({ x: tip[0], y: tip[1], z: 16, c: "#ff7a2a", p: 0.6, r: 46 });
  if (P.wr > 0) {
    const L = 30 * P.wr, b = [tip[0] + Math.cos(P.wb) * L, tip[1] + Math.sin(P.wb) * L];
    for (let k = 0; k < L; k += 2.4) { const x = tip[0] + Math.cos(P.wb) * k, y = tip[1] + Math.sin(P.wb) * k; g.disc(x, y, 1, { mat: IRON, make: true }); }
    g.begin(9.7); g.blob(b[0], b[1], 9, 9, IRON); g.px(b[0] - 3, b[1] - 3, { em: "#c8c8d8" });
  }
  arm(14, -84, P.nx, P.ny, 10, false);

  // ---- what he throws at the city.
  if (P.notes > 0) for (let k = 0; k < 3; k++) {
    // Eviction Notice: three red-stamped papers flying out
    const a = -0.45 + k * 0.45, d = 30 + P.notes * 80, x = 30 + Math.cos(a) * d, y = -70 + Math.sin(a) * d * 0.6, w = 8, h = 10;
    g.begin(11 + k * 0.1); g.slab([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2 + 1], [x + w / 2 - 1, y + h / 2], [x - w / 2 - 1, y + h / 2 - 1]], SHIRT, 0.8);
    for (let j = 0; j < 3; j++) g.line(x - 3, y - 2 + j * 2, x + 2, y - 2 + j * 2, { tone: -0.25, own: true });
    g.rect(x - 1, y + 2, 3, 2, { em: "#d8303a" });
    for (let j = 0; j < 8; j++) g.px(x - Math.cos(a) * (6 + j * 2), y - Math.sin(a) * (6 + j * 2) * 0.6, { em: "#ffd0d4" + hex2(150 - j * 18), air: true });
  }
  if (P.coins > 0) {
    // Rent Due: a fat money bag held high, coins pouring out of it
    const b = [P.fx, P.fy + P.bob - 10];
    g.begin(11); g.blob(b[0], b[1], 10, 9, SUIT); g.blob(b[0], b[1] - 9, 4, 3, SUIT); g.px(b[0] - 2, b[1], { em: "#3a8a3a" }); g.px(b[0] + 1, b[1], { em: "#3a8a3a" });
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2 + P.seed * 0.3, d = 10 + P.coins * 50 * (0.5 + rnd(k) * 0.5), x = b[0] + Math.cos(a) * d, y = b[1] + Math.sin(a) * d * 0.7 + P.coins * 20; g.disc(x, y, 1.8, { mat: GOLD, make: true }); g.px(x - 1, y - 1, { em: "#fff6b8" }); }
  }
  if (P.fly > 0) {
    // the wrecking ball flying off after the swing
    const x = 70 + P.fly * 50, y = -62 + P.fly * 6;
    g.begin(11); g.blob(x, y, 9, 9, IRON); for (let j = 0; j < 14; j++) g.px(x - 10 - j * 2, y + Math.sin(j * 0.6) * 2, { em: "#c8c8d8" + hex2(150 - j * 10), air: true });
  }
  if (P.smash > 0) for (let k = 0; k < 18; k++) {
    // Demolition: the street cracks open where the rod hits, sparks and chunks fly
    const a = -Math.PI + (k / 17) * Math.PI, d = 10 + (1 - P.smash) * 40 + rnd(k) * 16, x = tip[0] + Math.cos(a) * d, y = tip[1] + Math.sin(a) * d * 0.7;
    g.px(x, y, { em: (k % 3 ? "#ffb03a" : "#fff0a0") + hex2(255 * P.smash), air: true }); if (k % 3 === 0) g.rect(x, y + 4, 2, 2, { em: "#5a5048" + hex2(220 * P.smash), air: true });
  }
  if (P.smash > 0) for (let k = 0; k < 4; k++) { const a = k * 0.8 - 1.2; let x = tip[0], y = tip[1] + 2; for (let j = 0; j < 16 * P.smash + 4; j++) { x += Math.cos(a + Math.sin(j) * 0.4) * 1.4; y += Math.sin(a) * 0.3 + 0.1; g.px(x, y, { em: "#ff5a1a" + hex2(220 * P.smash), air: true }); } }
  if (P.locks > 0) for (let k = 0; k < 8; k++) {
    // Foreclosure: padlocks of light in a ring
    const a = (k / 8) * Math.PI * 2 + P.seed * 0.1, r = 70 - P.locks * 20, x = Math.cos(a) * r + 6, y = -10 + Math.sin(a) * r * 0.32, A = 255 * Math.min(1, P.locks * 1.4);
    g.rect(x - 3, y - 2, 7, 5, { em: "#ffd25c" + hex2(A), air: true }); g.px(x, y, { em: "#3a1e10" + hex2(A), air: true });
    for (const dx of [-2, 2]) { g.px(x + dx, y - 3, { em: "#ff4a6a" + hex2(A), air: true }); g.px(x + dx, y - 4, { em: "#ff4a6a" + hex2(A), air: true }); }
    g.px(x - 1, y - 5, { em: "#ff4a6a" + hex2(A), air: true }); g.px(x + 1, y - 5, { em: "#ff4a6a" + hex2(A), air: true }); g.px(x, y - 5, { em: "#ff4a6a" + hex2(A), air: true });
  }
  if (P.rush > 0) for (let k = 0; k < 10; k++) {
    const x0 = -36 - rnd(k * 3 + P.seed) * 30, y0 = -100 + k * 9 + rnd(k + P.seed * 5) * 4, len = 14 + rnd(k * 7 + P.seed) * 22;
    for (let i = 0; i < len; i++) g.px(x0 - i, y0, { em: (k % 3 ? "#ff8a9a" : "#ffffff") + hex2(140 * (1 - i / len)), air: true });
  }
  if (P.coat > 0 && P.coat < 1) {
    // the jacket being thrown away behind him
    const x = -30 - P.coat * 40, y = -90 - P.coat * 20;
    g.begin(0.5); g.slab([[x - 12, y - 8], [x + 10, y - 10], [x + 14, y + 12], [x - 10, y + 16]], SUIT, 2);
  }
  if (P.dust > 0) for (let k = 0; k < 18; k++) {
    const side = k % 2 ? 1 : -1, d = 14 + (1 - P.dust) * 30 + rnd(k + P.seed * 3) * 30, hgt = rnd(k * 5 + P.seed) * 14 * P.dust + 1, r0 = 1 + rnd(k * 9) * 2.6 * P.dust;
    g.disc(side * d, 4 - hgt, r0, { em: (k % 3 ? "#8a7a68" : "#c8b8a0") + hex2(Math.min(150, 130 * P.dust + 40)), air: true });
  }
  const out = g.render(rage ? "#ff4a3a" : "#ff8aa0", rage ? 0.55 : 0.4);
  out.outline("#140a0e");
  return out;
}

// What he throws and gives off, over the rendered figure: cigar smoke, the red-hot rod, notices, coins, the wrecking
// ball in flight, cracks, padlocks, the coat flung away, dust.
function fx(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH);
  g.ox = FCX - 2; g.oy = FGY - 2;
  const PIG = g.mat(["#3a1420", "#5a2030", "#7e3242", "#a44a58", "#c66a74", "#e09098", "#f6bcc0"]);
  const SUIT = g.mat(["#4a4640", "#6a665e", "#8e8a80", "#b2aea2", "#d2cec2", "#ebe8de", "#ffffff"]);
  const SHIRT = g.mat(["#2e3a4e", "#44526a", "#5e6e8a", "#7c8eaa", "#9cb0c8", "#c0d2e4", "#e8f2fc"]);
  const RED = g.mat(["#2a0408", "#480a10", "#6e121a", "#961c24", "#bc2c32", "#dc4a4a", "#f47a72"]);
  const HAT = g.mat(["#06060a", "#0c0c12", "#14141c", "#1e1e28", "#2a2a36", "#3c3c4a", "#5a5a6c"], 1.5);
  const GOLD = g.mat(["#3a1e10", "#6a3a14", "#9a5e18", "#c88a22", "#e8b83a", "#f8dc6c", "#fff6b8"], 2.5);
  const WOOD = g.mat(["#120806", "#20100a", "#321a10", "#462616", "#5c341e", "#784a2c", "#9a6844"], 1);
  const IRON = g.mat(["#0c0c10", "#16161c", "#22222a", "#30303a", "#44444e", "#60606c", "#8a8a98"], 2);
  const SPAT = g.mat(["#3a3a3a", "#5a5a58", "#7e7e7a", "#a2a29c", "#c4c4bc", "#e2e2da", "#fafaf2"]);
  const coat = Math.max(P.coat, rage ? 1 : 0), hot = rage || P.coat > 0.7;
  const C = [0, -40], ct = Math.cos(P.lean), st = Math.sin(P.lean);
  const F = (x: number, y: number) => { const dx = x - C[0], dy = y - C[1]; return [C[0] + dx * ct - dy * st, C[1] + dx * st + dy * ct + P.bob]; };
  const Hd = (x: number, y: number) => { const c = Math.cos(P.hp), s = Math.sin(P.hp), dx = x - 14, dy = y + 88; return F(14 + dx * c - dy * s, -88 + dx * s + dy * c); };
  const blobT = (T: (x: number, y: number) => number[], x: number, y: number, rx: number, ry: number, m: number, round = 1) => { const a = T(x, y); g.blob(a[0], a[1], rx, ry, m, P.lean + (T === Hd ? P.hp : 0), round); };
  const slabT = (T: (x: number, y: number) => number[], pts: number[][], m: number, bevel = 1.6) => g.slab(pts.map(([x, y]) => T(x, y)), m, bevel);

  // the cigar: where the painter puts it, its ember and its smoke
  { const m = Hd(36, -88), c1 = [m[0], m[1] + 3 + (P.jaw > 0.05 ? 1 + P.jaw * 4 : 0)];
    g.px(c1[0] + 1, c1[1], { em: "#ff7a2a" }); g.px(c1[0] + 1, c1[1] - 1, { em: "#ffd25c" });
    if (P.smoke > 0) for (let k = 0; k < 7; k++) { const up = ((P.seed * 3 + k * 4) % 22), x = c1[0] + 2 + Math.sin(k + P.seed * 0.5 + up * 0.2) * 3, y = c1[1] - 2 - up; g.disc(x, y, 1 + up * 0.08, { em: "#d8d4dc" + hex2(150 * P.smoke * (1 - up / 24)), air: true }); } }
  const hand = [P.nx, P.ny + P.bob], cd = [Math.sin(P.ca), Math.cos(P.ca)], long = cd[1] > 0.1 ? Math.min(40, (2.5 - hand[1]) / cd[1]) : 40; // a blow ends in the street (as in art/figures/landlord.py)
  const tip = [hand[0] + cd[0] * long, hand[1] + cd[1] * long];
  if (hot) for (let k = 4; k < long; k += 1) for (const w of [-1, 0, 1]) { const x = hand[0] + cd[0] * k + cd[1] * w, y = hand[1] + cd[1] * k - cd[0] * w; g.px(x, y, { em: (k > 28 ? "#fff0a0" : k > 14 ? "#ffb03a" : "#ff5a1a") + hex2(120 + k * 3) }); }
  void coat; void blobT; void slabT; void SPAT; void WOOD; void GOLD; void HAT; void RED; void PIG;
  // ---- what he throws at the city.
  if (P.notes > 0) for (let k = 0; k < 3; k++) {
    // Eviction Notice: three red-stamped papers flying out
    const a = -0.45 + k * 0.45, d = 30 + P.notes * 80, x = 30 + Math.cos(a) * d, y = -70 + Math.sin(a) * d * 0.6, w = 8, h = 10;
    g.begin(11 + k * 0.1); g.slab([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2 + 1], [x + w / 2 - 1, y + h / 2], [x - w / 2 - 1, y + h / 2 - 1]], SHIRT, 0.8);
    for (let j = 0; j < 3; j++) g.line(x - 3, y - 2 + j * 2, x + 2, y - 2 + j * 2, { tone: -0.25, own: true });
    g.rect(x - 1, y + 2, 3, 2, { em: "#d8303a" });
    for (let j = 0; j < 8; j++) g.px(x - Math.cos(a) * (6 + j * 2), y - Math.sin(a) * (6 + j * 2) * 0.6, { em: "#ffd0d4" + hex2(150 - j * 18), air: true });
  }
  if (P.coins > 0) {
    // Rent Due: a fat money bag held high, coins pouring out of it
    const b = [P.fx, P.fy + P.bob - 10];
    g.begin(11); g.blob(b[0], b[1], 10, 9, SUIT); g.blob(b[0], b[1] - 9, 4, 3, SUIT); g.px(b[0] - 2, b[1], { em: "#3a8a3a" }); g.px(b[0] + 1, b[1], { em: "#3a8a3a" });
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2 + P.seed * 0.3, d = 10 + P.coins * 50 * (0.5 + rnd(k) * 0.5), x = b[0] + Math.cos(a) * d, y = b[1] + Math.sin(a) * d * 0.7 + P.coins * 20; g.disc(x, y, 1.8, { mat: GOLD, make: true }); g.px(x - 1, y - 1, { em: "#fff6b8" }); }
  }
  if (P.fly > 0) {
    // the wrecking ball flying off after the swing
    const x = 70 + P.fly * 50, y = -62 + P.fly * 6;
    g.begin(11); g.blob(x, y, 9, 9, IRON); for (let j = 0; j < 14; j++) g.px(x - 10 - j * 2, y + Math.sin(j * 0.6) * 2, { em: "#c8c8d8" + hex2(150 - j * 10), air: true });
  }
  if (P.smash > 0) for (let k = 0; k < 18; k++) {
    // Demolition: the street cracks open where the rod hits, sparks and chunks fly
    const a = -Math.PI + (k / 17) * Math.PI, d = 10 + (1 - P.smash) * 40 + rnd(k) * 16, x = tip[0] + Math.cos(a) * d, y = tip[1] + Math.sin(a) * d * 0.7;
    g.px(x, y, { em: (k % 3 ? "#ffb03a" : "#fff0a0") + hex2(255 * P.smash), air: true }); if (k % 3 === 0) g.rect(x, y + 4, 2, 2, { em: "#5a5048" + hex2(220 * P.smash), air: true });
  }
  if (P.smash > 0) for (let k = 0; k < 4; k++) { const a = k * 0.8 - 1.2; let x = tip[0], y = tip[1] + 2; for (let j = 0; j < 16 * P.smash + 4; j++) { x += Math.cos(a + Math.sin(j) * 0.4) * 1.4; y += Math.sin(a) * 0.3 + 0.1; g.px(x, y, { em: "#ff5a1a" + hex2(220 * P.smash), air: true }); } }
  if (P.locks > 0) for (let k = 0; k < 8; k++) {
    // Foreclosure: padlocks of light in a ring
    const a = (k / 8) * Math.PI * 2 + P.seed * 0.1, r = 70 - P.locks * 20, x = Math.cos(a) * r + 6, y = -10 + Math.sin(a) * r * 0.32, A = 255 * Math.min(1, P.locks * 1.4);
    g.rect(x - 3, y - 2, 7, 5, { em: "#ffd25c" + hex2(A), air: true }); g.px(x, y, { em: "#3a1e10" + hex2(A), air: true });
    for (const dx of [-2, 2]) { g.px(x + dx, y - 3, { em: "#ff4a6a" + hex2(A), air: true }); g.px(x + dx, y - 4, { em: "#ff4a6a" + hex2(A), air: true }); }
    g.px(x - 1, y - 5, { em: "#ff4a6a" + hex2(A), air: true }); g.px(x + 1, y - 5, { em: "#ff4a6a" + hex2(A), air: true }); g.px(x, y - 5, { em: "#ff4a6a" + hex2(A), air: true });
  }
  if (P.rush > 0) for (let k = 0; k < 10; k++) {
    const x0 = -36 - rnd(k * 3 + P.seed) * 30, y0 = -100 + k * 9 + rnd(k + P.seed * 5) * 4, len = 14 + rnd(k * 7 + P.seed) * 22;
    for (let i = 0; i < len; i++) g.px(x0 - i, y0, { em: (k % 3 ? "#ff8a9a" : "#ffffff") + hex2(140 * (1 - i / len)), air: true });
  }
  if (P.coat > 0 && P.coat < 1) {
    // the jacket being thrown away behind him
    const x = -30 - P.coat * 40, y = -90 - P.coat * 20;
    const WINE = g.mat(["#1e0410", "#340a1c", "#4e1028", "#6c1a36", "#8c2846", "#ac3e5a", "#d06a80"]);
    g.begin(0.5); g.slab([[x - 18, y - 12], [x + 14, y - 16], [x + 22, y + 18], [x - 2, y + 26], [x - 22, y + 20]], WINE, 3);
    for (let k = 0; k < 6; k++) { g.begin(0.6 + k * 0.01); g.blob(x - 17 + k * 6, y - 12 - Math.sin(k) * 2, 5, 4.4, SUIT); } // the fur collar flies with it
  }
  if (P.dust > 0) for (let k = 0; k < 18; k++) {
    const side = k % 2 ? 1 : -1, d = 14 + (1 - P.dust) * 30 + rnd(k + P.seed * 3) * 30, hgt = rnd(k * 5 + P.seed) * 14 * P.dust + 1, r0 = 1 + rnd(k * 9) * 2.6 * P.dust;
    g.disc(side * d, 4 - hgt, r0, { em: (k % 3 ? "#8a7a68" : "#c8b8a0") + hex2(Math.min(150, 130 * P.dust + 40)), air: true });
  }
  return g.render("#ff8aa0", 0.2);
}

export const LANDLORD: Figure = { base: BASE, anims: ANIMS, paint, fx, scheme: "moves", rage: { coat: 1 } };
