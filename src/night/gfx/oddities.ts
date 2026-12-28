// The street enemies that are neither animal nor person: two drones, a neon wisp, a bin with teeth and a sewer gator.
// Each on the lit painter (gfx/rig) with its own moving parts and its own move. Drawing only.
import { Pix, mix } from "./pixel";
import { Rig, type Brush } from "./rig";
import type { CritterSprite } from "./critters";
import { figureSprite } from "./figatlas";

const TAU = Math.PI * 2;
const ramp = (c: string, dark = "#140e26", light = "#fff1cc", d = 0.82, l = 0.5) => [mix(c, dark, d), mix(c, dark, d * 0.6), mix(c, dark, d * 0.3), c, mix(c, light, l * 0.45), mix(c, light, l)];
type Paint = (g: Rig, f: number, atk: number) => void;
type Odd = { w: number; h: number; ay: number; walk: number; paint: Paint };
const air = (g: Rig, x: number, y: number, col: string) => g.px(x, y, { air: true, em: col });
const shadow = (g: Rig, r: number) => { for (let i = -r; i <= r; i++) air(g, i, 0, "#05060c55"); };

const ODD: Record<string, Odd> = {
  // Control Drone: a quad-rotor with a camera eye and a gun pod; the pod spins up and fires a three-shot burst.
  drone: {
    w: 34, h: 30, ay: 27, walk: 4,
    paint: (g, f, atk) => {
      const M = { body: g.mat(ramp("#4a5266", "#0a0c1a", "#c8d8ff", 0.8, 0.6), 4), arm: g.mat(ramp("#2a2e3a")), rot: g.mat(ramp("#9aa0b4")), pod: g.mat(ramp("#3a3a46", "#000000", "#a0a8c8", 0.6, 0.6), 4) };
      shadow(g, 6);
      const y = -15 + Math.sin(f * 1.6) * 0.8;
      g.begin(1); g.bias = -0.15; for (const x of [-7, 7]) { g.limb(x * 0.5, y, x, y - 3, 0.8, 0.8, M.arm); g.blob(x, y - 4, 3.4, 0.9, M.rot); } g.bias = 0;
      g.begin(3); g.blob(0, y, 5.4, 4.2, M.body); g.blob(0, y - 3, 3.4, 2.2, M.body);
      g.begin(4); g.blob(0, y + 3.4, 2.6, 2, M.pod);
      for (let k = -2; k <= 2; k += 2) g.px(k, y - 2, { tone: -0.3 });
      const lit = atk > 0;
      g.stamp(1, y - 1, ["ooo", "oRo", "ooo"], { o: { em: "#0a0c14" }, R: { em: lit ? "#ff3a3a" : "#5af0ff" } });
      g.lights.push({ x: 2, y, z: 10, c: lit ? "#ff3a3a" : "#5af0ff", p: 0.4, r: 14 });
      g.begin(5); for (const x of [-8, 8]) { g.limb(x * 0.5, y + 1, x, y - 2, 0.8, 0.8, M.arm); const a = (f * 1.3 + (x > 0 ? 1 : 0)) % 2 ? 4 : 2.4; g.blob(x, y - 3, a, 0.8, M.rot); }
      if (atk >= 1 && atk <= 3) { const x = 3 + atk * 3; g.px(x, y + 4.5, { make: true, em: "#fff6c8" }); g.px(x + 1, y + 4.5, { make: true, em: "#ffd25c" }); g.px(x + 2, y + 4, { make: true, em: "#ffb03a" }); g.lights.push({ x, y: y + 4, z: 9, c: "#ffd25c", p: 0.6, r: 12 }); }
    },
  },
  // Spotlight Drone: a searchlight hung under rotors; it sweeps, locks and pours light down where you stand.
  spotlight: {
    w: 40, h: 40, ay: 37, walk: 4,
    paint: (g, f, atk) => {
      const M = { body: g.mat(ramp("#5a4a3a", "#140a08", "#ffd8a8", 0.8, 0.6), 3), lamp: g.mat(ramp("#c8ccd8", "#202438", "#ffffff", 0.8, 0.7), 5), rot: g.mat(ramp("#9aa0b4")) };
      shadow(g, 7);
      const y = -22 + Math.sin(f * 1.4) * 0.8;
      g.begin(2); g.blob(0, y, 6, 2.6, M.body);
      g.begin(1.5); for (const x of [-8, 8]) g.blob(x, y - 3, f % 2 ? 4.6 : 3, 0.8, M.rot);
      g.begin(3.5); g.blob(0, y + 4, 4, 3.2, M.lamp); g.blob(0, y + 5.5, 3, 1.4, M.lamp);
      const beam = atk > 0 ? 1 : 0.35;
      for (let j = 0; j < -y - 6; j++) { const w = Math.round(2 + j * 0.28); for (let i = -w; i <= w; i++) if (atk > 0 || (i + j) % 2 === 0) air(g, i, y + 7 + j, "#fff6c8" + Math.round(255 * (0.2 + 0.45 * beam) * (1 - j / -y * 0.7)).toString(16).padStart(2, "0")); }
      g.px(0, y + 6, { make: true, em: "#ffffff" });
      if (atk > 0) { for (let i = -7; i <= 7; i++) { air(g, i, -1, "#fff6c8"); if (Math.abs(i) < 6) { air(g, i, -2, "#fff6c8aa"); air(g, i, 0, "#fff6c8aa"); } } g.lights.push({ x: 0, y: -2, z: 6, c: "#fff6c8", p: 0.8, r: 22 }); }
    },
  },
  // Neon Wisp: a floating flame of neon with two eyes; it flares, stretches and splits in two.
  wisp: {
    w: 28, h: 32, ay: 29, walk: 4,
    paint: (g, f, atk) => {
      g.mat(ramp("#ff4fd8")); // the flame is all glow, but make-pixels need a material to stand on
      const y = -12 + Math.sin(f * 1.7) * 1.2, col = ["#ff4fd8", "#c04aff", "#ff4fd8", "#ff8ae8"][f % 4];
      shadow(g, 4);
      const flame = (cx: number, cy: number, r: number) => { for (let j = -r * 2.2; j <= r; j++) { const t = (j + r * 2.2) / (r * 3.2), w = r * Math.sin(Math.PI * Math.min(1, t * 1.2)) * (1 + 0.15 * Math.sin(f * 2 + j)); for (let i = -w; i <= w; i++) { const d = Math.abs(i) / Math.max(0.5, w); g.px(cx + i + Math.sin(j * 0.6 + f) * (1 - t) * 1.2, cy + j, { make: true, em: d < 0.35 ? "#ffffff" : d < 0.7 ? col : "#7a1ab0" }); } } g.stamp(cx - 2, cy - 1, ["o.o"], { o: { em: "#1a0a2a" } }); g.lights.push({ x: cx, y: cy - 3, z: 9, c: col, p: 0.6, r: 18 }); };
      if (atk >= 2) { flame(-5 - atk, y, 4.4); flame(5 + atk, y, 4.4); } else flame(0, y, 6 + atk * 1.6);
    },
  },
  // Bin Mimic: a dented street bin that hops along; the lid flips up on a mouthful of teeth and a long tongue.
  mimic: {
    w: 30, h: 36, ay: 33, walk: 4,
    paint: (g, f, atk) => {
      const M = { bin: g.mat(ramp("#3a7a5a", "#0a1a14", "#c8ffd8", 0.8, 0.5), 3), lid: g.mat(ramp("#2e6a4a", "#081410", "#b8f0c8", 0.8, 0.5), 3), mouth: g.mat(ramp("#5a0a1c")), tongue: g.mat(ramp("#e83a6a", "#3a0a1a")) };
      const hop = atk > 0 ? 0 : [0, 2, 3, 1][f % 4], y = -hop;
      shadow(g, 6);
      g.begin(2); g.slab([[-6, y - 1], [6, y - 1], [7, y - 17], [-7, y - 17]], M.bin, 1.5);
      for (let k = -4; k <= 4; k += 4) g.line(k, y - 3, k, y - 15, { tone: -0.2, own: false } as Brush);
      const open = atk > 0 ? [0.4, 1, 1, 0.5][Math.min(3, atk)] : 0;
      if (open > 0) {
        g.begin(2.5); g.slab([[-6, y - 17], [6, y - 17], [5, y - 17 + open * 6], [-5, y - 17 + open * 6]], M.mouth, 0.6);
        for (let k = -5; k <= 4; k += 2) { g.px(k, y - 16.5, { make: true, em: "#ffffff" }); g.px(k + 1, y - 17 + open * 5, { make: true, em: "#ffffff" }); }
        if (open > 0.8) { g.begin(3); g.limb(0, y - 15, 6 + atk, y - 9, 1.6, 1.2, M.tongue); }
      }
      g.begin(4); const la = -open * 1.1, lx = 7, ly = y - 17;
      g.slab([[lx - 15 * Math.cos(la), ly - 15 * Math.sin(la) - 1], [lx, ly - 1], [lx, ly + 1], [lx - 15 * Math.cos(la), ly - 15 * Math.sin(la) + 1]], M.lid, 0.8);
      g.stamp(-3, y - 21 - open * 6, ["o..o"], { o: { em: atk > 0 ? "#ff3a3a" : "#ffd23a" } });
    },
  },
  // Sludge: a heap of living sewer slime with two mismatched eyes and things it has swallowed; it rears up to slap.
  sludge: {
    w: 40, h: 34, ay: 30, walk: 4,
    paint: (g, f, atk) => {
      const M = { goo: g.mat(ramp("#6fae3a", "#0c2214", "#f0ffa0", 0.84, 0.7), 5), deep: g.mat(ramp("#3f7a34", "#081a12", "#c8f080", 0.8, 0.5), 3), bone: g.mat(ramp("#d8d0b0")), tin: g.mat(ramp("#8a90a0", "#141828", "#ffffff", 0.8, 0.6), 4) };
      shadow(g, 11);
      const s = [0, 1, 2, 1][f % 4], up = atk > 0 ? [3, 6, 2][Math.min(2, atk - 1)] : 0, w = 11 + s - up * 0.4, h = 9 - s * 0.7 + up;
      g.begin(1); g.blob(0, -2, w + 2.5, 2.6, M.deep); g.blob(-w * 0.8, -1.5, 3, 1.6, M.goo); g.blob(w * 0.9, -1.5, 3.4, 1.7, M.goo);
      g.begin(2); g.blob(0, -h * 0.55, w * 0.9, h * 0.62, M.goo);
      g.begin(3); g.blob(1 + s * 0.4, -h - 1, w * 0.55, h * 0.42, M.goo);
      g.begin(3.4); g.limb(-6, -h * 0.5, -3, -h * 0.5 - 2, 0.8, 0.8, M.bone); g.blob(5, -h * 0.35, 1.8, 1.5, M.tin);
      for (const [x, y] of [[-7, -5], [7, -7], [3, -3], [-2, -h - 3]]) if ((f + x) % 3) g.px(x, y, { em: "#eaffb0" });
      const ey = -h - 1.5, hot = atk > 0;
      g.begin(5); g.blob(-1.5, ey, 2.4, 2.4, M.bone); g.blob(4.5, ey + 1, 1.8, 1.8, M.bone);
      g.px(-1, ey, { em: hot ? "#ff3a3a" : "#14101c" }); g.px(0, ey, { em: hot ? "#ff3a3a" : "#14101c" }); g.px(5, ey + 1, { em: hot ? "#ff3a3a" : "#14101c" });
      g.begin(5.5); for (let k = -3; k <= 4; k++) g.px(k + 1, -h + 3 + (hot ? 1 : 0), { tone: -0.6 });
      g.lights.push({ x: 0, y: -h * 0.6, z: 9, c: "#b8ff5a", p: 0.35, r: 16 });
    },
  },
  // Drain Lamprey: a fat ribbed eel with a round mouth full of rings of teeth; it coils, then goes off like a cork.
  lamprey: {
    w: 60, h: 30, ay: 25, walk: 4,
    paint: (g, f, atk) => {
      const M = { skin: g.mat(ramp("#3f7f8c", "#06141e", "#c8fff4", 0.84, 0.62), 5), belly: g.mat(ramp("#b8a890", "#20181c")), gum: g.mat(ramp("#d8486a", "#300818", "#ffd0d8", 0.8, 0.5), 3), tooth: g.mat(ramp("#f0e8d0")), fin: g.mat(ramp("#7ad8c8", "#0a2a2a", "#e8fff8", 0.7, 0.5)) };
      const flat = atk === 2 || atk === 3, coil = atk === 1 ? 3 : 0;
      shadow(g, 13);
      g.begin(1);
      let lx = 0, ly = 0;
      for (let k = 0; k <= 15; k++) { const x = -21 + k * 2.2 + coil * (1 - k / 15) * 3, y = -5 + (flat ? 0 : Math.sin(k * 0.62 - f * 1.57) * (2.2 + coil * 0.7)), r = 1 + Math.min(1, k / 7) * 3.2; if (k) { g.begin(1 + k * 0.12); g.limb(lx, ly, x, y, r * 0.95, r, M.skin); g.limb(lx, ly + r * 0.55, x, y + r * 0.55, r * 0.35, r * 0.35, M.belly, 0.5); if (k % 2) g.line(x, y - r, x, y + r * 0.4, { tone: -0.22 }); if (k > 3 && k < 12) g.line(x, y - r, x - 1.6, y - r - 2.4, { make: true, mat: M.fin }); } lx = x; ly = y; }
      const hx = lx + 2, hy = ly - (atk === 1 ? 1 : 0), open = atk > 0 ? 5.4 : 4.1;
      g.begin(5); g.blob(hx, hy, open, open + 0.4, M.gum);
      g.begin(5.6); g.blob(hx + 0.8, hy, open * 0.46, open * 0.5, M.gum, 0, 0.2); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) g.px(hx + 1 + i, hy + j, { em: "#1a0410" });
      for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + (atk ? f * 0.4 : 0); g.px(hx + Math.cos(a) * open * 0.72, hy + Math.sin(a) * open * 0.76, { make: true, em: "#fff8e0" }); }
      g.begin(4.6); g.stamp(Math.round(hx - 5), Math.round(hy - 4), ["oY"], { o: { em: "#08121a" }, Y: { em: atk > 0 ? "#ff5a3a" : "#eaff7a" } });
      if (flat) for (let k = 0; k < 9; k++) air(g, -24 + k * 3, -1 - (k % 3) * 3, "#9af0e8");
    },
  },
  // Kettle Crab: a dented boiler on six legs, a valve for a hat; it glows and rattles before it boils over.
  kettle: {
    w: 48, h: 40, ay: 35, walk: 4,
    paint: (g, f, atk) => {
      const M = { tin: g.mat(ramp("#c8743a", "#2a0e14", "#ffe0a8", 0.84, 0.65), 5), leg: g.mat(ramp("#5a6476", "#0c1020", "#d0e0ff", 0.8, 0.5), 3), dark: g.mat(ramp("#2a1a20")) }, hot = atk > 0;
      shadow(g, 14);
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const st = Math.sin(f * 1.57 + k * 2 + s) * 1.6; g.begin(1 + k * 0.1); g.limb(s * 7, -9, s * (13 + k), -12 + k * 3, 1.6, 1.3, M.leg); g.limb(s * (13 + k), -12 + k * 3, s * (15 + k * 0.6), st * 0.4, 1.3, 0.8, M.leg); }
      g.begin(2); g.blob(0, -14 - (hot ? f % 2 : 0), 11, 9.5, M.tin); g.begin(3); g.blob(0, -23, 5, 2.4, M.leg); g.limb(0, -24, 0, -28, 1.2, 1, M.leg);
      g.begin(4); g.blob(3, -13, 4.4, 4, M.dark); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < 6) g.px(3 + i, -13 + j, { em: hot ? "#fff0a0" : "#ff7a2a" });
      g.lights.push({ x: 3, y: -13, z: 10, c: "#ff8a3a", p: hot ? 0.9 : 0.4, r: 22 });
    },
  },
  // Drowned Guest: a soaked bather in cap and goggles who never found the door; the towel is still wet.
  guest: {
    w: 48, h: 50, ay: 45, walk: 4,
    paint: (g, f, atk) => {
      const M = { skin: g.mat(ramp("#8ac0b8", "#0c2434", "#f0fff8", 0.82, 0.6), 4), suit: g.mat(ramp("#c83a5a", "#2a0a24", "#ffc0c8")), cap: g.mat(ramp("#f0c84a", "#4a2010", "#fffbd0", 0.8, 0.6), 4), towel: g.mat(ramp("#e8f0ea", "#3a5a6a", "#ffffff")) }, s = Math.sin(f * 1.57) * 2.4, hot = atk > 0;
      shadow(g, 8);
      g.begin(1); g.limb(-3, -14, -3 + s, -1, 2.4, 2, M.skin); g.limb(3, -14, 3 - s, -1, 2.4, 2, M.skin);
      g.begin(2); g.blob(0, -20, 7, 8, M.suit); g.begin(2.4); g.blob(0, -25, 6.4, 4, M.skin); g.begin(3); g.blob(1, -33, 5.6, 5.4, M.skin); g.begin(3.4); g.blob(0.6, -36, 6, 3.6, M.cap);
      g.begin(4); g.limb(-6, -25, -9, -16, 2, 1.7, M.skin); g.limb(6, -25, hot ? 15 : 9, hot ? -27 : -16, 2, 1.7, M.skin); g.limb(hot ? 15 : 9, hot ? -27 : -16, hot ? 19 : 10, hot ? -18 : -5, 1.8, 2.6, M.towel);
      g.stamp(0, -33, ["ooo.ooo", "oCo.oCo"], { o: { em: "#14202c" }, C: { em: hot ? "#ff5a4a" : "#8affdc" } });
    },
  },
  // The Conductor: cap, long coat, lantern; the face under the peak is only two lamps.
  conductor: {
    w: 48, h: 56, ay: 51, walk: 4,
    paint: (g, f, atk) => {
      const M = { coat: g.mat(ramp("#3a4a7a", "#0a0c24", "#b8c8ff", 0.84, 0.55), 4), cap: g.mat(ramp("#28325a", "#080a1c", "#b8c8ff")), gold: g.mat(ramp("#e8b83a", "#4a2410", "#fff4b0")), dark: g.mat(ramp("#141828")) }, s = Math.sin(f * 1.57) * 1.6, hot = atk > 0;
      shadow(g, 8);
      g.begin(1); g.limb(-3, -12, -3 + s, -1, 2, 1.8, M.dark); g.limb(3, -12, 3 - s, -1, 2, 1.8, M.dark);
      g.begin(2); g.slab([[-6, -30], [6, -30], [9, -5], [-9, -5]], M.coat, 0.8); g.begin(3); g.blob(0, -36, 4.8, 5, M.dark); g.begin(3.4); g.blob(0, -41, 6.4, 2.8, M.cap); g.limb(-6, -39, 7, -39, 1, 1, M.gold);
      g.begin(4); g.limb(-6, -28, -10, -17, 2.2, 1.8, M.coat); g.limb(6, -28, hot ? 8 : 11, hot ? -36 : -18, 2.2, 1.8, M.coat); g.blob(-11, -13, 2.6, 3.2, M.gold);
      g.stamp(1, -36, ["o.o"], { o: { em: hot ? "#ff5a5a" : "#a8e0ff" } }); for (let k = 0; k < 4; k++) g.px(0, -27 + k * 5, { em: "#ffd86a" });
      g.lights.push({ x: -11, y: -13, z: 10, c: "#8ac8ff", p: 0.6, r: 20 });
    },
  },
  // Three of rules 4 (game/newfoes), painted plainly until the picture book is open: the Blender figures take over (art/figures/newcomers.py).
  tollman: { w: 60, h: 62, ay: 57, walk: 4, paint: (g, f, atk) => {
    const M = { coat: g.mat(ramp("#2f6a8c", "#0a1424", "#b8e0ff")), leg: g.mat(ramp("#f0a040")), neck: g.mat(ramp("#c4d0e6", "#2a2c48")), red: g.mat(ramp("#e8303a")), white: g.mat(ramp("#fff6ea")) }, s = atk ? 0 : Math.sin(f * 1.57) * 3;
    shadow(g, 7); g.begin(1); g.limb(-2, -16, -2 + s, -1, 1, 0.8, M.leg); g.limb(2, -16, 2 - s, -1, 1, 0.8, M.leg); g.begin(2); g.slab([[-5, -30], [5, -30], [6, -14], [-6, -14]], M.coat, 1);
    g.begin(3); g.limb(2, -30, 3, -42, 2, 2, M.neck); g.blob(3, -43, 3.8, 3.4, M.neck); g.limb(6, -43, 16, -41, 1.4, 0.4, M.leg); g.begin(4); g.blob(2, -47, 5.4, 2.4, M.coat); g.limb(-3, -45, 7, -45, 0.8, 0.8, M.red); g.px(5, -43, { em: atk ? "#ff5a4a" : "#3a6aff" });
    const up = atk < 2; for (let k = 0; k < 5; k++) { const a = k * 4, b = a + 4; g.begin(5); if (up) g.limb(6 - a * 0.8, -20 - a * 0.7, 6 - b * 0.8, -20 - b * 0.7, 1.2, 1.2, k % 2 ? M.red : M.white); else g.limb(7 + a, -20 + a * 0.2, 7 + b, -20 + b * 0.2, 1.2, 1.2, k % 2 ? M.red : M.white); }
  } },
  cart: { w: 48, h: 40, ay: 36, walk: 4, paint: (g, f, atk) => {
    const M = { wire: g.mat(ramp("#c8d4ec", "#20243a"), 4), bag: g.mat(ramp("#3a4468", "#0a0c1a", "#a8b8e8")), wheel: g.mat(ramp("#20222e")), duck: g.mat(ramp("#ffd42e")) }, y = atk ? [0, -1, -2, 1][atk - 1] ?? 0 : (f % 2) * -0.6;
    shadow(g, 10); g.begin(1); for (const x of [-7, 8]) g.blob(x, -2, 2, 2, M.wheel); g.begin(2); g.blob(-3, -19 + y, 6, 6, M.bag); g.blob(5, -18 + y, 5, 5, M.bag); g.blob(1, -26 + y, 3, 2, M.duck);
    g.begin(3); for (let x = -9; x <= 11; x += 4) g.limb(x, -20 + y, x * 0.8, -8 + y, 0.5, 0.5, M.wire); for (const j of [-20, -14, -8]) g.limb(-10, j + y, 12, j + y, 0.6, 0.6, M.wire); g.limb(-10, -20 + y, -14, -24 + y, 0.8, 0.8, M.wire); g.stamp(0, -18 + y, ["o.o"], { o: { em: atk ? "#ff5a3a" : "#ffe03a" } });
  } },
  sheep: { w: 40, h: 32, ay: 28, walk: 4, paint: (g, f, atk) => {
    const M = { wool: g.mat(ramp("#f4ecdc", "#5a4a70"), 3), dark: g.mat(ramp("#3e3650")), cap: g.mat(ramp("#5a7cf0")) }, s = atk ? 0 : Math.sin(f * 1.57) * 2, look = atk === 1 || atk === 2 ? -3 : 0;
    shadow(g, 8); g.begin(1); for (const [x, d] of [[-4, 1], [4, -1]]) g.limb(x, -6, x + s * d, -1, 1.2, 1, M.dark); g.begin(2); g.blob(0, -10, 8, 5.6, M.wool); g.blob(-6, -11, 3, 3, M.wool); g.begin(3); g.blob(9, -13 + look, 3, 3.4, M.dark); g.begin(4); g.blob(8, -17 + look, 3.6, 2, M.cap); g.limb(6, -18 + look, 1, -19 + look, 1.4, 0.8, M.cap); g.px(10, -13 + look, { em: "#ffffff" });
  } },
  // Brood Nest: an egg sac of slime and rubbish glued to the floor; it swells, glows and hatches.
  nest: {
    w: 52, h: 50, ay: 44, walk: 4,
    paint: (g, f, atk) => {
      const M = { sac: g.mat(ramp("#a8744a", "#200c14", "#ffe0a0", 0.84, 0.6), 4), egg: g.mat(ramp("#d8c06a", "#3a1c10", "#fffbd0", 0.75, 0.6), 5), root: g.mat(ramp("#5a4438", "#120a10", "#d8b890", 0.8, 0.45)), slime: g.mat(ramp("#7ac04a", "#0c2214", "#f0ffb0", 0.8, 0.6), 5) };
      shadow(g, 17);
      const p = [0, 0.6, 1.2, 0.6][f % 4] + atk * 0.6;
      g.begin(0.6); for (const [x, y] of [[-20, -1], [20, -1], [-16, 2], [15, 3], [0, 4]]) g.limb(x * 0.4, -5, x, y, 2.6, 1, M.root);
      g.begin(1); g.blob(0, -7, 15 + p, 9, M.root);
      g.begin(2); g.blob(0, -14, 13 + p, 12 + p, M.sac);
      g.begin(3); for (const [x, y, r] of [[-7, -12, 4], [5, -9, 4.4], [0, -19, 4.6], [9, -17, 3.4], [-8, -21, 3]] as const) { g.begin(3 + r * 0.1); g.blob(x, y, r + p * 0.3, r + 0.6 + p * 0.4, M.egg); g.px(x, y + 1, { em: "#ffb84a" }); g.px(x + 1, y + 1, { em: atk ? "#ff5a3a" : "#7a2a1a" }); }
      g.begin(4); for (const x of [-11, -3, 8, 12]) g.limb(x, -24 + Math.abs(x) * 0.6, x + 0.5, -15 + ((f + x) % 3), 1.2, 0.7, M.slime);
      g.begin(4.4); g.blob(0, -27 - p, 5 + p, 2.6, M.sac); g.blob(0, -28 - p, 3 + p, 1.4, M.slime, 0, 0.3);
      g.lights.push({ x: 0, y: -15, z: 12, c: "#ffc05a", p: 0.45 + p * 0.25, r: 24 });
    },
  },
  // Sewer Gator: long and low, a ridged back, a heavy tail; it sinks, then bursts up jaws wide.
  gator: {
    w: 60, h: 28, ay: 25, walk: 4,
    paint: (g, f, atk) => {
      const M = { hide: g.mat(ramp("#4a8a4a", "#081a10", "#d8ffb0", 0.8, 0.5), 1), belly: g.mat(ramp("#c8c88a", "#2a2a14")), mouth: g.mat(ramp("#c84a5a")) };
      const sink = atk === 1 ? 4 : 0, rise = atk >= 2 ? [0, 0, 5, 2][atk] : 0, y = -4 + sink - rise;
      if (atk === 1) for (let i = -12; i <= 12; i += 2) air(g, i, -1, "#6ad8a0");
      g.begin(1); g.bias = -0.15; for (const x of [-6, 8]) { const s = Math.sin(f * 1.6 + x) * 2; g.limb(x, y, x + s - 1, 0, 1.4, 1.2, M.hide); } g.bias = 0;
      g.begin(2); let tx = -10, ty = y - 0.5; for (let k = 0; k < 6; k++) { const nx = tx - 3.4, ny = ty + Math.sin(f * 1.6 + k * 0.8) * 1.2; g.limb(tx, ty, nx, ny, 3 - k * 0.45, 2.6 - k * 0.45, M.hide); tx = nx; ty = ny; }
      g.begin(3); g.limb(-10, y, 10, y - 0.5, 3.8, 3.6, M.hide);
      g.limb(-8, y + 2, 8, y + 2, 1.6, 1.6, M.belly, 0.6);
      for (let x = -10; x <= 8; x += 3) g.px(x, y - 3.8, { tone: 0.25 });
      const ja = atk >= 2 ? 0.7 : 0.08;
      g.begin(4); g.limb(9, y - 1, 21, y - 0.5 - ja * 3, 2.6, 1.4, M.hide); g.limb(9, y + 1, 20, y + 1.5 + ja * 5, 2, 1.2, M.hide);
      if (ja > 0.3) { g.limb(11, y + 0.5, 18, y + 0.5 + ja * 1.5, 1.4, 0.8, M.mouth); for (let k = 11; k < 20; k += 2) { g.px(k, y - 0.4 - ja * (k - 9) * 0.25, { make: true, em: "#ffffff" }); g.px(k, y + 1.6 + ja * (k - 9) * 0.4, { make: true, em: "#ffffff" }); } }
      g.stamp(10, y - 3.6, ["oY"], { o: { em: "#14101c" }, Y: { em: atk > 0 ? "#ff5a3a" : "#ffd23a" } });
      g.begin(5); for (const x of [-8, 6]) { const s = Math.sin(f * 1.6 + x + 1.5) * 2; g.limb(x, y + 1, x + s + 1, 0, 1.5, 1.3, M.hide); }
      if (atk >= 2) for (let k = 0; k < 10; k++) air(g, -12 + k * 3, -1 - (k % 3) * 2, "#9af0c8");
    },
  },
};

