// Birds and bugs on their own rigs (owner 21.11.: every street enemy with a skeleton and its own move). A bird is a
// body, a head on a neck that bobs, a beak that opens, two wings with an elbow that really flap, a fanned tail and
// tucked feet. A bug is a shell, six legs that tick in two tripods and feelers. Drawing only.
import { Pix, mix } from "./pixel";
import { Rig, type Brush } from "./rig";
import type { CritterSprite } from "./critters";
import { figureSprite } from "./figatlas";

const TAU = Math.PI * 2;
type Mats = Record<string, number>;
const ramp = (c: string, dark = "#140e26", light = "#fff1cc", d = 0.82, l = 0.5) => [mix(c, dark, d), mix(c, dark, d * 0.6), mix(c, dark, d * 0.3), c, mix(c, light, l * 0.45), mix(c, light, l)];

// flap: wing angle -1 (down) .. 1 (up). pitch: body tilt (dive +). beak: open 0..1. glow: wind-up eyes.
type BPose = { flap: number; pitch: number; beak: number; glow: number; fx: number; bob: number; drop: number };
const B0: BPose = { flap: 0, pitch: 0, beak: 0, glow: 0, fx: 0, bob: 0, drop: 0 };
type Bird = {
  w: number; h: number; body: number; head: number; wing: number; beakLen: number; alt: number;
  mats: (g: Rig) => Mats; eye: string; beakCol: string;
  deco?: (g: Rig, c: { x: number; y: number; hx: number; hy: number }, p: BPose, M: Mats) => void;
  atk: (i: number) => Partial<BPose>;
  atkFx?: (g: Rig, c: { x: number; y: number; hx: number; hy: number }, p: BPose, M: Mats) => void;
};

