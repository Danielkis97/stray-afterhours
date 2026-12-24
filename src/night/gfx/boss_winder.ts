// Perpetua, who winds it up every night (rules in game/winder): an old snail in a nightcap and a shawl, spectacles on her
// stalks, the great key of the clock in her hands, and for a shell the mainspring itself, blue steel coiled in a toothed
// barrel. Phase two: wound too far. The cap is gone, the outer coil has jumped out of its barrel, the spring glows.
// Painted on the lit painter like the other bosses' figures (gfx/bossrig). Drawing only.
import type { Pix } from "./pixel";
import { Rig, bend } from "./rig";
import { FW, FH, FCX, FGY, blender, ease, rnd, hex2, type Figure, type Pose } from "./figure";

const TAU = Math.PI * 2;
const BASE: Pose = {
  bob: 0, lean: 0, hx: 0, hy: 0, jaw: 0, lid: 0.45, // body, pitch of the front (forward positive), head, mouth, how far the eyes are shut
  st: 0, sw: 0, rp: 0, // stalks forward, their sway, the ripple running along the foot
  nx: 66, ny: -40, ka: 0.24, kt: 0, // near hand on the key, its lean from upright, how far it is turned about itself
  fx: 46, fy: -40, // the far hand
  sh: 0, glow: 0, coil: 0, cap: 0, curl: 0, roll: 0, // shell turned, ember between the coils, the end that has jumped out, the cap in the air, rolled up, how far
  bell: 0, dust: 0, back: 0, red: 0, mice: 0, rush: 0, seed: 0,
};
const mix = blender(BASE);
const seq = (...p: Pose[]) => (i: number) => p[Math.min(p.length - 1, i)];
const LIFT: Pose = { lean: -0.14, nx: 56, ny: -86, ka: 0.36, fx: 40, fy: -40, hy: -4, st: -4, jaw: 0.3, lid: 0.15 };
const POINT: Pose = { lean: 0.2, nx: 58, ny: -56, ka: 1.5, fx: 46, fy: -44, hx: 6, hy: 2, st: 5, jaw: 0.6, lid: 0.1 };
const KNOCK: Pose = { lean: 0.1, nx: 70, ny: -36, ka: 0.12, fx: 66, fy: -50, hx: -2, hy: 4, jaw: 0.4, lid: 0.2, bob: 2 };
const TUCK: Pose = { curl: 0.45, lean: 0.35, hx: -10, hy: 24, bob: 6, lid: 1, nx: 34, ny: -44, ka: -0.9, fx: 24, fy: -40 };
const STOOP: Pose = { lean: 0.3, hx: 8, hy: 12, nx: 58, ny: -26, ka: 1.25, fx: 64, fy: -20, st: 4, lid: 0.3, bob: 3 };
const PLUG: Pose = { lean: -0.2, hx: -8, hy: -2, nx: 8, ny: -62, ka: 1.45, fx: 20, fy: -58, st: -5, lid: 0.2, jaw: 0.2 };
const AXLE: Pose = { lean: 0.2, hx: 2, hy: 8, nx: 76, ny: -38, ka: 0.04, fx: 78, fy: -52, st: 3, lid: 0.1, jaw: 0.5, bob: 2 };
const BECKON: Pose = { lean: -0.04, nx: 16, ny: -44, ka: -0.62, fx: 74, fy: -78, hy: -3, st: 2, lid: 0.25, jaw: 0.4, red: 1 };
const HIGH: Pose = { lean: -0.18, nx: 48, ny: -98, ka: 0.22, fx: 44, fy: -92, hy: -7, st: -5, lid: 0, jaw: 0.8 };
const DOWN: Pose = { lean: 0.2, nx: 74, ny: -36, ka: 0.08, fx: 70, fy: -50, hx: 0, hy: 8, jaw: 0.9, lid: 0.1, bob: 3 };