const cache = new Map<string, CritterSprite>();
export function oddity(kind: string, elite = false): CritterSprite | null {
  const o = ODD[kind];
  if (!o) return null;
  const key = kind + (elite ? ":e" : "");
  const hit = cache.get(key);
  if (hit) return hit;
  // The figure from Blender; the searchlight's beam and the gator's water go on top. The wisp is pure light and stays painted.
  const fig = figureSprite(kind, o.walk, elite, 6, (p, i) => {
    if (kind === "spotlight") {
      const on = i >= 0;
      for (let j = 0; j < 15; j++) { const w = Math.round(4 + j * 0.3); for (let x = -w; x <= w; x++) if (on || (x + j) % 2 === 0) p.set(x, j - 14, "#fff6c8" + Math.round(255 * (on ? 0.6 : 0.3) * (1 - j / 22)).toString(16).padStart(2, "0")); }
      if (on) for (let x = -9; x <= 9; x++) { p.set(x, 0, "#fff6c8"); if (Math.abs(x) < 8) { p.set(x, 1, "#fff6c8aa"); p.set(x, -1, "#fff6c8aa"); } }
    }
    if (kind === "gator" && i === 0) for (let x = -16; x <= 16; x += 2) p.set(x, (x & 2) - 1, "#6ad8a0");
    if (kind === "gator" && i > 0) for (let k = 0; k < 14; k++) p.set(-18 + k * 3, 1 - (k % 3) * 2 - (k % 2), k % 4 ? "#9af0c8" : "#ffffff");
  });
  if (fig) { cache.set(key, fig); return fig; }
  const make = (f: number, atk: number) => { const g = new Rig(o.w, o.h); g.ox = Math.round(o.w / 2); g.oy = o.ay; g.ink = 0.18; o.paint(g, f, atk); const p = g.render("#7a98ff", 0.4); p.outline(elite ? "#5a1020" : "#14111f"); if (elite) p.rim("#ffd27a", "#3a1a40", 0.45, 0.2); return p; };
  const frames = Array.from({ length: o.walk }, (_, f) => make(f, 0).canvas());
  const atk = [1, 2, 3, 3].map((a, i) => make(i, a).canvas());
  const fl: Pix = make(0, 0); fl.silhouette("#fff6ea");
  const s: CritterSprite = { frames, atk, tell: atk[0], flash: fl.canvas(), w: o.w, h: o.h, ax: Math.round(o.w / 2), ay: o.ay };
  cache.set(key, s);
  return s;
}
export const ODD_KINDS = Object.keys(ODD);
void TAU;