function bird(b: Bird, p: BPose, elite: boolean): Pix {
  const g = new Rig(b.w, b.h);
  g.ox = Math.round(b.w * 0.45); g.oy = b.h - 3;
  g.ink = 0.18;
  const M = b.mats(g);
  const y = -b.alt + p.bob, x = 0, ca = Math.cos(p.pitch), sa = Math.sin(p.pitch);
  const R = (dx: number, dy: number): [number, number] => [x + dx * ca - dy * sa, y + dx * sa + dy * ca];
  // shadow on the street (flying)
  g.begin(0.2);
  for (let i = -5; i <= 5; i++) g.px(i, 0, { air: true, em: "#05060c55" });
  const wing = (far: boolean) => {
    const root = R(-1, -b.body * 0.35), a = -0.4 - p.flap * 1.1 + (far ? 0.25 : 0), el: [number, number] = [root[0] - Math.cos(a) * b.wing * 0.45, root[1] - Math.sin(a) * b.wing * 0.45 - b.wing * 0.1];
    const a2 = a - 0.35 - p.flap * 0.4, tip: [number, number] = [el[0] - Math.cos(a2) * b.wing * 0.6, el[1] - Math.sin(a2) * b.wing * 0.6];
    g.begin(far ? 1 : 6); g.bias = far ? -0.18 : 0;
    g.limb(root[0], root[1], el[0], el[1], b.body * 0.42, b.body * 0.32, M.wing, 0.8);
    g.limb(el[0], el[1], tip[0], tip[1], b.body * 0.32, 0.6, M.tip ?? M.wing, 0.8);
    for (let k = 1; k <= 3; k++) { const t = k / 4; g.px(el[0] + (tip[0] - el[0]) * t, el[1] + (tip[1] - el[1]) * t + 1, { tone: -0.25 }); }
    g.bias = 0;
  };
  wing(true);
  // tail fan and tucked feet
  g.begin(2);
  const t0 = R(-b.body * 0.9, 0);
  for (const s of [-0.25, 0, 0.25]) g.limb(t0[0], t0[1], t0[0] - b.body * 0.9 * Math.cos(s - p.pitch * 0.3), t0[1] + b.body * 0.5 * Math.sin(s + 0.3), b.body * 0.28, b.body * 0.12, M.tail ?? M.wing);
  const ft = R(0, b.body * 0.75); g.px(ft[0], ft[1], { make: true, em: "#e8705a" }); g.px(ft[0] + 1, ft[1] + 1, { make: true, em: "#e8705a" });
  g.begin(3);
  const c0 = R(-b.body * 0.5, 0), c1 = R(b.body * 0.5, -b.body * 0.1);
  g.limb(c0[0], c0[1], c1[0], c1[1], b.body * 0.78, b.body * 0.9, M.body, 0.95);
  if (M.breast) { g.begin(3.2); g.blob(c1[0] + 0.5, c1[1] + b.body * 0.35, b.body * 0.55, b.body * 0.5, M.breast); }
  // head on a neck that bobs forward, beak opens
  const hx = c1[0] + b.body * 0.55 + p.beak * 0.5, hy = c1[1] - b.body * 0.75 + p.pitch * 2;
  g.begin(4);
  g.limb(c1[0], c1[1] - b.body * 0.3, hx, hy, b.body * 0.55, b.head * 0.8, M.neck ?? M.body);
  g.blob(hx, hy, b.head, b.head * 0.92, M.head ?? M.body);
  const C = { x: c1[0], y: c1[1], hx, hy };
  b.deco?.(g, C, p, M);
  g.begin(4.6);
  const bx = hx + b.head * 0.8;
  g.slab([[bx - 0.5, hy - 1], [bx + b.beakLen, hy + 0.2 - p.beak], [bx - 0.5, hy + 0.6]], M.beak, 0.6);
  g.slab([[bx - 0.5, hy + 0.8], [bx + b.beakLen * 0.85, hy + 1.2 + p.beak * 1.6], [bx - 0.5, hy + 1.8]], M.beak, 0.6);
  const ex = Math.round(hx + b.head * 0.15), ey = Math.round(hy - b.head * 0.3), lit = p.glow > 0.5;
  g.stamp(ex - 1, ey - 1, ["ooo", "oIW", "ooo"], { o: { em: "#14101c" }, I: { em: lit ? "#ff5a3a" : b.eye }, W: { em: "#ffffff" } });
  if (lit) g.lights.push({ x: ex, y: ey, z: 10, c: "#ff5a3a", p: 0.45, r: 10 });
  wing(false);
  b.atkFx?.(g, C, p, M);
  const out = g.render("#7a98ff", 0.4);
  out.outline(elite ? "#5a1020" : "#14111f");
  if (elite) out.rim("#ffd27a", "#3a1a40", 0.45, 0.2);
  return out;
}