const ANIMS: Figure["anims"] = {
  idle: { n: 8, fps: 7, loop: true, at: (i) => { const p = (i / 8) * TAU; return { bob: Math.sin(p) * 1.2, st: Math.sin(p) * 1.4, sw: Math.cos(p) * 1.4, lid: i === 5 ? 1 : 0.45, sh: i / 8, ka: 0.24 + 0.02 * Math.sin(p), rp: i / 8 }; } },
  walk: { n: 8, fps: 9, loop: true, at: (i) => { const p = (i / 8) * TAU; return { rp: i / 8, bob: Math.sin(p) * 2, lean: 0.06 + 0.05 * Math.sin(p), hx: Math.sin(p) * 3, st: 2 * Math.cos(p), sw: Math.sin(p) * 2, nx: 67 + 5 * Math.sin(p), ny: -40 - 4 * Math.max(0, Math.cos(p)), ka: 0.22 + 0.1 * Math.sin(p), sh: i / 8 }; } },
  // 0 Quarter Past: the key goes up, turns once in the light, and comes down pointing.
  wind0: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? { ...mix({}, LIFT, ease(i / 4)), kt: i / 8 } : { ...LIFT, kt: 0.5 + (i % 2) * 0.1, ny: -86 - (i % 2), seed: i }) },
  rel0: { n: 7, fps: 13, at: (i) => ({ ...(i < 3 ? { ...POINT, hx: 6 + (i ? 0 : 3) } : mix(POINT, {}, ease((i - 2) / 4))), bell: i < 5 ? 1 - i / 5 : 0, seed: i }) },
  // 1 Strike Twelve: she knocks on the floor with it, and the floor answers.
  wind1: { n: 6, fps: 12, hold: 4, at: (i) => (i < 4 ? mix({}, { ...KNOCK, ny: -56, bob: -2 }, ease(i / 3)) : { ...KNOCK, ny: -56 - (i % 2) * 2, bob: -2 }) },
  rel1: { n: 14, fps: 11, at: (i) => (i < 11 ? { ...KNOCK, ny: i % 4 < 2 ? -35 : -46 - (i % 4) * 2, bob: i % 4 < 2 ? 3 : 0, bell: i % 4 < 2 ? 1 - (i % 4) * 0.4 : 0, dust: i % 4 === 0 ? 0.8 : i % 4 === 1 ? 0.4 : 0, seed: i } : mix(KNOCK, {}, ease((i - 10) / 3))) },
  // 2 Unwinding: head first into the coils; what rolls is only the spring.
  wind2: { n: 7, fps: 13, hold: 5, at: (i) => (i < 4 ? mix({}, TUCK, ease(i / 3)) : { ...TUCK, curl: 1, roll: -(i - 4) * 0.12, bob: i % 2, glow: 0.4, seed: i }) },
  go2: { n: 6, fps: 18, loop: true, at: (i) => ({ curl: 1, roll: (i / 6) * TAU, rush: 1, dust: 0.6, glow: 0.6, seed: i }) },
  rel2: { n: 6, fps: 13, at: seq({ curl: 1, roll: 0.3, dust: 1 }, { ...TUCK, dust: 0.7, seed: 1 }, { ...mix(TUCK, {}, 0.3), curl: 0.2, dust: 0.4 }, mix(TUCK, {}, 0.65), mix(TUCK, {}, 0.9), {}) },
  // 3 Small Works: down to the floor, five quick turns, and they are off.
  wind3: { n: 8, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, STOOP, ease(i / 4)) : { ...STOOP, kt: (i % 3) / 3, fy: -20 - (i % 2) * 2, mice: 0.3, seed: i }) },
  rel3: { n: 7, fps: 12, at: (i) => ({ ...(i < 3 ? { ...STOOP, jaw: 0.4 } : mix(STOOP, {}, ease((i - 2) / 4))), mice: Math.min(1, 0.3 + i * 0.2), dust: Math.max(0, 0.7 - i * 0.2), seed: i }) },
  // 4 Take It Back: the key into her own spring, and round the wrong way.
  wind4: { n: 11, fps: 11, hold: 5, at: (i) => (i < 5 ? { ...mix({}, PLUG, ease(i / 4)), back: i * 0.12 } : { ...PLUG, kt: (i - 5) / 6, sh: -(i - 5) / 6, back: 0.6 + (i % 2) * 0.2, lean: -0.2 - (i % 2) * 0.02, seed: i }) },
  rel4: { n: 7, fps: 12, at: (i) => ({ ...(i < 3 ? PLUG : mix(PLUG, {}, ease((i - 2) / 4))), back: Math.max(0, 1 - i * 0.2), sh: -i * 0.3, jaw: i < 3 ? 0.6 : 0.1, seed: i }) },
  // 5 Turn the Hands: the key on the axle of the floor, her whole weight on it.
  wind5: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? mix({}, AXLE, ease(i / 4)) : { ...AXLE, kt: (i % 2) * 0.08, bob: 2 + (i % 2), seed: i }) },
  rel5: { n: 12, fps: 9, at: (i) => (i < 10 ? { ...AXLE, kt: i / 6, lean: 0.22 + 0.06 * Math.sin(i), hx: 10 + 3 * Math.sin(i), dust: i % 3 ? 0.2 : 0.5, bell: 0.3, seed: i } : mix(AXLE, {}, (i - 9) / 2)) },
  // 6 Old Company: a crooked finger, and one of you comes.
  wind6: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? { ...mix({}, BECKON, ease(i / 4)), red: i / 4 } : { ...BECKON, fy: -78 + (i % 2) * 3, seed: i }) },
  rel6: { n: 6, fps: 12, at: (i) => ({ ...(i < 2 ? { ...BECKON, fx: 62, fy: -64, jaw: 0.8 } : mix(BECKON, {}, ease((i - 1) / 4))), red: Math.max(0, 1 - i / 5), seed: i }) },
  // 7 One Hour Left: as high as it goes, everything in the spring, down.
  wind7: { n: 7, fps: 12, hold: 5, at: (i) => (i < 5 ? { ...mix({}, HIGH, ease(i / 4)), glow: i / 4 } : { ...HIGH, ny: -98 - (i % 2) * 2, glow: 1, seed: i }) },
  rel7: { n: 9, fps: 13, at: (i) => ({ ...(i < 5 ? DOWN : mix(DOWN, {}, ease((i - 4) / 4))), bell: i < 6 ? 1 - i / 6 : 0, dust: Math.max(0, 1 - i * 0.18), glow: Math.max(0, 1 - i * 0.15), seed: i }) },
  // The phase change: one turn too many. The cap goes first, then the spring.
  shift: { n: 11, fps: 8, hold: 9, at: seq({ ...PLUG, sh: 0.1 }, { ...PLUG, kt: 0.2, sh: 0.3, glow: 0.2, seed: 1 }, { ...PLUG, kt: 0.5, sh: 0.6, glow: 0.4, lid: 0, bob: 2, seed: 2 }, { ...PLUG, kt: 0.8, sh: 0.9, glow: 0.6, lid: 0, bob: -2, jaw: 0.5, seed: 3 },
    { lean: -0.3, hx: -8, hy: -10, st: -8, lid: 0, jaw: 1, cap: 0.25, coil: 0.4, glow: 0.8, dust: 1, nx: 54, ny: -80, ka: 0.6, seed: 4 }, { lean: -0.2, hy: -10, st: -6, lid: 0, jaw: 1, cap: 0.5, coil: 0.8, glow: 1, dust: 0.8, nx: 54, ny: -88, ka: 0.4, seed: 5 },
    { ...HIGH, cap: 0.7, coil: 1, glow: 1, dust: 0.5, seed: 6 }, { ...HIGH, cap: 0.85, coil: 1, glow: 1, bell: 1, seed: 7 }, { ...HIGH, cap: 1, coil: 1, glow: 1, bell: 0.7, ny: -101, seed: 8 }, { ...HIGH, cap: 1, coil: 1, glow: 1, bell: 0.4, seed: 9 }, { ...HIGH, cap: 1, coil: 1, glow: 1, bell: 0.4, ny: -100, seed: 10 }) },
};