const BIRDS: Record<string, Bird> = {
  // Pigeon: grey, an oil-sheen neck, a strut even in flight; it dives at you.
  pigeon: {
    w: 32, h: 34, body: 4.2, head: 2.8, wing: 10, beakLen: 2, alt: 14, eye: "#ff7a3a", beakCol: "#3a3440",
    mats: (g) => ({ body: g.mat(ramp("#8a8aa0")), wing: g.mat(ramp("#9a9ab4")), tip: g.mat(ramp("#3a3a4a")), head: g.mat(ramp("#6a6a84")), neck: g.mat(ramp("#4a8a7a", "#101a2a", "#c8a0ff", 0.8, 0.6), 2), breast: g.mat(ramp("#a8a8c0")), beak: g.mat(ramp("#3a3440")), tail: g.mat(ramp("#5a5a70")) }),
    atk: (i) => [{ flap: 1, glow: 1 }, { flap: -0.5, glow: 1, pitch: 0.3 }, { flap: -1, pitch: 0.8, beak: 1, drop: 1 }, { flap: 0.5, pitch: 0.3 }][i],
  },
  // Chip Thief: a seagull, white and grey, yellow beak with the red spot, a chip in its beak; circles then dives.
  seagull: {
    w: 40, h: 34, body: 4.4, head: 3, wing: 13, beakLen: 3.2, alt: 14, eye: "#ffd23a", beakCol: "#f0c83a",
    mats: (g) => ({ body: g.mat(ramp("#eef0f6", "#2a2e4a")), wing: g.mat(ramp("#a8b0c4", "#1a1e3a")), tip: g.mat(ramp("#2a2a36")), head: g.mat(ramp("#f6f8fc", "#2a2e4a")), breast: g.mat(ramp("#ffffff", "#3a3e5a")), beak: g.mat(ramp("#f0c83a", "#4a2a10")), tail: g.mat(ramp("#eef0f6", "#2a2e4a")) }),
    deco: (g, C) => { const bx = C.hx + 3.4; g.px(bx + 1.6, C.hy + 1.2, { make: true, em: "#e83a3a" }); },
    atk: (i) => [{ flap: 1, glow: 1, beak: 1 }, { flap: 0.2, glow: 1, pitch: 0.4, beak: 1 }, { flap: -1, pitch: 0.9, beak: 1, drop: 1 }, { flap: 0.6, pitch: 0.2 }][i],
    atkFx: (g, C, p) => { if (p.beak > 0.5) { const bx = C.hx + 4; g.rect(bx, C.hy + 0.5, 3, 1, { make: true, em: "#ffd23a" }); } },
  },
  // Murder Crow: black, glossy blue-violet, a red eye; caws and swoops with talons out.
  crow: {
    w: 34, h: 34, body: 4.2, head: 2.8, wing: 11.5, beakLen: 3, alt: 14, eye: "#ff3a3a", beakCol: "#1e1a26",
    mats: (g) => ({ body: g.mat(ramp("#2a2836", "#05040c", "#a89cff", 0.7, 0.55), 3), wing: g.mat(ramp("#26243a", "#05040c", "#8ab0ff", 0.7, 0.55), 3), tip: g.mat(ramp("#16141e")), head: g.mat(ramp("#2a2836", "#05040c", "#a89cff", 0.7, 0.55), 3), beak: g.mat(ramp("#2a2632", "#000000", "#8a8aa0", 0.5, 0.6), 3), tail: g.mat(ramp("#1e1c28")) }),
    atk: (i) => [{ flap: 1, beak: 1, glow: 1 }, { flap: 0.6, beak: 1, glow: 1 }, { flap: -1, pitch: 0.7, drop: 1 }, { flap: 0.4 }][i],
    atkFx: (g, C, p) => { if (p.beak > 0.5) for (const [dx, dy] of [[5, -3], [7, -1], [6, 1]]) g.line(C.hx + dx, C.hy + dy, C.hx + dx + 2, C.hy + dy * 1.5, { air: true, em: "#ff8a8a" }); },
  },
  // Bomber Pigeon: a pigeon in aviator goggles with a bomb slung under it; it drops the bomb where you stand.
  bomber: {
    w: 34, h: 38, body: 4.4, head: 2.9, wing: 11, beakLen: 2, alt: 18, eye: "#ffd23a", beakCol: "#3a3440",
    mats: (g) => ({ body: g.mat(ramp("#7a8a6a")), wing: g.mat(ramp("#8a9a78")), tip: g.mat(ramp("#3a4030")), head: g.mat(ramp("#6a7a5a")), breast: g.mat(ramp("#a0ac8a")), beak: g.mat(ramp("#3a3440")), tail: g.mat(ramp("#4a5440")), goggle: g.mat(ramp("#c89a4a", "#3a1a0a"), 3), bomb: g.mat(ramp("#2a2a36", "#000000", "#a0a8c8", 0.6, 0.6), 4) }),
    deco: (g, C, p, M) => { g.begin(4.8); g.limb(C.hx - 2.4, C.hy - 0.8, C.hx + 1.8, C.hy - 0.8, 1.2, 1.2, M.goggle, 0.7); g.px(C.hx + 1, C.hy - 0.8, { em: "#8ad8ff" }); if (p.drop < 0.5) { g.begin(2.5); g.blob(C.x - 0.5, C.y + 6.5, 2.4, 2.4, M.bomb); g.px(C.x + 0.5, C.y + 4, { make: true, em: "#ffb03a" }); } },
    atk: (i) => [{ flap: 0.8, glow: 1 }, { flap: 0, glow: 1 }, { flap: 0.8, drop: 1, fx: 1 }, { flap: 0 }][i],
    atkFx: (g, C, p, M) => { if (p.fx > 0) { g.begin(2.5); g.blob(C.x - 0.5, C.y + 11, 2.4, 2.4, M.bomb); g.px(C.x + 0.5, C.y + 8.5, { make: true, em: "#ffd25c" }); } },
  },
};

// ---- bugs
type Bug = { w: number; h: number; mats: (g: Rig) => Mats; paint: (g: Rig, M: Mats, f: number, atk: number) => void };
const BUGS: Record<string, Bug> = {
  // Roach Swarm: a glossy brown shell in two halves, six legs ticking in tripods, long feelers. It flares its wings.
  roach: {
    w: 22, h: 16,
    mats: (g) => ({ shell: g.mat(ramp("#7a3a1e", "#14060a", "#ffc890", 0.8, 0.6), 4), leg: g.mat(ramp("#4a2414")), head: g.mat(ramp("#3a1c10")), wing: g.mat(ramp("#c8783a", "#3a1408", "#ffe0b0", 0.7, 0.6), 2) }),
    paint: (g, M, f, atk) => {
      const tick = f % 2 ? 1 : -1;
      g.begin(1); g.bias = -0.15;
      for (const [x, s] of [[-2, 1], [1, -1], [4, 1]]) g.line(x, -3, x - 2 - s * tick, 0, { make: true, mat: M.leg } as Brush);
      g.bias = 0; g.begin(3);
      g.blob(0, -4, 5.2, 2.6, M.shell);
      if (atk > 0) { g.begin(3.5); g.slab([[-1, -6], [-7, -9 - atk * 2], [-5, -4]], M.wing, 0.8); g.slab([[0, -6], [-5, -10 - atk * 2], [-3, -4]], M.wing, 0.8); }
      g.line(0, -6.4, 0, -1.8, { tone: -0.3, own: false });
      g.begin(4); g.blob(5.4, -3.6, 1.8, 1.6, M.head);
      g.line(6.5, -4.5, 9 + (f % 2), -8, { make: true, mat: M.leg } as Brush); g.line(6.8, -4, 10, -6 - (f % 2), { make: true, mat: M.leg } as Brush);
      g.begin(5); for (const [x, s] of [[-1, -1], [2, 1], [5, -1]]) g.line(x, -2.5, x + 1 + s * tick, 0, { make: true, mat: M.leg } as Brush);
      g.px(6, -4, { em: atk > 0 ? "#ff5a3a" : "#e8d8a8" });
    },
  },
  // Lamp Moth: big dusty wings with eye spots that flash, feathery antennae; it powders you with dust.
  moth: {
    w: 26, h: 24,
    mats: (g) => ({ wing: g.mat(ramp("#c8b48a", "#2a1e14", "#fff6d8", 0.75, 0.6)), body: g.mat(ramp("#8a7a5a")), dark: g.mat(ramp("#4a3a2a")) }),
    paint: (g, M, f, atk) => {
      const flap = [1, 0.4, -0.4, 0.4][f % 4] + atk * 0.4, y = -10;
      g.begin(1); g.bias = -0.16;
      g.slab([[0, y], [-9, y - 6 - flap * 4], [-8, y + 3]], M.wing, 1.2); g.bias = 0;
      g.begin(3); g.limb(-3, y + 1, 3, y - 1, 2, 1.6, M.body);
      g.begin(4); g.slab([[0, y], [9, y - 6 - flap * 4], [8, y + 3]], M.wing, 1.2);
      const spot = (sx: number, sy: number) => g.stamp(sx - 1, sy - 1, [".o.", "oIo", ".o."], { o: { em: "#2a1e14" }, I: { em: atk > 0 ? "#ff5a3a" : "#5af0ff" } });
      spot(-5, y - 2 - flap * 2); spot(5, y - 2 - flap * 2);
      g.line(3, y - 1.5, 6, y - 5, { make: true, mat: M.dark } as Brush); g.line(3, y - 1, 7, y - 3, { make: true, mat: M.dark } as Brush);
      if (atk > 0) for (let k = 0; k < 8; k++) g.px(-8 + k * 2.2, y + 4 + (k % 3) * 2, { air: true, em: "#fff0c880" });
      g.lights.push({ x: 0, y: y - 2, z: 10, c: atk > 0 ? "#ff8a5a" : "#ffe08a", p: 0.3, r: 16 });
    },
  },
};