function paint(P: Pose, rage: boolean): Pix {
  const g = new Rig(FW, FH); g.ox = FCX - 16; g.oy = FGY - 2; g.ink = 0.14;
  const SKIN = g.mat(["#33203c", "#4e3456", "#6e4c70", "#93698c", "#b88ca8", "#dab4c4", "#f6dce0"], 2), SOLE = g.mat(["#241630", "#3a2646", "#543a5c", "#745478", "#96749a", "#b898b6", "#dcc4d8"], 1);
  const SPR = rage || P.glow > 0.6 ? ["#1c1018", "#3c2028", "#7a3c30", "#b4683c", "#e09a54", "#f8c884", "#fff2d0"] : ["#0c1024", "#1e2a50", "#34508c", "#5478b8", "#80a4dc", "#b4d0f4", "#f0faff"];
  const STEEL = g.mat(rage || P.glow > 0.6 ? ["#1c1018", "#3c2028", "#6a3830", "#9a5a3c", "#cc8650", "#f0bc7c", "#fff0c8"] : ["#0c1024", "#1a2444", "#2e4070", "#4a64a0", "#7492cc", "#a8c4f0", "#eaf6ff"], 7), BRASS = g.mat(["#241008", "#4a2410", "#7a4216", "#a86a20", "#d49a36", "#f4cc66", "#fff4b8"], 6);
  const SHAWL = g.mat(["#0c1c18", "#16302a", "#224a3c", "#326a50", "#4a8e66", "#70b484", "#b0e0b4"], 0), FRINGE = g.mat(["#3a1c10", "#6a3818", "#9a5c22", "#c88832", "#e8b45a", "#fadc94", "#fff6d0"]), DRESS = g.mat(["#1c0a1e", "#321232", "#4c1e48", "#6a2e60", "#8a4680", "#ac68a0", "#d49cc8"], 1);
  const LINEN = g.mat(["#4a4460", "#6e6884", "#968fa8", "#bab4c6", "#d8d4de", "#efecef", "#ffffff"], 0), NAVY = g.mat(["#0a0e24", "#141c40", "#22305e", "#364884", "#5468ac", "#7e94d0", "#b8c8f0"], 0), EYE = g.mat(["#6a5a68", "#948490", "#beb0b4", "#e0d6d0", "#f6f0e6", "#ffffff", "#ffffff"], 6), DARK = g.mat(["#08060c", "#0e0a14", "#16101e", "#20182a", "#2c2238", "#403450", "#5c5070"], 1);
  const hot = Math.max(P.glow, rage ? 0.55 : 0), curl = P.curl >= 0.9;
  const pit = (d: number) => (hot > 0 ? (d < 0.4 ? "#ffcf6a" : d < 0.7 ? "#ff7a2a" : "#a82a14") : "#120c1c");

  /** The mainspring in its barrel round (cx, cy); `turn` in turns. */
  const shell = (cx: number, cy: number, R: number, turn: number, z: number) => {
    const T = turn * TAU;
    g.begin(z); g.blob(cx, cy, R, R, BRASS, 0, 0.8); for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU + T, c = Math.cos(a), s = Math.sin(a), t = 0.06; g.slab([[cx + Math.cos(a - t) * (R - 1), cy + Math.sin(a - t) * (R - 1)], [cx + Math.cos(a + t) * (R - 1), cy + Math.sin(a + t) * (R - 1)], [cx + c * (R + 4) - s * 1.6, cy + s * (R + 4) + c * 1.6], [cx + c * (R + 4) + s * 1.6, cy + s * (R + 4) - c * 1.6]], BRASS, 0.8); }
    for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU + T; g.px(cx + Math.cos(a) * (R - 2.6), cy + Math.sin(a) * (R - 2.6), { tone: -0.5 }); g.px(cx + Math.cos(a) * (R - 2.6) - 1, cy + Math.sin(a) * (R - 2.6) - 1, { tone: 0.3 }); }
    g.begin(z - 0.6); const r0 = R - 5.4; g.blob(cx, cy, r0, r0, DARK, 0, -0.5); if (hot > 0) for (let y = -r0; y <= r0; y++) for (let x = -r0; x <= r0; x++) { const d = Math.hypot(x, y) / r0; if (d < 1 && (hot > 0.7 || (x + y) & 1 || d < 0.5 + hot * 0.3)) g.px(cx + x, cy + y, { em: pit(d) }); }
    // One band of steel, six times round, closer to the heart with every turn. Polished along its length, so the light
    // lies on it in two fans, the way it does on a record.
    const turns = 5.4, wide = (r0 - 8) / turns;
    for (let y = -r0; y <= r0; y++) for (let x = -r0; x <= r0; x++) {
      const px = Math.round(cx + x) - cx, py = Math.round(cy + y) - cy, d = Math.hypot(px, py); if (d > r0 - 1.4 || d < 7) continue;
      const a = Math.atan2(py, px), u = (r0 - 1.4 - d) / wide + (a - T * 1.5) / TAU, f = u - Math.floor(u); if (f > 0.68) continue;
      const b = f / 0.68, fan = Math.pow(Math.abs(Math.cos(a - 2.5)), 7), k = 0.42 + 0.26 * Math.cos(a + 2.3) * (1 - b * 1.7) + 0.5 * fan * (1 - Math.abs(b - 0.4)) - (b > 0.8 ? 0.16 : 0);
      g.px(cx + x, cy + y, { em: SPR[Math.max(0, Math.min(6, Math.round(k * 6 + (((Math.round(px) + Math.round(py)) & 1) - 0.5) * 0.5)))] });
    }
    g.begin(z + 1.4); g.blob(cx, cy, 8, 8, BRASS); g.begin(z + 1.6); const q = T * 1.5, k = 3.6; g.slab([0, 1, 2, 3].map((i) => [cx + Math.cos(q + (i / 4) * TAU) * k, cy + Math.sin(q + (i / 4) * TAU) * k]), DARK, 0.6);
    if (hot > 0.3) g.lights.push({ x: cx, y: cy, z: z + 14, c: "#ff8a3a", p: 0.5 * hot, r: R + 26 });
  };
  /** The end of the spring that has jumped out: a whip of steel over her back. */
  const loose = (cx: number, cy: number, k: number, z: number) => { g.begin(z); let x0 = cx - 22, y0 = cy - 30; for (let i = 1; i <= 26; i++) { const u = i / 26, x1 = cx - 22 - u * 34 * k + Math.sin(u * 9 + P.seed * 0.8) * 4 * u, y1 = cy - 30 - Math.sin(u * 2.6) * 34 * k + u * 12 * k; g.limb(x0, y0, x1, y1, 2.2 - u * 0.7, 2.1 - u * 0.7, STEEL); x0 = x1; y0 = y1; } g.px(x0, y0, { em: "#fff6d0", make: true }); };

  if (curl) {
    const y = -46 + Math.abs(Math.sin(P.roll * 2)) * -2;
    g.begin(0.6); if (rage) loose(0, y, 0.6, 0.6);
    shell(0, y, 42, P.roll / TAU, 3);
    g.begin(5); for (const s of [-1, 1]) g.blob(s * 7, -4, 9, 4, SKIN); // what would not fit
    dust(); rush();
    return done();
  }

  const ct = Math.cos(P.lean), sn = Math.sin(P.lean), B = [10, -14];
  const F = (x: number, y: number): [number, number] => { const k = Math.min(1, Math.max(0, (-14 - y) / 50)), dx = x - B[0], dy = y - B[1]; return [B[0] + dx * (1 - k) + (dx * ct - dy * sn) * k, B[1] + dy * (1 - k) + (dx * sn + dy * ct) * k + P.bob]; };
  const H = F(40 + P.hx, -86 + P.hy), hx = H[0], hy = H[1], down = P.curl; // down: on her way into the shell

  // ---- the foot: a long wet sole with a frill, and a wave that runs along it
  g.begin(1); { let px = -74, py = -2; for (let i = 1; i <= 22; i++) { const u = i / 22, x = -74 + u * 124 * (1 - down * 0.3), r = 1.6 + Math.sin(Math.min(1, u * 1.35) * Math.PI * 0.5) * 7.6 - Math.max(0, u - 0.86) * 24, w = Math.sin((u * 3 - P.rp) * TAU) * 1.1, y = -r - 0.6 + Math.min(0, w); g.limb(px, py, x, y, r, r, SOLE); px = x; py = y; } }
  g.begin(1.4); for (let i = 0; i < 26; i++) { const x = -66 + i * 4.5 * (1 - down * 0.3), w = Math.sin((i / 26) * 3 * TAU - P.rp * TAU); g.blob(x, -1.6 - Math.max(0, w) * 1.2, 2.8, 1.6, SKIN); }
  if (P.rush <= 0) for (let i = 0; i < 7; i++) g.px(-78 - i * 3, 0, { em: "#d8c8f0" + hex2(130 - i * 17), air: true }); // the trail
  if (rage) loose(-24, -58 + P.bob, 1, 0.8); else if (P.coil > 0) loose(-24, -58 + P.bob, P.coil, 0.8);
  shell(-24, -56 + P.bob, 43, P.sh * 0.1 + (P.back > 0 ? P.sh * 0.4 : 0), 2);

  // ---- the front half of her, upright
  const arm = (sx: number, sy: number, tx: number, ty: number, z: number, far: boolean) => {
    const s = F(sx, sy), [ex, ey, bx, by] = bend(s[0], s[1], tx, ty + P.bob, 25, 24, far ? 1 : 1); g.bias = far ? -0.16 : 0;
    g.begin(z); g.limb(s[0], s[1], ex, ey, 6.4, 5, DRESS); g.begin(z + 0.2); g.limb(ex, ey, ex + (bx - ex) * 0.7, ey + (by - ey) * 0.7, 5, 3.8, DRESS); g.begin(z + 0.4); g.blob(ex + (bx - ex) * 0.72, ey + (by - ey) * 0.72, 4.6, 4.4, FRINGE); // the cuff of a mitten
    g.begin(z + 0.6); g.limb(ex + (bx - ex) * 0.76, ey + (by - ey) * 0.76, bx, by, 3.9, 4.2, FRINGE); g.begin(z + 0.8); for (let i = -1; i <= 1; i++) g.blob(bx + 2.6, by + i * 2.4 + 0.6, 2, 1.4, SKIN); g.bias = 0; return [bx, by];
  };
  const both = P.fx > 60 || P.fy < -80; // the far hand comes round to the front of everything when it has work to do
  const farHand = arm(38, -62, P.fx, P.fy, both ? 3.4 : 3, true);
  { const a = F(18, -20), b = F(30, -48), c = F(36 + P.hx * 0.5, -70 + P.hy * 0.5); g.begin(4); g.limb(20, -15, a[0], a[1], 12, 16, SKIN); g.limb(a[0], a[1], b[0], b[1], 17, 15, DRESS); g.begin(4.4); g.limb(b[0], b[1], c[0], c[1], 12, 9.6, SKIN); g.limb(c[0], c[1], hx - 2, hy + 4, 9.6, 10, SKIN); for (let i = 0; i < 5; i++) { const y = -52 - i * 6, q = F(30 + i * 1.6 + P.hx * 0.1 * i, y + P.hy * 0.1 * i); g.line(q[0] + 3, q[1], q[0] + 10, q[1] + 1, { tone: -0.16, own: true }); } }
  { // the hem of the dress, its apron and the ring with the small keys
    const a = F(36, -26); g.begin(4.8); g.slab([F(24, -48), F(42, -46), F(40, -16), F(20, -14)], LINEN, 2); for (const y of [-22, -19]) g.line(...F(21, y), ...F(39, y - 1), { tone: -0.24, own: true }); for (let i = 0; i < 6; i++) g.px(...F(22 + i * 3.2, -40 + i % 2), { tone: -0.2, own: true });
    g.begin(5.4); for (let i = 0; i < 12; i++) { const q = (i / 12) * TAU; g.blob(a[0] + 7 + Math.cos(q) * 4, a[1] - 14 + Math.sin(q) * 4, 0.9, 0.9, BRASS); } for (let i = 0; i < 3; i++) { const x = a[0] + 4 + i * 3, y = a[1] - 9 + (i % 2); g.limb(x, y, x - 1 + i, y + 8, 0.8, 0.8, i === 1 ? STEEL : BRASS); g.px(x + i, y + 7, { mat: BRASS, make: true }); }
  }
  { // the shawl: three rows of wool, a fringe, a cogwheel for a brooch
    const pts = [F(8, -44), F(14, -64), F(28, -73), F(42, -68), F(50, -50), F(34, -40)]; g.begin(5.6); g.slab(pts, SHAWL, 5); g.begin(5.8); { const a = F(18, -58), b = F(43, -60), m = F(30, -44); g.limb(a[0], a[1], m[0], m[1], 6.4, 4.4, SHAWL); g.limb(b[0], b[1], m[0], m[1], 6, 4.4, SHAWL); }
    for (let j = 0; j < 9; j++) for (let i = 0; i < 16; i++) { const q = F(8 + i * 2.7 + (j & 1) * 1.3, -70 + j * 3.4); g.px(q[0], q[1], { tone: (i + j) % 3 ? -0.14 : 0.16, own: true }); }
    for (let i = 0; i < 11; i++) { const u = i / 10, q = F(9 + u * 41, -43 + Math.sin(u * Math.PI) * 5); g.begin(5.9); g.limb(q[0], q[1], q[0] - 0.6 + Math.sin(P.seed + i) * 0.4, q[1] + 5.4, 1.1, 0.7, FRINGE); }
    const m = F(31, -47); g.begin(6.4); g.blob(m[0], m[1], 3.6, 3.6, BRASS); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.px(m[0] + Math.cos(a) * 4.4, m[1] + Math.sin(a) * 4.4, { mat: BRASS, make: true }); } g.px(m[0], m[1], { em: rage ? "#ff7a3a" : "#8affd8" });
  }

  // ---- the head: soft, wide, and a mouth that has not been pleased since the clock was built
  g.begin(6.6); g.blob(hx, hy, 15.5, 13, SKIN); g.blob(hx + 7, hy + 2, 13, 11, SKIN); g.begin(6.7); g.blob(hx + 1, hy + 9, 11, 5.4, SKIN); // a second chin
  for (const [x, y] of [[-3, 5], [-6, 2], [-2, 1]]) { g.px(hx + x, hy + y, { tone: -0.22 }); g.px(hx + x + 1, hy + y, { tone: -0.12 }); } // age
  for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) if ((x + y) % 2 === 0) g.px(hx + 1 + x, hy + 4 + y, { em: "#e07c92" }); // the red of somebody who climbs stairs
  g.line(hx - 1, hy - 1, hx + 4, hy - 3, { tone: -0.3 }); g.line(hx + 13, hy - 3, hx + 17, hy - 1, { tone: -0.3 });
  g.begin(7.2); for (const s of [0, 1]) g.limb(hx + 17 - s, hy + 3 + s * 4, hx + 24 - s * 2 + P.sw * 0.4, hy + 3 + s * 8, 2.1, 1.3, SKIN); // the lower feelers
  if (P.jaw > 0.12) { const w = 5 + P.jaw * 2, h = 1.4 + P.jaw * 5; g.begin(7.1); g.blob(hx + 10, hy + 8 + h * 0.4, w, h, DARK, 0.1, 0.2); g.disc(hx + 10, hy + 9 + h * 0.4, Math.max(1, h * 0.55), { em: rage ? "#c8401c" : "#8a2a48" }); g.rect(hx + 8, hy + 7 - h * 0.2, 2, 2, { em: "#fff6e0" }); }
  else { g.line(hx + 6, hy + 9, hx + 9, hy + 7, { em: "#4e2a48" }); g.line(hx + 9, hy + 7, hx + 14, hy + 7, { em: "#4e2a48" }); g.line(hx + 14, hy + 7, hx + 16, hy + 9, { em: "#4e2a48" }); g.line(hx + 9, hy + 9, hx + 13, hy + 9, { tone: -0.2 }); }
  // The cap, with the bobble on its shoulder; when it goes, it goes up.
  const cap = (x: number, y: number, a: number, z: number) => {
    const c = Math.cos(a), s = Math.sin(a), T = (u: number, v: number): [number, number] => [x + u * c - v * s, y + u * s + v * c];
    g.begin(z); let [x0, y0] = T(0, -4); const way = [[-7, -9], [-15, -11], [-23, -8], [-28, 0], [-30, 9]] as const; way.forEach(([u, v], i) => { const [x1, y1] = T(u, v); g.begin(z + i * 0.05); g.limb(x0, y0, x1, y1, 9.6 - i * 1.7, 7.9 - i * 1.7, i & 1 ? NAVY : LINEN); x0 = x1; y0 = y1; });
    g.begin(z + 0.5); for (let i = -4; i <= 4; i++) { const [p, q] = T(i * 2.5 + 1, -2.6 - Math.cos(i * 0.36) * 2.2); g.blob(p, q, 2.8, 2.5, LINEN); } g.begin(z + 0.7); const [p, q] = T(-30, 13); g.blob(p, q, 4.6, 4.4, FRINGE); g.px(p - 2, q - 2, { tone: 0.3 }); g.px(p + 1, q + 1, { tone: -0.3 }); g.px(p + 2, q - 1, { tone: -0.2 });
  };
  const gone = rage && P.cap === 0 ? 1 : P.cap;
  if (gone <= 0) cap(hx - 6, hy - 7 + down * 3, -0.3 - P.lean * 0.3, 7.6); else if (gone < 1) cap(hx - 10 - gone * 46, hy - 14 - Math.sin(gone * 2.6) * 34, -gone * 5, 9);
  else { g.begin(7.4); for (let i = 0; i < 5; i++) g.limb(hx - 8 + i * 2.4, hy - 9 - (i % 2), hx - 14 + i * 3 + Math.sin(P.seed + i) * 1.5, hy - 17 - (i % 3) * 3, 1.2, 0.5, LINEN); } // thin white hair, on end
  // Two stalks, and the spectacles she has had to have made.
  const eyes = [[hx + 5, hy - 8, hx + 2 + P.st + P.sw, hy - 29 + down * 18], [hx + 13, hy - 5, hx + 19 + P.st * 1.2 + P.sw, hy - 25 + down * 18]] as const;
  eyes.forEach(([x0, y0, x1, y1], i) => {
    g.begin(8 + i * 0.6); const mx = (x0 + x1) / 2 + (i ? 2.4 : -1.6), my = (y0 + y1) / 2; g.limb(x0, y0, mx, my, 4.2, 3.2, SKIN); g.limb(mx, my, x1, y1 + 2, 3.2, 3, SKIN);
    g.begin(8.3 + i * 0.6); g.blob(x1, y1, 7, 6.8, SKIN); g.begin(8.5 + i * 0.6); g.blob(x1 + 1.4, y1 + 0.4, 5.6, 5.4, EYE, 0, 0.6);
    const shut = Math.min(1, P.lid * (rage ? 0.4 : 1)); for (let y = -6; y <= 6; y++) for (let x = -6; x <= 7; x++) if (Math.hypot(x / 6, y / 5.8) < 1) { const v = (y + 6) / 12; if (v < shut * 0.96) g.px(x1 + 1.4 + x, y1 + 0.4 + y, { mat: SKIN, tone: v > shut * 0.96 - 0.14 ? -0.4 : -0.08 }); }
    if (shut < 0.9) { const px = x1 + 3.4, py = y1 + 1 + shut * 2; if (rage) { g.disc(px, py, 2.2, { em: "#ff9a3a" }); g.px(px, py, { em: "#fffbe0" }); g.px(px - 1, py, { em: "#fff0a0" }); g.lights.push({ x: px, y: py, z: 18, c: "#ff8a3a", p: 0.5, r: 13 }); } else { g.disc(px, py, 1.9, { em: "#2a1a3a" }); g.px(px - 1, py - 1, { em: "#ffffff" }); } }
    for (const r of [7.3, 8.1]) for (let k = 0; k < 60; k++) { const a = (k / 60) * TAU, s = Math.sin(a) - Math.cos(a) * 0.4; g.px(x1 + 1.4 + Math.cos(a) * r, y1 + 0.6 + Math.sin(a) * r, { em: s < -0.5 ? "#fff0b0" : s > 0.6 ? "#7a4a18" : "#d89a38", make: true }); }
    g.px(x1 - 2, y1 - 3, { em: "#ffffffb0" }); g.px(x1 - 1, y1 - 4, { em: "#ffffffb0" });
  });
  { const a = eyes[0], b = eyes[1]; g.line(a[2] + 9, a[3] + 0.4, b[2] - 6.4, b[3] - 0.4, { em: "#ffe08a", make: true }); g.line(a[2] + 9, a[3] + 1.4, b[2] - 6.4, b[3] + 0.6, { em: "#a06a24", make: true }); }

  // ---- the key: as tall as she is
  const d = [Math.sin(P.ka), -Math.cos(P.ka)], hand = [P.nx, P.ny + P.bob], K = (along: number, off = 0): [number, number] => [hand[0] + d[0] * along - d[1] * off, hand[1] + d[1] * along + d[0] * off], wide = Math.cos(P.kt * TAU), w = Math.max(0.22, Math.abs(wide));
  const behind = P.nx < 14; g.begin(behind ? 7 : 9); g.limb(...K(-34), ...K(38), 2.6, 2.6, BRASS); for (const at of [-24, 12, 30, 35]) { g.begin(behind ? 7.2 : 9.2); g.limb(...K(at, -3.6), ...K(at, 3.6), 1.7, 1.7, BRASS); }
  g.begin(behind ? 7.3 : 9.3); const s0 = wide < 0 ? -1 : 1; g.slab([K(-33, 1 * s0), K(-33, s0 * (3 + 11 * w)), K(-27.5, s0 * (3 + 11 * w)), K(-27.5, 1 * s0)], BRASS, 1); g.slab([K(-25, 1 * s0), K(-25, s0 * (3 + 8 * w)), K(-20, s0 * (3 + 8 * w)), K(-20, 1 * s0)], BRASS, 1); g.begin(behind ? 7.4 : 9.4); g.limb(...K(-36), ...K(-34), 3, 3, BRASS);
  for (const [al, of] of [[45, -8.4], [45, 8.4], [55, 0]] as const) { g.begin(behind ? 7.5 : 9.5); for (let k = 0; k < 20; k++) { const a = (k / 20) * TAU; g.blob(...K(al + Math.sin(a) * 6.8, (of + Math.cos(a) * 6.8) * w), 2, 2, BRASS); } }
  g.begin(behind ? 7.8 : 9.8); g.blob(...K(47), 3.4, 3.4, BRASS); if (P.red > 0 || rage) { const [x, y] = K(47); g.disc(x, y, 1.6, { em: P.red > 0 ? "#ff3a5a" : "#ff9a3a" }); g.lights.push({ x, y, z: 20, c: P.red > 0 ? "#ff3a5a" : "#ff8a3a", p: 0.6, r: 26 }); } else g.px(...K(47), { em: "#fff6c0" });
  arm(22, -60, P.nx, P.ny, behind ? 7.9 : 10, false); void farHand;

  // ---- what her moves throw
  const [bx, by] = K(47);
  if (P.bell > 0) { for (let r = 0; r < 3; r++) { const R = 12 + r * 9 + (1 - P.bell) * 26; for (let k = 0; k < R * 4; k++) { const a = (k / (R * 4)) * TAU; if ((k + r + P.seed) % 4) g.px(bx + Math.cos(a) * R, by + Math.sin(a) * R, { em: (r ? "#ffb04a" : "#fff0b0") + hex2(230 * P.bell * (1 - r * 0.25)), air: true }); } } g.lights.push({ x: bx, y: by, z: 20, c: "#ffd27a", p: 0.8 * P.bell, r: 50 }); }
  if (P.back > 0) { const cx = -24, cy = -56 + P.bob; for (let k = 0; k < 3; k++) for (let i = 0; i < 46; i++) { const a = -(i / 46) * 4.6 - P.seed * 0.9 + (k / 3) * TAU, r = 51 + k * 4; g.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, { em: (i < 6 ? "#ffffff" : i < 22 ? "#8af4ff" : "#3a9ae8") + hex2(240 * P.back * (1 - i / 50)), air: true }); if (i < 8) g.px(cx + Math.cos(a) * (r + 1), cy + Math.sin(a) * (r + 1), { em: "#e8fdff" + hex2(220 * P.back), air: true }); } g.lights.push({ x: cx, y: cy, z: 20, c: "#6ae0ff", p: 0.7 * P.back, r: 60 }); }
  if (P.red > 0) { const [x, y] = [P.fx + 4, P.fy + P.bob - 4]; for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU + P.seed * 0.5, r = 9 + (k % 3) * 3; g.px(x + Math.cos(a) * r, y + Math.sin(a) * r, { em: "#ff4a6a" + hex2(220 * P.red), air: true }); } }
  if (P.mice > 0) for (let k = 0; k < 5; k++) { const x = 58 + (k - 1.4) * 16 * P.mice, y = -3 - (k % 2) * 4 * P.mice; g.begin(10.4); g.blob(x, y - 3, 5, 3.6, STEEL); g.blob(x + 4, y - 6, 2, 2.2, STEEL); g.px(x + 4, y - 3, { em: "#ffffff" }); g.begin(10.6); g.blob(x - 3 - Math.cos(P.seed + k) * 2, y - 9, 1.8, 1.6, BRASS); g.blob(x + Math.cos(P.seed + k) * 2, y - 9, 1.8, 1.6, BRASS); }
  if (hot > 0.4) for (let k = 0; k < 16; k++) { const q = (rnd(k * 9) + P.seed * 0.31 + P.rp * 2) % 1; g.rect(-64 + rnd(k * 4) * 80, -40 - q * 78, k % 4 ? 1 : 2, k % 4 ? 1 : 2, { em: (k % 2 ? "#ff7a3a" : "#ffe08a") + hex2(230 * (1 - q) * hot), air: true }); }
  dust(); return done();

  function dust() { if (P.dust > 0) for (let k = 0; k < 28; k++) { const side = k % 2 ? 1 : -1, r = 18 + (1 - P.dust) * 34 + rnd(k + P.seed * 3) * 36; g.disc((curl ? 0 : 20) + side * r, -(rnd(k * 5 + P.seed) * 14 * P.dust + 1), 1 + rnd(k * 9) * 2.8 * P.dust, { em: (k % 3 ? "#8a7a68" : "#d8c4a0") + hex2(Math.min(170, 150 * P.dust + 40)), air: true }); } }
  function rush() { if (P.rush > 0) for (let k = 0; k < 11; k++) { const y = -8 - k * 8 + Math.round(rnd(k + P.seed * 5) * 4), x0 = -50 - rnd(k * 3 + P.seed) * 14, len = 12 + rnd(k * 7 + P.seed) * 24; for (let i = 0; i < len; i++) g.px(x0 - i, y, { em: (k % 3 ? "#ffb04a" : "#fff6d0") + hex2(190 * (1 - i / len)), air: true }); } }
  function done() { const out = g.render(rage ? "#ff7a3a" : "#8a9cff", 0.42); out.outline("#120e1c"); return out; }
}

export const WINDER: Figure = { base: BASE, anims: ANIMS, paint, scheme: "moves", rage: { coil: 1, cap: 1 } };