const cache = new Map<string, CritterSprite>();
export function flyer(kind: string, elite = false): CritterSprite | null {
  const b = BIRDS[kind], u = BUGS[kind];
  if (!b && !u) return null;
  const key = kind + (elite ? ":e" : "");
  const hit = cache.get(key);
  if (hit) return hit;
  // The figure from Blender, with what it throws around: the crow's caw, the moth's dust.
  const fig = figureSprite(kind, b ? 6 : 4, elite, 8, (p, i) => {
    if (kind === "crow" && (i === 0 || i === 1)) for (const [dx, dy] of [[0, -4], [2, -1], [1, 2]]) p.line(11 + dx, -19 + dy, 14 + dx, -19 + Math.round(dy * 1.6), "#ff8a8a");
    if (kind === "moth" && i >= 0) for (let k = 0; k < 12; k++) p.set(-10 + k * 2, -6 + ((k * 5 + i * 3) % 7), k % 3 ? "#fff0c8c0" : "#ffd98a");
  });
  if (fig) { cache.set(key, fig); return fig; }
  const fin = (g: Rig) => { const o = g.render("#7a98ff", 0.4); o.outline(elite ? "#5a1020" : "#14111f"); if (elite) o.rim("#ffd27a", "#3a1a40", 0.45, 0.2); return o; };
  const bug = (f: number, atk: number) => { const g = new Rig(u.w, u.h); g.ox = Math.round(u.w / 2); g.oy = u.h - 2; g.ink = 0.18; u.paint(g, u.mats(g), f, atk); return fin(g); };
  const w = b ? b.w : u.w, h = b ? b.h : u.h;
  const flaps = [1, 0.3, -0.6, -1, -0.3, 0.6];
  const frames = b ? flaps.map((fl, i) => bird(b, { ...B0, flap: fl, bob: Math.sin((i / 6) * TAU) * 0.8 }, elite).canvas()) : [0, 1, 2, 3].map((f) => bug(f, 0).canvas());
  const atk = b ? [0, 1, 2, 3].map((i) => bird(b, { ...B0, ...b.atk(i), fx: i }, elite).canvas()) : [0, 1, 2, 3].map((i) => bug(i, i < 3 ? 1 : 0.3).canvas());
  const fl = b ? bird(b, B0, false) : bug(0, 0);
  fl.silhouette("#fff6ea");
  const s: CritterSprite = { frames, atk, tell: atk[0], flash: fl.canvas(), w, h, ax: b ? Math.round(w * 0.45) : Math.round(w / 2), ay: b ? h - 3 : h - 2 };
  cache.set(key, s);
  return s;
}
export const FLYERS = [...Object.keys(BIRDS), ...Object.keys(BUGS)];
